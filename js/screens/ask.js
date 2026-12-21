// The small screens that ask or change one thing: the format a reading is on, a copy,
// a reading's dates, a book's details, a book saved as typed, and "added" after adding.
// Each has one obvious next step bottom left (an ink button, or a tap that answers), and the way
// out bottom right: "never mind", or "undo" on Added. Removing anything says "remove this …" and asks twice.
(function (Fb) {
  const { esc, render, go, $, $$, armTwice, label, CHECK } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;

  const chips = (name, options, current) => `<div class="chips" data-name="${name}">${options.map(([value, text]) =>
    `<button type="button" class="chip${value === current ? " on" : ""}" data-value="${esc(value)}">${esc(text)}</button>`).join("")}</div>`;
  // Chips act as a pick-one; tapping the chosen one again clears it when `clearable`.
  function wireChips(name, onPick, clearable = false) {
    const box = $(`.chips[data-name="${name}"]`);
    if (!box) return;
    box.querySelectorAll(".chip").forEach(el => el.onclick = () => {
      const was = el.classList.contains("on");
      box.querySelectorAll(".chip").forEach(c => c.classList.remove("on"));
      if (!(was && clearable)) el.classList.add("on");
      onPick(was && clearable ? null : el.dataset.value);
    });
  }
  const leave = href => `<a class="exit" href="${href}">never mind</a>`;

  // ---- Start a reading: "What are you reading it on?" One tap starts it today. ----
  function start(id) {
    const data = S.load(), b = data.books[id];
    if (!b || b.deleted) return go("#/");
    if (M.openReading(data, id)) return go(`#/book/${id}`);
    const nth = M.readingsOf(data, id).length + 1;
    const { media, first, hint } = mediaChoices(data, id);

    render(`<div class="context">${esc(b.title)}${nth > 1 ? ` · ${W.ordinal(nth).toLowerCase()} reading` : ""}</div>
      <h1 class="ask">What are you reading it on?</h1>
      <div class="chips start">${media.map(([value, text]) => `<button type="button" class="chip${value === first ? " first" : ""}" data-value="${value}">${esc(text)}${hint(value) ? ` <span class="hint">${esc(hint(value))}</span>` : ""}</button>`).join("")}</div>
      <p class="aside">It starts today. You can change either later from the book.</p>
      <div class="grow"></div>
      <div class="bottom">${leave(`#/book/${id}`)}</div>`, "ask");

    $$(".chips.start .chip").forEach(el => el.onclick = () => {
      S.addReading({ bookId: id, start: W.today(), medium: el.dataset.value });
      go("#/");
    });
  }

  // The kind of copy a new book likely is: what the scanned edition says, else the kind you added last.
  function likelyFormat(data, b) {
    if (b.binding) return b.binding;
    const last = Object.values(data.copies).filter(c => !c.deleted && c.format).sort((x, y) => (y.addedAt || "").localeCompare(x.addedAt || ""))[0];
    return last ? last.format : "";
  }

  // What a book is likely read on: the media its copies suit come first, then the one you used last.
  // hint(value) says why it's first: "your paperback", or "last time".
  function mediaChoices(data, id) {
    const mine = new Map();   // medium → "your paperback"
    for (const c of M.copiesOf(data, id)) for (const m of (W.MEDIA_FOR[c.format] || [])) if (!mine.has(m)) mine.set(m, `your ${W.format(c.format).toLowerCase()}`);
    const lastUsed = Object.values(data.readings).filter(r => !r.deleted && r.medium).sort((x, y) => y.updatedAt.localeCompare(x.updatedAt))[0];
    const media = [...W.MEDIA].sort((x, y) => (mine.has(y[0]) - mine.has(x[0])));
    const first = mine.size ? media[0][0] : lastUsed && lastUsed.medium;
    const hint = v => mine.get(v) || (v === first ? "last time" : "");
    return { media, first, hint };
  }

  // ---- A copy: format, owned or borrowed, and when it's due back ----
  function copy(bookId, copyId) {
    const data = S.load(), b = data.books[bookId];
    if (!b || b.deleted) return go("#/");
    const isNew = copyId === "new";
    const c = isNew ? { format: "", own: "owned", lender: M.LIBRARY, due: "", borrowed: "", returned: "" } : data.copies[copyId];
    if (!c || c.deleted) return go(`#/book/${bookId}`);
    const borrowed = c.borrowed || (isNew ? W.today() : M.borrowedOn(c));
    const st = { format: c.format, own: c.own, lender: c.lender || "", borrowed, due: c.due || (isNew ? M.addDays(borrowed, 21) : ""), returned: c.returned || "" };
    const known = M.lenders(data).slice(0, 4);
    if (st.lender && !known.includes(st.lender)) known.push(st.lender);

    render(`<div class="context">${esc(b.title)}</div>
      <h1 class="ask">${isNew ? "Which copy do you have?" : W.format(c.format)}</h1>
      ${label("What it is")}${chips("format", W.FORMATS, st.format)}
      ${label("Is it yours?")}${chips("own", [["owned", "I own it"], ["borrowed", "Borrowed"]], st.own)}
      <div id="due" ${st.own === "borrowed" ? "" : "hidden"}>
        ${label("From")}
        ${chips("lender", known.map(n => [n, n]), st.lender)}
        <input class="field" id="lenderName" type="text" autocomplete="off" placeholder="Someone else…" aria-label="Borrowed from">
        ${label("Borrowed on")}
        <input class="field date" id="borrowedDate" type="date" value="${st.borrowed}" aria-label="Borrowed on">
        ${label("Due back")}
        <div id="dueSet" ${st.due ? "" : "hidden"}>
          <input class="field date" id="dueDate" type="date" value="${st.due}" aria-label="Due back">
          <button class="link" id="noDue">no due date</button>
          <a class="addline" id="cal" href="#" ${st.returned ? "hidden" : ""}>+ Add to calendar, with a reminder 3 days before</a>
        </div>
        <button class="addline" id="setDue" ${st.due ? "hidden" : ""}>No due date · + set one</button>
        ${label("Returned on")}
        <input class="field date" id="returnedDate" type="date" value="${st.returned}" aria-label="Returned on">
        <div class="m">Leave empty while you still have it.</div>
      </div>
      <div class="grow"></div>
      <div class="bottom">
        <span class="row-actions"><button class="btn ink" id="save">${isNew ? "Add" : "Done"}</button>
        ${isNew ? "" : `<button class="link danger" id="remove">remove this copy</button>`}</span>
        ${leave(`#/book/${bookId}`)}</div>`, "ask");

    const cal = $("#cal");
    const refreshCal = () => { if (!st.due) return; cal.href = Fb.calendar.href(b, st.due); cal.setAttribute("download", "fairbairn-due.ics"); };
    wireChips("format", v => { st.format = v || ""; }, true);
    wireChips("own", v => { st.own = v; $("#due").hidden = v !== "borrowed"; });
    $("#dueDate").onchange = e => { st.due = e.target.value; refreshCal(); };
    const showDue = on => { $("#dueSet").hidden = !on; $("#setDue").hidden = on; };
    $("#noDue").onclick = () => { st.due = ""; showDue(false); };
    $("#setDue").onclick = () => { st.due = M.addDays(st.borrowed || W.today(), 21); $("#dueDate").value = st.due; refreshCal(); showDue(true); };
    wireChips("lender", v => {
      st.lender = v || ""; $("#lenderName").value = "";
      // A library sets a due date; a friend usually doesn't.
      if (isNew) { st.due = v === M.LIBRARY ? M.addDays(st.borrowed || W.today(), 21) : ""; $("#dueDate").value = st.due; refreshCal(); showDue(!!st.due); }
    }, true);
    $("#lenderName").oninput = e => {
      st.lender = e.target.value.trim();
      $$('.chips[data-name="lender"] .chip').forEach(x => x.classList.remove("on"));
      if (isNew && st.lender && st.due) { st.due = ""; showDue(false); }
    };
    $("#borrowedDate").onchange = e => { st.borrowed = e.target.value; };
    $("#returnedDate").onchange = e => { st.returned = e.target.value; cal.hidden = !!st.returned; };
    refreshCal();
    $("#save").onclick = () => {
      const loan = st.own === "borrowed";
      const rec = { format: st.format, own: st.own, lender: loan ? st.lender : "", due: loan ? st.due : "", borrowed: loan ? st.borrowed : "", returned: loan ? st.returned : "" };
      if (isNew) S.addCopy(Object.assign({ bookId }, rec)); else S.updateCopy(copyId, rec);
      go(`#/book/${bookId}`);
    };
    if (!isNew) armTwice($("#remove"), "tap again to remove it", () => { S.deleteCopy(copyId); go(`#/book/${bookId}`); });
  }

  // ---- A reading: what it was on, when it started and ended ----
  function reading(rid) {
    const data = S.load(), r = data.readings[rid], b = r && data.books[r.bookId];
    if (!r || r.deleted || !b) return go("#/");
    const st = { medium: r.medium, start: r.start, end: r.end, outcome: r.outcome };
    render(`<div class="context">${esc(b.title)}</div>
      <h1 class="ask">${esc(W.readingWhen(r))}</h1>
      ${label("On")}${chips("medium", W.MEDIA, st.medium)}
      ${label("Started")}<input class="field date" id="start" type="date" value="${st.start}" max="${W.today()}" aria-label="Started">
      ${r.outcome ? label("How it ended") + chips("outcome", [["finished", "Finished"], ["abandoned", "Abandoned"]], st.outcome)
        + label("Ended") + `<input class="field date" id="end" type="date" value="${st.end}" max="${W.today()}" aria-label="Ended">` : ""}
      <div class="grow"></div>
      <div class="bottom"><span class="row-actions"><button class="btn ink" id="save">Done</button>
        <button class="link danger" id="forget">remove this reading</button></span>${leave(`#/book/${b.id}`)}</div>`, "ask");
    wireChips("medium", v => { st.medium = v || ""; }, true);
    wireChips("outcome", v => { st.outcome = v; });
    $("#save").onclick = () => {
      S.updateReading(rid, { medium: st.medium, start: $("#start").value, end: r.outcome ? $("#end").value : "", outcome: st.outcome });
      go(`#/book/${b.id}`);
    };
    armTwice($("#forget"), "tap again to remove it", () => { S.deleteReading(rid); go(`#/book/${b.id}`); });
  }

  // ---- A book's details: title, author, where it came from ----
  function edit(id, focus) {
    const data = S.load(), b = data.books[id];
    if (!b || b.deleted) return go("#/");
    render(`<div class="context">Edit</div>
      <textarea class="field title-field" id="title" rows="1" placeholder="Title" aria-label="Title">${esc(b.title)}</textarea>
      ${b.seriesId ? "" : `<div class="m hint-under">A volume of a series? End the title with its number, like “Vol. 25”, and the book offers to make it one.</div>`}
      <input class="field author-field" id="author" placeholder="Author" value="${esc(b.author || "")}" aria-label="Author">
      ${label("Came from")}
      <input class="field" id="from" placeholder="In your own words, like “Anna recommended it”" value="${esc(b.from || "")}" aria-label="Where it came from">
      <div id="fromChips"></div>
      <div class="grow"></div>
      <div class="bottom"><span class="row-actions"><button class="btn ink" id="save">Done</button>
        <button class="link danger" id="delete">remove this book</button></span>${leave(`#/book/${id}`)}</div>`, "ask");
    const t = $("#title"), from = $("#from");
    const fit = () => { t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; };
    t.oninput = fit; fit();
    const drawChips = () => {
      const all = M.sourceChoices(S.load(), "", W.today());
      const typed = all.some(s => M.fold(s) === M.fold(from.value)) ? "" : from.value;   // an exact answer shows them all
      $("#fromChips").innerHTML = chips("from", M.sourceChoices(S.load(), typed, W.today()).map(s => [s, s]), from.value.trim());
      wireChips("from", v => { from.value = v || ""; });
    };
    from.oninput = drawChips; drawChips();
    if (focus === "from") from.focus();
    $("#save").onclick = () => {
      const title = t.value.replace(/\s+/g, " ").trim();
      if (!title) return t.focus();
      const author = $("#author").value.trim();
      S.updateBook(id, { title, author, from: M.canonicalSource(S.load(), from.value, W.today()), asTyped: b.asTyped && !author });
      go(`#/book/${id}`);
    };
    armTwice($("#delete"), "tap again to remove it", () => { S.deleteBook(id); go("#/"); });
  }

  // ---- A book saved as typed: "Is it one of these?" ----
  function fix(id) {
    const b = S.load().books[id];
    if (!b || b.deleted) return go("#/tidy");
    render(`<div class="context">Saved as typed, no author yet</div>
      <h1 class="title">${esc(b.title)}</h1>
      <h2 class="ask small">Is it one of these?</h2>
      <div id="matches" class="results"><div class="looking">Looking in Open Library…</div></div>
      ${label("Or type the author")}
      <input class="field" id="author" placeholder="Author" aria-label="Author">
      <div class="grow"></div>
      <div class="bottom"><button class="btn ink" id="save" hidden>Done</button>${leave(Fb.nav.prev().href)}</div>`, "ask");
    const author = $("#author");
    author.oninput = () => { $("#save").hidden = !author.value.trim(); };
    $("#save").onclick = () => { S.updateBook(id, { author: author.value.trim(), asTyped: false }); go(Fb.nav.prev().href); };
    Fb.catalogue.find(b.title).then(found => {
      const box = $("#matches");
      if (!box) return;
      box.innerHTML = found.length ? found.map((m, k) => `<button class="hit" data-k="${k}"><div class="body"><div class="t">${esc(m.title)}</div>
        <div class="a">${esc([m.author, m.year].filter(Boolean).join(" · "))}</div></div></button>`).join("")
        : `<div class="looking">Nothing found. Type the author below, or leave it.</div>`;
      box.querySelectorAll("[data-k]").forEach(el => el.onclick = () => {
        const m = found[+el.dataset.k];
        S.updateBook(id, { title: m.title, author: m.author, year: m.year, olKey: m.olKey, asTyped: false });
        go(Fb.nav.prev().href);
      });
    });
  }

  // ---- Just added: saved already; anything else is optional, and it closes by itself ----
  // From the scanner (from = "scan"), "Scan another" brings the camera straight back.
  function added(id, from) {
    const data = S.load(), b = data.books[id], scanning = from === "scan";
    if (!b || b.deleted) return go("#/");
    const sources = M.sourceChoices(data, "", W.today(), 3);
    // A volume of a series you keep files itself; "Not part of it?" under the author undoes that.
    const filed = S.autoFile(id) || (b.seriesId && data.series[b.seriesId]);
    render(`<div class="context ok">${CHECK} Added to ${filed ? esc(filed.name) : "Unread"}</div>
      <h1 class="title">${esc(b.title)}</h1>
      ${b.author ? `<div class="author">${esc(b.author)}</div>` : ""}
      <div id="volline">${Fb.series.volumeLine(id, true)}</div>
      ${b.via === "Google Books" ? `<div class="m">Details from Google Books · Powered by Google</div>` : ""}
      <p class="aside">Anything else? Skip if you like.</p>
      ${chips("status", [["reading", "I'm reading it"], ["read", "I've read it"]], "")}
      <div id="more" class="more" hidden></div>
      ${chips("copy", [["owned", "I own it"], ["borrowed", "Borrowed"]], "")}
      <div id="copymore" class="more" hidden></div>
      ${chips("from", sources.map(s => [s, s]), "")}
      <div class="grow"></div>
      <div class="bottom"><div class="row-actions"><button class="btn ink" id="done">Done</button>${scanning ? `<button class="btn plain" id="again">Scan another</button>` : ""}</div><button class="exit" id="undo">undo</button></div>
      <div class="closing" id="closing">closes by itself in a few seconds</div>`, "added");

    // Reading it: on what (your copy's medium or the last one used, already picked). Read it: when,
    // if it was just now; otherwise it has no date, as before. Both stay optional.
    const { media, first } = mediaChoices(data, id);
    const st = { status: null, copy: null, from: null, medium: first || "", when: "" };
    let timer = setTimeout(finish, 6000);
    const touched = () => { clearTimeout(timer); const c = $("#closing"); if (c) c.remove(); };
    wireChips("status", v => { st.status = v; touched(); showMore(); }, true);
    function showMore() {
      const more = $("#more");
      more.hidden = !st.status;
      if (st.status === "reading") { more.innerHTML = chips("medium", W.MEDIA, st.medium); wireChips("medium", v => { st.medium = v || ""; }, true); }
      if (st.status === "read") { more.innerHTML = chips("when", [["today", "Just finished"], ["", "A while ago"]], st.when); wireChips("when", v => { st.when = v || ""; }); }
    }
    // Own it or borrowed: which kind of copy, the likely one already picked (the scanned edition's
    // binding, or else the kind you added last), so the copy needs no trip to the book's page.
    st.format = likelyFormat(data, b);
    wireChips("copy", v => {
      st.copy = v; touched();
      const more = $("#copymore");
      more.hidden = !v;
      if (v) { more.innerHTML = chips("format", W.FORMATS, st.format); wireChips("format", f => { st.format = f || ""; }, true); }
    }, true);
    wireChips("from", v => { st.from = v; touched(); }, true);
    // Choosing a series stops the screen closing by itself; the line and the heading follow the choice.
    const volLine = () => Fb.series.wireVolumeLine(id, () => {
      const d = S.load(), s = d.books[id] && d.books[id].seriesId && d.series[d.books[id].seriesId];
      $(".context.ok").innerHTML = `${CHECK} Added to ${s && !s.deleted ? esc(s.name) : "Unread"}`;
      $("#volline").innerHTML = Fb.series.volumeLine(id, true); volLine();
    });
    volLine();
    $("#volline").addEventListener("click", touched, true);

    function finish(next) {
      clearTimeout(timer);
      if (Fb.ui.app.dataset.view !== "added") return;   // left already
      if (st.status === "reading") S.addReading({ bookId: id, start: W.today(), medium: st.medium });
      if (st.status === "read") S.addReading(st.when === "today" ? { bookId: id, end: W.today(), outcome: "finished" } : { bookId: id, outcome: "finished" });
      if (st.copy) S.addCopy(st.copy === "borrowed" ? { bookId: id, own: "borrowed", format: st.format, borrowed: W.today(), due: M.addDays(W.today(), 21) } : { bookId: id, own: "owned", format: st.format });
      if (st.from) S.updateBook(id, { from: st.from });
      go(next || Fb.nav.prev().href);   // back to where you were adding from
    }
    $("#done").onclick = () => finish();
    if (scanning) $("#again").onclick = () => finish("#/scan");
    $("#undo").onclick = () => { clearTimeout(timer); S.deleteBook(id); go("#/"); };
  }

  Fb.screens = Object.assign(Fb.screens || {}, { start, copy, reading, edit, fix, added });
})(globalThis.Fb = globalThis.Fb || {});
