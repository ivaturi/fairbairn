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
  // While you're typing in the box (or it holds words), it stays exactly where it is: the keyboard
  // and a list that shrinks as you type both scroll the page, and that mustn't move the box away.
  function follow(bar, inline) {
    let lastY = scrollY;
    const input = bar.querySelector("input");
    const busy = () => document.activeElement === input || !!input.value.trim();
    const place = () => {
      const y = scrollY, d = y - lastY;
      if (busy()) { bar.classList.remove("tucked"); if (inline) bar.classList.remove("floating"); lastY = y; return; }
      if (inline) bar.classList.toggle("floating", y > SHOW_BELOW);
      if (Math.abs(d) > 4) { bar.classList.toggle("tucked", d > 0 && y > SHOW_BELOW); lastY = y; }
      if (y <= SHOW_BELOW) bar.classList.remove("tucked");
    };
    window.onscroll = place;
    input.addEventListener("blur", place);
    place();
    keepAboveKeyboard(bar);
  }

  // iPhone Safari keeps a fixed box at the bottom of the page, behind the keyboard. The visual
  // viewport says how much of the screen the keyboard covers, so the box sits just above it.
  function keepAboveKeyboard(bar) {
    const vv = window.visualViewport;
    if (!vv) return;
    const lift = () => {
      const covered = Math.max(0, innerHeight - vv.height - vv.offsetTop);
      bar.style.bottom = covered > 1 && bar.classList.contains("floating") ? covered + "px" : "";
    };
    vv.onresize = lift;
    vv.onscroll = lift;
    lift();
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
  // the bottom of the screen belongs to the action). wider: a page that only shows part of the
  // library (a shelf) offers to look for the same words in all of it: { href, text }.
  // Words carried over from another page (fb.find) are typed in straight away.
  function find(total, { float = true, wider = null } = {}) {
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
      app.querySelector("#findwider")?.remove();
      if (t && wider) list.insertAdjacentHTML("beforeend", `<a id="findwider" class="addline wider" href="${wider.href}">${esc(wider.text(typed))}</a>`);
      app.querySelector("#findwider")?.addEventListener("click", () => sessionStorage.setItem("fb.find", typed));
      if (t) list.insertAdjacentHTML("beforeend", `<a id="addnew" class="addline" href="#/">+ Add “${esc(typed)}” as a new book</a>`);
      app.querySelector("#addnew")?.addEventListener("click", ev => { ev.preventDefault(); sessionStorage.setItem("fb.search", typed); go("#/"); });
    });
    // Tapping the box brings it to the top, under the page's name, with the list right below it:
    // the same as the search box on Activity and the other pages (Abhi, 2026-12-20).
    const holder = bar.closest(".findholder");
    box.addEventListener("focus", () => {
      bar.classList.remove("floating", "tucked");
      bar.style.bottom = "";
      const head = app.querySelector(".shelfhead");
      const from = app.querySelector(".tabs") || holder;   // the Library keeps its filters in view
      const top = from.getBoundingClientRect().top + scrollY - (head ? head.offsetHeight : 0) - 8;
      setTimeout(() => window.scrollTo(0, Math.max(0, top)), 60);
    });
    if (float) follow(bar, true);
    const carried = sessionStorage.getItem("fb.find");
    if (carried) { sessionStorage.removeItem("fb.find"); box.value = carried; box.dispatchEvent(new Event("input")); }
  }

  Fb.float = { attach, find, findHtml, plain };
})(globalThis.Fb = globalThis.Fb || {});
