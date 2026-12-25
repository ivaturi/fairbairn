// Tests for the pure logic: js/model.js, js/store.js, js/words.js, js/calendar.js. Run: node tools/test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
for (const f of ["model", "format", "merge", "repo", "saving", "store", "words", "calendar", "isbn", "catalogue"]) new Function(readFileSync(new URL(`../js/${f}.js`, import.meta.url), "utf8"))();
const { model: M, store: Store, words: W, calendar: C, isbn: I } = globalThis.Fb;
const S = Object.assign({}, M, Store);
let n = 0;
const t = (name, fn) => { fn(); n++; console.log("ok", name); };

const book = (id, extra = {}) => ({ id, title: id, author: "", from: "", addedAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", ...extra });
const copy = (id, bookId, extra = {}) => ({ id, bookId, format: "", own: "owned", due: "", addedAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", ...extra });
const data = (books, readings = {}, copies = {}) => ({ books, readings, copies });
const reading = (id, bookId, extra = {}) => ({ id, bookId, start: "", end: "", medium: "", outcome: null, updatedAt: "2026-01-01T00:00:00Z", ...extra });

t("no readings: unread (old want/noted books too)", () => {
  const d = data({ a: book("a"), b: book("b", { wish: "noted" }) });
  assert.equal(S.status(d, d.books.a), "unread");
  assert.equal(S.status(d, d.books.b), "unread");
});
t("an open reading means reading, even after earlier finishes", () => {
  const d = { books: { a: book("a") }, readings: {
    r1: reading("r1", "a", { end: "2023-04-01", outcome: "finished" }),
    r2: reading("r2", "a", { start: "2026-12-01" }) } };
  assert.equal(S.status(d, d.books.a), "reading");
  assert.equal(S.readingsOf(d, "a")[0].id, "r2");
});
t("the latest ended reading decides read or abandoned", () => {
  const d = { books: { a: book("a") }, readings: {
    r1: reading("r1", "a", { end: "2019-07-01", outcome: "finished" }),
    r2: reading("r2", "a", { end: "2024-02-01", outcome: "abandoned" }) } };
  assert.equal(S.status(d, d.books.a), "abandoned");
  d.readings.r3 = reading("r3", "a", { end: "2025-05-01", outcome: "finished" });
  assert.equal(S.status(d, d.books.a), "read");
  assert.equal(S.timesRead(d, "a"), 2);
});
t("deleted readings don't count", () => {
  const d = { books: { a: book("a") }, readings: { r1: reading("r1", "a", { deleted: true }) } };
  assert.equal(S.status(d, d.books.a), "unread");
});
t("merge keeps the newer copy of each record, tombstones included", () => {
  const a = { books: { x: book("x", { title: "old", updatedAt: "2026-01-01T00:00:00Z" }), y: book("y") }, readings: {} };
  const b = { books: { x: book("x", { title: "new", updatedAt: "2026-02-01T00:00:00Z" }), y: book("y", { deleted: true, updatedAt: "2026-03-01T00:00:00Z" }), z: book("z") }, readings: {} };
  const m = S.merge(a, b);
  assert.equal(m.books.x.title, "new");
  assert.equal(m.books.y.deleted, true);
  assert.ok(m.books.z);
  assert.deepEqual(S.merge(b, a), m);
});
t("sources: seeds first, then the reader's own words take over", () => {
  const d = { books: {}, readings: {} };
  assert.deepEqual(S.sourceChoices(d, "", "2026-12-17"), S.SEEDS);
  d.books.a = book("a", { from: "Anna recommended it", addedAt: "2026-12-10T00:00:00Z" });
  d.books.b = book("b", { from: "anna recommended it ", addedAt: "2026-12-11T00:00:00Z" });
  d.books.c = book("c", { from: "Akademibokhandeln", addedAt: "2026-12-12T00:00:00Z" });
  d.books.e = book("e", { from: "at the library", addedAt: "2026-12-12T00:00:00Z" });
  const c = S.sourceChoices(d, "", "2026-12-17");
  assert.equal(c.length, 4);
  assert.equal(c[0].toLowerCase(), "anna recommended it");        // used twice, folded as one
  assert.ok(!c.some(x => x === "At the library"));                 // the seed gives way to the reader's own wording
  assert.deepEqual(S.sourceChoices(d, "ak", "2026-12-17"), ["Akademibokhandeln"]);
  assert.equal(S.canonicalSource(d, "AKADEMIBOKHANDELN"), "Akademibokhandeln");
});
t("more than four own answers: only four show, the rest are found by typing", () => {
  const d = { books: {}, readings: {} };
  ["One", "Two", "Three", "Four", "Five", "Six"].forEach((s, i) => d.books[s] = book(s, { from: s, addedAt: `2026-12-0${i + 1}T00:00:00Z` }));
  assert.equal(S.sourceChoices(d, "", "2026-12-17").length, 4);
  assert.deepEqual(S.sourceChoices(d, "fiv", "2026-12-17"), ["Five"]);
});
t("store writes round-trip through localStorage", () => {
  const b = S.addBook({ title: "Stoner", author: "John Williams", from: "A friend recommended it" });
  const r = S.addReading({ bookId: b.id, start: "2026-12-01", medium: "iPad" });
  assert.equal(S.status(S.load(), S.load().books[b.id]), "reading");
  S.updateReading(r.id, { end: "2026-12-17", outcome: "finished" });
  assert.equal(S.status(S.load(), S.load().books[b.id]), "read");
  const c = S.addCopy({ bookId: b.id, own: "borrowed", due: "2027-01-08" });
  const gone = S.deleteBook(b.id);
  assert.equal(S.load().books[b.id].deleted, true);
  assert.equal(S.load().readings[r.id].deleted, true);
  assert.equal(S.load().copies[c.id].deleted, true);
  S.undelete(gone);
  assert.ok(!S.load().books[b.id].deleted && !S.load().copies[c.id].deleted && !S.load().readings[r.id].deleted);
});
t("readings are said as you'd say them", () => {
  assert.equal(W.reading({ start: "2023-03-02", end: "2023-04-10", medium: "paper", outcome: "finished" }), "March to April 2023, on paper");
  assert.equal(W.reading({ start: "2022-12-20", end: "2023-01-05", medium: "iPad", outcome: "abandoned" }), "December 2022 to January 2023, on the iPad, abandoned");
  assert.equal(W.reading({ start: "", end: "2019-07-20", medium: "", outcome: "finished" }), "July 2019");
  assert.equal(W.reading({ start: "2026-12-01", end: "", medium: "audiobook", outcome: null }), "Since 1 December 2026, as an audiobook");
});
t("merge covers copies, and older data without copies", () => {
  const a = { books: { x: book("x") }, readings: {} };
  const b = data({ x: book("x") }, {}, { c: copy("c", "x", { own: "borrowed", due: "2027-01-08" }) });
  const m = S.merge(a, b);
  assert.equal(m.copies.c.due, "2027-01-08");
  assert.deepEqual(S.merge(b, a), m);
});
t("copies: owned first, then borrowed by due date; deleted ones gone", () => {
  const d = data({ x: book("x") }, {}, {
    b2: copy("b2", "x", { own: "borrowed", due: "2027-02-01" }), b1: copy("b1", "x", { own: "borrowed", due: "2027-01-08" }),
    o: copy("o", "x"), gone: copy("gone", "x", { deleted: true }) });
  assert.deepEqual(S.copiesOf(d, "x").map(c => c.id), ["o", "b1", "b2"]);
});
t("due soon: within 3 days or overdue, soonest first", () => {
  const d = data({ x: book("x"), y: book("y"), z: book("z") }, {}, {
    a: copy("a", "x", { own: "borrowed", due: "2026-12-21" }), b: copy("b", "y", { own: "borrowed", due: "2026-12-16" }),
    c: copy("c", "z", { own: "borrowed", due: "2026-12-30" }), d: copy("d", "z", { due: "2026-12-18" }) });
  assert.deepEqual(S.dueSoon(d, "2026-12-18").map(x => [x.book.id, x.inDays]), [["y", -2], ["x", 3]]);
});
t("tidy: unread and untouched for 6 months; keeping resets the clock", () => {
  const d = data({ old: book("old", { addedAt: "2026-03-01T00:00:00Z" }), kept: book("kept", { addedAt: "2026-01-01T00:00:00Z", keptAt: "2026-11-01T00:00:00Z" }),
    fresh: book("fresh", { addedAt: "2026-11-01T00:00:00Z" }), read: book("read", { addedAt: "2025-01-01T00:00:00Z" }),
    typed: book("typed", { asTyped: true, addedAt: "2026-12-01T00:00:00Z" }) },
    { r: reading("r", "read", { end: "2025-02-01", outcome: "finished" }) });
  assert.deepEqual(S.forgotten(d, "2026-12-18").map(b => b.id), ["old"]);
  assert.deepEqual(S.missingDetails(d).map(b => b.id), ["typed"]);
});
t("search: one box for titles, authors and sources; case and accents don't matter", () => {
  const d = data({ a: book("a", { title: "Klara and the Sun", author: "Kazuo Ishiguro" }), b: book("b", { title: "Never Let Me Go", author: "Kazuo Ishiguro" }),
    c: book("c", { title: "The Vanishing Half", author: "Brit Bennett" }), e: book("e", { title: "Doktor Glas", author: "Hjalmar Söderberg", from: "Anna recommended it" }) });
  const r = S.search(d, "ishi");
  assert.equal(r.authors[0].name, "Kazuo Ishiguro");
  assert.equal(r.authors[0].books.length, 2);
  assert.deepEqual(r.titles.map(b => b.id), ["c"]);
  assert.equal(S.search(d, "soderberg").authors[0].name, "Hjalmar Söderberg");
  assert.deepEqual(S.search(d, "anna").titles.map(b => b.id), ["e"]);
  assert.deepEqual(S.search(d, "glas söderberg").titles.map(b => b.id), ["e"]);
  assert.ok(S.findSame(d, { title: "klara and the sun", author: "Kazuo Ishiguro" }));
  assert.ok(!S.findSame(d, { title: "Klara and the Sun", author: "Someone Else" }));
});
t("stats: count, again, months, rating, media, sources, the year's list", () => {
  const d = data({ a: book("a", { rating: 4, from: "At the library" }), b: book("b", { rating: 5, from: "At the library" }), c: book("c") }, {
    a1: reading("a1", "a", { end: "2019-07-01", outcome: "finished", medium: "paper" }),
    a2: reading("a2", "a", { end: "2026-03-10", outcome: "finished", medium: "paper" }),
    b1: reading("b1", "b", { end: "2026-10-12", outcome: "finished", medium: "iPad" }),
    c1: reading("c1", "c", { end: "2026-05-01", outcome: "abandoned" }) });
  const s = S.stats(d, 2026);
  assert.equal(s.read, 2);
  assert.equal(s.again, 1);
  assert.equal(s.months[2], 1);
  assert.equal(s.months[9], 1);
  assert.equal(s.rating, 4.5);
  assert.deepEqual(s.sources, [["At the library", 2]]);
  assert.equal(s.abandoned, 1);
  assert.deepEqual(s.finished.map(x => x.book.id), ["b", "a"]);
  assert.deepEqual(s.years, ["2019", "2026"]);
});
t("activity: newest first, with added, started, finished and borrowed", () => {
  const d = data({ a: book("a", { addedAt: "2026-11-28T10:00:00Z" }) },
    { r: reading("r", "a", { start: "2026-12-01", end: "2026-12-10", outcome: "finished" }) },
    { c: copy("c", "a", { own: "borrowed", due: "2027-01-08", addedAt: "2026-11-28T11:00:00Z" }) });
  assert.deepEqual(S.activity(d).map(x => x.kind), ["finished", "started", "borrowed", "added"]);
});
t("a due date becomes a calendar event with a reminder 3 days before", () => {
  const ics = C.dueEvent({ id: "x", title: "Stoner, a novel" }, "2027-01-08", "2026-12-18T05:00:00Z");
  assert.match(ics, /DTSTART;VALUE=DATE:20270108/);
  assert.match(ics, /DTEND;VALUE=DATE:20270109/);
  assert.match(ics, /TRIGGER:-P3D/);
  assert.match(ics, /SUMMARY:Return Stoner\\, a novel/);
});
t("words: copies, readings and nth times", () => {
  assert.equal(W.copyMeta({ own: "owned" }), "Owned");
  assert.equal(W.readingMeta({ medium: "iPad", outcome: null }, 3), "On the iPad · third time");
  assert.equal(W.readingMeta({ medium: "paper", outcome: "finished" }, 1), "On paper · finished");
  assert.equal(W.addedWhen("2025-04-01", "2026-12-18"), "last year");
  assert.equal(W.list(["a", "b", "c"]), "a, b and c");
});
t("returning a borrowed copy keeps a record, and drops it from copies and due dates", () => {
  const d = data({ x: book("x") }, {}, { c: copy("c", "x", { own: "borrowed", due: "2026-12-20", returned: "2026-12-18", updatedAt: "2026-12-18T05:00:00Z" }) });
  assert.equal(S.copiesOf(d, "x").length, 0);
  assert.equal(S.dueSoon(d, "2026-12-18").length, 0);
  assert.deepEqual(S.returnedOn(d, "2026-12-18").map(c => c.id), ["c"]);
  assert.equal(S.returnedOn(d, "2026-12-19").length, 0);
  assert.equal(S.activity(d)[0].kind, "returned");
  const b = S.addBook({ title: "Borrowed" });
  const c = S.addCopy({ bookId: b.id, own: "borrowed", due: "2026-12-20" });
  S.returnCopy(c.id, "2026-12-18");
  assert.equal(S.copiesOf(S.load(), b.id).length, 0);
  S.unreturnCopy(c.id);
  assert.equal(S.copiesOf(S.load(), b.id).length, 1);
});
t("a past loan: its own dates in Activity, newest first within a day, and listed on the book", () => {
  const d = data({ m: book("m", { addedAt: "2026-12-18T07:00:00Z" }), o: book("o", { addedAt: "2026-12-18T09:00:00Z" }) },
    { r: { id: "r", bookId: "m", start: "2026-10-16", end: "2026-11-30", outcome: "finished", updatedAt: "2026-12-18T07:01:00Z" } },
    { c: copy("c", "m", { own: "borrowed", borrowed: "2026-10-16", due: "2026-12-04", returned: "2026-12-02", addedAt: "2026-12-18T07:02:00Z" }) });
  const a = S.activity(d).map(e => `${e.day} ${e.kind} ${e.book.id}`);
  assert.deepEqual(a.slice(0, 4), ["2026-12-18 added o", "2026-12-18 added m", "2026-12-02 returned m", "2026-11-30 finished m"]);
  assert.deepEqual(a.slice(4).sort(), ["2026-10-16 borrowed m", "2026-10-16 started m"]);
  assert.deepEqual(S.pastLoans(d, "m", "2026-12-19").map(c => c.id), ["c"]);
  assert.equal(S.pastLoans(d, "m", "2026-12-02").length, 0);          // returned today: shown with its undo instead
  assert.equal(S.borrowedOn({ addedAt: "2026-12-18T07:02:00Z" }), "2026-12-18");
});
t("same-day events: one without a time doesn't sink below ones with a time", () => {
  const d = data({ x: book("x", { addedAt: "2026-12-18T07:00:00Z" }) }, {}, { c: copy("c", "x", { own: "borrowed", returned: "2026-12-18", addedAt: "2026-12-18T07:00:00Z", updatedAt: "2026-12-18T08:00:00Z" }) });
  assert.equal(S.activity(d)[0].kind, "returned");
});
t("holding: yours, borrowed, to get, or gone", () => {
  const d = data({ o: book("o"), b: book("b"), u: book("u"), r: book("r"), x: book("x") },
    { rr: { id: "rr", bookId: "r", start: "2026-01-01", end: "2026-01-09", outcome: "finished" } },
    { co: copy("co", "o", { own: "owned" }), cb: copy("cb", "b", { own: "borrowed" }), cx: copy("cx", "x", { own: "borrowed", returned: "2026-02-01" }) });
  const h = id => M.holding(d, d.books[id]);
  assert.deepEqual(["o", "b", "u", "r", "x"].map(h), ["mine", "borrowed", "toget", "gone", "toget"]);
});

t("shareSnapshot: only titles, authors and dates; finished means this year", () => {
  const d = data({ n: book("n", { author: "A", rating: 4 }), f: book("f", { rating: 5 }), o: book("o"), u: book("u") },
    { rn: reading("rn", "n", { start: "2026-12-01" }), rf: reading("rf", "f", { start: "2026-02-01", end: "2026-03-01", outcome: "finished" }),
      ro: reading("ro", "o", { start: "2025-02-01", end: "2025-03-01", outcome: "finished" }) },
    { c: copy("c", "n", { own: "borrowed", lender: "Anna" }) });
  const s = M.shareSnapshot(d, { now: true, finished: true, unread: false, ratings: false }, "2026-12-19");
  assert.deepEqual(s, { now: [{ title: "n", author: "A", since: "2026-12-01" }], finished: [{ title: "f", author: "", end: "2026-03-01" }] });
  assert.ok(!JSON.stringify(s).includes("Anna"));
  const r = M.shareSnapshot(d, { now: false, finished: false, unread: true, ratings: true }, "2026-12-19");
  assert.deepEqual(r, { unread: [{ title: "u", author: "" }] });
  assert.equal(M.shareSnapshot(d, { now: true, ratings: true }, "2026-12-19").now[0].rating, 4);
});

t("lenders: the library first, then people by most recent loan; words say who", () => {
  const d = data({ x: book("x") }, {}, {
    a: copy("a", "x", { own: "borrowed", lender: "Anna", borrowed: "2026-10-01" }),
    b: copy("b", "x", { own: "borrowed", lender: "Erik", borrowed: "2026-11-01" }),
    c: copy("c", "x", { own: "borrowed", lender: "the library", borrowed: "2026-12-01" }) });
  assert.deepEqual(S.lenders(d), ["the library", "Erik", "Anna"]);
  assert.equal(W.copyMeta({ own: "borrowed", lender: "Anna", due: "" }), "Borrowed from Anna");
  assert.equal(W.loanFrom({ own: "borrowed", lender: "Anna", due: "2020-01-08" }), "From Anna · due back 8 January 2020");
  assert.equal(W.loanFrom({ own: "borrowed", lender: "the library", due: "" }), "From the library");
  assert.equal(W.loanFrom({ own: "borrowed", due: "2020-01-08" }), "Due back 8 January 2020");
  assert.equal(W.loanFrom({ own: "borrowed" }), "");
  assert.equal(W.loan({ lender: "Anna", borrowed: "2026-10-16", returned: "2026-12-02" }), "From Anna · 16 October to 2 December");
});
t("isbn: barcodes, typed numbers, ISBN-10 to 13, bad check digits", () => {
  assert.equal(I.isBookBarcode("9780141182636"), true);
  assert.equal(I.isBookBarcode("9780141182637"), false);       // wrong check digit
  assert.equal(I.isBookBarcode("5012345678900"), false);       // a barcode, but not a book's
  assert.equal(I.normal("978-0-14-118263-6"), "9780141182636");
  assert.equal(I.normal("0-14-118263-6"), "9780141182636");    // ISBN-10
  assert.equal(I.normal("080442957X"), "9780804429573");       // ISBN-10 ending in X
  assert.equal(I.normal("978014118263"), "");                   // not finished typing
});
t("a scanned ISBN finds the book you already have", () => {
  const d = data({ a: book("Stoner", { author: "John Williams", isbn: "9780141182636" }) });
  assert.equal(S.findSame(d, { isbn: "9780141182636", title: "\u0000", author: "\u0000" }).id, "Stoner");
  assert.equal(S.findSame(d, { isbn: "9780804429573", title: "\u0000", author: "\u0000" }), undefined);
});
// Async: a scanned ISBN takes the edition's title, not the work's (which may be the original language).
{
  new Function(readFileSync(new URL("../js/catalogue.js", import.meta.url), "utf8"))();
  const pages = {
    "https://openlibrary.org/isbn/9780307389831.json": { title: "What I Talk About When I Talk About Running", authors: [{ key: "/authors/OL1A" }], works: [{ key: "/works/OL9W" }] },
    "https://openlibrary.org/authors/OL1A.json": { name: "村上春樹", personal_name: "Murakami, Haruki", alternate_names: ["HARUKI MURAKAMI", "Haruki Murakami"] },
    "https://openlibrary.org/authors/OL2A.json": { name: "Karin Boye" },
  };
  const real = globalThis.fetch;
  globalThis.fetch = async url => {
    if (url.startsWith("https://openlibrary.org/search.json")) return { ok: true, json: async () => ({ docs: [{ key: "/works/OL9W", title: "走ることについて語るときに僕の語ること", author_name: ["村上春樹"], author_key: ["OL1A"], first_publish_year: 2007 }] }) };
    return pages[url] ? { ok: true, json: async () => pages[url] } : { ok: false };
  };
  try {
    const b = await globalThis.Fb.catalogue.byIsbn("9780307389831");
    assert.equal(b.title, "What I Talk About When I Talk About Running");
    assert.equal(b.author, "Haruki Murakami");
    assert.equal(b.year, 2007);
    assert.equal(b.olKey, "/works/OL9W");
    pages["https://openlibrary.org/isbn/9780307389831.json"] = { title: "What I talk about", works: [] };   // edition without authors: the work's author record fills in
    assert.equal((await globalThis.Fb.catalogue.byIsbn("9780307389831")).author, "Haruki Murakami");
    pages["https://openlibrary.org/isbn/9780307389831.json"] = { title: "走ることについて", authors: [{ key: "/authors/OL1A" }] };   // a Japanese edition keeps the Japanese name
    assert.equal((await globalThis.Fb.catalogue.byIsbn("9780307389831")).author, "村上春樹");
    pages["https://openlibrary.org/isbn/9780307389831.json"] = { title: "Kallocain", authors: [{ key: "/authors/OL2A" }] };
    assert.equal((await globalThis.Fb.catalogue.byIsbn("9780307389831")).author, "Karin Boye");
    pages["https://openlibrary.org/isbn/9780307389831.json"] = { title: "What I Talk About When I Talk About Runn", authors: [{ key: "/authors/OL1A" }] };   // a record cut short
    pages["https://www.googleapis.com/books/v1/volumes?q=isbn:9780307389831&maxResults=1"] = { items: [{ volumeInfo: { title: "What I Talk About When I Talk About Running" } }] };
    assert.equal((await globalThis.Fb.catalogue.byIsbn("9780307389831")).title, "What I Talk About When I Talk About Running");
    delete pages["https://www.googleapis.com/books/v1/volumes?q=isbn:9780307389831&maxResults=1"];   // no Google Books: another edition mends it
    pages["https://openlibrary.org/isbn/9780307389831.json"].works = [{ key: "/works/OL9W" }];
    pages["https://openlibrary.org/works/OL9W/editions.json?limit=50"] = { entries: [{ title: "What I Talk About When I Talk About Running: A Memoir" }, { title: "What I Talk About When I Talk About Running" }] };
    assert.equal((await globalThis.Fb.catalogue.byIsbn("9780307389831")).title, "What I Talk About When I Talk About Running");
    pages["https://openlibrary.org/isbn/9780307389831.json"] = { title: "Stoner", authors: [{ key: "/authors/OL2A" }], works: [{ key: "/works/OL9W" }] };
    pages["https://openlibrary.org/works/OL9W/editions.json?limit=50"] = { entries: [{ title: "Stoner: A Novel" }] };   // a whole word: left alone
    assert.equal((await globalThis.Fb.catalogue.byIsbn("9780307389831")).title, "Stoner");
  } finally { globalThis.fetch = real; }
  n++; console.log("ok scan lookup prefers the edition's title over the work's");
}

// Your own shelves
t("shelves: a book can be on several, taking it off is a tombstone, and counts follow", () => {
  const d = Object.assign(M.empty(), { books: { a: book("a"), b: book("b"), c: book("c", { deleted: true }) } });
  d.shelves = { s1: { id: "s1", name: "Next up", addedAt: "2026-12-01T00:00:00Z" }, s2: { id: "s2", name: "Swedish", addedAt: "2026-12-02T00:00:00Z" },
    s3: { id: "s3", name: "Gone", addedAt: "2026-12-03T00:00:00Z", deleted: true } };
  const on = (s, b, extra = {}) => { d.placements[M.placementId(s, b)] = { id: M.placementId(s, b), shelfId: s, bookId: b, updatedAt: "2026-12-05T00:00:00Z", ...extra }; };
  on("s1", "a"); on("s2", "a"); on("s2", "b", { deleted: true }); on("s1", "c");
  assert.deepEqual(M.shelvesList(d).map(s => s.name), ["Next up", "Swedish"]);
  assert.deepEqual(M.shelvesFor(d, "a").map(s => s.id), ["s1", "s2"]);
  assert.deepEqual(M.booksOn(d, "s1").map(b => b.id), ["a"]);         // a deleted book doesn't count
  assert.deepEqual(M.onShelfState(d, "s1", ["a", "b"]), { n: 1, state: "some" });
  assert.deepEqual(M.onShelfState(d, "s1", ["a"]), { n: 1, state: "all" });
  assert.deepEqual(M.onShelfState(d, "s2", ["b"]), { n: 0, state: "none" });
});
t("shelves: two devices changing the same shelf both keep their change", () => {
  const p = (s, b, at, deleted = false) => ({ [M.placementId(s, b)]: { id: M.placementId(s, b), shelfId: s, bookId: b, updatedAt: at, deleted } });
  const phone = { books: {}, shelves: { s1: { id: "s1", name: "Next up", updatedAt: "2026-12-01T00:00:00Z" } }, placements: { ...p("s1", "a", "2026-12-02T00:00:00Z"), ...p("s1", "b", "2026-12-04T00:00:00Z", true) } };
  const ipad = { books: {}, shelves: { s1: { id: "s1", name: "Next up", updatedAt: "2026-12-01T00:00:00Z" } }, placements: { ...p("s1", "b", "2026-12-03T00:00:00Z"), ...p("s1", "c", "2026-12-03T00:00:00Z") } };
  const m = M.merge(phone, ipad);
  assert.equal(m.placements[M.placementId("s1", "a")].deleted, false);
  assert.equal(m.placements[M.placementId("s1", "b")].deleted, true);   // taken off later on the phone
  assert.ok(m.placements[M.placementId("s1", "c")]);
  assert.deepEqual(M.normal({ books: {} }).placements, {});              // older data has no shelves yet
});
t("store: shelve puts many books on a shelf in one go, and takes them off", () => {
  const a = S.addBook({ title: "Kallocain" }), b = S.addBook({ title: "Doktor Glas" });
  const sh = S.addShelf("Swedish classics");
  S.shelve(sh.id, [a.id, b.id], true);
  assert.equal(M.booksOn(S.load(), sh.id).length, 2);
  S.shelve(sh.id, [a.id], false);
  assert.deepEqual(M.booksOn(S.load(), sh.id).map(x => x.id), [b.id]);
  S.renameShelf(sh.id, "Svenska klassiker");
  assert.equal(S.load().shelves[sh.id].name, "Svenska klassiker");
  S.deleteShelf(sh.id);
  assert.equal(M.shelvesList(S.load()).length, 0);
  assert.ok(S.load().books[b.id], "the books stay");
});
t("store: an automatic shelf can take your own name, and go back to the usual one", () => {
  assert.equal(M.autoName(S.load(), "mine"), "");
  S.nameAuto("mine", "At home");
  assert.equal(M.autoName(S.load(), "mine"), "At home");
  S.nameAuto("mine", "");
  assert.equal(M.autoName(S.load(), "mine"), "");
  assert.equal(M.autoName({ books: {} }, "mine"), "");                 // older data has no names yet
});
t("sharing: a chosen shelf shows its titles; others and deleted shelves don't", () => {
  const d = Object.assign(M.empty(), { books: { a: book("a", { title: "Kallocain", author: "Karin Boye", from: "Anna" }) } });
  d.shelves = { s1: { id: "s1", name: "Swedish", addedAt: "1" }, s2: { id: "s2", name: "Private", addedAt: "2" } };
  d.placements = { [M.placementId("s1", "a")]: { id: M.placementId("s1", "a"), shelfId: "s1", bookId: "a" }, [M.placementId("s2", "a")]: { id: M.placementId("s2", "a"), shelfId: "s2", bookId: "a" } };
  const snap = M.shareSnapshot(d, { shelves: ["s1", "gone"] }, "2026-12-20");
  assert.deepEqual(snap.shelves, [{ name: "Swedish", books: [{ title: "Kallocain", author: "Karin Boye" }] }]);
  assert.equal(M.shareSnapshot(d, {}, "2026-12-20").shelves, undefined);
});

// Async: sync against a stand-in GitHub. A change made while a sync is in flight must survive.
{
  const gist = { content: null };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const reply = body => ({ ok: true, status: 200, json: async () => body });
  globalThis.fetch = async (url, opts = {}) => {
    const m = opts.method || "GET";
    await wait(m === "GET" ? 20 : 5);
    if (m === "GET" && url.endsWith("/gists?per_page=100&page=1")) return reply(gist.content ? [{ id: "g1", files: { "fairbairn.json": {} } }] : []);
    if (m === "POST") { gist.content = JSON.parse(opts.body).files["fairbairn.json"].content; return reply({ id: "g1" }); }
    if (m === "GET") return reply({ files: { "fairbairn.json": { content: gist.content } } });
    if (m === "PATCH") { gist.content = JSON.parse(opts.body).files["fairbairn.json"].content; return reply({}); }
  };
  localStorage.setItem("fairbairn.gist.token", "github_pat_x");   // a device that hasn't been moved to the repository yet
  await Store.sync();
  const first = S.addBook({ title: "During sync 1" });        // starts a sync
  await wait(10);
  const second = S.addBook({ title: "During sync 2" });       // lands while that sync is reading the gist
  await Store.sync();
  await wait(150);
  const remote = JSON.parse(gist.content);
  assert.ok(S.load().books[first.id] && S.load().books[second.id], "both kept on the device");
  assert.ok(remote.books[first.id] && remote.books[second.id], "both reached the gist");
  assert.ok(Store.lastSync(), "last sync time recorded");
  n++; console.log("ok a change made while syncing is kept, on the device and in the gist");
}
// ---- Series ----
t("a volume is read from its title", () => {
  assert.deepEqual(S.parseVolume("One Piece, Vol. 25"), { name: "One Piece", volume: 25, strong: true });
  assert.deepEqual(S.parseVolume("Demon Slayer: Kimetsu no Yaiba, Vol. 1"), { name: "Demon Slayer: Kimetsu no Yaiba", volume: 1, strong: true });
  assert.equal(S.parseVolume("Naruto Volume 7").volume, 7);
  assert.equal(S.parseVolume("One Piece 25").name, "One Piece");
  assert.equal(S.parseVolume("One Piece 25").strong, false);
  assert.equal(S.parseVolume("1984"), null);
  assert.equal(S.parseVolume("Stoner"), null);
  assert.equal(S.parseVolume("Catch-22"), null);
});
t("ranges of volume numbers", () => {
  assert.equal(S.ranges([3, 1, 2, 5, 7, 8]), "1–3, 5, 7–8");
  assert.equal(S.ranges([]), "");
});
t("a series: read up to, what you have, what you still need", () => {
  const d = Object.assign(S.empty(), {
    series: { s: { id: "s", name: "One Piece", total: 6, updatedAt: "x" } },
    books: { v1: book("v1", { seriesId: "s", volume: 1 }), v2: book("v2", { seriesId: "s", volume: 2 }), v3: book("v3", { seriesId: "s", volume: 3 }), x: book("x") },
    readings: { r1: reading("r1", "v1", { end: "2026-01-01", outcome: "finished" }), r2: reading("r2", "v2", { end: "2026-01-02", outcome: "finished" }), r3: reading("r3", "v3", { start: "2026-01-03" }) },
    copies: { c1: copy("c1", "v1"), c3: copy("c3", "v3", { own: "borrowed", due: "2026-02-01" }) }
  });
  const st = S.seriesState(d, d.series.s);
  assert.deepEqual([st.read, st.reading, st.mine, st.borrowed, st.toget], [[1, 2], [3], [1], [3], [4, 5, 6]]);
  assert.equal(st.upTo, 2);
  assert.equal(st.due, "2026-02-01");
  assert.equal(S.seriesStatus(d, d.series.s), "reading");
  assert.deepEqual(S.volumesOf(d, "s").map(b => b.id), ["v1", "v2", "v3"]);
});
t("a scanned volume files itself in a series you keep; Make it one gathers the rest", () => {
  globalThis.localStorage.removeItem("fairbairn.data.v1");
  const a = Store.addBook({ title: "One Piece, Vol. 1", author: "Eiichiro Oda", from: "" });
  const b = Store.addBook({ title: "One Piece 2", author: "Eiichiro Oda", from: "" });
  assert.equal(Store.autoFile(a.id), null, "no series yet");
  const s = Store.makeSeries(a.id);
  let d = Store.load();
  assert.equal(d.books[a.id].seriesId, s.id);
  assert.equal(d.books[b.id].volume, 2, "the other volume came along");
  const c = Store.addBook({ title: "One Piece, Vol. 3", author: "Eiichiro Oda", from: "" });
  assert.equal(Store.autoFile(c.id).id, s.id);
  Store.leaveSeries(c.id);
  d = Store.load();
  assert.equal(d.books[c.id].seriesId, "");
  assert.equal(Store.autoFile(c.id), null, "not filed again once you said no");
  Store.fileIn(c.id, s.id, 30);
  assert.deepEqual([Store.load().books[c.id].seriesId, Store.load().books[c.id].volume, Store.load().books[c.id].notSeries], [s.id, 30, false], "chosen by hand");
  Store.deleteSeries(s.id);
  assert.equal(Store.load().books[a.id].seriesId, "");
});

t("Libris records: main title, names the right way round, the year", () => {
  const L = globalThis.Fb.catalogue.fromLibris;
  const a = L({ title: "Pengar på autopilot : steg för steg : så får du börsen att jobba för dig", creator: "Farhad, Andra, 1993-", date: ["[2026]", "2026"] }, "9789178877676");
  assert.equal(a.title, "Pengar på autopilot");
  assert.equal(a.author, "Andra Farhad");
  assert.equal(a.year, "2026");
  assert.equal(a.via, "Libris");
  assert.equal(L({ title: "Spegelmannen : kriminalroman", creator: "Kepler, Lars" }, "x").author, "Lars Kepler");
  assert.equal(L({ title: "Salt", creator: ["Edelfeldt, Inger, 1956-", "Persson, Leif G. W., 1945-"] }, "x").author, "Inger Edelfeldt & Leif G. W. Persson");
  assert.equal(L({ title: "Anonym" }, "x").author, "");
  assert.equal(L(undefined, "x"), null);
});

console.log(`${n} passed`);
await import("./test-saving.mjs");
