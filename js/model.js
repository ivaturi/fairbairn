// The book model: pure functions over the data, no storage, no DOM. Tested by tools/test.mjs.
//
// Data shape: {
//   books:    { id: { id, title, author, wish: "want" | "noted", from, addedAt, updatedAt, deleted? } },
//   readings: { id: { id, bookId, start, end, medium, outcome: "finished" | "abandoned" | null, updatedAt, deleted? } }
// }
// Dates are "YYYY-MM-DD", or "" when not remembered. A book's status is never stored:
// it follows from its readings, so the two can never disagree.
(function (Fb) {
  const empty = () => ({ books: {}, readings: {} });
  const normal = d => ({ books: (d && d.books) || {}, readings: (d && d.readings) || {} });

  const liveBooks = data => Object.values(data.books).filter(b => !b.deleted);

  // Readings of a book, newest first; the open one (no outcome yet) always first.
  function readingsOf(data, bookId) {
    return Object.values(data.readings)
      .filter(r => r.bookId === bookId && !r.deleted)
      .sort((a, b) => {
        if (!a.outcome !== !b.outcome) return a.outcome ? 1 : -1;
        return (b.end || b.start || "").localeCompare(a.end || a.start || "") || b.updatedAt.localeCompare(a.updatedAt);
      });
  }
  const openReading = (data, bookId) => readingsOf(data, bookId).find(r => !r.outcome);
  const lastEnded = (data, bookId) => readingsOf(data, bookId).find(r => r.outcome);
  const timesRead = (data, bookId) => readingsOf(data, bookId).filter(r => r.outcome === "finished").length;

  // "reading" | "read" | "abandoned" | "want" | "noted"
  function status(data, book) {
    if (openReading(data, book.id)) return "reading";
    const last = lastEnded(data, book.id);
    if (last) return last.outcome === "abandoned" ? "abandoned" : "read";
    return book.wish === "noted" ? "noted" : "want";
  }

  function groupByStatus(data) {
    const out = { reading: [], want: [], noted: [], read: [], abandoned: [] };
    for (const b of liveBooks(data)) out[status(data, b)].push(b);
    return out;
  }

  // Two copies of the data (this device, the gist) become one: the newer copy of each record wins.
  // Deletions are records too (tombstones), so a sync never brings a deleted book back.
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

  // ---- Where books came from, in the reader's own words ----
  const SEEDS = ["In a shop", "At the library", "A friend recommended it", "Second-hand"];
  const fold = s => s.trim().toLowerCase().replace(/\s+/g, " ");   // "Library " and "library" are one answer

  // Past answers, most used first; a use today counts about twice a use a year ago.
  function sources(data, today) {
    const score = new Map(), label = new Map();
    const now = Date.parse(today);
    for (const b of liveBooks(data)) {
      if (!b.from || !b.from.trim()) continue;
      const k = fold(b.from);
      const ageDays = Math.max(0, (now - Date.parse((b.addedAt || today).slice(0, 10))) / 864e5) || 0;
      score.set(k, (score.get(k) || 0) + 1 + 1 / (1 + ageDays / 30));
      if (!label.has(k) || (b.addedAt || "") > label.get(k).at) label.set(k, { text: b.from.trim(), at: b.addedAt || "" });
    }
    return [...score.keys()].sort((x, y) => score.get(y) - score.get(x) || x.localeCompare(y)).map(k => label.get(k).text);
  }

  // At most four taps: the reader's own answers first, seeds fill the gaps until crowded out.
  // With text typed, every past answer and seed that contains it.
  function sourceChoices(data, typed, today) {
    const own = sources(data, today);
    const all = [...own, ...SEEDS.filter(s => !own.some(o => fold(o) === fold(s)))];
    const q = fold(typed || "");
    return (q ? all.filter(s => fold(s).includes(q)) : all).slice(0, 4);
  }

  // A typed answer that matches an old one (ignoring case and spacing) reuses the old wording.
  function canonicalSource(data, text, today) {
    const k = fold(text || "");
    if (!k) return "";
    return [...sources(data, today), ...SEEDS].find(s => fold(s) === k) || text.trim();
  }

  Fb.model = { empty, normal, liveBooks, readingsOf, openReading, lastEnded, timesRead, status, groupByStatus, merge, SEEDS, sources, sourceChoices, canonicalSource };
})(globalThis.Fb = globalThis.Fb || {});
