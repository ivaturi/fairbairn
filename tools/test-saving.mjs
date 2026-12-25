// Tests for the files, the merging and the saving: js/format.js, js/merge.js, js/repo.js, js/saving.js, js/store.js.
// Several devices at once, against an imitation of GitHub. Runs at the end of test.mjs, or by itself: node tools/test-saving.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { fakeGitHub } from "./fake-github.mjs";
const code = ["model", "format", "merge", "repo", "saving", "store", "samples"].map(f => readFileSync(new URL(`../js/${f}.js`, import.meta.url), "utf8")).join("\n");
let n = 0;
const t = async (name, fn) => { await fn(); n++; console.log("ok", name); };

// A phone or an iPad: its own storage, and the app running in it.
class Storage { getItem(k) { return k in this ? this[k] : null; } setItem(k, v) { this[k] = String(v); } removeItem(k) { delete this[k]; } }
function device(G, stored = {}, path = "/fairbairn/") {
  const ls = Object.assign(new Storage(), Object.fromEntries(Object.entries(stored).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)])));
  const world = { localStorage: ls, location: { pathname: path } };
  new Function("globalThis", "localStorage", "location", "fetch", "setTimeout", code)(world, ls, world.location, G.fetch, () => 0);   // no timers: the tests sync themselves
  return { ls, Fb: world.Fb, S: world.Fb.store, live: () => world.Fb.format.live(world.Fb.store.load()) };
}
const { format: F, model: M, merge3 } = device(fakeGitHub()).Fb;
const bookFile = (G, part) => Object.keys(G.files()).find(p => p.includes(part));
// Changes one file the way a person would on GitHub: the text as it was, with something in it different.
const byHand = (text, change) => { const x = JSON.parse(text); change(x); return JSON.stringify(x, null, 2) + "\n"; };
const json = (G, part) => JSON.parse(G.files()[bookFile(G, part)]);
const REMAINS = "books/the-remains-of-the-day.json";
const stamp = (d, at) => { for (const k of M.KINDS) for (const r of Object.values(d[k])) r.updatedAt = at; return d; };

function library() {
  const d = M.empty(), at = "2026-03-01T10:00:00.123Z", put = (kind, r) => { d[kind][r.id] = { updatedAt: at, ...r }; };
  put("series", { id: "s1", name: "One Piece", author: "Eiichiro Oda", total: 110, addedAt: at });
  put("books", { id: "b1", title: "The Remains of the Day", author: "Kazuo Ishiguro", year: 1989, rating: 5, from: "Anna, my friend", addedAt: at });
  put("books", { id: "b2", title: "One Piece, Vol. 25", author: "Eiichiro Oda", from: "", seriesId: "s1", volume: 25, addedAt: at, isbn: "9780141182636", olKey: "/works/OL1W", via: "Libris", binding: "paperback" });
  put("books", { id: "b3", title: "1984", author: "George Orwell", year: "1949", from: "", asTyped: true, notSeries: true, keptAt: at, addedAt: at, wish: "noted" });
  put("books", { id: "b4", title: "Gone", author: "", from: "", addedAt: at, deleted: true });
  put("readings", { id: "r1", bookId: "b1", start: "2026-03-14", end: "2026-04-02", medium: "paper", outcome: "finished" });
  put("readings", { id: "r2", bookId: "b1", start: "2026-11-20", end: "", medium: "audiobook", outcome: null });
  put("readings", { id: "r3", bookId: "b3", start: "", end: "", medium: "", outcome: "finished" });
  put("readings", { id: "r4", bookId: "b3", start: "2025-01-01", end: "", medium: "iPad", outcome: "abandoned" });
  put("copies", { id: "c1", bookId: "b1", format: "paperback", own: "borrowed", lender: "Smith, John", borrowed: "2026-03-10", due: "2026-03-31", returned: "2026-04-05", addedAt: at });
  put("copies", { id: "c2", bookId: "b1", format: "", own: "owned", due: "", addedAt: at });
  put("shelves", { id: "h1", name: "Next [up]", addedAt: at });
  put("placements", { id: "h1~b1", shelfId: "h1", bookId: "b1" });
  put("placements", { id: "h1~b3", shelfId: "h1", bookId: "b3" });
  put("names", { id: "mine", name: "At home" });
  return d;
}
const gistOf = d => ({ g1: { id: "g1", files: { "fairbairn.json": { content: JSON.stringify(d) } } } });
async function connected(G, d) { const x = device(G, { "fairbairn.data.v1": d }); assert.equal(await x.S.connect("GOOD"), null); return x; }
async function two() { const G = fakeGitHub(); G.repo("fairbairn-books"); const phone = await connected(G, library()); return { G, phone, ipad: await connected(G, M.empty()) }; }

