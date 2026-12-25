// Small view helpers and the pieces every screen shares: back links, labels, book rows, stars, icons.
(function (Fb) {
  const app = document.getElementById("app");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Every screen has the name at the top right. Those that draw no top line of their own, such as the questions, get one here; a page a friend opens has the name in its own place.
  function render(html, view) {
    if (view !== "home" && !html.includes('class="mark')) html = back("#/") + html;
    app.className = "";
    app.innerHTML = `<div class="fade page"><button id="mode" type="button" role="switch" aria-checked="${Fb.theme.dark()}" aria-label="Dark mode">${SUN}</button>${html}</div>`;   // the sun: on every screen
    $("#mode").onclick = Fb.theme.toggle;
    app.dataset.view = view;
    window.onscroll = null;   // a page that follows the scroll (js/float.js) sets its own
    window.scrollTo(0, 0);
    return app;
  }
  const go = hash => { if (location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = hash; };
  const $ = sel => app.querySelector(sel);
  const $$ = sel => [...app.querySelectorAll(sel)];

  // A muted control that needs a second tap, for things that can't be undone.
  function armTwice(el, armedText, action) {
    let armed = false;
    el.onclick = () => {
      if (armed) return action();
      armed = true; el.classList.add("armed"); el.textContent = armedText;
    };
  }

  // A sheet that slides up over the page (the page behind is dimmed). One at a time; leaving the
  // screen closes it.
  function openSheet() {
    closeSheet();
    const wrap = document.createElement("div");
    wrap.className = "sheetwrap";
    document.body.append(wrap);
    document.body.classList.add("sheet-open");
    return wrap;
  }
  function closeSheet() {
    const wrap = document.querySelector(".sheetwrap");
    if (wrap) wrap.parentNode.removeChild(wrap);
    document.body.classList.remove("sheet-open");
  }

  // ---- Shared pieces ----
  // The top line of every screen but Home: back to where you came from on the left; on the right
  // the app's mark, a small muted spine and the name, which takes you home.
  const SPINE_SMALL = `<svg viewBox="0 0 16 44" width="7" height="19" aria-hidden="true">
    <rect x="0.5" y="0.5" width="15" height="43" rx="2" fill="var(--spine)"/><g fill="var(--spine-band)"><rect x="0.5" y="5" width="15" height="1.4" opacity=".55"/>
    <rect x="0.5" y="38.6" width="15" height="1.4" opacity=".55"/></g></svg>`;
  const MARK = `<a class="mark" href="#/" aria-label="Fairbairn, home">${SPINE_SMALL}<span>Fairbairn</span></a>`;
  // The mark (top right) always goes home, so a back link to Home would say the same thing twice.
  const back = (href, text) => `<div class="topline"><nav class="way">${href === "#/" ? "" : `<a class="back" href="${href}">‹ ${esc(text)}</a>`}</nav>${MARK}</div>`;
  const label = text => `<div class="label">${esc(text)}</div>`;
  const CHEVRON = `<svg class="chev" width="8" height="13" viewBox="0 0 8 13" aria-hidden="true"><path d="M1.5 1.5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>`;
  const GEAR = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`;
  const SHELF = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v15M8.5 4v15M13 6l3.6 13M3 20h18"/></svg>`;
  const BOOKMARK = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5h10v17l-5-3.6-5 3.6z"/></svg>`;
  const HISTORY = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v4h4"/><path d="M12 8v4.2l3 1.8"/></svg>`;
  const BARS = `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20v-6M10 20V8M15 20v-9M20 20V4"/></svg>`;
  const SUN = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M19.2 12.0L21.6 12.0M17.1 17.1L18.8 18.8M12.0 19.2L12.0 21.6M6.9 17.1L5.2 18.8M4.8 12.0L2.4 12.0M6.9 6.9L5.2 5.2M12.0 4.8L12.0 2.4M17.1 6.9L18.8 5.2"/></svg>`;
  const CHECK = `<svg width="12" height="10" viewBox="0 0 12 10" aria-hidden="true"><path d="M1 5l3.5 3.5L11 1.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;

  // A book in a list: title and author in the serif, one quiet sans line under them.
  // meta may hold trusted HTML (e.g. a red due date); everything else is escaped.
  // shelfNames: the shelves of your own it's on, as a faint last line (as in the Library)
  const bookRow = (b, metaHtml, href = `#/book/${b.id}`, shelfNames = "") => `<a class="book-row" href="${href}">
      <div class="body"><div class="t">${esc(b.title)}</div>${b.author ? `<div class="a">${esc(b.author)}</div>` : ""}${metaHtml ? `<div class="m">${metaHtml}</div>` : ""}${shelfNames ? `<div class="on-shelves">${esc(shelfNames)}</div>` : ""}</div>${CHEVRON}</a>`;

  // A rating in lists: one small muted-red dot per point (no stars, no empty dots)
  const starsText = n => n > 0 ? `<span class="dots" aria-label="${n} of 5">${"<i></i>".repeat(n)}</span>` : "";

  Fb.ui = { SPINE_SMALL, app, esc, render, go, $, $$, armTwice, openSheet, closeSheet, back, label, bookRow, starsText, CHEVRON, GEAR, CHECK, SHELF, BOOKMARK, HISTORY, BARS };
})(globalThis.Fb = globalThis.Fb || {});
