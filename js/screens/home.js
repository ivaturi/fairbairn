// Home: the books you're reading now. Above them only the name; under them a few quiet lines
// only when something is due back; at the bottom, the box to search or add, and the ways
// into the library, the unread shelf, activity and stats.
(function (Fb) {
  const { esc, render, $$, bookRow, GEAR, CHEVRON, SHELF, BOOKMARK, HISTORY, BARS } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;

  function home() {
    const data = S.load(), today = W.today();
    const now = M.readingNow(data);
    const groups = M.groupByStatus(data);
    const total = M.liveBooks(data).length;

    const list = now.length
      ? now.map(({ book, r }) => {
          const meta = [W.capital(W.medium(r.medium)), r.start ? `day ${M.daysBetween(r.start, today) + 1}` : ""].filter(Boolean).join(" · ");
          return bookRow(book, esc(meta));
        }).join("")
      : !total ? `<p class="empty">Your books will live here. Type a title below to add your first one.</p>`
      // Between books: a warm nudge, and the shelf you'd pick from, one tap away.
      : groups.unread.length
        ? `<p class="between">Between books. Time to pick the next one?</p>
           <a class="item" href="#/library/unread"><div class="body"><div class="t-sans">Your unread shelf</div>
             <div class="m">${esc(W.books(groups.unread.length))} waiting</div></div>${CHEVRON}</a>`
        : `<p class="between">Between books. Time for a library visit?</p>
           <p class="empty">Spot something you like? Scan it or type the title below.</p>`;

    render(`<header class="masthead">
        <div><div class="name">Fairbairn</div><div class="motto">keeper of your red book</div></div>
        <nav class="icons">
          <a class="icon" href="#/library/all" aria-label="Library, ${total} books">${SHELF}</a>
          <a class="icon" href="#/library/unread" aria-label="Unread, ${groups.unread.length} books">${BOOKMARK}</a>
          <a class="icon" href="#/activity" aria-label="Activity">${HISTORY}</a>
          <a class="icon" href="#/stats/${today.slice(0, 4)}" aria-label="Stats">${BARS}</a>
          <a class="icon" href="#/settings" aria-label="Settings">${GEAR}</a>
        </nav>
      </header>
      <h1 class="heading">Reading now</h1>
      <div class="rows">${list}</div>
      ${quietLines(data, today, groups)}
      <div class="grow"></div>
      ${Fb.search.html()}
      `, "home");
    Fb.search.wire();
    $$("[data-return]").forEach(el => el.onclick = () => { S.returnCopy(el.dataset.return, W.today()); home(); });
    $$("[data-unreturn]").forEach(el => el.onclick = () => { S.unreturnCopy(el.dataset.unreturn); home(); });
  }

  function quietLines(data, today, groups) {
    const lines = [];
    // Due back soon: the line opens the book, and Returned on it is the whole job.
    for (const { book, copy, inDays } of M.dueSoon(data, today)) {
      lines.push(`<div class="line due"><a href="#/book/${book.id}"><em>${esc(book.title)}</em> ${inDays < 0 ? "was" : "is"} due back ${inDays < 0 ? `<b>${W.inDays(inDays)}</b>` : W.inDays(inDays)}</a>
        <button class="pill" data-return="${copy.id}">Returned</button></div>`);
    }
    // Given back today: stays in place, quietly, with an undo.
    for (const c of M.returnedOn(data, today)) {
      lines.push(`<div class="line"><span>Returned <em>${esc(data.books[c.bookId].title)}</em></span><button class="undo" data-unreturn="${c.id}">undo</button></div>`);
    }
    return lines.length ? `<div class="lines">${lines.join("")}</div>` : "";
  }

  Fb.screens = Object.assign(Fb.screens || {}, { home });
})(globalThis.Fb = globalThis.Fb || {});