await t("files: everything comes back, and writing it again changes nothing", () => {
  const d = library(), files = F.write(d), back = F.read(files);
  assert.deepEqual(back.data, F.live(d));
  assert.equal(back.data.books.b3.title, "1984");
  assert.equal(back.data.books.b3.wish, "noted");
  assert.deepEqual(F.write(d, files), files);
  assert.deepEqual(Object.keys(files).sort(), ["books/1984.json", "books/one-piece-vol-25.json", REMAINS, "series.json", "shelves.json"]);
  const { readings, copies, ...book } = JSON.parse(files[REMAINS]), at = "2026-03-01T10:00:00.123Z";
  assert.deepEqual(book, { id: "b1", title: "The Remains of the Day", author: "Kazuo Ishiguro", year: 1989, rating: 5, from: "Anna, my friend", addedAt: at, updatedAt: at });
  assert.deepEqual(readings, [{ id: "r1", start: "2026-03-14", end: "2026-04-02", medium: "paper", outcome: "finished" }, { id: "r2", start: "2026-11-20", medium: "audiobook" }]);
  assert.deepEqual(copies.find(c => c.id === "c1"), { id: "c1", format: "paperback", own: "borrowed", lender: "Smith, John", borrowed: "2026-03-10", due: "2026-03-31", returned: "2026-04-05", addedAt: at });
  assert.deepEqual(JSON.parse(files["shelves.json"]).shelves[0].books, ["b1", "b3"]);
});
await t("files: awkward titles and names survive", () => {
  const odd = ["true", "a: b", "x # y", "\"q\"", "'s", "a\\b", "ノルウェイの森", "- dash", "^abc", "end ^x", "## h", "---", "2026-01-01", "1e5", "{a}", "😀", "[x](y)", "from me", "due 2026-01-01, x"];
  const d = M.empty();
  odd.forEach((s, i) => {
    d.books["b" + i] = { id: "b" + i, title: s, author: s, from: s, seriesId: "s" + i };
    d.series["s" + i] = { id: "s" + i, name: s, author: s };
    d.shelves["h" + i] = { id: "h" + i, name: s };
    d.placements[`h${i}~b${i}`] = { id: `h${i}~b${i}`, shelfId: "h" + i, bookId: "b" + i };
    d.copies["c" + i] = { id: "c" + i, bookId: "b" + i, own: "borrowed", lender: s, format: "paperback" };
  });
  assert.deepEqual(F.read(F.write(d)).data, F.live(d));
});
await t("files: what is written by hand is read, kept, and gets ids that are the same on every device", () => {
  const files = { "books/my-find.json": JSON.stringify({ title: "My find", readings: [{ end: "2026-05-01", outcome: "finished" }, { start: "2026-06-01", end: "2026-06-09", outcome: "finished" }], copies: [{ format: "ebook" }] }),
    "series.json": JSON.stringify({ series: [{ name: "Dune" }] }) };
  const a = F.read(files), d = a.data, [b] = Object.values(d.books);
  assert.deepEqual(F.read(files).data, d);
  assert.ok(b.id && a.redo.has("books/my-find.json") && Object.values(d.series)[0].name === "Dune");
  assert.deepEqual(Object.values(d.readings).map(r => [r.bookId, r.start, r.end, r.outcome]), [[b.id, undefined, "2026-05-01", "finished"], [b.id, "2026-06-01", "2026-06-09", "finished"]]);
  assert.equal(Object.values(d.copies)[0].own, "owned");
  const again = F.write(d, files);
  assert.equal(JSON.parse(again["books/my-find.json"]).id, b.id);
  assert.deepEqual(F.read(again).data, d);
  assert.deepEqual(F.write(d, again), again);
});
await t("files: details this version doesn't know are kept, wherever they are", () => {
  const files = F.write(library());
  files[REMAINS] = byHand(files[REMAINS], b => { b.translator = "Someone"; b.quotes = [{ page: 3, text: "Dignity" }]; b.lent = { to: "Bo" }; b.read_aloud = false; b.readings[0].place = "Skye"; b.copies[0].signed = true; });
  files["shelves.json"] = byHand(files["shelves.json"], x => { x.order = ["h1"]; x.shelves[0].color = "blue"; });
  files["series.json"] = byHand(files["series.json"], x => { x.about = { a: 1 }; x.series[0].finished = true; });
  const { data } = F.read(files);
  assert.deepEqual(F.write(data, files), files);
  // The app changes something in each of them.
  Object.assign(data.books.b1, { rating: 2 }); data.shelves.h1.name = "Later"; data.series.s1.total = 111;
  const next = F.write(data, files), b = JSON.parse(next[REMAINS]), sh = JSON.parse(next["shelves.json"]), se = JSON.parse(next["series.json"]);
  assert.deepEqual([b.rating, b.translator, b.quotes, b.lent, b.read_aloud, b.readings[0].place], [2, "Someone", [{ page: 3, text: "Dignity" }], { to: "Bo" }, false, "Skye"]);
  assert.ok(b.copies.some(c => c.signed));
  assert.deepEqual([sh.shelves[0].name, sh.shelves[0].color, sh.order], ["Later", "blue", ["h1"]]);
  assert.deepEqual([se.series[0].total, se.series[0].finished, se.about], [111, true, { a: 1 }]);
});
await t("files: one that can't be read says which", () => {
  const files = F.write(library()), bad = [[REMAINS, files[REMAINS].slice(0, -4)], [REMAINS, ""], [REMAINS, "[]"], [REMAINS, byHand(files[REMAINS], b => { b.readings = "2026"; })],
    ["shelves.json", "{"], ["shelves.json", byHand(files["shelves.json"], x => { x.shelves[0].books = "b1"; })], ["series.json", "null"], ["series.json", ""]];
  for (const [path, text] of bad) assert.throws(() => F.read({ ...files, [path]: text }), { broken: path }, `${path}: ${text.slice(0, 20)}`);
  assert.throws(() => F.versionOf("{"), { broken: "format.json" });
});
await t("files: a copied file is a new book, and a renamed one is the same", () => {
  const files = F.write(library()), copy = F.read({ ...files, "books/z.json": files[REMAINS] });
  assert.equal(Object.keys(copy.data.books).length, 4);
  assert.equal(Object.keys(copy.data.readings).length, 6);
  const { [REMAINS]: text, ...rest } = files, renamed = { ...rest, "books/remains.json": text }, moved = F.read(renamed);
  assert.deepEqual(moved.data, F.live(library()));
  assert.deepEqual(F.write(library(), renamed), renamed);
});

