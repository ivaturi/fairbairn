// The one box for finding and adding books: at the bottom of Home, and following you on other pages (js/float.js).
// Tapping it turns the screen it sits on into search: the box moves to the top (by CSS only,
// so the keyboard stays up), everything else hides, and results appear under it.
// Results: your authors, your titles, then books from Open Library to add with one tap,
// then "just as typed", which saves the words as they are (offline, or not in the catalogue).
(function (Fb) {
  const { esc, app, go, label, CHEVRON } = Fb.ui, M = Fb.model, S = Fb.store, W = Fb.words;

  // The red button beside the box: scan a book's barcode (js/screens/scan.js).
  const BARCODE = `<svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true" fill="currentColor"><rect x="0" y="0" width="2" height="16"/><rect x="3.5" y="0" width="1" height="16"/><rect x="6" y="0" width="2.5" height="16"/><rect x="10" y="0" width="1" height="16"/><rect x="12.5" y="0" width="2" height="16"/><rect x="16" y="0" width="1" height="16"/><rect x="18.5" y="0" width="1" height="16"/><rect x="21" y="0" width="1" height="16"/></svg>`;
  const SCAN = `<a class="scan" href="#/scan" aria-label="Scan a barcode">${BARCODE}</a>`;

  const html = () => `<div class="searchwrap">
      <div class="searchbar">
        <input id="q" type="search" placeholder="Search, or add a book" autocomplete="off" autocapitalize="sentences" enterkeyhint="search" aria-label="Search, or add a book">
        ${SCAN}<button class="cancel" id="cancel" type="button">cancel</button>
      </div>
      <div id="results" class="results"></div>
    </div>`;

  function wire() {
    const q = app.querySelector("#q"), results = app.querySelector("#results");
    let timer = 0, online = [], asked = "";

    const open = () => { app.classList.add("searching"); window.scrollTo(0, 0); };
    const close = () => { q.value = ""; results.innerHTML = ""; online = []; app.classList.remove("searching"); q.blur(); };
    q.addEventListener("focus", open);
    app.querySelector("#cancel").onclick = close;

    function draw() {
      const text = q.value.trim();
      if (!text) { results.innerHTML = ""; return; }
      const data = S.load();
      const { authors, titles } = M.search(data, text);
      const fresh = online.filter(m => !M.findSame(data, m));
      let out = "";
      if (authors.length) {
        out += label(authors.length > 1 ? "Authors" : "Author") + authors.map(a => `<button class="hit" data-author="${esc(a.name)}">
          <div class="body"><div class="t">${esc(a.name)}</div><div class="m">${W.books(a.books.length)} · ${esc(a.books.slice(0, 3).map(b => b.title).join(", "))}${a.books.length > 3 ? "…" : ""}</div></div>${CHEVRON}</button>`).join("");
      }
      if (titles.length) {
        out += label(titles.length > 1 ? "Titles" : "Title") + titles.slice(0, 8).map(b => `<a class="hit" href="#/book/${b.id}">
          <div class="body"><div class="t">${esc(b.title)}</div>${b.author ? `<div class="a">${esc(b.author)}</div>` : ""}<div class="m">${esc(statusLine(data, b))}</div></div>${CHEVRON}</a>`).join("");
      }
      if (fresh.length) {
        out += label("Not in your library · tap to add") + fresh.map((m, k) => `<button class="hit add" data-k="${k}">
          <span class="plus" aria-hidden="true">+</span><div class="body"><div class="t">${esc(m.title)}</div><div class="a">${esc([m.author, m.year].filter(Boolean).join(" · "))}</div></div></button>`).join("");
      } else if (asked !== text) {
        out += `<div class="looking">Looking in Open Library…</div>`;
      }
      out += `<button class="hit typed" id="typed"><span class="plus" aria-hidden="true">+</span><div class="body"><div class="t-sans">Add “${esc(text)}” just as typed</div>
        ${M.parseVolume(text) ? "" : `<div class="m">A volume of a series? Add its number, like “Vol. 25”.</div>`}</div></button>`;
      results.innerHTML = out;

      results.querySelectorAll("[data-author]").forEach(el => el.onclick = () => { q.value = el.dataset.author; online = []; asked = ""; lookup(); draw(); q.focus(); });
      results.querySelectorAll("[data-k]").forEach(el => el.onclick = () => add(fresh[+el.dataset.k]));
      results.querySelector("#typed").onclick = () => add({ title: text, author: "", asTyped: true });
    }

    function lookup() {
      clearTimeout(timer);
      const text = q.value.trim();
      timer = setTimeout(async () => {
        const found = await Fb.catalogue.find(text);
        if (q.value.trim() !== text) return;   // typed on since; a newer lookup is on its way
        online = found; asked = text; draw();
      }, 350);
    }

    function add(m) {
      const b = S.addBook({ title: m.title.trim(), author: (m.author || "").trim(), year: m.year || "", olKey: m.olKey || "", asTyped: !!m.asTyped, from: "" });
      app.classList.remove("searching");
      go(`#/added/${b.id}`);
    }

    q.addEventListener("input", () => { online = []; draw(); lookup(); });
    q.addEventListener("keydown", ev => { if (ev.key === "Escape") close(); });
    // Words carried over from a find in the Library ("+ Add … as a new book"): search for them here.
    const carried = sessionStorage.getItem("fb.search");
    if (carried) { sessionStorage.removeItem("fb.search"); q.value = carried; open(); draw(); lookup(); }
  }

  function statusLine(data, b) {
    const st = M.status(data, b);
    return { reading: "Reading now", unread: "Unread", read: W.capital(W.timesRead(M.timesRead(data, b.id)) || "read"), abandoned: "Abandoned" }[st]
      + (b.from ? " · " + b.from.trim() : "");
  }

  Fb.search = { html, wire, statusLine, BARCODE };
})(globalThis.Fb = globalThis.Fb || {});
