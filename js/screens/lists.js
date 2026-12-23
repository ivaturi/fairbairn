// The screens that are lists: the library and its shelves, tidy up, activity, and the year in stats.
(function (Fb) {
  const { esc, render, go, $, $$, back, label, bookRow, starsText } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;

  // ---- Library: every book, one filter at a time ----
  const FILTERS = [["all", "All"], ["unread", "Unread"], ["read", "Read"], ["abandoned", "Abandoned"]];
  const ORDERS = [["newest", "Newest first"], ["title", "Title, A to Z"], ["author", "Author, A to Z"], ["rating", "Highest rated"]];
  const ORDER_KEY = "fairbairn.library.order";
  // The shelves: what you have, what you've borrowed, what you still need to get.
  const SHELVES = [["mine", "on your shelf", "On your shelf"], ["borrowed", "borrowed", "Borrowed"], ["toget", "to get", "To get"]];
  // Books you've read and don't have now (given back, or never had): a quiet line under the three.
  const LISTS = [...SHELVES, ["gone", "", "Read, not on your shelf"]];

  // Books ticked in select mode. Kept across redraws (a sync can redraw the page mid-pick) and
  // across filters, so you can tick in Unread, then in Read; cleared when you leave select mode.
  const picked = new Set();
  const sortBooks = (books, order) => books.sort({
    newest: (x, y) => (y.addedAt || "").localeCompare(x.addedAt || ""),
    title: (x, y) => x.title.localeCompare(y.title),
    author: (x, y) => lastName(x.author).localeCompare(lastName(y.author)) || x.title.localeCompare(y.title),
    rating: (x, y) => (y.rating || 0) - (x.rating || 0) || x.title.localeCompare(y.title)
  }[order]);
  const currentOrder = () => localStorage.getItem(ORDER_KEY) || "newest";
  const sortPicker = order => `<label class="sort">Sort <span class="chosen">${ORDERS.find(([k]) => k === order)[1]} ⌄</span>
      <select id="order" aria-label="Sort by">${ORDERS.map(([k, t]) => `<option value="${k}"${k === order ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
  const wireSort = redraw => { const o = $("#order"); if (o) o.onchange = e => { localStorage.setItem(ORDER_KEY, e.target.value); redraw(); }; };

  // The Library, one filter at a time. mode "select": tick boxes, and what to do with the ticked books.
  function library(filter = "all", mode = "") {
    const shelf = LISTS.find(([k]) => k === filter);
    if (!shelf && !FILTERS.some(([k]) => k === filter)) filter = "all";
    const selecting = mode === "select";
    if (!selecting) picked.clear();
    const data = S.load(), today = W.today(), order = currentOrder();
    const tidyCount = shelf || selecting ? 0 : M.forgotten(data, today).length + M.missingDetails(data).length;
    const books = sortBooks(shelf ? M.liveBooks(data).filter(b => M.holding(data, b) === filter)
      : filter === "all" ? M.liveBooks(data) : M.groupByStatus(data)[filter], order);
    const here = `#/library/${filter}`;
    // The Borrowed shelf says who each book is from and when it's due back.
    const loan = b => filter === "borrowed" ? loanLines(data, b, today) : "";
    const row = b => selecting ? pickRow(b, indexKey(order, b), picked.has(b.id), shelf ? "" : M.holding(data, b), onShelves(data, b), loan(b))
      : b.isSeries ? seriesRow(data, b, indexKey(order, b))
      : slimRow(b, indexKey(order, b), shelf ? "" : M.holding(data, b), onShelves(data, b), loan(b));
    // Volumes of a series fold into one row, where the first of them would be (not while ticking books,
    // and not on the Borrowed shelf, where each volume has its own lender and due date).
    if (!selecting && filter !== "borrowed") foldSeries(data, books, FILTERS.some(([k]) => k === filter) && filter !== "all" ? filter : "");

    render(`${shelf ? back("#/shelves", "Shelves") : back("#/", "Home")}
      <div class="stickhere" aria-hidden="true"></div><div class="shelfhead"><h1 class="heading">${shelf ? esc(M.autoName(data, filter) || shelf[2]) : "Library"}</h1>
        ${shelf && !selecting ? `<button class="icon shelfgear" id="shelfgear" aria-label="Shelf settings">${Fb.ui.GEAR}</button>` : ""}</div>
      ${tidyCount ? `<a class="line tidyline" href="#/tidy"><span>${W.books(tidyCount)} to tidy</span><span class="go">Tidy up ›</span></a>` : ""}
      ${shelf ? "" : `<nav class="tabs">${FILTERS.map(([k, t]) => `<a class="${k === filter ? "on" : ""}" href="#/library/${k}${selecting ? "/select" : ""}">${t}</a>`).join("")}</nav>`}
      ${Fb.float.findHtml()}
      ${selecting ? `<div class="sortline"><span class="picked">${pickedText()}</span><a class="done" href="${here}">Done</a></div>`
        : `<div class="sortline"><span data-count>${W.books(books.length)}</span>
          <span class="sortside">${sortPicker(order)}${books.length ? `<a class="selectlink" href="${here}/select">Select</a>` : ""}</span></div>`}
      <div class="rows slim">${books.length ? books.map(row).join("") : `<p class="empty">Nothing here yet.</p>`}</div>
      ${books.length > 12 ? indexBar(order, books) : ""}
      ${selecting ? `<div class="actionspace"></div><div class="actionbar"><button id="toshelf">Put on a shelf</button></div>` : `<div class="floatspace"></div>`}`, "library");
    Fb.float.find(books.length, { float: !selecting });
    wireIndex();
    wireSort(() => library(filter, mode));
    stickHead();
    if (shelf && !selecting) $("#shelfgear").onclick = () => autoSettings(shelf, books.length, () => library(filter, mode));
    if (!selecting) return;
    const update = () => { $(".picked").textContent = pickedText(); $("#toshelf").disabled = !picked.size; };
    $$(".pick-row").forEach(r => r.onclick = () => {
      const on = !picked.has(r.dataset.id);
      if (on) picked.add(r.dataset.id); else picked.delete(r.dataset.id);
      r.classList.toggle("on", on); r.setAttribute("aria-checked", on);
      update();
    });
    $("#toshelf").onclick = () => shelfSheet([...picked]);
    update();
  }
  const pickedText = () => picked.size ? `${picked.size} selected` : "Tap books to select them";

  // A book with a tick box in front: a toggle, not a link.
  const pickRow = (b, key, on, holding, shelfNames = "", loan = "") => `<button class="slim-row pick-row${on ? " on" : ""}" role="checkbox" aria-checked="${on}" data-id="${b.id}" data-key="${esc(key)}" data-find="${esc(Fb.float.plain(b.title + " " + (b.author || "")))}">
      <span class="tick" aria-hidden="true"><i class="box"></i></span><span class="body">${slimBody(b, holding, shelfNames, loan)}</span></button>`;

  // ---- Put on a shelf: a sheet over the list, one tick box per shelf ----
  // A filled tick: all the chosen books are on it (tap takes them off). A dash: some are (tap puts
  // the rest on). Empty: none are. Several shelves can be ticked; each tap saves straight away.
  function shelfSheet(bookIds, onClose) {
    const wrap = Fb.ui.openSheet(), close = () => { Fb.ui.closeSheet(); if (onClose) onClose(); };
    const draw = (naming = false) => {
      const data = S.load(), list = M.shelvesList(data), n = bookIds.length;
      wrap.innerHTML = `<div class="sheetshade"></div>
        <div class="sheet" role="dialog" aria-label="Put on a shelf">
          <h2 class="sheet-title">Put on a shelf</h2>
          <p class="sheet-sub">${n === 1 ? "Tick each shelf it belongs on" : `${W.books(n)} · tick a shelf to put them all on it`}</p>
          <div class="picks">${list.map(sh => { const { n: k, state } = M.onShelfState(data, sh.id, bookIds);
            return `<button class="pick-row ${state}" role="checkbox" aria-checked="${state === "all" ? "true" : state === "some" ? "mixed" : "false"}" data-shelf="${sh.id}" data-state="${state}">
              <span class="tick" aria-hidden="true"><i class="box"></i></span><span class="body"><span class="t">${esc(sh.name)}</span>${state === "some" ? `<span class="a">${k} of the ${n} ${k === 1 ? "is" : "are"} on it</span>` : ""}</span></button>`; }).join("")}</div>
          ${naming || !list.length ? `<input class="field newshelf" id="shelfname" type="text" placeholder="${list.length ? "Name the new shelf" : "Name your first shelf"}" enterkeyhint="done" autocomplete="off">`
            : `<button class="addline indent" id="newshelf">+ New shelf…</button>`}
          <button class="btn ink sheet-done" id="sheetdone">Done</button>
        </div>`;
      wrap.querySelectorAll("[data-shelf]").forEach(el => el.onclick = () => { S.shelve(el.dataset.shelf, bookIds, el.dataset.state !== "all"); draw(); });
      wrap.querySelector("#newshelf")?.addEventListener("click", () => draw(true));
      const name = wrap.querySelector("#shelfname");
      if (name) {
        if (naming) name.focus();
        name.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); name.blur(); } };
        name.onchange = () => { const t = name.value.trim(); if (!t) return; const sh = S.addShelf(t); S.shelve(sh.id, bookIds, true); draw(); };
      }
      wrap.querySelector(".sheetshade").onclick = close;
      wrap.querySelector("#sheetdone").onclick = close;
    };
    draw();
  }

  // ---- One of your own shelves: its books; "Choose books" ticks books on and off ----
  // A list's name (Library or a shelf) stays at the top while you scroll its books, muted so the books keep the focus.
  function stickHead() {
    const head = $(".shelfhead");
    new IntersectionObserver(([e]) => head.classList.toggle("stuck", !e.isIntersecting)).observe($(".stickhere"));
  }

  function shelf(id, mode = "", filter = "all") {
    const data = S.load(), sh = data.shelves[id];
    if (!sh || sh.deleted) return go("#/shelves");
    if (mode === "choose") return chooseBooks(sh, filter);
    const order = currentOrder(), books = sortBooks(M.booksOn(data, id), order);
    render(`${back("#/shelves", "Shelves")}
      <div class="stickhere" aria-hidden="true"></div>
      <div class="shelfhead"><h1 class="heading">${esc(sh.name)}</h1>
        <button class="icon shelfgear" id="shelfgear" aria-label="Shelf settings">${Fb.ui.GEAR}</button></div>
      ${books.length ? Fb.float.findHtml() : ""}
      <div class="sortline"><span data-count>${W.books(books.length)}</span>
        <span class="sortside">${books.length ? sortPicker(order) : ""}<a class="selectlink" href="#/shelf/${id}/choose">Choose books</a></span></div>
      <div class="rows slim">${books.length ? books.map(b => slimRow(b, indexKey(order, b), M.holding(data, b), onShelves(data, b, id))).join("")
        : `<p class="empty">Nothing on this shelf yet. <a class="inklink" href="#/shelf/${id}/choose">Choose books</a> to put on it.</p>`}</div>
      ${books.length > 12 ? indexBar(order, books) : ""}
      <div class="floatspace"></div>`, "shelf");
    // Finding on a shelf looks at its books; one line takes the same words to your whole library,
    // ticked, so you can put a bunch on the shelf at once (Abhi, 2026-12-21).
    if (books.length) Fb.float.find(books.length, { wider: { href: `#/shelf/${id}/choose`, text: t => `Find “${t}” in your whole library ›` } });
    else Fb.float.attach();
    wireIndex();
    wireSort(() => shelf(id));
    stickHead();
    $("#shelfgear").onclick = () => shelfSettings(sh);
  }

  // A shelf's settings, in a sheet: rename it, or remove it (its books stay in your library).
  function shelfSettings(sh) {
    const wrap = Fb.ui.openSheet();
    wrap.innerHTML = `<div class="sheetshade"></div>
      <div class="sheet" role="dialog" aria-label="Shelf settings">
        <h2 class="sheet-title">${esc(sh.name)}</h2>
        <p class="sheet-sub">${W.books(M.booksOn(S.load(), sh.id).length)}</p>
        <input class="field newshelf" id="shelfname" type="text" value="${esc(sh.name)}" enterkeyhint="done" autocomplete="off" aria-label="Shelf name">
        <button class="link danger" id="remove">remove this shelf</button>
        <button class="btn ink sheet-done" id="sheetdone">Done</button>
      </div>`;
    const name = wrap.querySelector("#shelfname");
    const done = () => { const t = name.value.trim(); if (t && t !== sh.name) S.renameShelf(sh.id, t); Fb.ui.closeSheet(); shelf(sh.id); };
    name.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); done(); } };
    wrap.querySelector(".sheetshade").onclick = done;
    wrap.querySelector("#sheetdone").onclick = done;
    Fb.ui.armTwice(wrap.querySelector("#remove"), "tap again to remove it. The books stay in your library.", () => { S.deleteShelf(sh.id); go("#/shelves"); });
  }

  // An automatic shelf fills itself, so its settings are only its name.
  const FILLS = { mine: "the books you own", borrowed: "the books you've borrowed and not returned",
    toget: "unread books that aren't yours yet", gone: "books you've read but no longer have" };
  function autoSettings([key, , usual], count, redraw) {
    const mine = M.autoName(S.load(), key);
    const wrap = Fb.ui.openSheet();
    wrap.innerHTML = `<div class="sheetshade"></div>
      <div class="sheet" role="dialog" aria-label="Shelf settings">
        <h2 class="sheet-title">${esc(mine || usual)}</h2>
        <p class="sheet-sub">${W.books(count)} · fills itself with ${FILLS[key]}</p>
        <input class="field newshelf" id="shelfname" type="text" value="${esc(mine || usual)}" enterkeyhint="done" autocomplete="off" aria-label="Shelf name">
        ${mine ? `<button class="link" id="usual">Use the usual name, ${esc(usual)}</button>` : ""}
        <button class="btn ink sheet-done" id="sheetdone">Done</button>
      </div>`;
    const name = wrap.querySelector("#shelfname");
    const close = () => { Fb.ui.closeSheet(); redraw(); };
    const done = () => { const t = name.value.trim(); if (t && t !== (mine || usual)) S.nameAuto(key, t === usual ? "" : t); close(); };
    name.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); done(); } };
    wrap.querySelector(".sheetshade").onclick = done;
    wrap.querySelector("#sheetdone").onclick = done;
    if (mine) wrap.querySelector("#usual").onclick = () => { S.nameAuto(key, ""); close(); };
  }

  // Your whole library with tick boxes; the shelf's books start ticked. Each tap saves.
  function chooseBooks(sh, filter) {
    if (!FILTERS.some(([k]) => k === filter)) filter = "all";
    const data = S.load(), order = currentOrder();
    const books = sortBooks(filter === "all" ? M.liveBooks(data) : M.groupByStatus(data)[filter], order);
    const countText = () => `${M.booksOn(S.load(), sh.id).length} on this shelf · tap to put on or take off`;
    render(`${back("#/")}
      <h1 class="heading">${esc(sh.name)}</h1>
      <nav class="tabs">${FILTERS.map(([k, t]) => `<a class="${k === filter ? "on" : ""}" href="#/shelf/${sh.id}/choose/${k}">${t}</a>`).join("")}</nav>
      ${Fb.float.findHtml()}
      <div class="sortline"><span class="picked">${countText()}</span><a class="done" href="#/shelf/${sh.id}">Done</a></div>
      <div class="rows slim">${books.length ? books.map(b => pickRow(b, indexKey(order, b), M.isOn(data, sh.id, b.id), M.holding(data, b), onShelves(data, b, sh.id))).join("") : `<p class="empty">Nothing here yet.</p>`}</div>
      ${books.length > 12 ? indexBar(order, books) : ""}
      <div class="floatspace"></div>`, "shelf");
    Fb.float.find(books.length, { float: false });
    wireIndex();
    $$(".pick-row").forEach(r => r.onclick = () => {
      const on = !r.classList.contains("on");
      S.shelve(sh.id, [r.dataset.id], on);
      r.classList.toggle("on", on); r.setAttribute("aria-checked", on);
      $(".picked").textContent = countText();
    });
  }

  // A book in the library: title, then author and one small dot per rating point on one quiet line,
  // and a faint word when the book isn't yours: borrowed, or to get. No arrow: the row is the button.
  const WHISPER = { borrowed: "borrowed", toget: "to get" };
  // A third, faint line names the shelves of your own the book is on (but not the one you're looking at).
  const onShelves = (data, b, exceptId) => M.shelvesFor(data, b.id).filter(s => s.id !== exceptId).map(s => s.name).join(" · ");
  // "From Anna · due back 8 January", one line per borrowed copy; in red once it's nearly due, like on Home.
  const loanLines = (data, b, today) => {
    const soon = new Set(M.dueSoon(data, today).map(x => x.copy.id));
    return M.copiesOf(data, b.id).map(c => [W.loanFrom(c), soon.has(c.id)]).filter(([text]) => text)
      .map(([text, due]) => `<div class="loan${due ? " due" : ""}">${esc(text)}</div>`).join("");
  };
  const slimBody = (b, holding, shelfNames = "", loan = "") => `<div class="t">${esc(b.title)}</div>
      <div class="a">${esc(b.author || "")}${WHISPER[holding] ? ` <span class="whisper">${WHISPER[holding]}</span>` : ""}${b.rating ? ` <span class="dots" aria-label="${b.rating} of 5">${"<i></i>".repeat(b.rating)}</span>` : ""}</div>
      ${loan}
      ${shelfNames ? `<div class="on-shelves">${esc(shelfNames)}</div>` : ""}`;
  // A series stands in the list as one row: its name, author, and how far you've read.
  // Under a status filter it shows as a whole: Unread while a volume is unread, Read once all are.
  function foldSeries(data, books, status) {
    const seen = new Set();
    for (let i = 0; i < books.length; i++) {
      const s = books[i].seriesId && data.series[books[i].seriesId];
      if (!s || s.deleted) continue;
      if (seen.has(s.id)) { books.splice(i--, 1); continue; }
      seen.add(s.id);
      if (status && M.seriesStatus(data, s) !== status) { books.splice(i--, 1); continue; }
      books[i] = Object.assign({}, books[i], { isSeries: true, series: s });
    }
  }
  function seriesRow(data, b, key) {
    const s = b.series, st = M.seriesState(data, s);
    const far = st.reading.length ? `reading ${st.reading[0]} of ${st.total}` : `read ${st.read.length} of ${st.total}`;
    return `<a class="slim-row" href="#/series/${s.id}" data-key="${esc(key)}" data-find="${esc(Fb.float.plain(s.name + " " + (s.author || "") + " " + b.title))}">
      <div class="t">${esc(s.name)}</div><div class="a">${esc(s.author || "")} <span class="whisper">series · ${far}</span></div></a>`;
  }
  const slimRow = (b, key, holding, shelfNames = "", loan = "") => `<a class="slim-row" href="#/book/${b.id}" data-key="${esc(key)}" data-find="${esc(Fb.float.plain(b.title + " " + (b.author || "")))}">
      ${slimBody(b, holding, shelfNames, loan)}</a>`;

  // The index down the right edge follows the sort: letters of the title or the author's surname,
  // years added for newest first, stars for highest rated. Tap or slide a thumb along it to jump.
  const initial = s => { const c = (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : "#"; };
  function indexKey(order, b) {
    if (order === "title") return initial(b.title.replace(/^(the|a|an)\s+/i, ""));
    if (order === "author") return initial(lastName(b.author));
    if (order === "rating") return b.rating ? "★".repeat(b.rating) : "–";
    return (b.addedAt || "").slice(0, 4) || "–";
  }
  function indexBar(order, books) {
    const have = new Set(books.map(b => indexKey(order, b)));
    const keys = order === "title" || order === "author" ? ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"] : [...have];
    const show = k => order === "newest" ? `’${k.slice(2)}` : k;
    return `<nav class="index ${order}" aria-label="Jump to">${keys.map(k =>
      `<a data-jump="${esc(k)}" class="${have.has(k) ? "" : "none"}" aria-label="${order === "rating" && k !== "–" ? `${k.length} of 5` : esc(k)}">${order === "rating" && k !== "–" ? starsText(k.length) : esc(show(k))}</a>`).join("")}</nav>`;
  }
  function wireIndex() {
    const bar = $(".index"); if (!bar) return;
    const jump = el => {
      if (!el || !el.dataset || el.dataset.jump === undefined || el.classList.contains("none")) return;
      const row = document.querySelector(`.slim-row[data-key="${CSS.escape(el.dataset.jump)}"]`);
      if (row) row.scrollIntoView({ block: "start" });
      $$(".index a.on").forEach(a => a.classList.remove("on")); el.classList.add("on");
    };
    bar.onclick = e => jump(e.target);
    bar.addEventListener("touchmove", e => { e.preventDefault(); const t = e.touches[0]; jump(document.elementFromPoint(t.clientX, t.clientY)); }, { passive: false });
  }
  const lastName = a => (a || "").split("&")[0].trim().split(/\s+/).pop() || "~";

  // The quiet line: status (when the filter doesn't say it already), where it came from, your copy.
  function meta(data, b, filter, today) {
    const st = M.status(data, b);
    const parts = [];
    if (filter === "all") parts.push(esc({ reading: "Reading now", unread: "Unread", read: "Read", abandoned: "Abandoned" }[st]));
    if (st === "read" && filter === "read") { const n = M.timesRead(data, b.id); if (n > 1) parts.push(esc(W.timesRead(n))); }
    if (b.from) parts.push(esc(b.from));
    const c = M.copiesOf(data, b.id)[0];
    if (c) parts.push(c.own === "borrowed" && c.due ? `borrowed, <span class="due">due ${esc(W.shortDay(c.due))}</span>` : c.own === "borrowed" ? "borrowed" : "owned");
    if (b.rating) parts.push(`<span class="st">${starsText(b.rating)}</span>`);
    return parts.join(" · ");
  }

  // ---- Shelves: the overview of what you have, what you've borrowed, what you still need ----
  function shelves() {
    const data = S.load(), all = M.liveBooks(data);
    const n = { mine: 0, borrowed: 0, toget: 0, gone: 0 };
    all.forEach(b => n[M.holding(data, b)]++);
    const due = all.map(b => M.copiesOf(data, b.id)[0]).filter(c => c && c.own === "borrowed" && c.due)
      .sort((x, y) => x.due.localeCompare(y.due))[0];
    const sub = { borrowed: due ? `next due back ${esc(W.shortDay(due.due))}` : "", toget: "unread, and not yours yet" };
    const own = M.shelvesList(data);
    render(`${back("#/", "Home")}
      <div class="stickhere" aria-hidden="true"></div><div class="shelfhead"><h1 class="heading">Shelves</h1></div>
      <div class="rows slim shelves">${SHELVES.map(([k, words]) => { const own = M.autoName(data, k);
        return `<a class="slim-row" href="#/library/${k}">${own
          ? `<div class="t">${esc(own)}</div><div class="a">${W.books(n[k])}${sub[k] ? ` · ${sub[k]}` : ""}</div>`
          : `<div class="t">${n[k]} ${words}</div>${sub[k] ? `<div class="a">${sub[k]}</div>` : ""}`}</a>`; }).join("")}</div>
      ${n.gone ? `<a class="aside golink" href="#/library/gone">${M.autoName(data, "gone") ? `${esc(M.autoName(data, "gone"))}: ${W.books(n.gone)}`
        : `${W.books(n.gone)} more you've read and given back, or never had`} ›</a>` : ""}
      ${label("Your shelves")}
      <div class="rows slim ownshelves">${own.map(sh => `<a class="slim-row" href="#/shelf/${sh.id}">
        <div class="t">${esc(sh.name)}</div><div class="a">${W.books(M.booksOn(data, sh.id).length)}</div></a>`).join("")}</div>
      <div id="newholder">${own.length ? `<button class="addline" id="newshelf">+ New shelf</button>`
        : `<p class="aside">Make shelves of your own, like <em>Next up</em> or <em>Swedish classics</em>. A book can be on as many as you like.</p><button class="addline" id="newshelf">+ New shelf</button>`}</div>`, "shelves");
    Fb.float.attach();
    stickHead();
    $("#newshelf").onclick = () => {
      $("#newholder").innerHTML = `<input class="field newshelf" id="shelfname" type="text" placeholder="Name the new shelf" enterkeyhint="done" autocomplete="off">`;
      const f = $("#shelfname"); f.focus();
      f.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); f.blur(); } };
      // A new shelf opens straight on choosing its books.
      f.onblur = () => { const t = f.value.trim(); if (t) go(`#/shelf/${S.addShelf(t).id}/choose`); else shelves(); };
    };
  }

  // ---- Tidy up: forgotten books, and books saved just as typed ----
  function tidy() {
    const data = S.load(), today = W.today();
    const old = M.forgotten(data, today), bare = M.missingDetails(data);
    const row = b => `<div class="tidy-row" data-id="${b.id}">
        <a class="body" href="#/book/${b.id}"><div class="t">${esc(b.title)}</div>${b.author ? `<div class="a">${esc(b.author)}</div>` : ""}
          <div class="m">Added ${esc(W.addedWhen((b.addedAt || "").slice(0, 10), today))}</div></a>
        <button class="keep">keep</button><button class="letgo">remove</button></div>`;
    render(`${back("#/", "Home")}
      <div class="stickhere" aria-hidden="true"></div><div class="shelfhead"><h1 class="heading">Tidy up</h1></div>
      ${old.length ? label("Unread, untouched for 6 months") + `<div class="rows tidyrows">${old.map(row).join("")}</div>
        <p class="aside">Tap a title if you've started or finished it.</p>` : ""}
      ${bare.length ? label("Saved as typed, no author yet") + `<div class="rows tidyrows">${bare.map(b => bookRow(b, "Find it in Open Library, or type the author", `#/fix/${b.id}`)).join("")}</div>` : ""}
      ${old.length || bare.length ? "" : `<p class="empty">Nothing to tidy. Everything has been looked at.</p>`}`, "tidy");
    Fb.float.attach();
    stickHead();

    $$(".tidy-row").forEach(el => {
      const id = el.dataset.id;
      el.querySelector(".keep").onclick = () => { S.updateBook(id, { keptAt: new Date().toISOString() }); done(el, "Kept", null); };
      // Removing takes the book out of your library, so it asks for a second tap (Abhi, 2026-12-20).
      Fb.ui.armTwice(el.querySelector(".letgo"), "tap again", () => done(el, "Removed from your library", S.deleteBook(id)));
    });
    // The row stays in place, quietly, with an undo, so nothing jumps under your thumb.
    function done(el, text, gone) {
      el.classList.add("done");
      el.querySelector(".keep").remove();
      const b = el.querySelector(".letgo");
      b.textContent = "undo"; b.className = "undo";
      el.querySelector(".m").textContent = text;
      b.onclick = () => {
        if (gone) S.undelete(gone); else S.updateBook(el.dataset.id, { keptAt: "" });
        tidy();
      };
    }
  }

  // ---- Activity: a diary of what happened, by month, one kind at a time if you like ----
  const KINDS = [["all", "All", null], ["reading", "Reading", ["started", "finished", "abandoned"]],
    ["added", "Added", ["added"]], ["loans", "Loans", ["borrowed", "returned"]]];
  function activity(filter = "all") {
    const kind = KINDS.find(([k]) => k === filter) || KINDS[0];
    const data = S.load();
    const items = M.activity(data).filter(a => !kind[2] || kind[2].includes(a.kind)).slice(0, 200);
    const months = new Map();
    for (const a of items) {
      const k = a.day.slice(0, 7);
      if (!months.has(k)) months.set(k, []);
      months.get(k).push(a);
    }
    const thisYear = W.today().slice(0, 4);
    render(`${back("#/", "Home")}
      <div class="stickhere" aria-hidden="true"></div><div class="shelfhead"><h1 class="heading">Activity</h1></div>
      <nav class="tabs">${KINDS.map(([k, t]) => `<a class="${k === kind[0] ? "on" : ""}" href="#/activity/${k}">${t}</a>`).join("")}</nav>
      ${items.length ? [...months].map(([k, list]) => label(k.slice(0, 4) === thisYear ? W.monthName(k + "-01") : W.month(k + "-01"))
        + `<div class="diary">${list.map(a => `<a class="entry" href="#/book/${a.book.id}"><span class="d">${+a.day.slice(8, 10)}</span><span>${sentence(a)}</span></a>`).join("")}</div>`).join("")
        : `<p class="empty">${kind[2] ? "Nothing of this kind yet." : "Nothing yet. What you add, start and finish shows up here."}</p>`}`, "activity");
    Fb.float.attach();
    stickHead();
  }
  function sentence(a) {
    const t = `<em>${esc(a.book.title)}</em>`, on = a.reading ? esc(W.medium(a.reading.medium)) : "";
    const stars = a.kind === "finished" && a.book.rating ? `, <span class="st">${starsText(a.book.rating)}</span>` : "";
    switch (a.kind) {
      case "added": return `Added ${t}${a.book.from ? ` · ${esc(a.book.from)}` : ""}`;
      case "started": return `Started ${t}${a.nth > 1 ? " again" : ""}${on ? " " + on : ""}`;
      case "finished": return `Finished ${t}${on ? " " + on : ""}${stars}`;
      case "abandoned": return `Abandoned ${t}${a.nth > 1 ? ` for the ${esc(W.nthTime(a.nth))}` : ""}`;
      case "returned": return `Returned ${t}`;
      case "borrowed": return `Borrowed ${t}${a.copy.lender ? ` from ${esc(a.copy.lender)}` : ""}${a.copy.due ? `, due ${esc(W.dayThisYear(a.copy.due))}` : ""}`;
    }
    return t;
  }

  // ---- Stats: one year, one number, and a diary of what you read ----
  function stats(year) {
    const data = S.load();
    const y = /^\d{4}$/.test(year || "") ? year : W.today().slice(0, 4);
    const s = M.stats(data, y);
    const prev = String(+y - 1), next = String(+y + 1);
    const hasPrev = s.years.some(x => x < y), hasNext = y < W.today().slice(0, 4);
    const max = Math.max(1, ...s.months);
    const media = s.media.slice(0, 3).map(([m, n]) => `${esc(W.medium(m).replace(/^(on|as) (the |an |a )?/, "$2"))} (${n})`);
    const from = s.sources.slice(0, 2).map(([f, n]) => `${esc(f)} (${n})`);

    render(`${back("#/", "Home")}
      <h1 class="heading">Stats</h1>
      <div class="yearline"><span class="year">${y}</span>
        ${hasPrev ? `<a class="quiet" href="#/stats/${prev}">‹ ${prev}</a>` : ""}${hasNext ? `<a class="quiet" href="#/stats/${next}">${next} ›</a>` : ""}</div>
      <div class="big">${s.read}</div>
      <div class="lead">${s.read === 1 ? "book" : "books"} read${s.again ? `, ${s.again} of them again` : ""}</div>
      <div class="bars" aria-hidden="true">${s.months.map((n, k) => `<div class="bar"><i style="height:${Math.round(n / max * 100)}%"></i><span>${W.MONTHS[k][0]}</span></div>`).join("")}</div>
      ${s.rating ? fact("Your average rating", `${starsText(Math.round(s.rating))} <span class="of">${s.rating} of 5</span>`) : ""}
      ${media.length ? fact("Mostly on", W.list(media)) : ""}
      ${from.length ? fact("Mostly from", W.list(from)) : ""}
      ${s.abandoned ? fact("Abandoned", W.books(s.abandoned)) : ""}
      ${s.finished.length ? label(`Read in ${y}`) + `<div class="readlist">${s.finished.map(({ reading, book }) => `<a class="read-row" href="#/book/${book.id}">
          <span class="mo">${W.shortMonth(reading.end)}</span><span class="body"><span class="t">${esc(book.title)}</span>${book.author ? `<span class="a">${esc(book.author)}</span>` : ""}</span>
          <span class="st">${starsText(book.rating)}</span></a>`).join("")}</div>` : `<p class="empty">Nothing finished in ${y} yet.</p>`}
      <div class="foot"></div>`, "stats");
    Fb.float.attach();
  }
  const fact = (k, v) => `<div class="fact"><div class="k">${esc(k)}</div><div class="v">${v}</div></div>`;

  Fb.screens = Object.assign(Fb.screens || {}, { library, shelves, shelf, tidy, activity, stats });
  Fb.shelfSheet = shelfSheet;
})(globalThis.Fb = globalThis.Fb || {});
