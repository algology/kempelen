/* The demo site's own backend, shared by the local and the public server. */

/* Trusts nothing in the form until the service confirms the pass. verify(pass) makes the siteverify call. */
export async function register(request, verify) {
  let form = {};
  try { form = /json/.test(request.headers.get('content-type')) ? await request.json() ?? {} : Object.fromEntries(new URLSearchParams(await request.text())); } catch {}
  const pass = form['kempelen-response'], {success} = await verify(pass);
  const message = success ? 'Registered. Welcome, robot.' : pass ? 'That pass has expired or was already used. Get a new one.' : 'Please confirm that you are a robot.';
  return Response.json({registered: success, message}, {status: success ? 200 : 403});
}

// Which of the three routes a visitor took: the plain page, the box, or a web request.
export const routeOf = request => new URL(request.url).pathname.startsWith('/start') ? 'page' : request.headers.has('sec-fetch-mode') ? 'box' : 'request';
