// Fairbairn's data: books and readings, kept in localStorage and, when a token is set,
// in a private GitHub gist so the list survives a new phone.
//
// Stored shape: {
//   books:    { id: { id, title, author, wish: "want" | "noted", from, addedAt, updatedAt, deleted? } },
//   readings: { id: { id, bookId, start, end, medium, outcome: "finished" | "abandoned" | null, updatedAt, deleted? } }
// }
// Dates are "YYYY-MM-DD" or "" when not remembered. Deletions are kept as tombstones so a sync
// never brings a deleted book back. Merging takes the newer copy of each record.
//
// A book's status is never stored: it follows from its readings (see status()).
(function (root) {
  const KEY = "fairbairn.data.v1";
  const TOKEN = "fairbairn.gist.token";
  const GIST = "fairbairn.gist.id";
  const FILE = "fairbairn.json";
  const API = "https://api.github.com";

  const empty = () => ({ books: {}, readings: {} });
  const normal = r => ({ books: (r && r.books) || {}, readings: (r && r.readings) || {} });
  const now = () => new Date().toISOString();
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ---- Pure logic (also used by tools/test.mjs) ----

  // Readings of a book, newest first. A reading with no end is the open one and sorts first.
  function readingsOf(data, bookId) {
    return Object.values(data.readings)
      .filter(r => r.bookId === bookId && !r.deleted)
      .sort((a, b) => {
        if (!a.end !== !b.end) return a.end ? 1 : -1;
        return (b.end || b.start || "").localeCompare(a.end || a.start || "") || b.updatedAt.localeCompare(a.updatedAt);
      });
  }

  // reading | read | abandoned | want | noted
  function status(data, book) {
    const rs = readingsOf(data, book.id);
    if (rs.some(r => !r.outcome)) return "reading";
    if (rs.length) return rs[0].outcome === "abandoned" ? "abandoned" : "read";
    return book.wish === "noted" ? "noted" : "want";
  }
  const timesRead = (data, bookId) => readingsOf(data, bookId).filter(r => r.outcome === "finished").length;

  // Newer record wins, record by record; tombstones are records too.
  function merge(a, b) {
    a = normal(a); b = normal(b);
    const out = empty();
    for (const kind of ["books", "readings"]) {
      for (const id of new Set([...Object.keys(a[kind]), ...Object.keys(b[kind])])) {
        const x = a[kind][id], y = b[kind][id];
        out[kind][id] = !x ? y : !y ? x : (y.updatedAt > x.updatedAt ? y : x);
      }
    }
    return out;
  }

  // Where books came from, as the reader words it: most used first, recent use counting more.
  // Case and spacing are folded so "library" and "Library " count as one.
  const SEEDS = ["In a shop", "At the library", "A friend recommended it", "Second-hand"];
  const fold = s => s.trim().toLowerCase().replace(/\s+/g, " ");
  function sources(data, today) {
    const score = new Map(), label = new Map();
    const t = Date.parse(today || new Date().toISOString().slice(0, 10));
    for (const b of Object.values(data.books)) {
      if (b.deleted || !b.from || !b.from.trim()) continue;
      const k = fold(b.from);
      const ageDays = Math.max(0, (t - Date.parse((b.addedAt || "").slice(0, 10) || today)) / 864e5) || 0;
      score.set(k, (score.get(k) || 0) + 1 + 1 / (1 + ageDays / 30));   // a use now ~ 2, a year ago ~ 1
      if (!label.has(k) || (b.addedAt || "") > label.get(k).at) label.set(k, { text: b.from.trim(), at: b.addedAt || "" });
    }
    return [...score.keys()].sort((x, y) => score.get(y) - score.get(x) || x.localeCompare(y)).map(k => label.get(k).text);
  }
  // Up to four taps: the reader's own answers first, seeds fill the rest until they're crowded out.
  function sourceChoices(data, typed, today) {
    const own = sources(data, today);
    if (typed && typed.trim()) {
      const q = fold(typed);
      return [...own, ...SEEDS.filter(s => !own.some(o => fold(o) === fold(s)))].filter(s => fold(s).includes(q)).slice(0, 4);
    }
    const seeds = SEEDS.filter(s => !own.some(o => fold(o) === fold(s)));
    return [...own, ...seeds].slice(0, 4);
  }
  // A typed answer that matches an old one (ignoring case) reuses the old wording.
  function canonicalSource(data, text) {
    const k = fold(text || "");
    if (!k) return "";
    return sources(data).find(s => fold(s) === k) || SEEDS.find(s => fold(s) === k) || text.trim();
  }

  // ---- Local storage ----
  function load() {
    try { return normal(JSON.parse(root.localStorage.getItem(KEY))); }
    catch (e) { return empty(); }
  }
  function save(d) { root.localStorage.setItem(KEY, JSON.stringify(d)); }

  // ---- Gist ----
  const token = () => root.localStorage.getItem(TOKEN);
  async function gh(path, opts = {}) {
    const res = await fetch(API + path, Object.assign({}, opts, {
      headers: { Authorization: "Bearer " + token(), Accept: "application/vnd.github+json", "Content-Type": "application/json" }
    }));
    if (!res.ok) throw new Error("GitHub " + res.status);
    return res.json();
  }
  async function findOrCreateGist(seed) {
    let id = root.localStorage.getItem(GIST);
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
    root.localStorage.setItem(GIST, id);
    return id;
  }
  async function readGist(id) {
    const g = await gh("/gists/" + id);
    const f = g.files && g.files[FILE];
    if (!f) return empty();
    const text = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
    return normal(JSON.parse(text || "{}"));
  }
  const writeGist = (id, d) => gh("/gists/" + id, { method: "PATCH", body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(d) } } }) });

  // Pull, merge, push. Offline or errors leave local data as it was.
  async function sync() {
    if (!token()) return load();
    const local = load();
    const id = await findOrCreateGist(local);
    const remote = await readGist(id);
    const merged = merge(local, remote);
    save(merged);
    if (JSON.stringify(merged) !== JSON.stringify(remote)) await writeGist(id, merged);
    return merged;
  }

  function put(kind, rec) {
    const d = load();
    d[kind][rec.id] = Object.assign({}, d[kind][rec.id], rec, { updatedAt: now() });
    save(d);
    sync().catch(() => {});
    return d[kind][rec.id];
  }

  root.FairbairnStore = {
    // pure
    readingsOf, status, timesRead, merge, sources, sourceChoices, canonicalSource, SEEDS,
    // data
    load, sync,
    hasToken: () => !!token(),
    async connect(t) {
      root.localStorage.setItem(TOKEN, t.trim());
      root.localStorage.removeItem(GIST);
      try { return await sync(); }
      catch (e) { root.localStorage.removeItem(TOKEN); throw e; }
    },
    disconnect() { root.localStorage.removeItem(TOKEN); root.localStorage.removeItem(GIST); },
    addBook(b) { return put("books", Object.assign({ id: newId(), addedAt: now() }, b)); },
    updateBook(id, patch) { return put("books", Object.assign({ id }, patch)); },
    deleteBook(id) {
      for (const r of readingsOf(load(), id)) put("readings", { id: r.id, deleted: true });
      return put("books", { id, deleted: true });
    },
    addReading(r) { return put("readings", Object.assign({ id: newId(), outcome: null, end: "" }, r)); },
    updateReading(id, patch) { return put("readings", Object.assign({ id }, patch)); },
    deleteReading(id) { return put("readings", { id, deleted: true }); }
  };
})(typeof window !== "undefined" ? window : globalThis);
