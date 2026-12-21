// The book model: pure functions over the data, no storage, no DOM. Tested by tools/test.mjs.
//
// Data shape: {
//   books:    { id: { id, title, author, year?, olKey?, isbn?, binding?, asTyped?, rating?, from, addedAt, keptAt?, updatedAt, deleted? } },
//   readings: { id: { id, bookId, start, end, medium, outcome: "finished" | "abandoned" | null, updatedAt, deleted? } },
//   copies:   { id: { id, bookId, format, own: "owned" | "borrowed", lender?, borrowed?, due?, returned?, addedAt, updatedAt, deleted? } },
//   shelves:  { id: { id, name, addedAt, updatedAt, deleted? } },
//   placements: { "<shelfId>~<bookId>": { id, shelfId, bookId, updatedAt, deleted? } },
//   names:    { "mine" | "borrowed" | "toget" | "gone": { id, name, updatedAt } },
//   series:   { id: { id, name, author, total?, addedAt, updatedAt, deleted? } }
// }
// A series (One Piece, Demon Slayer) ties volumes together. Each volume is an ordinary book with
// seriesId and volume (its number), so it keeps its own readings, copies and rating. total is how
// many volumes are out so far, when you've said; otherwise the highest volume you know of.
// notSeries on a book means you said it isn't part of one, so it's never filed again by itself.
// Shelves are your own named collections; a book can be on any number of them. Each book on a
// shelf is its own record (taking it off is a tombstone), so two devices can change the same
// shelf and a sync keeps both changes.
// names holds your own names for the automatic shelves; "" (or none) means the usual name.
// Dates are "YYYY-MM-DD", or "" when not remembered; addedAt/updatedAt are full ISO times.
// A book's status is never stored: it follows from its readings, so the two can never disagree.
// returned is the day a borrowed copy went back: kept as a record, no longer one of your copies.
// rating is 1–5, or 0/absent for none. asTyped marks a book saved without a catalogue match.
(function (Fb) {
  const KINDS = ["books", "readings", "copies", "shelves", "placements", "names", "series"];
  const empty = () => Object.fromEntries(KINDS.map(k => [k, {}]));
  const normal = d => Object.fromEntries(KINDS.map(k => [k, (d && d[k]) || {}]));

  const liveBooks = data => Object.values(data.books).filter(b => !b.deleted);
  const live = (data, kind, bookId) => Object.values(data[kind]).filter(x => x.bookId === bookId && !x.deleted);

  // Readings of a book, newest first; the open one (no outcome yet) always first.
  function readingsOf(data, bookId) {
    return live(data, "readings", bookId).sort((a, b) => {
      if (!a.outcome !== !b.outcome) return a.outcome ? 1 : -1;
      return (b.end || b.start || "").localeCompare(a.end || a.start || "") || b.updatedAt.localeCompare(a.updatedAt);
    });
  }
  const openReading = (data, bookId) => readingsOf(data, bookId).find(r => !r.outcome);
  const lastEnded = (data, bookId) => readingsOf(data, bookId).find(r => r.outcome);
  const timesRead = (data, bookId) => readingsOf(data, bookId).filter(r => r.outcome === "finished").length;

  // Copies you have: owned first, then borrowed by due date. Returned ones are history, not copies.
  const copiesOf = (data, bookId) => live(data, "copies", bookId).filter(c => !c.returned)
    .sort((a, b) => (a.own === b.own ? (a.due || "").localeCompare(b.due || "") : a.own === "owned" ? -1 : 1));

  // "reading" | "read" | "abandoned" | "unread"
  function status(data, book) {
    if (openReading(data, book.id)) return "reading";
    const last = lastEnded(data, book.id);
    if (last) return last.outcome === "abandoned" ? "abandoned" : "read";
    return "unread";
  }

  function groupByStatus(data) {
    const out = { reading: [], unread: [], read: [], abandoned: [] };
    for (const b of liveBooks(data)) out[status(data, b)].push(b);
    return out;
  }

  // Where a book stands with you: "mine" (you own a copy), "borrowed" (a loan not yet returned),
  // "toget" (unread and no copy: still to buy or borrow), or "gone" (read, and none on hand).
  function holding(data, book) {
    const c = copiesOf(data, book.id)[0];
    if (c) return c.own === "borrowed" ? "borrowed" : "mine";
    return status(data, book) === "unread" ? "toget" : "gone";
  }

  // What a shared page shows: only titles, authors and dates, and ratings if asked. Never loans,
  // sources or notes. show = { now, finished, unread, ratings }; "finished" means this calendar year.
  function shareSnapshot(data, show, today) {
    const year = today.slice(0, 4), rate = b => show.ratings && b.rating ? { rating: b.rating } : {};
    const item = b => Object.assign({ title: b.title, author: b.author || "" }, rate(b));
    const out = {};
    if (show.now) out.now = readingNow(data).map(({ book, r }) => Object.assign(item(book), { since: r.start || "" }));
    if (show.finished) {
      const done = [];
      for (const b of liveBooks(data)) {
        const r = readingsOf(data, b.id).find(x => x.outcome === "finished" && (x.end || "").startsWith(year));
        if (r) done.push(Object.assign(item(b), { end: r.end }));
      }
      out.finished = done.sort((a, b) => b.end.localeCompare(a.end));
    }
    if (show.unread) out.unread = groupByStatus(data).unread.map(item).sort((a, b) => a.title.localeCompare(b.title));
    const chosen = (show.shelves || []).filter(id => data.shelves[id] && !data.shelves[id].deleted);
    if (chosen.length) out.shelves = shelvesList(data).filter(s => chosen.includes(s.id))
      .map(s => ({ name: s.name, books: booksOn(data, s.id).map(item).sort((a, b) => a.title.localeCompare(b.title)) }));
    return out;
  }

  // ---- Your own shelves ----
  const placementId = (shelfId, bookId) => `${shelfId}~${bookId}`;
  // Shelves in the order you made them.
  // Your name for an automatic shelf, or "" when you kept the usual one.
  const autoName = (data, key) => ((data.names || {})[key] || {}).name || "";
  const shelvesList = data => Object.values(data.shelves).filter(s => !s.deleted)
    .sort((a, b) => (a.addedAt || "").localeCompare(b.addedAt || "") || a.id.localeCompare(b.id));
  const isOn = (data, shelfId, bookId) => { const p = data.placements[placementId(shelfId, bookId)]; return !!p && !p.deleted; };
  const booksOn = (data, shelfId) => liveBooks(data).filter(b => isOn(data, shelfId, b.id));
  const shelvesFor = (data, bookId) => shelvesList(data).filter(s => isOn(data, s.id, bookId));
  // How many of the chosen books are on a shelf: "all", "some" or "none" (and the count).
  function onShelfState(data, shelfId, bookIds) {
    const n = bookIds.filter(id => isOn(data, shelfId, id)).length;
    return { n, state: !bookIds.length || !n ? "none" : n === bookIds.length ? "all" : "some" };
  }

  // Books being read, the most recently started first, each with its open reading.
  function readingNow(data) {
    return liveBooks(data).map(book => ({ book, r: openReading(data, book.id) })).filter(x => x.r)
      .sort((x, y) => (y.r.start || "").localeCompare(x.r.start || "") || y.r.updatedAt.localeCompare(x.r.updatedAt));
  }

  // Two copies of the data (this device, the gist) become one: the newer copy of each record wins.
  // Deletions are records too (tombstones), so a sync never brings a deleted book back.
  function merge(a, b) {
    a = normal(a); b = normal(b);
    const out = empty();
    for (const kind of KINDS) {
      for (const id of new Set([...Object.keys(a[kind]), ...Object.keys(b[kind])])) {
        const x = a[kind][id], y = b[kind][id];
        out[kind][id] = !x ? y : !y ? x : (y.updatedAt > x.updatedAt ? y : x);
      }
    }
    return out;
  }

  // ---- Series: volumes of one story, each its own book ----
  // "One Piece, Vol. 25", "Demon Slayer Volume 3", "Naruto #7" → { name, volume }. strong is true
  // when the title says "volume" in some form; a bare trailing number ("One Piece 25") is weaker.
  function parseVolume(title) {
    const t = String(title || "").trim();
    let m = t.match(/^(.*?\S)[\s,.:;–—-]*\(?\b(?:vol(?:ume)?|v|bd|band|tome|tomo|nr|no|book)\.?\s*#?\s*(\d{1,3})\)?(?:\s*[:–—-].*)?$/i)
      || t.match(/^(.*?\S)[\s,]*#\s*(\d{1,3})(?:\s*[:–—-].*)?$/);
    if (m && +m[2] > 0) return { name: m[1].replace(/[\s,.:;–—-]+$/, ""), volume: +m[2], strong: true };
    m = t.match(/^(.*?[^\d\s,.:;–—-])[\s,]+(\d{1,3})$/);
    if (m && +m[2] > 0) return { name: m[1], volume: +m[2], strong: false };
    return null;
  }
  const seriesList = data => Object.values(data.series).filter(s => !s.deleted)
    .sort((a, b) => a.name.localeCompare(b.name));
  // The series a title belongs to, by name (case and accents don't matter).
  const seriesNamed = (data, name) => seriesList(data).find(s => fold(s.name) === fold(name));
  // A series' volumes, in order.
  const volumesOf = (data, seriesId) => liveBooks(data).filter(b => b.seriesId === seriesId)
    .sort((a, b) => (a.volume || 0) - (b.volume || 0) || a.title.localeCompare(b.title));
  // Books that look like volumes of this series but aren't filed in it yet.
  const strays = (data, s) => liveBooks(data).filter(b => !b.seriesId && !b.notSeries)
    .filter(b => { const p = parseVolume(b.title); return p && fold(p.name) === fold(s.name); });

  // [1,2,3,5,7,8] → "1–3, 5, 7–8"
  function ranges(nums) {
    const n = [...new Set(nums)].sort((a, b) => a - b), out = [];
    for (let i = 0; i < n.length; i++) {
      let j = i;
      while (j + 1 < n.length && n[j + 1] === n[j] + 1) j++;
      out.push(j > i ? `${n[i]}–${n[j]}` : `${n[i]}`);
      i = j;
    }
    return out.join(", ");
  }

  // Where you are with a series: what you've read, what you have, what you still need.
  // Each list holds volume numbers. A number you have no book for yet counts as to get.
  function seriesState(data, s) {
    const vols = volumesOf(data, s.id), by = new Map();
    for (const b of vols) if (b.volume && !by.has(b.volume)) by.set(b.volume, b);
    const total = Math.max(s.total || 0, ...vols.map(b => b.volume || 0), 0);
    const out = { total, books: by, read: [], reading: [], mine: [], borrowed: [], toget: [], due: "" };
    for (let n = 1; n <= total; n++) {
      const b = by.get(n);
      if (!b) { out.toget.push(n); continue; }
      const st = status(data, b), c = copiesOf(data, b.id)[0];
      if (st === "reading") out.reading.push(n);
      if (st === "read" || timesRead(data, b.id)) out.read.push(n);
      if (c && c.own === "borrowed") { out.borrowed.push(n); if (c.due && (!out.due || c.due < out.due)) out.due = c.due; }
      else if (c) out.mine.push(n);
      else if (st === "unread") out.toget.push(n);
    }
    out.upTo = out.read.length ? Math.max(...out.read) : 0;
    out.next = out.upTo + 1;
    return out;
  }
  // A series as a whole: "reading" if a volume is open, "unread" while a volume you know of is
  // unread, else "read" (or "abandoned" when that's how the last volume you touched ended).
  function seriesStatus(data, s) {
    const sts = volumesOf(data, s.id).map(b => status(data, b));
    if (sts.includes("reading")) return "reading";
    if (sts.includes("unread")) return "unread";
    if (sts.includes("read")) return "read";
    return sts.length ? "abandoned" : "unread";
  }

  // ---- Dates ----
  const DAY = 864e5;
  const daysBetween = (fromIso, toIso) => Math.round((Date.parse(toIso.slice(0, 10)) - Date.parse(fromIso.slice(0, 10))) / DAY);
  const addDays = (iso, n) => new Date(Date.parse(iso.slice(0, 10)) + n * DAY).toISOString().slice(0, 10);

  // Borrowed copies due back within `days` (overdue ones included), soonest first.
  function dueSoon(data, today, days = 3) {
    return Object.values(data.copies)
      .filter(c => !c.deleted && !c.returned && c.own === "borrowed" && c.due && data.books[c.bookId] && !data.books[c.bookId].deleted)
      .map(c => ({ copy: c, book: data.books[c.bookId], inDays: daysBetween(today, c.due) }))
      .filter(x => x.inDays <= days)
      .sort((x, y) => x.inDays - y.inDays);
  }

  // Copies given back on `day` (today, for the undo that stays in place after tapping Returned).
  const returnedOn = (data, day, bookId) => Object.values(data.copies)
    .filter(c => !c.deleted && c.returned === day && (!bookId || c.bookId === bookId) && data.books[c.bookId] && !data.books[c.bookId].deleted);

  // Loans that are over: borrowed copies with a return date, newest first. (Returned today shows with its undo instead.)
  const pastLoans = (data, bookId, today) => live(data, "copies", bookId)
    .filter(c => c.own === "borrowed" && c.returned && c.returned !== today)
    .sort((a, b) => (b.returned > a.returned) - (b.returned < a.returned));
  // When a copy was borrowed: the date you gave, or else the day you logged it.
  const borrowedOn = c => c.borrowed || (c.addedAt || "").slice(0, 10);

  // Who you borrow from: the library first, then people you've borrowed from, most recent first.
  const LIBRARY = "the library";
  function lenders(data) {
    const seen = new Map([[LIBRARY, ""]]);
    for (const c of Object.values(data.copies)) if (!c.deleted && c.own === "borrowed" && c.lender) {
      const at = borrowedOn(c);
      if (!seen.has(c.lender) || at > seen.get(c.lender)) seen.set(c.lender, at);
    }
    return [LIBRARY, ...[...seen].filter(([n]) => n !== LIBRARY).sort((a, b) => (b[1] > a[1]) - (b[1] < a[1])).map(([n]) => n)];
  }

  // ---- Tidy up ----
  // Unread books nobody has touched for `months`: no reading, no copy, not kept or edited since.
  function forgotten(data, today, months = 6) {
    const cutoff = addDays(today, -Math.round(months * 30.4));
    return groupByStatus(data).unread
      .filter(b => !readingsOf(data, b.id).length)
      .filter(b => ((b.keptAt || b.addedAt || "").slice(0, 10)) < cutoff)
      .sort((x, y) => (x.addedAt || "").localeCompare(y.addedAt || ""));
  }
  // Books saved just as typed, still without an author.
  const missingDetails = data => liveBooks(data).filter(b => b.asTyped && !(b.author || "").trim())
    .sort((x, y) => (y.addedAt || "").localeCompare(x.addedAt || ""));

  // ---- Search: titles, authors and where books came from; case and accents don't matter ----
  const fold = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

  function search(data, query) {
    const q = fold(query);
    if (!q) return { authors: [], titles: [] };
    const books = liveBooks(data);
    const byAuthor = new Map();
    for (const b of books) {
      if (!b.author || !fold(b.author).includes(q)) continue;
      const k = fold(b.author);
      if (!byAuthor.has(k)) byAuthor.set(k, { name: b.author.trim(), books: [] });
      byAuthor.get(k).books.push(b);
    }
    const authors = [...byAuthor.values()].sort((x, y) => y.books.length - x.books.length || x.name.localeCompare(y.name));
    const inAuthor = new Set(authors.flatMap(a => a.books.map(b => b.id)));
    // Every word typed must appear somewhere in the book, so "hemsoborna strindberg" finds it too.
    const words = q.split(" ");
    const titles = books.filter(b => !inAuthor.has(b.id) && words.every(w => fold(`${b.title} ${b.author} ${b.from}`).includes(w)))
      .sort((x, y) => (fold(x.title).startsWith(q) ? 0 : 1) - (fold(y.title).startsWith(q) ? 0 : 1) || x.title.localeCompare(y.title));
    return { authors, titles };
  }

  // Is this catalogue match already in the library? Same ISBN, same catalogue key, or same title and author.
  const findSame = (data, m) => liveBooks(data).find(b =>
    (m.isbn && b.isbn === m.isbn) || (m.olKey && b.olKey === m.olKey) || (fold(b.title) === fold(m.title) && fold(b.author) === fold(m.author)));

  // ---- Activity: what happened, newest first ----
  function activity(data) {
    const out = [];
    for (const b of liveBooks(data)) {
      // Sort key: the day first, then when it was recorded, so that within a day the newest is on top.
      if (b.addedAt) out.push({ day: b.addedAt.slice(0, 10), at: b.addedAt.slice(0, 10) + "~" + b.addedAt, kind: "added", book: b });
      for (const r of readingsOf(data, b.id)) {
        const nth = readingsOf(data, b.id).filter(x => (x.start || x.end || "") <= (r.start || r.end || "")).length;
        if (r.start) out.push({ day: r.start, at: r.start + "~" + r.updatedAt, kind: "started", book: b, reading: r, nth });
        if (r.outcome && r.end) out.push({ day: r.end, at: r.end + "~~" + r.updatedAt, kind: r.outcome, book: b, reading: r, nth });
      }
      for (const c of live(data, "copies", b.id)) {
        if (c.own === "borrowed" && borrowedOn(c)) out.push({ day: borrowedOn(c), at: borrowedOn(c) + "~" + (c.addedAt || ""), kind: "borrowed", book: b, copy: c });
        if (c.returned) out.push({ day: c.returned, at: c.returned + "~~~" + c.updatedAt, kind: "returned", book: b, copy: c });
      }
    }
    return out.sort((x, y) => (y.at > x.at) - (y.at < x.at));   // plain code-point order: localeCompare ranks "~" below letters
  }

  // ---- Stats for one year ----
  function count(list) {
    const m = new Map();
    for (const x of list) if (x) m.set(x, (m.get(x) || 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }
  function stats(data, year) {
    const y = String(year);
    const ended = Object.values(data.readings)
      .filter(r => !r.deleted && r.outcome && (r.end || "").startsWith(y) && data.books[r.bookId] && !data.books[r.bookId].deleted);
    const finished = ended.filter(r => r.outcome === "finished").sort((a, b) => b.end.localeCompare(a.end));
    const again = finished.filter(r => readingsOf(data, r.bookId).some(o => o.id !== r.id && o.outcome === "finished" && (o.end || "") < r.end)).length;
    const months = Array(12).fill(0);
    for (const r of finished) months[+r.end.slice(5, 7) - 1]++;
    const rated = [...new Set(finished.map(r => r.bookId))].map(id => data.books[id].rating).filter(n => n > 0);
    const years = [...new Set(Object.values(data.readings).filter(r => !r.deleted && r.outcome === "finished" && r.end).map(r => r.end.slice(0, 4)))].sort();
    return {
      year: y, read: finished.length, again, months,
      rating: rated.length ? Math.round(rated.reduce((s, n) => s + n, 0) / rated.length * 10) / 10 : 0,
      media: count(finished.map(r => r.medium)),
      sources: count([...new Set(finished.map(r => r.bookId))].map(id => (data.books[id].from || "").trim())),
      abandoned: ended.filter(r => r.outcome === "abandoned").length,
      finished: finished.map(r => ({ reading: r, book: data.books[r.bookId] })),
      years
    };
  }

  // ---- Where books came from, in the reader's own words ----
  const SEEDS = ["In a shop", "At the library", "A friend recommended it", "Second-hand"];

  // Past answers, most used first; a use today counts about twice a use a year ago.
  function sources(data, today) {
    const score = new Map(), label = new Map();
    const now = Date.parse(today);
    for (const b of liveBooks(data)) {
      if (!b.from || !b.from.trim()) continue;
      const k = fold(b.from);
      const ageDays = Math.max(0, (now - Date.parse((b.addedAt || today).slice(0, 10))) / DAY) || 0;
      score.set(k, (score.get(k) || 0) + 1 + 1 / (1 + ageDays / 30));
      if (!label.has(k) || (b.addedAt || "") > label.get(k).at) label.set(k, { text: b.from.trim(), at: b.addedAt || "" });
    }
    return [...score.keys()].sort((x, y) => score.get(y) - score.get(x) || x.localeCompare(y)).map(k => label.get(k).text);
  }

  // At most four taps: the reader's own answers first, seeds fill the gaps until crowded out.
  // With text typed, every past answer and seed that contains it.
  function sourceChoices(data, typed, today, max = 4) {
    const own = sources(data, today);
    const all = [...own, ...SEEDS.filter(s => !own.some(o => fold(o) === fold(s)))];
    const q = fold(typed || "");
    return (q ? all.filter(s => fold(s).includes(q)) : all).slice(0, max);
  }

  // A typed answer that matches an old one (ignoring case and spacing) reuses the old wording.
  function canonicalSource(data, text, today) {
    const k = fold(text || "");
    if (!k) return "";
    return [...sources(data, today), ...SEEDS].find(s => fold(s) === k) || text.trim();
  }

  Fb.model = {
    KINDS, empty, normal, liveBooks, placementId, autoName, shelvesList, isOn, booksOn, shelvesFor, onShelfState, readingsOf, openReading, lastEnded, timesRead, copiesOf, status, holding, shareSnapshot, groupByStatus, readingNow,
    merge, daysBetween, addDays, dueSoon, returnedOn, pastLoans, borrowedOn, LIBRARY, lenders, forgotten, missingDetails, fold, search, findSame, activity, stats,
    SEEDS, sources, sourceChoices, canonicalSource,
    parseVolume, seriesList, seriesNamed, volumesOf, strays, ranges, seriesState, seriesStatus
  };
})(globalThis.Fb = globalThis.Fb || {});
