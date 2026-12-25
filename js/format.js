// The data as JSON files, and back: one file per book, plus shelves.json and series.json. docs/format.md describes them.
// Pure functions, no storage and no network. Tested by tools/test-saving.mjs.
//
// Two ideas run through it:
// - live(data) is the data as the files have it: no deleted records, no empty values, no updatedAt. Two copies hold the
//   same when their live() is the same, and read(write(data)) always gives live(data) back.
// - A field that isn't known here is kept as it is. So what a newer version of the app adds survives an older one.
(function (Fb) {
  const M = Fb.model;
  const VERSION = 1;   // of the files. Raise it when what is there changes meaning, not when a field is added.
  const SHELVES = "shelves.json", SERIES = "series.json", ABOUT = "format.json";
  const isBook = path => /^books\/[^/]+\.json$/.test(path);

  // ---- Small things ----
  const oneLine = s => String(s).replace(/\s+/g, " ").trim();
  const time = iso => Date.parse(iso) || 0;
  const later = (...isos) => isos.filter(Boolean).reduce((a, b) => time(b) > time(a) ? b : a, "");
  // The same for the same words on every device, so that something added by hand gets one id and not one per device.
  function idFor(seed) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (const ch of seed) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return "h" + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ß/g, "ss").replace(/ł/g, "l")
    .replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").slice(0, 60).replace(/^-+|-+$/g, "");
  const same = (a, b) => {
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
    const k = Object.keys(a);
    return k.length === Object.keys(b).length && k.every(x => same(a[x], b[x]));
  };

  // ---- The records, as the files have them ----
  // The fields the app knows, in the order they are written, and what each holds.
  const FIELDS = {
    books: { title: "text", author: "text", year: "number", rating: "number", from: "text", isbn: "text", binding: "text", olKey: "text", via: "text", asTyped: "flag",
      seriesId: "text", volume: "number", notSeries: "flag", addedAt: "text", keptAt: "text" },
    readings: { bookId: "text", start: "text", end: "text", medium: "text", outcome: "text" },
    copies: { bookId: "text", format: "text", own: "text", lender: "text", borrowed: "text", due: "text", returned: "text", addedAt: "text" },
    shelves: { name: "text", addedAt: "text" },
    placements: { shelfId: "text", bookId: "text" },
    names: { name: "text" },
    series: { name: "text", author: "text", total: "number", addedAt: "text" }
  };
  // What the app expects to find on a record, also when the file has nothing for it.
  const BLANK = {
    books: { author: "", from: "" }, readings: { start: "", end: "", medium: "", outcome: null },
    copies: { format: "", own: "owned", due: "" }, shelves: {}, placements: {}, names: { name: "" }, series: { author: "" }
  };

  function tidy(kind, rec) {
    const out = { id: rec.id }, types = FIELDS[kind], unknown = Object.keys(rec).filter(k => !types[k] && !["id", "updatedAt", "deleted"].includes(k)).sort();
    for (const k in types) {
      const v = rec[k];
      if (!v) continue;
      const value = types[k] === "flag" ? true : types[k] === "number" && /^\d+$/.test(v) ? Number(v) : oneLine(v);
      if (value) out[k] = value;
    }
    for (const k of unknown) if (rec[k] !== "" && rec[k] !== null && rec[k] !== undefined) out[k] = rec[k];
    if (kind === "books") out.title = out.title || "Untitled";
    if (kind === "shelves" || kind === "series") out.name = out.name || "Untitled";
    if (kind === "copies" && out.own !== "borrowed") { out.own = "owned"; delete out.lender; }
    if (kind === "readings" && !["finished", "abandoned"].includes(out.outcome)) delete out.outcome;
    return out;
  }
  function live(data) {
    data = M.normal(data);
    const out = M.empty();
    const each = (kind, ok) => { for (const [id, r] of Object.entries(data[kind])) if (!r.deleted && ok(r)) out[kind][id] = tidy(kind, { ...r, id }); };
    each("series", () => true);
    each("books", () => true);
    for (const b of Object.values(out.books)) if (b.seriesId && !out.series[b.seriesId]) delete b.seriesId;
    each("readings", r => out.books[r.bookId]);
    each("copies", c => out.books[c.bookId]);
    each("shelves", () => true);
    each("placements", p => out.shelves[p.shelfId] && out.books[p.bookId]);
    each("names", n => n.name);
    return out;
  }

  // ---- Reading ----
  // A file that can't be read stops everything: going on without it would look as if its books had been deleted.
  const broken = path => Object.assign(new Error(`can't read ${path}`), { status: 500, broken: path });
  const isObject = x => !!x && typeof x === "object" && !Array.isArray(x);
  function open(path, text) {
    let x; try { x = JSON.parse(text.replace(/^\uFEFF/, "")); } catch (e) { throw broken(path); }
    if (!isObject(x)) throw broken(path);
    return x;
  }
  function list(path, x) {
    if (x === undefined || x === null) return [];
    if (!Array.isArray(x) || !x.every(isObject)) throw broken(path);
    return x;
  }
  const okId = id => typeof id === "string" && /^[\w-]+$/.test(id);

  // Adds the book to d. A file where something had no id of its own yet goes in info.redo, to be written again with it.
  function readBook(d, path, text, info) {
    const { readings, copies, updatedAt, ...b } = open(path, text), copied = !okId(b.id) || !!d.books[b.id];
    if (copied) { b.id = idFor(path); info.redo.add(path); }   // new by hand, or a copy of another book's file
    if (!b.title) { b.title = path.replace(/^books\/|\.json$/g, "").replace(/-/g, " "); info.redo.add(path); }
    for (const [kind, items] of [["readings", readings], ["copies", copies]]) list(path, items).forEach((item, i) => {
      let id = item.id;
      if (!okId(id) || copied || d[kind][id]) { id = idFor(`${b.id} ${kind} ${JSON.stringify(item)} ${i}`); info.redo.add(path); }
      d[kind][id] = { ...item, id, bookId: b.id };
    });
    d.books[b.id] = b;
    info.paths[b.id] = path;
    info.times.books[b.id] = updatedAt || "";
  }
  function readShelves(d, text, info) {
    const x = open(SHELVES, text);
    info.times.shelves = x.updatedAt || "";
    for (const [id, name] of Object.entries(isObject(x.names) ? x.names : {})) d.names[id] = { id, name };
    list(SHELVES, x.shelves).forEach(({ books, ...s }, i) => {
      if (books && !Array.isArray(books)) throw broken(SHELVES);
      if (!okId(s.id) || d.shelves[s.id]) s.id = idFor(`shelf ${s.name} ${i}`);
      d.shelves[s.id] = s;
      for (const bookId of books || []) { const id = M.placementId(s.id, bookId); d.placements[id] = { id, shelfId: s.id, bookId }; }
    });
  }
  function readSeries(d, text, info) {
    const x = open(SERIES, text);
    info.times.series = x.updatedAt || "";
    list(SERIES, x.series).forEach((s, i) => {
      const id = okId(s.id) && !d.series[s.id] ? s.id : idFor(`series ${s.name} ${i}`);
      d.series[id] = { ...s, id };
    });
  }
  // files: { path: text }. Gives { data (as live() has it), paths: where each book is, times: when each file was last changed by the app }.
  function read(files) {
    const d = M.empty(), info = { paths: {}, times: { books: {}, shelves: "", series: "" }, redo: new Set() };
    if (files[SERIES] !== undefined) readSeries(d, files[SERIES], info);
    for (const path of Object.keys(files).filter(isBook).sort()) readBook(d, path, files[path], info);
    if (files[SHELVES] !== undefined) readShelves(d, files[SHELVES], info);
    return { data: live(d), ...info };
  }

  // ---- Writing ----
  const print = x => JSON.stringify(x, null, 2) + "\n";
  const byAdded = (a, b) => (a.addedAt || "").localeCompare(b.addedAt || "") || a.id.localeCompare(b.id);
  const without = (rec, field) => { const { [field]: _, ...rest } = rec; return rest; };

  // The files for the data. `before` is what is there now: a book keeps its file name, and a file that already says the same stays as it is.
  function write(data, before = {}) {
    const d = live(data), was = read(before), raw = M.normal(data), out = {}, paths = {};
    const newest = (...kinds) => later(...kinds.flatMap(k => Object.values(raw[k])).map(r => r.updatedAt));
    const stays = (path, x, updatedAt, redo) => {
      const old = before[path] === undefined ? null : open(path, before[path]);
      out[path] = old && !redo && same(without(old, "updatedAt"), x) ? before[path] : print({ ...x, ...(updatedAt && { updatedAt }) });
    };

    const taken = new Set(Object.values(was.paths).map(p => p.toLowerCase()));
    const ids = Object.keys(d.books).sort((a, b) => byAdded(d.books[a], d.books[b]));
    for (const id of ids) {
      let path = was.paths[id];
      for (let n = 1, name = slug(d.books[id].title) || `book-${id}`; !path; n++) { const p = `books/${name}${n > 1 ? "-" + n : ""}.json`; if (!taken.has(p)) { path = p; taken.add(p); } }
      paths[id] = path;
    }

    const parts = {}, stamp = {};
    for (const kind of ["readings", "copies"]) {
      for (const r of Object.values(raw[kind])) stamp[r.bookId] = later(stamp[r.bookId], r.updatedAt);
      for (const r of Object.values(d[kind])) ((parts[r.bookId] = parts[r.bookId] || {})[kind] = parts[r.bookId][kind] || []).push(without(r, "bookId"));
    }
    // Always in the same order, so that a change shows as only that change.
    const day = r => r.start || r.end || "";
    for (const p of Object.values(parts)) { if (p.readings) p.readings.sort((a, b) => day(a).localeCompare(day(b)) || a.id.localeCompare(b.id)); if (p.copies) p.copies.sort(byAdded); }
    for (const id of ids) stays(paths[id], { ...d.books[id], ...parts[id] }, later(raw.books[id].updatedAt, stamp[id]), was.redo.has(paths[id]));

    // What isn't known at the top of these two is taken along from the file that is there.
    const rest = (path, ...known) => before[path] === undefined ? {} : known.reduce(without, open(path, before[path]));
    const names = Object.fromEntries(Object.values(d.names).sort((a, b) => a.id.localeCompare(b.id)).map(n => [n.id, n.name]));
    const shelves = Object.values(d.shelves).sort(byAdded).map(s => ({ ...s, books: Object.values(d.placements).filter(p => p.shelfId === s.id).map(p => p.bookId).sort() }));
    const series = Object.values(d.series).sort(byAdded);
    const extra = { [SHELVES]: rest(SHELVES, "names", "shelves", "updatedAt"), [SERIES]: rest(SERIES, "series", "updatedAt") };
    if (Object.keys(names).length || shelves.length || Object.keys(extra[SHELVES]).length) stays(SHELVES, { names, shelves, ...extra[SHELVES] }, newest("shelves", "placements", "names"));
    if (series.length || Object.keys(extra[SERIES]).length) stays(SERIES, { series, ...extra[SERIES] }, newest("series"));
    return out;
  }

  const versionOf = text => text === undefined ? 0 : Number(open(ABOUT, text).version) || 0;
  const about = print({ version: VERSION, app: "https://ivaturi.github.io/fairbairn/", description: "https://github.com/ivaturi/fairbairn/blob/main/docs/format.md" });

  Fb.format = { VERSION, ABOUT, SHELVES, SERIES, BLANK, isBook, live, same, read, write, versionOf, about, slug, later, time };
})(globalThis.Fb = globalThis.Fb || {});
