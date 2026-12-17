// A book: the title is the focus; where it came from and its readings are quiet lines.
(function (Fb) {
  const { esc, render, go, app } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;
  const STATUS = { reading: "Reading", want: "Want to read", noted: "Not read", read: "Read", abandoned: "Put down" };

  function book(id) {
    const data = S.load();
    const b = data.books[id];
    if (!b || b.deleted) return go("#/");
    const status = M.status(data, b);
    const readings = M.readingsOf(data, id);
    const actions = status === "reading"
      ? `<a class="action" href="#/end/${id}/finished">Finished</a><a class="action muted" href="#/end/${id}/abandoned">Put down</a>`
      : `<a class="action" href="#/start/${id}">${readings.length ? "Read it again" : "Start reading"}</a>`;

    render(`<div class="bottom" style="margin-top:0"><a class="quiet" href="#/">Fairbairn</a><a class="quiet" href="#/edit/${id}">edit</a></div>
      <div class="quiet" style="margin-top:30px">${STATUS[status]}</div>
      <h1 class="focus-title">${esc(b.title)}</h1>
      ${b.author ? `<div class="focus-author">${esc(b.author)}</div>` : ""}
      ${b.from ? `<div class="note" style="margin-top:44px">${esc(b.from)}</div>` : ""}
      ${readings.length ? `<div class="readings">${readings.map(r => `<a href="#/reading/${r.id}">${esc(W.reading(r))}</a>`).join("")}</div>` : ""}
      <div class="grow"></div>
      <div class="actions">${actions}</div>`, "book");
  }

  Fb.screens = Object.assign(Fb.screens || {}, { book });
})(globalThis.Fb = globalThis.Fb || {});
