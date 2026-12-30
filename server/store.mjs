/* Counts each visitor's tries and remembers which tests and passes have been used.
   exec(sql, ...values) runs one statement and returns its rows. The same code runs on Cloudflare's
   database and on the one built into Node. Nothing here waits, so no two visitors can get between two steps. */
export const TRIES = 10, WINDOW = 60 * 60e3;

export function createStore(exec) {
  exec('CREATE TABLE IF NOT EXISTS visits (who TEXT PRIMARY KEY, since INTEGER NOT NULL, issued INTEGER NOT NULL, passed INTEGER NOT NULL) WITHOUT ROWID');
  exec('CREATE TABLE IF NOT EXISTS used (id TEXT PRIMARY KEY, until INTEGER NOT NULL) WITHOUT ROWID');
  const visit = (who, now) => exec('SELECT since, issued, passed FROM visits WHERE who = ? AND since > ?', who, now - WINDOW)[0];
  const left = v => v ? Math.max(0, TRIES + 2 * v.passed - v.issued) : TRIES;

  // True the first time an ID is seen, and false after that.
  function claim(id, until) {
    if (exec('SELECT 1 FROM used WHERE id = ?', id).length) return false;
    exec('INSERT INTO used (id, until) VALUES (?, ?)', id, until);
    return true;
  }
  return {
    claim,
    // Uses up a try. If none are left, it says when the hour ends.
    take(who, now) {
      const v = visit(who, now);
      if (!v) {
        exec('INSERT OR REPLACE INTO visits (who, since, issued, passed) VALUES (?, ?, 1, 0)', who, now);
        return {ok: true, left: TRIES - 1};
      }
      if (!left(v)) return {ok: false, left: 0, until: v.since + WINDOW};
      exec('UPDATE visits SET issued = issued + 1 WHERE who = ?', who);
      return {ok: true, left: left(v) - 1};
    },
    // Marks a test as used and credits a pass. It returns the tries left, or null if the test was used before.
    finish(id, until, who, passed, now) {
      if (!claim(id, until)) return null;
      const v = visit(who, now);
      if (v && passed) { exec('UPDATE visits SET passed = passed + 1 WHERE who = ?', who); v.passed++; }
      return left(v);
    },
    // Deletes everything that has expired. True if anything is still kept.
    tidy(now) {
      exec('DELETE FROM visits WHERE since <= ?', now - WINDOW);
      exec('DELETE FROM used WHERE until < ?', now);
      return exec('SELECT 1 FROM visits LIMIT 1').length + exec('SELECT 1 FROM used LIMIT 1').length > 0;
    },
  };
}
