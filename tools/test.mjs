// Tests for the pure data logic in js/store.js. Run: node tools/test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
for (const f of ["model", "store", "words"]) new Function(readFileSync(new URL(`../js/${f}.js`, import.meta.url), "utf8"))();
const { model: M, store: Store, words: W } = globalThis.Fb;
const S = Object.assign({}, M, Store);
let n = 0;
const t = (name, fn) => { fn(); n++; console.log("ok", name); };

const book = (id, extra = {}) => ({ id, title: id, author: "", wish: "want", from: "", addedAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", ...extra });
const reading = (id, bookId, extra = {}) => ({ id, bookId, start: "", end: "", medium: "", outcome: null, updatedAt: "2026-01-01T00:00:00Z", ...extra });

t("no readings: want or noted, as tapped", () => {
  const d = { books: { a: book("a"), b: book("b", { wish: "noted" }) }, readings: {} };
  assert.equal(S.status(d, d.books.a), "want");
  assert.equal(S.status(d, d.books.b), "noted");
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
  assert.equal(S.status(d, d.books.a), "want");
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
  const b = S.addBook({ title: "Stoner", author: "John Williams", wish: "want", from: "A friend recommended it" });
  const r = S.addReading({ bookId: b.id, start: "2026-12-01", medium: "iPad" });
  assert.equal(S.status(S.load(), S.load().books[b.id]), "reading");
  S.updateReading(r.id, { end: "2026-12-17", outcome: "finished" });
  assert.equal(S.status(S.load(), S.load().books[b.id]), "read");
  S.deleteBook(b.id);
  assert.equal(S.load().books[b.id].deleted, true);
  assert.equal(S.load().readings[r.id].deleted, true);
});
t("readings are said as you'd say them", () => {
  assert.equal(W.reading({ start: "2023-03-02", end: "2023-04-10", medium: "paper", outcome: "finished" }), "March to April 2023, on paper");
  assert.equal(W.reading({ start: "2022-12-20", end: "2023-01-05", medium: "iPad", outcome: "abandoned" }), "December 2022 to January 2023, on the iPad, put down");
  assert.equal(W.reading({ start: "", end: "2019-07-20", medium: "", outcome: "finished" }), "July 2019");
  assert.equal(W.reading({ start: "2026-12-01", end: "", medium: "audiobook", outcome: null }), "Since 1 December 2026, as an audiobook");
});
console.log(`${n} passed`);
