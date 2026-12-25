// Where the data lives: localStorage always, plus a private GitHub repository when one is connected (js/saving.js).
// Every write saves locally first, then syncs in the background.
// Until 0.19.0 it was a private gist. A device with only a gist token goes on using that until it is moved: connect().
(function (Fb) {
  const M = Fb.model;
  // Live (/) and dev (/dev/) share one origin, so dev keeps its own keys and its own gist file:
  // testing on dev never touches the real list.
  const ENV = /\/dev\//.test(globalThis.location ? location.pathname : "") ? "dev" : "live";
  const NS = ENV === "dev" ? "fairbairn-dev" : "fairbairn";
  const KEY = NS + ".data.v1";   // v1 still: copies and ratings were added without breaking older data
  const TOKEN = "fairbairn.gist.token";     // one token serves both: it only grants gists
  const REPO_TOKEN = NS + ".repo.token";    // opens the repository, and gists for the shared page
  const GIST = NS + ".gist.id";
  const FILE = NS + ".json";
  const FOLDER = ENV === "dev" ? "dev/" : "";   // in the repository
  const API = "https://api.github.com";
  const ls = globalThis.localStorage;

  // Sharing: a second, secret gist (unlisted; only people with the link can open it) holding only
  // what you chose to show. Its settings live in it too, so another device finds them by file name.
  const SHARE_FILE = NS + "-shared.json";
  const SHARE_GIST = NS + ".share.id";
  const SHARE_PREFS = NS + ".share.prefs";
  const DEFAULT_SHOW = { now: true, finished: true, unread: false, ratings: false };

  const now = () => new Date().toISOString();
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function load() {
    try { return M.normal(JSON.parse(ls.getItem(KEY))); }
    catch (e) { return M.empty(); }
  }
  const save = data => ls.setItem(KEY, JSON.stringify(data));

  // ---- Gist ----
  const MOVED = NS + ".repo.moved";         // done with the gist. Dev can't remove the token, because live may still be using it
  const gistToken = () => ls.getItem(MOVED) ? null : ls.getItem(TOKEN);
  const token = () => ls.getItem(REPO_TOKEN) || gistToken();
  // Errors carry what went wrong, so Settings can say it plainly:
  // status 401 = GitHub doesn't accept the token; 403/404 = the token can't do gists; 0 = couldn't reach GitHub.
  async function gh(path, opts = {}, withToken = token()) {
    let res;
    try {
      res = await fetch(API + path, Object.assign({}, opts, {
        headers: { Authorization: "Bearer " + withToken, Accept: "application/vnd.github+json", "Content-Type": "application/json" }
      }));
    } catch (e) {
      throw Object.assign(new Error("Couldn't reach GitHub"), { status: 0, step: opts.method || "GET" });
    }
    if (!res.ok) {
      let detail = "";
      try { detail = (await res.json()).message || ""; } catch (e) {}
      throw Object.assign(new Error(`GitHub ${res.status}${detail ? ": " + detail : ""}`), { status: res.status, step: opts.method || "GET", detail });
    }
    return res.status === 204 ? null : res.json();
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

  // ---- The shared page ----
  const sharePrefs = () => { try { return Object.assign({ on: false, name: "", show: DEFAULT_SHOW }, JSON.parse(ls.getItem(SHARE_PREFS))); } catch (e) { return { on: false, name: "", show: DEFAULT_SHOW }; } };
  async function findSharedGist() {
    let id = ls.getItem(SHARE_GIST);
    if (id) return id;
    for (let page = 1; page <= 5 && !id; page++) {
      const list = await gh(`/gists?per_page=100&page=${page}`);
      const hit = list.find(g => g.files && g.files[SHARE_FILE]);
      if (hit) id = hit.id;
      if (list.length < 100) break;
    }
    if (id) ls.setItem(SHARE_GIST, id);
    return id;
  }
  // Another device may have turned sharing on: pick up its settings from the shared gist.
  async function adoptShare() {
    if (ls.getItem(SHARE_PREFS)) return;
    const id = await findSharedGist();
    if (!id) return;
    const g = await gh("/gists/" + id), f = g.files && g.files[SHARE_FILE];
    if (!f) return;
    const page = JSON.parse(f.content || "{}");
    ls.setItem(SHARE_PREFS, JSON.stringify({ on: true, name: page.name || "", show: Object.assign({}, DEFAULT_SHOW, page.show) }));
  }
  async function publishShare() {
    const p = sharePrefs();
    if (!p.on || !token()) return null;
    const page = Object.assign({ v: 1, name: p.name, show: p.show, updatedAt: now() },
      M.shareSnapshot(load(), p.show, now().slice(0, 10)));
    const files = { [SHARE_FILE]: { content: JSON.stringify(page) } };
    let id = await findSharedGist();
    if (id) {
      try { await gh("/gists/" + id, { method: "PATCH", body: JSON.stringify({ files }) }); return id; }
      catch (e) { if (e.status !== 404) throw e; ls.removeItem(SHARE_GIST); }
    }
    const g = await gh("/gists", { method: "POST", body: JSON.stringify({ description: "Fairbairn: what I'm reading (shared page)", public: false, files }) });
    ls.setItem(SHARE_GIST, g.id);
    return g.id;
  }
  // Anyone can read a secret gist by its id, without a token.
  async function readShared(id) {
    let res;
    try { res = await fetch(`${API}/gists/${encodeURIComponent(id)}`, { headers: { Accept: "application/vnd.github+json" } }); }
    catch (e) { throw Object.assign(new Error("offline"), { status: 0 }); }
    if (!res.ok) throw Object.assign(new Error("gone"), { status: res.status });
    const g = await res.json();
    const name = Object.keys(g.files || {}).find(n => /-shared\.json$/.test(n) || n === "fairbairn-shared.json");
    if (!name) throw Object.assign(new Error("gone"), { status: 404 });
    const f = g.files[name];
    return JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content);
  }

  // Pull, merge, push. Offline or errors leave the local data as it was.
  // It merges with what's on the device *after* the pull, so a change made while syncing is kept.
  const LAST = NS + ".lastSync";
  async function syncOnce() {
    const id = await findOrCreateGist(load());
    const remote = await readGist(id);
    const merged = M.merge(load(), remote);
    save(merged);
    if (JSON.stringify(merged) !== JSON.stringify(remote)) await writeGist(id, merged);
    await afterSync();
    return merged;
  }
  async function afterSync() {
    ls.setItem(LAST, now());
    await adoptShare().catch(() => {});
    await publishShare().catch(() => {});   // the shared page follows every sync; a failure there never blocks it
  }

  // ---- The repository ----
  // The books in the gist from before, or null. This app's own gist token may be gone, so the other apps' are tried too.
  async function oldGist() {
    const own = gistToken(), all = new Set([own, ...Object.keys(ls).filter(k => k.endsWith(".gist.token")).map(k => ls.getItem(k))].filter(Boolean));
    for (const t of all) {
      try {
        for (let page = 1; page <= 10; page++) {
          const list = await gh(`/gists?per_page=100&page=${page}`, {}, t), hit = list.find(g => g.files && g.files[FILE]);
          if (hit) {
            const f = (await gh("/gists/" + hit.id, {}, t)).files[FILE];
            return { record: M.normal(JSON.parse((f.truncated ? await (await fetch(f.raw_url)).text() : f.content) || "{}")), own: t === own };
          }
          if (list.length < 100) break;
        }
      } catch (e) { if (!e.status || e.status >= 500) throw e; }   // GitHub won't take this token: on to the next
    }
    return null;
  }
  function leaveGist() { ls.setItem(MOVED, "1"); ls.removeItem(GIST); if (ENV !== "dev") ls.removeItem(TOKEN); }
  const saving = Fb.saving({
    ns: NS, root: FOLDER, load, save, oldGist,
    spare: () => ls.getItem((ENV === "dev" ? "fairbairn" : "fairbairn-dev") + ".repo.token"),
    async synced(moved) {
      if (moved) leaveGist();
      await afterSync();
    }
  });
  // One sync at a time: a call while one runs waits for it, then runs once more for the newest changes.
  let running = null, again = null;
  function sync() {
    if (saving.token()) return saving.sync();
    if (!token()) return Promise.resolve(load());
    if (!running) {
      running = syncOnce().finally(() => { running = null; });
      return running;
    }
    if (!again) again = running.catch(() => {}).then(() => { again = null; return sync(); });
    return again;
  }

  // Writes records (each a patch over what's there), stamps them, saves once, and syncs in the background.
  function putAll(kind, recs) {
    const data = load(), at = now();
    for (const rec of recs) data[kind][rec.id] = Object.assign({}, data[kind][rec.id], rec, { updatedAt: at });
    save(data);
    if (saving.token()) saving.later(); else sync().catch(() => {});
    return recs.map(r => data[kind][r.id]);
  }
  const put = (kind, rec) => putAll(kind, [rec])[0];

  Fb.store = {
    ENV, load, sync,
    hasToken: () => !!token(),
    lastSync: () => ls.getItem(LAST) || "",
    trouble: saving.trouble,
    // Where this device saves: "repo", "gist" (until it is moved), or "" for nowhere but here.
    savesTo: () => saving.token() ? "repo" : token() ? "gist" : "",
    connect: saving.connect, canReuse: saving.canReuse, repoUrl: saving.url, REPO: saving.NAME, FOLDER,
    disconnect() { saving.disconnect(); leaveGist(); [LAST, SHARE_GIST, SHARE_PREFS].forEach(k => ls.removeItem(k)); },

    share: {
      prefs: sharePrefs,
      id: () => ls.getItem(SHARE_GIST) || "",
      // Turn on or change what's shown; publishes straight away and returns the gist id.
      async set(p) { ls.setItem(SHARE_PREFS, JSON.stringify(Object.assign(sharePrefs(), p, { on: true }))); return publishShare(); },
      // Turn off: the gist is deleted, so the link stops working. Turning it on again makes a new link.
      async stop() {
        const id = await findSharedGist().catch(() => ls.getItem(SHARE_GIST));
        if (id) await gh("/gists/" + id, { method: "DELETE" }).catch(e => { if (e.status !== 404) throw e; });
        ls.removeItem(SHARE_GIST);
        ls.setItem(SHARE_PREFS, JSON.stringify(Object.assign(sharePrefs(), { on: false })));
      },
      read: readShared
    },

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
    unreturnCopy: id => put("copies", { id, returned: "" }),

    // Many records of one kind in one save (dev's sample books use it).
    putRecords: putAll,

    addShelf: name => put("shelves", { id: newId(), name, addedAt: now() }),
    renameShelf: (id, name) => put("shelves", { id, name }),
    // Names an automatic shelf (mine, borrowed, toget, gone); "" goes back to the usual name.
    nameAuto: (key, name) => put("names", { id: key, name }),
    // The shelf goes; the books stay in your library.
    deleteShelf: id => put("shelves", { id, deleted: true }),
    undeleteShelf: id => put("shelves", { id, deleted: false }),
    // ---- Series ----
    addSeries: (name, author = "") => put("series", { id: newId(), name, author, addedAt: now() }),
    updateSeries: (id, patch) => put("series", Object.assign({ id }, patch)),
    // The series goes; its volumes stay in your library as books.
    deleteSeries(id) {
      const data = load();
      putAll("books", M.volumesOf(data, id).map(b => ({ id: b.id, seriesId: "", notSeries: true })));
      put("series", { id, deleted: true });
    },
    // A new book whose title names a series you already have is filed in it. Returns the series, or null.
    autoFile(bookId) {
      const data = load(), b = data.books[bookId], p = b && M.parseVolume(b.title);
      if (!p || b.seriesId || b.notSeries) return null;
      const s = M.seriesNamed(data, p.name);
      if (!s) return null;
      put("books", { id: bookId, seriesId: s.id, volume: p.volume });
      return s;
    },
    // Starts a series from a book's title, and files every other book that looks like one of its volumes.
    makeSeries(bookId) {
      const data = load(), b = data.books[bookId], p = M.parseVolume(b.title);
      const s = M.seriesNamed(data, p.name) || put("series", { id: newId(), name: p.name, author: b.author || "", addedAt: now() });
      const books = [b, ...M.strays(load(), s).filter(x => x.id !== bookId)];
      putAll("books", books.map(x => ({ id: x.id, seriesId: s.id, volume: M.parseVolume(x.title).volume, notSeries: false })));
      return s;
    },
    // You chose the series (and the volume number) yourself.
    fileIn: (bookId, seriesId, volume) => put("books", { id: bookId, seriesId, volume, notSeries: false }),
    // "Not part of it": out of the series, and never filed again by itself.
    leaveSeries: bookId => put("books", { id: bookId, seriesId: "", notSeries: true }),
    // A volume you don't have a book for yet, e.g. one you read on an app: made when you start it.
    addVolume(seriesId, n) {
      const s = load().series[seriesId];
      return put("books", { id: newId(), addedAt: now(), title: `${s.name}, Vol. ${n}`, author: s.author || "", from: "", seriesId, volume: n });
    },

    // Puts the books on the shelf (on = true) or takes them off, in one save.
    shelve: (shelfId, bookIds, on) => putAll("placements",
      bookIds.map(bookId => ({ id: M.placementId(shelfId, bookId), shelfId, bookId, deleted: !on })))
  };
})(globalThis.Fb = globalThis.Fb || {});
