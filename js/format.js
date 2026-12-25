// The data as text files, and back: one file per book, plus shelves.md and series.md. docs/format.md describes them.
// Pure functions, no storage and no network. Tested by tools/test.mjs.
//
// Two ideas run through it:
// - live(data) is the data as the files have it: no deleted records, no empty values, no updatedAt. Two copies hold the
//   same when their live() is the same, and parse(write(data)) always gives live(data) back.
// - What isn't understood is kept word for word: `more` for lines, `note` for lines under a reading or a copy, and `text`
//   for the rest of a book's page. So what you add by hand survives, and so does what a newer version of the app adds.
(function (Fb) {
  const M = Fb.model;
  const VERSION = 1;   // of the files. Raise it when what is there changes meaning, not when a line is added.
  const SHELVES = "shelves.md", SERIES = "series.md", ABOUT = "FORMAT.md";
  const isBook = path => /^books\/[^/]+\.md$/.test(path);

  // ---- Small things ----
  const DATE = String.raw`\d{4}-\d\d-\d\d`;
  const oneLine = s => String(s).replace(/\s+/g, " ").trim();
  const seconds = iso => String(iso).replace(/\.\d+Z$/, "Z");
  const time = iso => Date.parse(iso) || 0;
  const later = (...isos) => isos.filter(Boolean).reduce((a, b) => time(b) > time(a) ? b : a, "");
  // The same for the same words on every device, so that a line added by hand gets one id and not one per device.
  function idFor(seed) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (const ch of seed) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return "h" + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ß/g, "ss").replace(/ł/g, "l")
    .replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").slice(0, 60).replace(/^-+|-+$/g, "");
  const MARK = /\s+\^([\w-]+)\s*$/;   // the id at the end of a line
  function unmark(line) { const m = line.match(MARK); return m ? [line.slice(0, m.index).trim(), m[1]] : [line.trim(), ""]; }
  const same = (a, b) => {
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
    const k = Object.keys(a);
    return k.length === Object.keys(b).length && k.every(x => same(a[x], b[x]));
  };

  // ---- The records, as the files have them ----
  // The lines at the top of a book: the line's name, the field in the app, and what it holds.
  const DETAILS = [["title", "title", "text"], ["author", "author", "text"], ["year", "year", "number"], ["rating", "rating", "number"], ["from", "from", "text"],
    ["isbn", "isbn", "text"], ["binding", "binding", "text"], ["openlibrary", "olKey", "text"], ["via", "via", "text"], ["typed", "asTyped", "flag"],
    ["series", "seriesId", "series"], ["volume", "volume", "number"], ["not_series", "notSeries", "flag"], ["added", "addedAt", "time"], ["kept", "keptAt", "time"]];
  const TYPES = {
    books: Object.fromEntries(DETAILS.map(([, field, type]) => [field, type])),
    readings: { bookId: "text", start: "date", end: "date", medium: "text", outcome: "text", more: "lines", note: "lines" },
    copies: { bookId: "text", format: "text", own: "text", lender: "text", borrowed: "date", due: "date", returned: "date", addedAt: "time", more: "lines", note: "lines" },
    shelves: { name: "text", addedAt: "time", more: "lines" },
    placements: { shelfId: "text", bookId: "text" },
    names: { name: "text" },
    series: { name: "text", author: "text", total: "number", addedAt: "time", more: "lines" }
  };
  Object.assign(TYPES.books, { more: "lines", text: "lines" });
  // What the app expects to find on a record, also when the file has no line for it.
  const BLANK = {
    books: { author: "", from: "" }, readings: { start: "", end: "", medium: "", outcome: null },
    copies: { format: "", own: "owned", due: "" }, shelves: {}, placements: {}, names: { name: "" }, series: { author: "" }
  };

  function tidy(kind, rec) {
    const out = { id: rec.id }, types = TYPES[kind], extra = [];
    for (const [k, v] of Object.entries(rec)) {
      if (k === "id" || k === "updatedAt" || k === "deleted" || v === "" || v === null || v === undefined || v === false || v === 0) continue;
      const type = types[k];
      if (!type) { if (kind === "books" && typeof v !== "object") extra.push(`${k}: ${encode(v)}`); continue; }
      const value = type === "number" ? (/^\d+$/.test(v) ? Number(v) : oneLine(v)) : type === "time" ? seconds(v) : type === "text" || type === "series" ? oneLine(v) : v;
      if (value !== "" && value !== 0) out[k] = value;
    }
    if (extra.length) out.more = [out.more, ...extra.filter(l => !(out.more || "").split("\n").includes(l))].filter(Boolean).join("\n");
    if (kind === "books" || kind === "shelves" || kind === "series") { const k = kind === "books" ? "title" : "name"; out[k] = out[k] || "Untitled"; }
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

  // ---- The lines at the top: a simple YAML, which GitHub shows as a table ----
  const plain = s => /^[\p{L}\p{N}/][^\n]*$/u.test(s) && !/: |:$| #|\s$/.test(s) && !/^(true|false|null|yes|no|on|off|y|n|[-+.\d_eE:]+|0[xo].*)$/i.test(s);
  const encode = v => typeof v !== "string" ? String(v) : plain(v) ? v : JSON.stringify(v);
  function decode(raw) {
    const s = raw.trim();
    if (/^".*"$/.test(s)) { try { return JSON.parse(s); } catch (e) { return s.slice(1, -1); } }
    return /^'.*'$/.test(s) ? s.slice(1, -1).replace(/''/g, "'") : s;
  }
  // { top: [[name, value, the lines as written]], body: the lines after it }
  function open(text) {
    const lines = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n"), end = lines[0].trim() === "---" ? lines.findIndex((l, i) => i && l.trim() === "---") : -1;
    if (end < 0) return { top: [], body: lines };
    const top = [];
    for (const line of lines.slice(1, end)) {
      const m = line.match(/^([\w-]+):(?:\s+(.*))?$/);
      if (m) top.push([m[1].toLowerCase(), decode(m[2] || ""), line]);
      else if (line.trim()) { if (top.length) top.at(-1)[2] += "\n" + line; else top.push(["", "", line]); }
    }
    return { top, body: lines.slice(end + 1) };
  }
  const head = lines => ["---", ...lines.filter(Boolean), "---"].join("\n");

  // ---- The lines of a reading and a copy: parts with a comma between ----
  const part = s => s.replace(/[\\,]/g, "\\$&");
  const parts = s => (s.match(/(?:\\.|[^,\\]|\\$)+/g) || []).map(p => p.replace(/\\(.)/g, "$1").trim()).filter(Boolean);
  // A leftover part is the medium or the format, if it comes first; "?" holds that place when it isn't known.
  const leftovers = (known, more) => [known ? part(known) : more ? "?" : "", more ? more.split("\n").map(part).join(", ") : ""];
  function readLeftovers(rec, field, rest) {
    if (rest.length && rest[0] !== "?") rec[field] = rest[0];
    if (rest.length > 1) rec.more = rest.slice(1).join("\n");
  }
  const line = (list, rec) => `- ${list.filter(Boolean).join(", ")} ^${rec.id}${rec.note ? "\n" + rec.note : ""}`;

  function writeReading(r) {
    const when = r.outcome || r.end ? (r.start || r.end ? `${r.start || "?"} to ${r.end || "?"}` : "?") : r.start || "?";
    const [medium, more] = leftovers(r.medium, r.more);
    return line([when, medium, r.outcome || "reading", more], r);
  }
  function readReading(text) {
    const r = {}, list = parts(text), m = (list[0] || "").match(new RegExp(`^(${DATE}|\\?)(?: to (${DATE}|\\?))?$`));
    if (m) list.shift();
    const said = list.findIndex(p => /^(reading|finished|abandoned)$/i.test(p)), word = said < 0 ? "" : list.splice(said, 1)[0].toLowerCase();
    const outcome = word || (m && m[2] ? "finished" : "reading"), day = x => x && x !== "?" ? x : "";
    if (outcome !== "reading") r.outcome = outcome;
    // One date and "finished" is the day it was finished.
    if (m) { if (r.outcome && !m[2]) r.end = day(m[1]); else { r.start = day(m[1]); r.end = day(m[2]); } }
    readLeftovers(r, "medium", list);
    return r;
  }

  function writeCopy(c) {
    const [format, more] = leftovers(c.format, c.more);
    return line([format, c.own === "borrowed" ? `borrowed${c.lender ? " from " + part(c.lender) : ""}` : "owned", c.borrowed && `on ${c.borrowed}`, c.due && `due ${c.due}`, c.returned && `returned ${c.returned}`, c.addedAt && `added ${c.addedAt}`, more], c);
  }
  function readCopy(text) {
    const c = { own: "owned" }, rest = [], take = { on: "borrowed", due: "due", returned: "returned" };
    for (const p of parts(text)) {
      const loan = p.match(/^borrowed(?: from (.+))?$/i), day = p.match(new RegExp(`^(on|due|returned) (${DATE})$`, "i")), added = p.match(/^added (\d{4}-\S+)$/i);
      if (loan) { c.own = "borrowed"; c.lender = loan[1] || ""; }
      else if (/^owned$/i.test(p)) c.own = "owned";
      else if (day) c[take[day[1].toLowerCase()]] = day[2];
      else if (added) c.addedAt = added[1];
      else rest.push(p);
    }
    readLeftovers(c, "format", rest);
    return c;
  }

  // ---- A book ----
  function writeBook(d, id, updated) {
    const b = d.books[id], of = kind => Object.values(d[kind]).filter(x => x.bookId === id);
    const top = DETAILS.map(([name, field, type]) => {
      if (b[field] === undefined) return "";
      return `${name}: ${encode(type === "series" ? `${d.series[b.seriesId].name} ^${b.seriesId}` : b[field])}`;
    });
    // As the app lists them: the open reading first, then the newest.
    const readings = of("readings").sort((x, y) => !x.outcome !== !y.outcome ? (x.outcome ? 1 : -1) : (y.end || y.start || "").localeCompare(x.end || x.start || ""));
    const section = (name, lines) => lines.length ? `## ${name}\n\n${lines.join("\n")}` : "";
    return [head([`id: ${id}`, ...top, b.more, updated && `updated: ${seconds(updated)}`]), section("Readings", readings.map(writeReading)), section("Copies", of("copies").map(writeCopy)), b.text]
      .filter(Boolean).join("\n\n") + "\n";
  }

  // Adds the book to d. `whole` is false when something had no id of its own yet, so that the file is written again with it.
  function readBook(d, path, text, info) {
    const { top, body } = open(text), b = {}, more = [];
    let updated = "", series = null, whole = true;
    for (const [name, value, raw] of top) {
      const [, field, type] = DETAILS.find(x => x[0] === name) || [];
      if (name === "id" && /^[\w-]+$/.test(value) && !b.id) b.id = value;
      else if (name === "updated") updated = value;
      else if (type === "series" && value) series = unmark(value);
      else if (type === "text" || (type === "time" && time(value))) b[field] = value;
      else if (type === "number" && /^\d+$/.test(value)) b[field] = Number(value);
      else if (type === "flag" && /^(true|yes)$/i.test(value)) b[field] = true;
      else if (type && !value) continue;
      else more.push(raw);
    }
    if (!b.id || d.books[b.id]) { b.id = idFor(path); whole = false; }   // new by hand, or a copy of another book's file
    const copied = !whole;
    if (more.length) b.more = more.join("\n");

    const rest = [], done = new Set(), items = { readings: [], copies: [] };
    let at = "", item = null, fenced = false;
    for (const l of body) {
      if (/^\s*(```|~~~)/.test(l)) fenced = !fenced;
      const h = !fenced && l.match(/^##\s+(.+?)\s*$/), name = h && h[1].toLowerCase();
      if (h) { item = null; at = items[name] && !done.has(name) ? name : ""; done.add(name); if (at) continue; }
      if (!at) { rest.push(l); continue; }
      if (/^[-*] /.test(l)) items[at].push(item = { text: l.slice(2), note: [] });
      else if (item && /^\s+\S/.test(l)) item.note.push(l);
      else if (l.trim()) { item = null; rest.push(l); }
    }
    if (!b.title) { const i = rest.findIndex(l => /^# ./.test(l)); b.title = i < 0 ? path.replace(/^books\/|\.md$/g, "").replace(/-/g, " ") : rest[i].slice(2).trim(); whole = false; }
    while (rest.length && !rest[0].trim()) rest.shift();
    while (rest.length && !rest.at(-1).trim()) rest.pop();
    if (rest.length) b.text = rest.join("\n");

    for (const [kind, readOne] of [["readings", readReading], ["copies", readCopy]]) items[kind].forEach(({ text, note }, i) => {
      let [words, id] = unmark(text);
      if (!id || copied || d[kind][id]) { id = idFor(`${b.id} ${kind} ${words} ${i}`); whole = false; }
      d[kind][id] = { id, bookId: b.id, ...readOne(words), ...(note.length && { note: note.join("\n") }) };
    });
    if (series) {
      const [name, id] = series, known = d.series[id] || Object.values(d.series).find(s => M.fold(s.name) === M.fold(name));
      const s = known || (d.series[id || idFor("series " + M.fold(name))] = { id: id || idFor("series " + M.fold(name)), name });
      b.seriesId = s.id;
      if (!id || s.name !== name) whole = false;   // the series has another name by now
    }
    d.books[b.id] = b;
    info.paths[b.id] = path;
    info.times.books[b.id] = updated;
    if (!whole) info.redo.add(path);
  }

  // ---- Shelves and series ----
  const byAdded = (a, b) => (a.addedAt || "").localeCompare(b.addedAt || "") || a.id.localeCompare(b.id);
  const AUTO = ["mine", "borrowed", "toget", "gone"];
  function writeShelves(d, paths, updated) {
    const names = AUTO.filter(k => d.names[k]).map(k => `${k}: ${encode(d.names[k].name)}`);
    const shelves = Object.values(d.shelves).sort(byAdded);
    if (!names.length && !shelves.length) return "";
    return [head([...names, updated && `updated: ${seconds(updated)}`]), "# Shelves", ...shelves.map(s => {
      const books = Object.values(d.placements).filter(p => p.shelfId === s.id).map(p => d.books[p.bookId]).sort((a, b) => a.title.localeCompare(b.title, "en") || a.id.localeCompare(b.id));
      return [`## ${s.name} ^${s.id}`, s.addedAt && `added ${s.addedAt}`, s.more, books.map(b => `- [${b.title.replace(/[\\[\]]/g, "\\$&")}](${encodeURI(paths[b.id])}) ^${b.id}`).join("\n")].filter(Boolean).join("\n\n");
    })].join("\n\n") + "\n";
  }
  function readShelves(d, text, info) {
    const { top, body } = open(text);
    for (const [name, value] of top) { if (AUTO.includes(name) && value) d.names[name] = { id: name, name: value }; if (name === "updated") info.times.shelves = value; }
    let s = null;
    const keep = l => { s.more = s.more ? s.more + "\n" + l : l; };
    const at = Object.fromEntries(Object.entries(info.paths).map(([id, path]) => [path, id]));
    for (const l of body) {
      const h = l.match(/^##\s+(.+)$/);
      if (h) { const [name, id] = unmark(h[1]); s = { id: id && !d.shelves[id] ? id : idFor("shelf " + l), name }; d.shelves[s.id] = s; continue; }
      if (!s || !l.trim()) continue;
      const added = l.match(/^added (\d{4}-\S+)$/), item = l.match(/^[-*] (.+)$/);
      if (added) { s.addedAt = added[1]; continue; }
      if (!item) { keep(l); continue; }
      const [words, id] = unmark(item[1]), link = words.match(/^\[(.*)\]\((.+)\)$/), title = (link ? link[1] : words).replace(/\\(.)/g, "$1");
      let path = ""; try { path = link ? decodeURI(link[2]).replace(/^\.\//, "") : ""; } catch (e) {}
      const book = id || at[path] || (Object.values(d.books).find(b => M.fold(b.title) === M.fold(title)) || {}).id;
      if (!book) { keep(l); continue; }
      const p = M.placementId(s.id, book);
      d.placements[p] = { id: p, shelfId: s.id, bookId: book };
    }
  }
  function writeSeries(d, updated) {
    const list = Object.values(d.series).sort(byAdded);
    return !list.length ? "" : [head([updated && `updated: ${seconds(updated)}`]), "# Series", ...list.map(s => `## ${s.name} ^${s.id}\n\n` +
      [s.author && `- author: ${s.author}`, s.total && `- volumes: ${s.total}`, s.addedAt && `- added: ${s.addedAt}`, s.more].filter(Boolean).join("\n")).map(x => x.trimEnd())].join("\n\n") + "\n";
  }
  function readSeries(d, text, info) {
    const { top, body } = open(text);
    for (const [name, value] of top) if (name === "updated") info.times.series = value;
    let s = null;
    for (const l of body) {
      const h = l.match(/^##\s+(.+)$/);
      if (h) { const [name, id] = unmark(h[1]); s = { id: id && !d.series[id] ? id : idFor("series " + M.fold(name)), name }; d.series[s.id] = s; continue; }
      if (!s || !l.trim()) continue;
      const m = l.match(/^[-*] (author|volumes|added): (.+)$/);
      if (m && m[1] === "author") s.author = m[2];
      else if (m && m[1] === "volumes" && /^\d+$/.test(m[2])) s.total = Number(m[2]);
      else if (m && m[1] === "added") s.addedAt = m[2];
      else s.more = s.more ? s.more + "\n" + l : l;
    }
  }

  // ---- All of it ----
  // files: { path: text }. Gives { data (as live() has it), paths: where each book is, times: when each file was last changed by the app }.
  function read(files) {
    const d = M.empty(), info = { paths: {}, times: { books: {}, shelves: "", series: "" }, redo: new Set() };
    if (files[SERIES]) readSeries(d, files[SERIES], info);
    for (const path of Object.keys(files).filter(isBook).sort()) readBook(d, path, files[path], info);
    if (files[SHELVES]) readShelves(d, files[SHELVES], info);
    return { data: live(d), ...info };
  }
  // The files for the data. `before` is what is there now: a book keeps its file name, and a file that already says the same stays
  // as it is, also when it was typed by hand.
  function write(data, before = {}) {
    const d = live(data), was = read(before), raw = M.normal(data), out = {}, paths = {};
    const taken = new Set(Object.values(was.paths).map(p => p.toLowerCase()));
    const ids = Object.keys(d.books).sort((a, b) => byAdded(d.books[a], d.books[b]));
    for (const id of ids) {
      let path = was.paths[id];
      for (let n = 1, name = slug(d.books[id].title) || `book-${id}`; !path; n++) { const p = `books/${name}${n > 1 ? "-" + n : ""}.md`; if (!taken.has(p)) { path = p; taken.add(p); } }
      paths[id] = path;
    }
    const newest = recs => later(...recs.map(r => r.updatedAt));
    const group = (x, id) => [x.books[id], ...["readings", "copies"].map(k => Object.fromEntries(Object.entries(x[k]).filter(([, r]) => r.bookId === id)))];
    const stamp = {};
    for (const kind of ["readings", "copies"]) for (const r of Object.values(raw[kind])) stamp[r.bookId] = later(stamp[r.bookId], r.updatedAt);
    for (const id of ids) {
      const path = paths[id], stays = before[path] !== undefined && !was.redo.has(path) && same(group(d, id), group(was.data, id)) && seriesName(d, id) === seriesName(was.data, id);
      out[path] = stays ? before[path] : writeBook(d, id, later(raw.books[id].updatedAt, stamp[id]));
    }
    const stays = (path, text) => { const bare = t => t.replace(/^updated: .*\n/m, ""); if (text) out[path] = before[path] !== undefined && bare(before[path]) === bare(text) ? before[path] : text; };
    stays(SHELVES, writeShelves(d, paths, newest(["shelves", "placements", "names"].flatMap(k => Object.values(raw[k])))));
    stays(SERIES, writeSeries(d, newest(Object.values(raw.series))));
    return out;
  }
  const seriesName = (d, id) => { const s = d.series[d.books[id].seriesId]; return s ? s.name : ""; };

  const versionOf = text => Number((open(text || "").top.find(([name]) => name === "version") || [])[1]) || 0;
  const about = `---
version: ${VERSION}
---

# The files

[Fairbairn](https://ivaturi.github.io/fairbairn/) keeps its books here and writes this page. You can read and change the files; the app picks it up when it next syncs. Lines it doesn't know are kept.

- \`books/\` has one file per book: its details at the top, then a line for each reading and each copy, then your own notes.
- \`shelves.md\` has your shelves and the books on them. \`series.md\` has the series; which books are in one is written in the books.
- The code after \`^\` is the id of a line, and never changes. Leave it out on a line you add, and the app fills it in.
- A reading is \`start to end, what it was on, finished\` (or \`abandoned\`, or \`reading\`). \`?\` is a date you don't remember.
- A copy is \`format, owned\` or \`format, borrowed from someone, on, due, returned\`, each with its date.
- A comma inside a name is written \`\\,\`.
- Whether a book is read, unread or borrowed isn't written anywhere: it follows from its lines.

Every line is explained in [the full description](https://github.com/ivaturi/fairbairn/blob/main/docs/format.md).
`;

  Fb.format = { VERSION, ABOUT, SHELVES, SERIES, BLANK, isBook, live, same, read, write, versionOf, about, slug, later, time };
})(globalThis.Fb = globalThis.Fb || {});
