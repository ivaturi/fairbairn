// The one-question-at-a-time screens: add a book, start / end / change a reading, edit a book.
(function (Fb) {
  const { go, armTwice } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;
  const { run, ask } = Fb.flow;

  const bookLines = b => [{ text: b.title }, { text: b.author, cls: "author" }];
  const KINDS = [
    { label: "I want to read it", value: "want" }, { label: "I am just noting it", value: "noted" },
    { label: "I am reading it", value: "reading" }, { label: "I have read it", value: "read" }
  ];

  function add() {
    run({
      state: {}, leaveTo: "#/",
      steps: [
        () => ask.titleAuthor,
        () => ask.pick("kind", KINDS),
        s => (s.kind === "reading" || s.kind === "read") ? ask.medium : null,
        s => s.kind === "reading" ? ask.when("Started", "start") : null,
        s => s.kind === "read" ? ask.when("Finished", "end", { unknown: true }) : null,
        () => ask.source
      ],
      onDone(s) {
        const b = S.addBook({ title: s.title, author: s.author, wish: s.kind === "noted" ? "noted" : "want", from: s.from || "" });
        if (s.kind === "reading") S.addReading({ bookId: b.id, start: s.start, medium: s.medium });
        if (s.kind === "read") S.addReading({ bookId: b.id, end: s.end, medium: s.medium, outcome: "finished" });
        go(s.kind === "reading" ? "#/" : `#/book/${b.id}`);
      }
    });
  }

  function start(id) {
    const b = S.load().books[id];
    if (!b) return go("#/");
    run({
      state: {}, leaveTo: `#/book/${id}`,
      steps: [() => ask.context(bookLines(b)), () => ask.medium, () => ask.when("Started", "start")],
      onDone(s) { S.addReading({ bookId: id, start: s.start, medium: s.medium }); go("#/"); }
    });
  }

  function end(id, outcome) {
    const data = S.load(), b = data.books[id], r = b && M.openReading(data, id);
    if (!r) return go(`#/book/${id}`);
    run({
      state: {}, leaveTo: `#/book/${id}`,
      steps: [
        () => ask.context([...bookLines(b), { text: W.reading(r) + "." }]),
        () => ask.when(outcome === "finished" ? "Finished" : "Put down", "end")
      ],
      onDone(s) { S.updateReading(r.id, { end: s.end, outcome }); go(`#/book/${id}`); }
    });
  }

  function reading(rid) {
    const data = S.load(), r = data.readings[rid], b = r && data.books[r.bookId];
    if (!r || !b) return go("#/");
    run({
      state: { medium: r.medium, start: r.start, end: r.end }, leaveTo: `#/book/${b.id}`,
      footer: { html: `<button class="danger" id="forget">forget this reading</button>`,
        wire: app => armTwice(app.querySelector("#forget"), "tap again to forget it", () => { S.deleteReading(rid); go(`#/book/${b.id}`); }) },
      steps: [
        () => ask.context([...bookLines(b), { text: W.reading(r) + "." }]),
        () => ask.medium,
        () => ask.when("Started", "start", { unknown: true }),
        () => r.outcome ? ask.when(r.outcome === "finished" ? "Finished" : "Put down", "end", { unknown: true }) : null
      ],
      onDone(s) { S.updateReading(rid, { medium: s.medium, start: s.start, end: s.end }); go(`#/book/${b.id}`); }
    });
  }

  function edit(id) {
    const data = S.load(), b = data.books[id];
    if (!b || b.deleted) return go("#/");
    const hasReadings = M.readingsOf(data, id).length > 0;
    run({
      state: { title: b.title, author: b.author, kind: b.wish, from: b.from }, leaveTo: `#/book/${id}`,
      footer: { html: `<button class="danger" id="delete">delete this book</button>`,
        wire: app => armTwice(app.querySelector("#delete"), "tap again to delete it", () => { S.deleteBook(id); go("#/"); }) },
      steps: [
        () => ask.titleAuthor,
        () => hasReadings ? null : ask.pick("kind", KINDS.slice(0, 2)),
        () => ask.source
      ],
      onDone(s) { S.updateBook(id, { title: s.title, author: s.author, wish: s.kind, from: s.from || "" }); go(`#/book/${id}`); }
    });
  }

  Fb.screens = Object.assign(Fb.screens || {}, { add, start, end, reading, edit });
})(globalThis.Fb = globalThis.Fb || {});
