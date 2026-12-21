// A book: title and author are the focus, with one clear action under them.
// Below, quietly: your rating, the shelves it's on, your copies, each time you've read it, and where it came from.
(function (Fb) {
  const { esc, render, go, $, $$, back, label, CHEVRON } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;

  function book(id, flash, madeId) {
    const data = S.load(), today = W.today();
    const b = data.books[id];
    if (!b || b.deleted) return go("#/");
    const st = M.status(data, b);
    const readings = M.readingsOf(data, id);
    const open = readings.find(r => !r.outcome);
    const copies = M.copiesOf(data, id);
    const givenBack = M.returnedOn(data, today, id);
    const loans = M.pastLoans(data, id, today);
    const prev = Fb.nav.prev();
    const onShelves = M.shelvesFor(data, id);

    const actions = open
      ? `<button class="btn ink" id="finish">I finished it</button><button class="btn plain" id="abandon">I abandoned it</button>`
      : `<a class="btn ink" href="#/start/${id}">${readings.length ? "Read it again" : "Start reading"}</a>${readings.length ? ""
        // A book you read before you kept it here (scanned off your shelf, say): one tap, no date needed.
        : `<button class="btn plain" id="readbefore">I've read it</button>`}`;

    render(`${back(prev.href, prev.text)}
      <h1 class="title${b.title.length > 30 ? " long" : ""}">${esc(b.title)}</h1>
      ${b.author ? `<div class="author">${esc(b.author)}</div>` : `<a class="author missing" href="#/fix/${id}">add author</a>`}
      ${Fb.series.volumeLine(id)}
      <div class="status">${esc(statusLine(data, b, st, open, today))} · <a class="quiet" href="#/edit/${id}">edit</a></div>
      ${flash ? `<div class="flash">${esc(flash)} <button class="link" id="undo">undo</button></div>` : ""}
      <div class="actions">${actions}</div>

      ${label("Your rating")}
      <div class="rate" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map(n =>
        `<button class="star${n <= (b.rating || 0) ? " on" : ""}" data-n="${n}" role="radio" aria-checked="${n === b.rating}" aria-label="${n} of 5"><i></i></button>`).join("")}</div>

      ${label("Shelves")}
      ${onShelves.length ? `<div class="shelfnames">${onShelves.map(sh => `<a href="#/shelf/${sh.id}">${esc(sh.name)}</a>`).join(`<span class="sep"> · </span>`)}</div>` : ""}
      <button class="addline" id="toshelf">${onShelves.length ? "Change shelves" : "+ Put on a shelf"}</button>

      ${label(copies.length > 1 ? "Your copies" : "Your copy")}
      ${copies.map(c => c.own === "borrowed"
        // A borrowed copy has its one-tap Returned right on the row; the rest of the row opens the copy.
        ? `<div class="item"><a class="body" href="#/copy/${id}/${c.id}"><div class="t-sans">${esc(W.format(c.format))}</div>
            <div class="m">${copyMeta(c, today)}</div></a><button class="pill" data-return="${c.id}">Returned</button></div>`
        : `<a class="item" href="#/copy/${id}/${c.id}"><div class="body"><div class="t-sans">${esc(W.format(c.format))}</div>
            <div class="m">${copyMeta(c, today)}</div></div>${CHEVRON}</a>`).join("")}
      ${givenBack.map(c => `<div class="item gone"><div class="body"><div class="t-sans">${esc(W.format(c.format))}</div>
        <div class="m">Returned today · <button class="undo" data-unreturn="${c.id}">undo</button></div></div></div>`).join("")}
      ${copies.length || givenBack.length ? "" : `<div class="m none">You don't have it.</div>`}
      <a class="addline" href="#/copy/${id}/new">+ Add a copy</a>

      ${loans.length ? label("Past loans") + loans.map(c => `<a class="item past" href="#/copy/${id}/${c.id}"><div class="body">
        <div class="t-sans">${esc(W.format(c.format))}${c.format ? ", borrowed" : "Borrowed"}</div><div class="m">${esc(W.loan(c))}</div></div>${CHEVRON}</a>`).join("") : ""}

      ${readings.length ? label("Readings") + readings.map(r => {
        const nth = readings.length - readings.indexOf(r);
        return `<a class="item" href="#/reading/${r.id}"><div class="body"><div class="t-sans">${esc(W.readingWhen(r))}</div><div class="m">${esc(W.readingMeta(r, nth))}</div></div></a>`;
      }).join("") : ""}

      ${label("Came from")}
      ${b.from ? `<a class="item" href="#/edit/${id}/from"><div class="body"><div class="t">${esc(b.from)}</div></div></a>`
               : `<a class="addline" href="#/edit/${id}/from">+ Where did it come from?</a>`}
      <div class="foot"></div>`, "book");
    Fb.float.attach();

    Fb.series.wireVolumeLine(id, () => book(id));
    $("#toshelf").onclick = () => Fb.shelfSheet([id], () => book(id));
    $$("[data-return]").forEach(el => el.onclick = () => { S.returnCopy(el.dataset.return, today); book(id); });
    $$("[data-unreturn]").forEach(el => el.onclick = () => { S.unreturnCopy(el.dataset.unreturn); book(id); });
    $$(".star").forEach(el => el.onclick = () => {
      const n = +el.dataset.n;
      S.updateBook(id, { rating: n === b.rating ? 0 : n });
      book(id);
    });
    if (open) {
      $("#finish").onclick = () => end(id, open, "finished");
      $("#abandon").onclick = () => end(id, open, "abandoned");
    }
    if ($("#readbefore")) $("#readbefore").onclick = () => {
      const r = S.addReading({ bookId: id, outcome: "finished" });
      book(id, "Marked as read.", r.id);
    };
    // Undo: a reading that was just finished opens again; one marked read just now goes.
    if (flash && $("#undo")) $("#undo").onclick = () => {
      if (madeId) S.deleteReading(madeId);
      else { const r = M.lastEnded(S.load(), id); if (r) S.updateReading(r.id, { end: "", outcome: null }); }
      book(id);
    };
  }

  // One tap: the reading ends today. A wrong date is fixed from the reading itself.
  function end(id, reading, outcome) {
    S.updateReading(reading.id, { end: W.today(), outcome });
    book(id, outcome === "finished" ? "Finished today." : "Abandoned today.");
  }

  function statusLine(data, b, st, open, today) {
    if (st === "reading") {
      const nth = M.readingsOf(data, b.id).length;
      return ["Reading", open.start ? `day ${M.daysBetween(open.start, today) + 1}` : "", W.medium(open.medium), nth > 1 ? W.nthTime(nth) : ""].filter(Boolean).join(" · ");
    }
    if (st === "unread") return ["Unread", b.addedAt ? `added ${W.dayThisYear(b.addedAt.slice(0, 10))}` : ""].filter(Boolean).join(" · ");
    const last = M.lastEnded(data, b.id);
    if (st === "abandoned") return ["Abandoned", last.end ? W.month(last.end) : ""].filter(Boolean).join(" · ");
    const n = M.timesRead(data, b.id);
    return [W.capital(W.timesRead(n) || "read"), last.end ? `last finished ${W.month(last.end)}` : ""].filter(Boolean).join(" · ");
  }

  function copyMeta(c, today) {
    if (c.own !== "borrowed") return "Owned";
    const who = `Borrowed${c.lender ? ` from ${esc(c.lender)}` : ""}`;
    if (!c.due) return who;
    const n = M.daysBetween(today, c.due);
    return `${who} · due back <span class="due">${esc(W.dayThisYear(c.due))}</span>${n <= 3 ? ` (${esc(W.inDays(n))})` : ""}`;
  }

  Fb.screens = Object.assign(Fb.screens || {}, { book });
})(globalThis.Fb = globalThis.Fb || {});
