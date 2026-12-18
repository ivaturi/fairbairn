// Where the data lives: localStorage always, plus a private GitHub gist when a token is set
// (the same approach as Fika). Every write saves locally first, then syncs in the background.
(function (Fb) {
  const M = Fb.model;
  // Live (/) and dev (/dev/) share one origin, so dev keeps its own keys and its own gist file:
  // testing on dev never touches the real list.
  const ENV = /\/dev\//.test(globalThis.location ? location.pathname : "") ? "dev" : "live";
  const NS = ENV === "dev" ? "fairbairn-dev" : "fairbairn";
  const KEY = NS + ".data.v1";   // v1 still: copies and ratings were added without breaking older data
  const TOKEN = "fairbairn.gist.token";     // one token serves both: it only grants gists
  const GIST = NS + ".gist.id";
  const FILE = NS + ".json";
  const API = "https://api.github.com";
  const ls = globalThis.localStorage;

  const now = () => new Date().toISOString();
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function load() {
    try { return M.normal(JSON.parse(ls.getItem(KEY))); }
    catch (e) { return M.empty(); }
  }
  const save = data => ls.setItem(KEY, JSON.stringify(data));

  // ---- Gist ----
  const token = () => ls.getItem(TOKEN);
  // Errors carry what went wrong, so Settings can say it plainly:
  // status 401 = GitHub doesn't accept the token; 403/404 = the token can't do gists; 0 = couldn't reach GitHub.
  async function gh(path, opts = {}) {
    let res;
    try {
      res = await fetch(API + path, Object.assign({}, opts, {
        headers: { Authorization: "Bearer " + token(), Accept: "application/vnd.github+json", "Content-Type": "application/json" }
      }));
    } catch (e) {
      throw Object.assign(new Error("Couldn't reach GitHub"), { status: 0, step: opts.method || "GET" });
    }
    if (!res.ok) {
      let detail = "";
      try { detail = (await res.json()).message || ""; } catch (e) {}
      throw Object.assign(new Error(`GitHub ${res.status}${detail ? ": " + detail : ""}`), { status: res.status, step: opts.method || "GET", detail });
    }
    return res.json();
  }
  async function findOrCreateGist(seed) {
    let id = ls.getItem(GIST);
    if (id) return id;
    for (let page = 1; page <= 5 && !id; page++) {
      const list = await gh(`/gists?per_page=100&page=${page}`);
      const hit = list.find(g => g.files && g.files[FILE]);
      if (hit) id = hit.id;
      if (list.length < 100) break;
    }
    if (!id) {
      const g = await gh("/gists", { method: "POST", body: JSON.stringify({
        description: "Fairbairn books", public: false, files: { [FILE]: { content: JSON.stringify(seed) } } }) });
      id = g.id;
    }
    ls.setItem(GIST, id);
    return id;
  }
  async function readGist(id) {
    const g = await gh("/gists/" + id);
    const f = g.files && g.files[FILE];
    if (!f) return M.empty();
    const text = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
    return M.normal(JSON.parse(text || "{}"));
  }
  const writeGist = (id, data) => gh("/gists/" + id, { method: "PATCH", body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(data) } } }) });

  // Pull, merge, push. Offline or errors leave the local data as it was.
  // It merges with what's on the device *after* the pull, so a change made while syncing is kept.
  const LAST = NS + ".lastSync";
  async function syncOnce() {
    const id = await findOrCreateGist(load());
    const remote = await readGist(id);
    const merged = M.merge(load(), remote);
    save(merged);
    if (JSON.stringify(merged) !== JSON.stringify(remote)) await writeGist(id, merged);
    ls.setItem(LAST, now());
    return merged;
  }
  // One sync at a time: a call while one runs waits for it, then runs once more for the newest changes.
  let running = null, again = null;
  function sync() {
    if (!token()) return Promise.resolve(load());
    if (!running) {
      running = syncOnce().finally(() => { running = null; });
      return running;
    }
    if (!again) again = running.catch(() => {}).then(() => { again = null; return sync(); });
    return again;
  }

  // Writes one record (a patch over what's there), stamps it, saves, and syncs in the background.
  function put(kind, rec) {
    const data = load();
    data[kind][rec.id] = Object.assign({}, data[kind][rec.id], rec, { updatedAt: now() });
    save(data);
    sync().catch(() => {});
    return data[kind][rec.id];
  }

  Fb.store = {
    ENV, load, sync,
    hasToken: () => !!token(),
    lastSync: () => ls.getItem(LAST) || "",
    async connect(t) {
      ls.setItem(TOKEN, t.replace(/\s+/g, ""));   // a pasted token can pick up spaces or a line break
      ls.removeItem(GIST);
      try { return await sync(); }
      catch (e) { ls.removeItem(TOKEN); throw e; }
    },
    disconnect() { ls.removeItem(TOKEN); ls.removeItem(GIST); ls.removeItem(LAST); },

    addBook: b => put("books", Object.assign({ id: newId(), addedAt: now() }, b)),
    updateBook: (id, patch) => put("books", Object.assign({ id }, patch)),
    // Deletes a book with its readings and copies; returns what it deleted, so it can be undone.
    deleteBook(id) {
      const data = load(), gone = [];
      for (const kind of ["readings", "copies"]) {
        for (const x of Object.values(data[kind])) if (x.bookId === id && !x.deleted) { put(kind, { id: x.id, deleted: true }); gone.push([kind, x.id]); }
      }
      put("books", { id, deleted: true });
      gone.push(["books", id]);
      return gone;
    },
    undelete: gone => gone.forEach(([kind, id]) => put(kind, { id, deleted: false })),

    addReading: r => put("readings", Object.assign({ id: newId(), start: "", end: "", medium: "", outcome: null }, r)),
    updateReading: (id, patch) => put("readings", Object.assign({ id }, patch)),
    deleteReading: id => put("readings", { id, deleted: true }),

    addCopy: c => put("copies", Object.assign({ id: newId(), addedAt: now(), format: "", own: "owned", due: "" }, c)),
    updateCopy: (id, patch) => put("copies", Object.assign({ id }, patch)),
    deleteCopy: id => put("copies", { id, deleted: true }),
    returnCopy: (id, day) => put("copies", { id, returned: day }),
    unreturnCopy: id => put("copies", { id, returned: "" })
  };
})(globalThis.Fb = globalThis.Fb || {});
