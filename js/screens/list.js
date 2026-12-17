// One list per status; the list is the focus. Read is grouped by the year each book was last finished.
(function (Fb) {
  const { esc, render } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;

  const row = (book, note, gone) => `<a class="row${gone ? " gone" : ""}" href="#/book/${book.id}">
    <div class="t">${esc(book.title)}</div><div class="a">${esc([book.author, note].filter(Boolean).join(" · "))}</div></a>`;
  const rows = (html, top) => `<div class="rows"${top ? ' style="margin-top:30px"' : ""}>${html}</div>`;

  function list(kind) {
    const data = S.load();
    const books = M.groupByStatus(data)[kind] || [];
    const ended = b => (M.lastEnded(data, b.id) || {}).end || "";
    let lead, body;

    if (kind === "read") {
      lead = `${W.books(books.length)}, by the year you last finished each`;
      const years = new Map();
      for (const b of books.sort((x, y) => ended(y).localeCompare(ended(x)))) {
        const y = ended(b).slice(0, 4) || "Some time";
        years.set(y, [...(years.get(y) || []), b]);
      }
      body = [...years].map(([y, bs]) => `<div class="year">${y}</div>` + rows(bs.map(b => row(b, W.timesRead(M.timesRead(data, b.id)))).join(""))).join("");
    } else if (kind === "abandoned") {
      lead = `${books.length} put down`;
      body = rows(books.sort((x, y) => ended(y).localeCompare(ended(x)))
        .map(b => row(b, ended(b) ? `put down ${ended(b).slice(0, 4)}` : "", true)).join(""), true);
    } else {
      lead = `${W.books(books.length)}, newest first`;
      body = rows(books.sort((x, y) => (y.addedAt || "").localeCompare(x.addedAt || "")).map(b => row(b)).join(""), true);
    }
    if (!books.length) body = `<div class="note" style="margin-top:30px">Nothing here yet.</div>`;

    render(`<a class="quiet" href="#/">Fairbairn</a>
      <h1 class="heading">${Fb.LISTS[kind] || ""}</h1>
      <div class="quiet" style="margin-top:4px">${lead}</div>${body}`, "list");
  }

  Fb.screens = Object.assign(Fb.screens || {}, { list });
})(globalThis.Fb = globalThis.Fb || {});