await t("merging: different details of one book both stay; for the same detail the newer wins; by hand wins", () => {
  const base = library(), files = F.write(base), read = F.read(files), mine = library(), theirs = library();
  Object.assign(mine.books.b1, { rating: 3, from: "mine", updatedAt: "2026-05-02T00:00:00Z" });
  Object.assign(theirs.books.b1, { year: 1990, from: "theirs", updatedAt: "2026-05-01T00:00:00Z" });
  let m = merge3(read.data, mine, F.read(F.write(theirs, files)), read.times).books.b1;
  assert.deepEqual([m.rating, m.year, m.from], [3, 1990, "mine"]);
  theirs.books.b1.updatedAt = "2026-05-03T00:00:00Z";
  assert.equal(merge3(read.data, mine, F.read(F.write(theirs, files)), read.times).books.b1.from, "theirs");
  const hand = { ...files, [REMAINS]: byHand(files[REMAINS], b => { b.from = "by hand"; }) };
  assert.equal(merge3(read.data, mine, F.read(hand), read.times).books.b1.from, "by hand");
});
await t("merging: a deletion goes through, but not over a change to the same book", () => {
  const read = F.read(F.write(library())), files = F.write(library()), { [REMAINS]: _, ...without } = files;
  let m = merge3(read.data, library(), F.read(without), read.times);
  assert.ok(m.books.b1.deleted && m.readings.r1.deleted && m.copies.c1.deleted);
  const mine = library(); mine.readings.r2.end = "2026-12-01"; mine.readings.r2.outcome = "finished";
  m = merge3(read.data, mine, F.read(without), read.times);
  assert.ok(!m.books.b1.deleted && !m.readings.r1.deleted && F.live(m).readings.r2.outcome === "finished");
});
await t("merging: two devices end up with the same, whatever each did", () => {
  let seed = 11; const rnd = k => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % k, pick = a => a[rnd(a.length)];
  for (let round = 0; round < 300; round++) {
    const base = library(), files = F.write(base), read = F.read(files);
    const change = hour => {
      const d = library(), at = `2026-06-01T1${hour}:00:00Z`;
      for (let i = 0; i < 4; i++) {
        const kind = pick(["books", "readings", "copies", "shelves", "placements", "series"]), r = pick(Object.values(d[kind]).filter(x => !x.deleted)) || {};
        r.updatedAt = at;
        if (!rnd(3)) r.deleted = true;
        else if (kind === "books") r[pick(["from", "author"])] = "v" + rnd(9);
        else if (kind === "readings") r.medium = pick(["paper", "iPad", ""]);
        else if (kind === "copies") r.lender = "p" + rnd(5);
        else if (r.name) r.name = "n" + rnd(9);
        if (!rnd(3)) { const id = `new${hour}${i}`; d.books[id] = { id, title: "Same title", author: "", from: "", addedAt: at, updatedAt: at }; }
      }
      return d;
    };
    const a = change(1), b = change(2);
    const fromA = F.write(a, files), b2 = merge3(read.data, b, F.read(fromA), read.times), fromB = F.write(b2, fromA);   // A saves, B syncs
    const a2 = merge3(F.read(fromA).data, a, F.read(fromB), F.read(fromA).times);                                        // then A does
    assert.deepEqual(F.live(a2), F.live(b2));
    assert.deepEqual(F.write(a2, fromB), fromB, "nothing left to save");
  }
});

