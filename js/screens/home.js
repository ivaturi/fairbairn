// Home: a title page (a small red book spine, the name, the motto) and under it a contents line
// to the library, the unread shelf, your shelves, activity and stats. Then the books you are reading now; under them,
// a red line only when something is due back; at the bottom, only the box to search or add, and scan.
// On an iPad the title page and contents live in the margin (js/margin.js), so the page is headed "Reading now".
(function (Fb) {
  const { esc, render, $, $$, bookRow, GEAR, SUN, CHEVRON } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;

  function home() {
    const data = S.load(), today = W.today();
    const now = M.readingNow(data);
    const groups = M.groupByStatus(data);
    const total = M.liveBooks(data).length;

    const list = now.length
      ? now.map(({ book, r }) => {
          const meta = [W.capital(W.medium(r.medium)), r.start ? `day ${M.daysBetween(r.start, today) + 1}` : ""].filter(Boolean).join(" · ");
          const shelves = M.shelvesFor(data, book.id).map(sh => sh.name).join(" · ");
          // The shelves share the meta line, so a book is three lines and four books fit without scrolling.
          return bookRow(book, esc(meta) + (shelves ? ` · <i class="shelves-inline">${esc(shelves)}</i>` : ""));
        }).join("")
      : !total ? `<p class="empty">Your books will live here. Type a title below to add your first one.</p>`
      // Between books: a warm nudge, and the shelf you'd pick from, one tap away.
      : groups.unread.length
        ? `<p class="between">Between books. Time to pick the next one?</p>
           <a class="item" href="#/library/unread"><div class="body"><div class="t-sans">Your unread shelf</div>
             <div class="m">${esc(W.books(groups.unread.length))} waiting</div></div>${CHEVRON}</a>`
        : `<p class="between">Between books. Time for a library visit?</p>
           <p class="empty">Spot something you like? Scan it or type the title below.</p>`;

    // The way out to everything else: a contents line under the motto. The bottom is for adding.
    const year = today.slice(0, 4);
    const contents = [["#/library/all", "Library", `Library, ${W.books(total)}`], ["#/library/unread", "Unread", `Unread, ${W.books(groups.unread.length)}`],
      ["#/shelves", "Shelves", "Shelves"], ["#/activity", "Activity", "Activity"], [`#/stats/${year}`, "Stats", "Stats"]];
    render(`<button id="mode" role="switch" aria-checked="${Fb.theme.dark()}" aria-label="Dark mode">${SUN}</button>
      <h1 class="heading only-wide">Reading now</h1>
      <div class="titlepage only-narrow">
        <div class="titlerow"><div class="title">${SPINE}<span>Fairbairn</span></div><a class="icon gear" href="#/settings" aria-label="Settings">${GEAR}</a></div>
        <div class="motto">keeper of your red book</div>
        <nav class="contents">${contents.map(([href, word, aria]) => `<a href="${href}" aria-label="${esc(aria)}">${word}</a>`).join("")}</nav>
      </div>
      ${now.length ? `<h2 class="label only-narrow">Reading now</h2>` : ""}
      <div class="rows roomy">${list}</div>
      ${quietLines(data, today, groups)}`, "home");
    // Search sits at the bottom like on the list pages: floating above the browser's own bar,
    // tucked away while you scroll down, back at the first flick up.
    Fb.float.attach();
    $("#mode").onclick = Fb.theme.toggle;
    $$("[data-return]").forEach(el => el.onclick = () => { S.returnCopy(el.dataset.return, W.today()); home(); });
    $$("[data-unreturn]").forEach(el => el.onclick = () => { S.unreturnCopy(el.dataset.unreturn); home(); });
  }

  // A little cloth-bound book standing on the shelf, coloured by the theme.
  const SPINE = `<svg class="spine" viewBox="0 0 16 44" width="16" height="44" aria-hidden="true">
    <rect x="0.5" y="0.5" width="15" height="43" rx="2" fill="var(--spine)"/>
    <g fill="var(--spine-band)"><rect x="0.5" y="5" width="15" height="1.4" opacity=".55"/><rect x="0.5" y="8" width="15" height=".8" opacity=".4"/>
    <rect x="0.5" y="36" width="15" height=".8" opacity=".4"/><rect x="0.5" y="38.6" width="15" height="1.4" opacity=".55"/></g></svg>`;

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
