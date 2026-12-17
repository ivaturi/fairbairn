// Home: the book in your hands is the focus; under it, a quiet contents page.
(function (Fb) {
  const { esc, render } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;

  Fb.LISTS = { want: "Want to read", noted: "Not read", read: "Read", abandoned: "Abandoned" };

  function home() {
    const data = S.load();
    const groups = M.groupByStatus(data);
    const reading = groups.reading
      .map(book => ({ book, r: M.openReading(data, book.id) }))
      .sort((x, y) => (y.r.start || "").localeCompare(x.r.start || "") || y.r.updatedAt.localeCompare(x.r.updatedAt));

    const contents = Object.keys(Fb.LISTS).filter(k => groups[k].length)
      .map(k => `<a href="#/list/${k}">${Fb.LISTS[k]}<span class="n">${groups[k].length}</span></a>`).join("");

    render(`${focus(data, reading)}
      <div class="grow"></div>
      ${contents ? `<nav class="contents" aria-label="Lists">${contents}</nav>` : ""}
      <div class="bottom"><a class="action" href="#/add">Add a book</a><a class="quiet" href="#/sync">sync</a></div>`, "home");
  }

  function focus(data, reading) {
    if (!reading.length) {
      return M.liveBooks(data).length
        ? `<div class="quiet">Not reading anything just now.</div>`
        : `<h1 class="focus-title" style="font-size:34px">Fairbairn</h1><div class="note" style="margin-top:12px">Your books will live here.</div>`;
    }
    const { book, r } = reading[0];
    const nth = M.readingsOf(data, book.id).length;
    const about = [nth > 1 ? `${W.ordinal(nth)} reading` : "", W.medium(r.medium), r.start ? `since ${W.dayThisYear(r.start)}` : ""].filter(Boolean).join(", ");
    const others = reading.slice(1).map(({ book }) => `<a class="soft-link" href="#/book/${book.id}">${esc(book.title)}</a>`).join(", ");
    return `<div class="quiet">Reading now</div>
      <a href="#/book/${book.id}" style="display:block"><h1 class="focus-title">${esc(book.title)}</h1>${book.author ? `<div class="focus-author">${esc(book.author)}</div>` : ""}</a>
      ${about ? `<div class="quiet" style="margin-top:8px">${esc(W.capital(about))}.</div>` : ""}
      ${others ? `<div class="also">Also reading ${others}</div>` : ""}`;
  }

  Fb.screens = Object.assign(Fb.screens || {}, { home });
})(globalThis.Fb = globalThis.Fb || {});