await t("moving: the gist's books and the device's arrive, one commit, and the gist stays", async () => {
  const G = fakeGitHub(), d = library(); G.repo("fairbairn-books"); G.gists = gistOf(d);
  const here = library(); here.books.new = { id: "new", title: "Only here", author: "", from: "", updatedAt: "2026-06-01T00:00:00Z" };
  const x = device(G, { "fairbairn.gist.token": "GIST", "fairbairn.gist.id": "g1", "fairbairn.data.v1": here }), gist = JSON.stringify(G.gists);
  assert.equal(x.S.savesTo(), "gist");
  assert.equal(await x.S.connect(" GOOD\n"), null);
  assert.equal(x.S.savesTo(), "repo");
  assert.deepEqual(x.live(), F.live(here));
  assert.deepEqual(F.read(G.files()).data, F.live(here));
  assert.deepEqual(G.log(), ["4 books", "Start"]);
  assert.equal(JSON.stringify(G.gists), gist);
  assert.ok(G.files()["README.md"] && F.versionOf(G.files()["format.json"]) === 1);
  assert.deepEqual(JSON.parse(G.files()["gist-backup.json"]), M.normal(d));
  assert.equal(x.ls.getItem("fairbairn.gist.token"), null);
  const calls = G.calls.length; await x.S.sync();
  assert.equal(G.log().length, 2);
  assert.deepEqual(G.calls.slice(calls).filter(c => c.includes("/repos/")), ["GET /repos/abhi/fairbairn-books/git/ref/heads/main"], "one question when nothing changed");
});
await t("moving: the second device later, still on the gist meanwhile, keeps what both did", async () => {
  const G = fakeGitHub(); G.repo("fairbairn-books"); G.gists = gistOf(library());
  const start = { "fairbairn.gist.token": "GIST", "fairbairn.gist.id": "g1", "fairbairn.data.v1": library() }, phone = device(G, start), ipad = device(G, start);
  await phone.S.connect("GOOD");
  phone.S.deleteBook("b3"); phone.S.updateBook("b1", { rating: 2 }); await phone.S.sync();
  ipad.S.addBook({ title: "On the iPad" }); ipad.S.updateReading("r1", { medium: "iPad" }); await ipad.S.sync();
  phone.S.updateBook("b1", { year: 1988 }); await phone.S.sync();
  assert.equal(await ipad.S.connect("GOOD"), null);
  await phone.S.sync();
  assert.deepEqual(phone.live(), ipad.live());
  const d = phone.live();
  assert.deepEqual([d.books.b1.rating, d.books.b1.year, d.readings.r1.medium, d.books.b3, Object.values(d.books).some(b => b.title === "On the iPad")], [2, 1988, "iPad", undefined, true]);
});
await t("syncing: changes go both ways, and settle", async () => {
  const { G, phone, ipad } = await two();
  assert.deepEqual(ipad.live(), phone.live());
  const b = phone.S.addBook({ title: "New one", author: "Me" }); phone.S.addReading({ bookId: b.id, start: "2026-12-01", medium: "paper" }); await phone.S.sync();
  assert.equal(G.log()[0], "New one");
  ipad.S.shelve("h1", ["b2"], true); await ipad.S.sync(); await phone.S.sync();
  assert.deepEqual(phone.live(), ipad.live());
  assert.ok(phone.live().placements["h1~b2"] && ipad.live().books[b.id]);
  ipad.S.deleteBook(b.id); await ipad.S.sync(); await phone.S.sync();
  assert.ok(!phone.live().books[b.id] && !bookFile(G, "new-one"));
  const commits = G.log().length;
  for (const x of [phone, ipad, phone, ipad]) await x.S.sync();
  assert.equal(G.log().length, commits);
});
await t("syncing: undoing a deletion brings the book back on both", async () => {
  const { phone, ipad } = await two(), was = phone.live();
  const gone = phone.S.deleteBook("b1"); await phone.S.sync(); await ipad.S.sync(); assert.ok(!ipad.live().books.b1);
  phone.S.undelete(gone); await phone.S.sync(); await ipad.S.sync();
  assert.deepEqual(phone.live(), was); assert.deepEqual(ipad.live(), was);
});
await t("syncing: both save at the same moment", async () => {
  const { G, phone, ipad } = await two();
  phone.S.updateBook("b1", { rating: 1 }); ipad.S.updateBook("b1", { from: "iPad" }); ipad.S.addBook({ title: "Kallocain" }); phone.S.addBook({ title: "Kallocain" });
  G.before = () => { G.edit({ "books/kallocain.json": JSON.stringify({ id: "zz", title: "Kallocain" }) }); };
  await Promise.all([phone.S.sync(), ipad.S.sync()]); await phone.S.sync(); await ipad.S.sync(); await phone.S.sync();
  assert.deepEqual(phone.live(), ipad.live());
  assert.deepEqual([phone.live().books.b1.rating, phone.live().books.b1.from, Object.values(phone.live().books).filter(b => b.title === "Kallocain").length], [1, "iPad", 3]);
});
await t("syncing: a change made while it is saving is kept, and saved next", async () => {
  const { G, phone } = await two();
  phone.S.updateBook("b1", { rating: 1 }); G.before = () => { phone.S.updateBook("b1", { from: "meanwhile" }); };
  await phone.S.sync(); assert.equal(phone.live().books.b1.from, "meanwhile");
  await phone.S.sync(); assert.equal(json(G, "remains").from, "meanwhile");
});
await t("syncing: what is added on GitHub stays, whatever the app changes", async () => {
  const { G, phone, ipad } = await two(), p = bookFile(G, "remains"), notes = ["Mr Stevens, *again*."];
  G.edit({ [p]: byHand(G.files()[p], b => { b.notes = notes; }) });
  phone.S.updateBook("b1", { rating: 4 }); await phone.S.sync(); await ipad.S.sync();
  assert.deepEqual([json(G, "remains").notes, json(G, "remains").rating], [notes, 4]);
  ipad.S.updateBook("b1", { rating: 5 }); await ipad.S.sync();
  assert.deepEqual([json(G, "remains").notes, json(G, "remains").rating], [notes, 5]);
});
await t("syncing: a file that can't be read stops it, nothing is lost, and it goes on once mended", async () => {
  for (const path of [REMAINS, "shelves.json", "series.json", "format.json"]) {
    const { G, phone, ipad } = await two(), good = G.files()[path];
    G.edit({ [path]: good.replace("{", "{,") }); const files = JSON.stringify(G.files());
    phone.S.updateBook("b2", { rating: 3 }); await assert.rejects(phone.S.sync(), { broken: path });
    assert.equal(phone.S.trouble().broken, path);
    assert.equal(JSON.stringify(G.files()), files, "nothing saved over it");
    assert.ok(phone.live().books.b1 && phone.live().books.b2.rating === 3 && phone.live().shelves.h1);
    const fresh = device(G); await assert.rejects(fresh.S.connect("GOOD"), { broken: path }); assert.equal(fresh.S.savesTo(), "");
    G.edit({ [path]: good }); await phone.S.sync(); await ipad.S.sync();
    assert.equal(phone.S.trouble(), null);
    assert.deepEqual(ipad.live(), phone.live()); assert.equal(ipad.live().books.b2.rating, 3);
  }
});
await t("syncing: offline keeps everything, and saves later; GitHub's answer can be late", async () => {
  const { G, phone } = await two();
  G.down = true; phone.S.updateBook("b1", { rating: 2 }); await assert.rejects(phone.S.sync(), { status: 0 }); assert.equal(phone.live().books.b1.rating, 2);
  G.down = false; const old = G.repos["fairbairn-books"].head; await phone.S.sync();
  G.stale = old; await phone.S.sync(); G.stale = null;
  assert.equal(phone.live().books.b1.rating, 2); assert.equal(json(G, "remains").rating, 2);
});
await t("syncing: an emptied or unreachable repository never empties the device", async () => {
  const { G, phone } = await two(), was = phone.live();
  G.repos["fairbairn-books"].head = null; await assert.rejects(phone.S.sync(), { status: 404 }); assert.deepEqual(phone.live(), was);
  delete G.repos["fairbairn-books"]; await assert.rejects(phone.S.sync(), { status: 404 }); assert.deepEqual(phone.live(), was);
});
await t("syncing: an older app leaves newer files alone", async () => {
  const { G, phone } = await two(); G.edit({ "format.json": JSON.stringify({ version: 2 }) }); const files = JSON.stringify(G.files());
  phone.S.updateBook("b1", { rating: 1 }); await assert.rejects(phone.S.sync(), { old: true });
  assert.equal(JSON.stringify(G.files()), files); assert.equal(phone.live().books.b1.rating, 1);
});
await t("connecting: asks only when something here isn't saved, and does what is chosen", async () => {
  for (const which of ["here", "saved"]) {
    const { G, phone } = await two(), other = M.empty(); other.books.x = { id: "x", title: "Elsewhere", author: "", from: "", updatedAt: "2026-01-01T00:00:00Z" };
    const x = device(G, { "fairbairn.data.v1": other }), plan = await x.S.connect("GOOD");
    assert.ok(plan && !x.ls.getItem("fairbairn.repo.token"));
    await plan.keep(which); await phone.S.sync();
    assert.deepEqual(Object.keys(x.live().books).sort(), which === "here" ? ["x"] : ["b1", "b2", "b3"]);
    assert.deepEqual(phone.live(), x.live());
  }
});
await t("connecting: disconnect, go on, and connect again puts both together", async () => {
  const { G, phone, ipad } = await two();
  phone.S.disconnect(); assert.equal(phone.S.savesTo(), "");
  phone.S.updateBook("b1", { rating: 1 }); ipad.S.deleteBook("b2"); await ipad.S.sync();
  assert.equal(await phone.S.connect("GOOD"), null); await ipad.S.sync();
  assert.deepEqual(phone.live(), ipad.live()); assert.ok(!phone.live().books.b2 && phone.live().books.b1.rating === 1);
});
await t("connecting: when it fails, the device is as it was", async () => {
  const cases = [[G => {}, "NOPE", { status: 401 }], [G => {}, "GOOD", { status: 404 }], [G => G.repo("fairbairn-books"), "GIST", { status: 404 }], [G => G.repo("fairbairn-books", { open: true }), "GOOD", { open: true }],
    [G => { G.repo("fairbairn-books"); G.readonly = true; }, "GOOD", { status: 403 }], [G => { G.down = true; }, "GOOD", { status: 0 }]];
  for (const [set, token, error] of cases) {
    const G = fakeGitHub(); G.gists = gistOf(library()); set(G);
    const x = device(G, { "fairbairn.gist.token": "GIST", "fairbairn.gist.id": "g1", "fairbairn.data.v1": library() }), was = JSON.stringify({ ...x.ls });
    await assert.rejects(x.S.connect(token), error); assert.equal(JSON.stringify({ ...x.ls }), was);
  }
});
await t("dev keeps apart: its own folder and token, and live stays on its gist", async () => {
  const G = fakeGitHub(); G.repo("fairbairn-books"); G.gists = gistOf(library());
  const x = device(G, { "fairbairn.gist.token": "GIST", "fairbairn.gist.id": "g1", "fairbairn.data.v1": library() }, "/fairbairn/dev/"), live = x.ls.getItem("fairbairn.data.v1");
  x.Fb.samples.add(); await x.S.connect("GOOD");
  assert.ok(Object.keys(G.files()).every(p => p === "README.md" || p.startsWith("dev/")));
  assert.equal(x.S.savesTo(), "repo"); assert.equal(x.ls.getItem("fairbairn.gist.token"), "GIST"); assert.equal(x.ls.getItem("fairbairn.data.v1"), live);
  const l = device(G, { ...x.ls }); assert.equal(l.S.savesTo(), "gist"); assert.ok(l.S.canReuse());
  await l.S.connect(); assert.deepEqual(F.read(G.files()).data, F.live(library())); assert.equal(Object.keys(G.files()).filter(p => p.startsWith("dev/books/")).length, 100);
  x.S.disconnect(); assert.equal(x.S.savesTo(), "");
});
await t("sharing goes on after the move, with the new token", async () => {
  const G = fakeGitHub(); G.repo("fairbairn-books"); const x = await connected(G, library());
  const id = await x.S.share.set({ name: "Abhi" }); assert.equal((await device(G).S.share.read(id)).now[0].title, "The Remains of the Day");
  x.S.updateReading("r2", { outcome: "abandoned" }); await x.S.sync(); assert.equal((await x.S.share.read(id)).now.length, 0);
  await x.S.share.stop(); assert.equal(Object.keys(G.gists).length, 0);
});
console.log(`${n} passed (saving)`);
