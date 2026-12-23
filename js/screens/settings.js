// Settings: sync, a copy of your books, and where things come from.
(function (Fb) {
  const { esc, render, $, back, label } = Fb.ui, S = Fb.store, M = Fb.model;
  const VERSION = "0.12.0";
  // GitHub's template link for a fine-grained token: named, gists read and write only, never expires.
  const TOKEN_URL = "https://github.com/settings/personal-access-tokens/new?name=Fairbairn&description=Keeps+your+Fairbairn+books+in+a+private+gist&expires_in=none&gists=write";

  // What went wrong, in plain words, with GitHub's own reason at the end for when it's something else.
  function why(err) {
    const s = err && err.status;
    if (s === 401) return "GitHub didn't accept that token. Check you copied all of it, and that it hasn't expired or been deleted.";
    if (s === 403 || s === 404) return `The token works, but it can't ${err.step === "GET" ? "read" : "write"} gists. Make a new one with the link above: it sets Gists to read and write.`;
    if (s === 0) return "Couldn't reach GitHub. Check you're online and try again.";
    return `That didn't work (${err && err.message ? err.message : "unknown error"}).`;
  }

  // Theme: the launchpad's, or one of Fairbairn's own (js/theme.js). Hidden where the themes can't be loaded.
  function themeRows() {
    if (!Fb.theme.available) return "";
    const row = (id, name, note) => {
      const on = (id || null) === Fb.theme.own();
      return `<button class="item" role="radio" aria-checked="${on}" data-theme-pick="${id}"><div class="body"><div class="t-sans">${name}</div>${note ? `<div class="m">${note}</div>` : ""}</div>${on ? `<span class="m">in use</span>` : ""}</button>`;
    };
    return `${label("Theme")}
      <div class="themes" role="radiogroup" aria-label="Theme">${row("", "Same as launchpad", "Follows the theme you pick there")}${Fb.theme.THEMES.map(x => row(x, Fb.words.capital(x))).join("")}</div>`;
  }

  function settings(message) {
    const on = S.hasToken(), data = S.load();
    const n = M.liveBooks(data).length;
    render(`${back("#/", "Home")}
      <h1 class="heading">Settings</h1>
      ${themeRows()}
      ${label("Sync")}
      ${on ? `<div class="t-sans">Synced to your private GitHub gist</div>
          <div class="m">It syncs by itself when you open the app and after every change. Every device with the same token shares your books.</div>
          <div class="row-actions"><button class="btn ink" id="now">Sync now</button><button class="link" id="off">disconnect</button></div>
          <div class="m">${S.lastSync() ? `Last synced ${esc(Fb.words.when(S.lastSync()))}` : "Not synced yet"}</div>`
        : `<div class="t-sans">Only on this device</div>
          <p class="aside">To keep your books when you change phones, or share them with the iPad, store them in a private GitHub gist.
            The link opens GitHub with the token already set up: <em>Gists: read and write</em>, nothing else, no expiry.
            Tap <em>Generate token</em>, copy it, and paste it here once on each device.
            <a href="${TOKEN_URL}" target="_blank" rel="noopener">Make a token</a></p>
          <form id="tokenform" action="#" method="post" autocomplete="on">
            <input class="vh" type="text" name="username" autocomplete="username" value="Fairbairn" readonly tabindex="-1" aria-hidden="true">
            <input class="field" id="token" name="password" type="password" autocomplete="current-password" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub token">
            <div class="row-actions"><button class="btn ink" id="connect" type="submit">Connect</button></div>
          </form>
          <p class="aside">Your phone will offer to save the token in Passwords, under Fairbairn, and fill it in next time.</p>`}
      ${message ? `<p class="flash">${esc(message)}</p>` : ""}

      ${label("Sharing")}
      <a class="item" href="#/sharing"><div class="body"><div class="t-sans">${S.share.prefs().on && S.share.id() ? "Sharing what you're reading" : "Share what you're reading"}</div>
        <div class="m">A page at a link only the people you give it to know</div></div><span class="chev">›</span></a>

      ${label("Your books")}
      <button class="item" id="download"><div class="body"><div class="t-sans">Download a copy</div>
        <div class="m">All ${Fb.words.books(n)} and their readings, as a file</div></div></button>
      ${S.ENV === "dev" ? (Fb.samples.count() === 100
        ? `<button class="item" id="samples"><div class="body"><div class="t-sans">Remove the sample books</div><div class="m">Dev only. Your own test books stay.</div></div></button>`
        : `<button class="item" id="samples"><div class="body"><div class="t-sans">${Fb.samples.count() ? "Swap in 100 sample books" : "Add 100 sample books"}</div><div class="m">Dev only: books, readings, loans and shelves to try things on</div></div></button>`) : ""}

      ${label("More apps")}
      <a class="item" href="/"><div class="body"><div class="t-sans">Launchpad</div></div><span class="chev">open ›</span></a>

      ${label("About")}
      <a class="item" href="#/versions"><div class="body"><div class="t-sans">Fairbairn ${VERSION}${S.ENV === "dev" ? " · dev" : ""}</div></div><span class="chev">release log ›</span></a>
      <div class="motto">keeper of your red book</div>
      <p class="aside">Book details come from <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>, a free catalogue run by the Internet Archive.
        When you search, what you type is sent to them, and nothing else. A scanned barcode's ISBN goes to them too,
        and, if they don't know the book, to <a href="https://books.google.com" target="_blank" rel="noopener">Google Books</a>.
        A Swedish ISBN goes first to <a href="https://libris.kb.se" target="_blank" rel="noopener">Libris</a>, the Swedish national library catalogue.
        The camera picture never leaves your phone.</p>
      <a class="addline" href="#/about">About Fairbairn, to send a friend ›</a>
      <a class="addline" href="#/licenses">Licenses ›</a>
      <div class="foot"></div>`, "settings");

    const busy = text => { document.querySelectorAll("#app button").forEach(b => b.disabled = true); const p = document.createElement("p"); p.className = "flash"; p.textContent = text; $(".row-actions").after(p); };
    if (on) {
      $("#now").onclick = () => { busy("Syncing…"); S.sync().then(() => settings("Synced.")).catch(err => settings(why(err) + " Everything is still here on this device.")); };
      $("#off").onclick = () => { S.disconnect(); settings("Disconnected. Your books stay on this device."); };
    } else {
      // A real form with a username and a password field, so iOS offers to keep the token in
      // Passwords and fills it in after the browser's data is cleared (Abhi, 2026-12-21).
      $("#tokenform").onsubmit = e => {
        e.preventDefault();
        const token = $("#token").value.trim();
        if (!token) return $("#token").focus();
        busy("Connecting…");
        const connect = () => S.connect(token).then(() => settings("Done. Your books are now in your gist."));
        // connect.js comes from the launchpad's site. Without it (running locally), or on dev, the two are added together.
        const check = typeof Connect === "undefined" || S.ENV === "dev" ? Promise.resolve() : Connect.check("fairbairn", token);
        check.then(plan => plan ? keep(plan, connect) : connect()).catch(err => settings(why(err)));
      };
    }
    document.querySelectorAll("[data-theme-pick]").forEach(b => b.onclick = () => {
      const y = window.scrollY;
      Fb.theme.pick(b.dataset.themePick || null);
      settings();
      $(".page").classList.remove("fade");   // only the colors change, so no fade
      window.scrollTo(0, y);
      $(`[data-theme-pick="${b.dataset.themePick}"]`).focus({ preventScroll: true });
    });
    if ($("#samples")) $("#samples").onclick = () => {
      if (Fb.samples.count() === 100) { Fb.samples.remove(); settings("Sample books removed."); }
      else { Fb.samples.add(); settings("100 sample books added. Have a look in the Library."); }
    };
    $("#download").onclick = () => {
      const blob = new Blob([JSON.stringify(S.load(), null, 2)], { type: "application/json" });
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `fairbairn-${Fb.words.today()}.json` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
  }

  // This device has something the gist doesn't: one of them stays.
  function keep(plan, connect) {
    const choice = (which, text, note) => `<div class="row-actions"><button class="btn ink" data-keep="${which}">${text}</button></div><div class="m">${note}</div>`;
    render(`${back("#/settings", "Settings")}
      <h1 class="heading">There are books on this device</h1>
      <p class="aside">Some books or changes here aren't in your gist. Which do you want to keep?</p>
      ${choice("here", "Keep what's here", "Replaces what's saved in your gist.")}
      ${choice("saved", "Keep what's saved", "Replaces what's on this device.")}
      <p class="flash" role="status"></p>
      <div class="foot"></div>`, "settings");
    $(".back")?.addEventListener("click", () => settings());   // the address hasn't changed, so the link alone wouldn't
    document.querySelectorAll("[data-keep]").forEach(b => b.onclick = () => {
      document.querySelectorAll("[data-keep]").forEach(b => b.disabled = true);
      $(".flash").textContent = "Connecting…";
      plan.keep(b.dataset.keep).then(connect).catch(err => settings(why(err)));
    });
  }

  function licenses() {
    render(`${back("#/settings", "Settings")}
      <h1 class="heading">Licenses</h1>
      ${label("Fairbairn")}<p class="aside">MIT License. The code is at <a href="https://github.com/ivaturi/fairbairn" target="_blank" rel="noopener">github.com/ivaturi/fairbairn</a>.</p>
      ${label("Typefaces")}<p class="aside">Fraunces, by Undercase Type; Newsreader, by Production Type; Inter, by Rasmus Andersson; and Cinzel, by the Cinzel Project Authors. All under the SIL Open Font License 1.1:
        <a href="fonts/Fraunces-OFL.txt">Fraunces</a>, <a href="fonts/Newsreader-OFL.txt">Newsreader</a>, <a href="fonts/Inter-OFL.txt">Inter</a>, <a href="fonts/Cinzel-OFL.txt">Cinzel</a>.</p>
      ${label("Book details")}<p class="aside">From <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>, run by the Internet Archive,
        for scanned Swedish books from <a href="https://libris.kb.se" target="_blank" rel="noopener">Libris</a>, the National Library of Sweden's catalogue (open data, CC0),
        and for scanned books none of them know, Google Books (Powered by Google).</p>
      ${label("Barcode reader")}<p class="aside"><a href="https://github.com/Sec-ant/zxing-wasm" target="_blank" rel="noopener">zxing-wasm</a>, by Ze-Zheng Wu, under the
        <a href="vendor/zxing-wasm/LICENSE.txt">MIT License</a>. It builds on <a href="https://github.com/zxing-cpp/zxing-cpp" target="_blank" rel="noopener">zxing-cpp</a>,
        under the <a href="vendor/zxing-wasm/zxing-cpp-LICENSE.txt">Apache License 2.0</a>. It runs on your phone; nothing is sent anywhere.</p>
      <div class="foot"></div>`, "licenses");
  }

  // ---- Release log: read straight from CHANGELOG.md, so the history is written once (as in Fika) ----
  const inline = t => esc(t).replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "<em>$1</em>");
  function parseChangelog(md) {
    const list = [];
    let v = null, part = null;
    for (const line of md.split("\n")) {
      const head = line.match(/^## (\S+) · (.+?)(?: \((\d{4}-\d\d-\d\d)\))?\s*$/);
      if (head) { v = { number: head[1], name: head[2], date: head[3] || "", parts: [] }; list.push(v); part = null; continue; }
      if (!v) continue;
      const lab = line.match(/^\*\*(.+)\*\*\s*$/);
      if (lab) { part = { label: lab[1], items: [] }; v.parts.push(part); continue; }
      const item = line.match(/^- (.+)/);
      if (item && part) part.items.push(item[1]);
    }
    return list;
  }

  function versions() {
    render(`${back("#/settings", "Settings")}<h1 class="heading">Release log</h1><p class="aside">Loading…</p>`, "versions");
    fetch(`CHANGELOG.md?v=${VERSION}`).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(md => {
      if (Fb.ui.app.dataset.view !== "versions") return;
      const list = parseChangelog(md);
      render(`${back("#/settings", "Settings")}
        <h1 class="heading">Release log</h1>
        ${list.map((v, k) => `<section class="version${k ? "" : " current"}">
          <h2><span class="v-number">${esc(v.number)}</span><span class="v-name">${inline(v.name)}</span>${v.date ? `<span class="v-date">${esc(Fb.words.day(v.date))}</span>` : ""}</h2>
          <ul>${((v.parts[0] || {}).items || []).map(i => `<li>${inline(i)}</li>`).join("")}</ul>
        </section>`).join("")}
        <div class="foot"></div>`, "versions");
    }).catch(() => render(`${back("#/settings", "Settings")}<h1 class="heading">Release log</h1>
      <p class="aside">Couldn't load it. Check you're online and try again.</p>`, "versions"));
  }

  Fb.screens = Object.assign(Fb.screens || {}, { settings, licenses, versions });
  Fb.changelog = { parse: parseChangelog };
})(globalThis.Fb = globalThis.Fb || {});
