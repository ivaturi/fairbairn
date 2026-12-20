// The box that follows you down long pages (everything but Home and Settings).
// It hides while you scroll down, so the page has the whole screen, and slides in at the
// bottom, under your thumb, at the first flick back up: the same place it sits on Home.
//   attach()      on most pages: the search-or-add box from Home (js/search.js)
//   find(names)   on the Library and its shelves: a box that narrows the list you're looking at,
//                 with one line to add what you typed as a new book
(function (Fb) {
  const { esc, app, go } = Fb.ui;
  const SHOW_BELOW = 160;   // px scrolled before the box starts hiding and floating

  // Scrolling down tucks the bar away; scrolling up brings it back. `inline` bars sit in the page
  // near the top and only float once you're past them.
  function follow(bar, inline) {
    let lastY = scrollY;
    const place = () => {
      const y = scrollY, d = y - lastY;
      if (inline) bar.classList.toggle("floating", y > SHOW_BELOW);
      if (Math.abs(d) > 4) { bar.classList.toggle("tucked", d > 0 && y > SHOW_BELOW); lastY = y; }
      if (y <= SHOW_BELOW) bar.classList.remove("tucked");
    };
    window.onscroll = place;
    place();
  }

  function attach() {
    const page = app.querySelector(".page");
    page.insertAdjacentHTML("beforeend", `<div class="floatspace"></div><div class="floatbar floating">${Fb.search.html()}</div>`);
    Fb.search.wire();
    follow(app.querySelector(".floatbar"), false);
  }

  // Accents and case don't matter: "kallocain" finds Kallocain, "sodergran" finds Södergran.
  const plain = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  // The holder keeps the box's place in the page, so the list doesn't jump when the box starts floating.
  const findHtml = () => `<div class="findholder"><div class="floatbar findbar">
      <div class="searchbar"><input id="find" type="search" placeholder="Find in your library" autocomplete="off" enterkeyhint="search" aria-label="Find in your library">
        <a class="scan" href="#/scan" aria-label="Scan a barcode">${Fb.search.BARCODE}</a></div>
    </div></div>`;

  // rows: the list's rows, each with data-find = its title and author; count: the "102 books" element
  // (data-count), if the page shows one. float: false keeps the box in place (select mode, where
  // the bottom of the screen belongs to the action).
  function find(total, { float = true } = {}) {
    const box = app.querySelector("#find"), bar = box.closest(".findbar");
    const rows = [...app.querySelectorAll("[data-find]")], count = app.querySelector("[data-count]"), list = app.querySelector(".rows.slim");
    const index = app.querySelector(".index"), all = count ? count.textContent : "";
    box.addEventListener("input", () => {
      const typed = box.value.trim(), t = plain(typed);
      let n = 0;
      rows.forEach(r => { const hit = !t || r.dataset.find.includes(t); r.hidden = !hit; n += hit; });
      if (count) count.textContent = t ? `${n} of ${total}` : all;
      if (index) index.hidden = !!t;
      app.querySelector("#addnew")?.remove();
      if (t) list.insertAdjacentHTML("beforeend", `<a id="addnew" class="addline" href="#/">+ Add “${esc(typed)}” as a new book</a>`);
      app.querySelector("#addnew")?.addEventListener("click", ev => { ev.preventDefault(); sessionStorage.setItem("fb.search", typed); go("#/"); });
    });
    if (float) follow(bar, true);
  }

  Fb.float = { attach, find, findHtml, plain };
})(globalThis.Fb = globalThis.Fb || {});
