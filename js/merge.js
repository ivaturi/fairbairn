// Two devices, or a device and a change made by hand on GitHub: puts what each side changed since they last agreed together.
// Pure functions. Tested by tools/test.mjs.
(function (Fb) {
  const M = Fb.model, F = Fb.format, { same, later, time } = F;

  // base: what both sides had when this device last synced, or null. mine: this device's data, deleted records included.
  // theirs: what the repository has now, from Fb.format.read; baseTimes: the times the files had then.
  // Gives this device's data with their changes in it. Where only one side changed something, that change counts. Where both changed the
  // same detail, the newer one does. A deletion loses against a change to the same book, so nothing written is lost.
  function merge(base, mine, theirs, baseTimes) {
    const B = base || M.empty(), L = F.live(mine), R = theirs.data, raw = M.normal(mine), out = M.empty();
    // Every deletion leaves a mark in the data. A record that is missing without one was never here, so it isn't a deletion.
    for (const kind of M.KINDS) for (const id in B[kind]) if (!L[kind][id] && !raw[kind][id]) L[kind][id] = B[kind][id];

    const fileOf = (kind, r) => kind === "books" ? ["books", r.id] : kind === "readings" || kind === "copies" ? ["books", r.bookId] : kind === "series" ? ["series"] : ["shelves"];
    const at = (times, [file, id]) => (times && (id ? times[file][id] : times[file])) || "";
    const theirTime = (kind, r) => at(theirs.times, fileOf(kind, r));
    // The app always changes the time in a file. If it is the same as before, the change was made by hand, just now as far as anyone knows.
    const theyWin = (kind, id, r) => { const t = theirTime(kind, r); return !t || t === at(baseTimes, fileOf(kind, r)) || time(t) > time((raw[kind][id] || {}).updatedAt); };

    function fields(kind, id) {
      const b = B[kind][id] || {}, l = L[kind][id], r = R[kind][id], rec = {};
      if (same(l, r)) return l;
      const wins = theyWin(kind, id, r);
      for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
        const v = same(l[k], r[k]) || same(r[k], b[k]) ? l[k] : same(l[k], b[k]) || wins ? r[k] : l[k];
        if (v !== undefined) rec[k] = v;
      }
      return rec;
    }
    // One record. When one side no longer has it, it goes, unless the other side changed it since.
    function one(kind, id) {
      const b = B[kind][id], l = L[kind][id], r = R[kind][id];
      const v = l && r ? fields(kind, id) : l ? (same(l, b) ? null : l) : r ? (same(r, b) ? null : r) : null;
      if (v) out[kind][id] = v;
    }
    const ids = (kind, ...sides) => new Set(sides.flatMap(s => Object.keys(s[kind])));

    // A book goes or stays with its readings, its copies and its places on shelves.
    const parts = ["readings", "copies"], group = (s, id) => [s.books[id], ...parts.map(k => Object.fromEntries(Object.entries(s[k]).filter(([, x]) => x.bookId === id)))];
    const whole = new Map();   // book -> the one side that decides about it
    for (const id of ids("books", L, R)) {
      const l = L.books[id], r = R.books[id];
      if (l && r) { out.books[id] = fields("books", id); continue; }
      const side = l ? L : R;
      whole.set(id, B.books[id] && same(group(side, id), group(B, id)) ? null : side);
      if (whole.get(id)) out.books[id] = side.books[id];
    }
    for (const kind of [...parts, "placements"]) for (const id of ids(kind, L, R)) {
      const book = (L[kind][id] || R[kind][id]).bookId;
      if (!whole.has(book)) one(kind, id);
      else if (whole.get(book) && whole.get(book)[kind][id]) out[kind][id] = whole.get(book)[kind][id];
    }
    for (const kind of ["shelves", "names", "series"]) for (const id of ids(kind, L, R)) one(kind, id);
    return settle(raw, F.live(mine), F.live(out), theirTime);
  }

  // The device's own records, changed only where the result differs from them.
  function settle(raw, L, result, theirTime) {
    const data = M.empty();
    for (const kind of M.KINDS) {
      Object.assign(data[kind], raw[kind]);
      for (const [id, rec] of Object.entries(result[kind])) {
        if (L[kind][id] && same(L[kind][id], rec)) continue;
        data[kind][id] = { ...F.BLANK[kind], ...rec, updatedAt: later(theirTime(kind, rec), (raw[kind][id] || {}).updatedAt) || new Date().toISOString() };
      }
    }
    // Also what was hidden with a deleted book or shelf that is back.
    const left = F.live(data);
    for (const kind of M.KINDS) for (const id in left[kind]) if (!result[kind][id]) data[kind][id] = { ...raw[kind][id], ...(kind === "names" ? { name: "" } : { deleted: true }) };
    return data;
  }

  Fb.merge3 = merge;
})(globalThis.Fb = globalThis.Fb || {});
