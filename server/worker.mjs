/* Runs the service and the demo site on Cloudflare Workers. wrangler.jsonc holds the settings.
   Cloudflare serves the files in public/ itself, and only other addresses reach this code. */
import {DurableObject} from 'cloudflare:workers';
import {createService} from './service.mjs';
import {createStore, WINDOW} from './store.mjs';
import {register, routeOf} from './demo.mjs';

/* The one place that counts tries and used passes. */
export class Counts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.store = createStore((sql, ...values) => ctx.storage.sql.exec(sql, ...values).toArray());
  }
  async take(...a) { return this.kept(this.store.take(...a)); }
  async finish(...a) { return this.kept(this.store.finish(...a)); }
  async claim(...a) { return this.kept(this.store.claim(...a)); }
  // Whatever is kept is deleted within about two hours, even if nobody visits again.
  async kept(result) {
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + WINDOW);
    return result;
  }
  async alarm() { if (this.store.tidy(Date.now())) await this.ctx.storage.setAlarm(Date.now() + WINDOW); }
}

// The log never says who a visitor is.
const log = ({state, seconds, late, request}) => console.log({state, seconds, late, route: routeOf(request)});

export default {
  async fetch(request, env) {
    try {
      if (+request.headers.get('content-length') > 20000) return new Response('Too large', {status: 413});
      const url = new URL(request.url);
      const service = createService({key: env.KEMPELEN_KEY, half: env.WORDING_HALF, sites: {demo: {hosts: [url.hostname]}}, store: env.COUNTS.getByName('all'), emit: log});
      if (request.method === 'POST' && url.pathname === '/register') {
        const secret = await service.secretFor('demo');
        const reply = await register(request, response => service.siteverify({secret, response}));
        log({state: reply.ok ? 'registered' : 'refused', request});
        return reply;
      }
      return await service.handle(request, request.headers.get('cf-connecting-ip') ?? '') ?? new Response('Not found', {status: 404});
    } catch (error) {
      console.error(error);
      return Response.json({error: 'unavailable', message: 'The robots are resting. Try again later.'}, {status: 503, headers: {'access-control-allow-origin': '*'}});
    }
  },
};
