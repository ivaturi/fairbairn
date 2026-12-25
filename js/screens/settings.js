// Settings and the pages it opens: sync, sources, licenses and the release notes.
(function (Fb) {
  const { esc, render, $, back, label } = Fb.ui, S = Fb.store, M = Fb.model;
  const VERSION = "0.19.0";
  const REPO_URL = `https://github.com/new?name=${S.REPO}&visibility=private`;
  // GitHub's page for a fine-grained token, filled in: it writes files, for the books, and gists, for the page you share. Which repository, nobody can preset.
  const TOKEN_URL = "https://github.com/settings/personal-access-tokens/new?name=Fairbairn&description=Keeps+your+Fairbairn+books+in+your+private+repository&expires_in=none&contents=write&gists=write";

  // What went wrong, in plain words, with GitHub's own reason at the end for when it's something else.
  function why(err) {
    const s = err && err.status;
    if (err && err.old) return "Your books were saved by a newer Fairbairn. Close this one and open it again to get it.";
    if (err && err.broken) return `Fairbairn can't read ${S.FOLDER}${err.broken} in your ${S.REPO} repository, so it has stopped saving there. On GitHub, open that file's history and undo the last change to it, then sync again.`;
    if (err && err.open) return `Your ${S.REPO} repository is public, so anyone could read it. Make it private on GitHub first, then connect.`;
    if (err && err.unsafe) return "What was saved didn't match your books, so nothing changed on this device.";
    if (s === 401) return "GitHub didn't accept that token. Check you copied all of it, and that it hasn't expired or been deleted.";
    if (s === 403 || s === 404) return S.savesTo() === "gist" && !err.repo ? "The token can't reach your gist any more." : `That token can't save in a private repository called ${S.REPO}. Check that you have one, and that the token has access to it, with Contents: read and write.`;
    if (s === 409 || s === 422) return "Something else was being saved at the same moment. Try again.";
    if (s === 0) return "Couldn't reach GitHub. Check you're online and try again.";
    return `That didn't work (${err && err.message ? err.message : "unknown error"}).`;
  }

  // Settings, laid out as in every app: customize, sync and launchpad; what only Fairbairn has; version and sources.
  // The look is /settings.css, on the launchpad's site. It shows everything in lowercase.
  const page = (title, to, html) => `<div class="settings">${back(to, "Settings")}<h1 class="heading">${title}</h1>${html}</div>`;
  const inside = (text, note, end) => `<span>${text}${note ? `<small>${note}</small>` : ""}</span><span class="s-note">${end}</span>`;
  const row = (to, text, end = "", note = "") => `<a class="s-row" href="${to}">${inside(text, note, `${end} &nbsp;→`)}</a>`;
  // The theme, the texture and the typeface have a page of their own, filled by /looks.js. The row is hidden where the themes can't be loaded.
  function customize() {
    if (!Fb.theme.available) return settings();
    render(page("customize", "#/settings", `<div id="looks"></div>`), "settings");
    Looks.show($("#looks"), Fb.theme);
  }

  function settings(message) {
    const n = M.liveBooks(S.load()).length, samples = Fb.samples.count();
    render(page("settings", "#/", `
      ${Fb.theme.available ? `<div class="s-group">${row("#/customize", "customize", Looks.name(Fb.theme))}</div>` : ""}
      <div class="s-group">${row("#/sync", "github sync", S.trouble() ? "something's wrong" : S.hasToken() ? "connected" : "not connected")}${row("/", "launchpad", "your other apps")}</div>
      <p class="s-label">your books</p>
      ${row("#/sharing", S.share.prefs().on && S.share.id() ? "sharing what you're reading" : "share what you're reading", "", "a page at a link only the people you give it to know")}
      <button class="s-row" id="download">${inside("download a copy", `all ${Fb.words.books(n)} and their readings, as a file`, "save")}</button>
      ${row("#/about", "about fairbairn", "", "a page to send a friend")}
      ${S.ENV !== "dev" ? "" : `<button class="s-row" id="samples">${samples === 100 ? inside("remove the sample books", "dev only; your own test books stay", "remove")
        : inside(samples ? "swap in 100 sample books" : "add 100 sample books", "dev only: books, readings, loans and shelves to try things on", "add")}</button>`}
      ${message ? `<p class="s-hint" role="status">${esc(message)}</p>` : ""}
      <div class="s-group">${row("#/versions", `fairbairn ${VERSION}${S.ENV === "dev" ? " dev" : ""}`, "release notes")}${row("#/sources", "sources")}</div>`), "settings");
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

  function sources() {
    render(page("sources", "#/settings", `
      <p class="s-print">Book details come from <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>, a free catalogue run by the Internet Archive.
        When you search, what you type is sent to them, and nothing else. A scanned barcode's ISBN goes to them too,
        and, if they don't know the book, to <a href="https://books.google.com" target="_blank" rel="noopener">Google Books</a>.
        A Swedish ISBN goes first to <a href="https://libris.kb.se" target="_blank" rel="noopener">Libris</a>, the Swedish national library catalogue.
        The camera picture never leaves your phone.</p>
      <div class="s-group">${row("#/licenses", "licenses")}</div>`), "sources");
  }

  const SAFE = " Everything is still here on this device.";
  function sync(message, paste) {
    const to = S.savesTo(), link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
    if (!message && S.trouble()) message = why(S.trouble()) + SAFE;
    const saved = to === "repo", reuse = !saved && !paste && S.canReuse();
    render(`${back("#/settings", "Settings")}
      <h1 class="heading">Sync</h1>
      ${saved ? `<div class="t-sans">Saved in your ${link(S.repoUrl(), S.REPO)} repository</div>
          <div class="m">It syncs by itself when you open the app and shortly after every change. Every book is a small file there, with its readings and copies.</div>
          <div class="row-actions"><button class="btn ink" id="now">Sync now</button><button class="link" id="off">disconnect</button></div>
          <div class="m">${S.lastSync() ? `Last synced ${esc(Fb.words.when(S.lastSync()))}` : "Not synced yet"}</div>`
        : `<div class="t-sans">${to ? "Still saved in your gist" : "Only on this device"}</div>
          <p class="aside">${to ? "Your books can move to a private repository, with a file for each. Do this once on each device, around the same time. The gist stays as it is, as a backup."
            : "To keep your books when you change phones, or share them with the iPad, save them in a private repository on GitHub. Do this once on each device."}</p>
          ${reuse ? `<p class="aside">This device already has a token for it, so there's nothing to paste.</p>
          <div class="row-actions"><button class="btn ink" id="reuse">Connect</button></div>`
          : `<ol class="steps">
            <li>If you don't have it yet, ${link(REPO_URL, `create a private repository called ${S.REPO}`)}.</li>
            <li>${link(TOKEN_URL, "Create a token")}. Under \u201cRepository access\u201d, pick \u201cOnly select repositories\u201d, then ${S.REPO}.</li>
            <li>Copy it and paste it here.</li></ol>
          <form id="tokenform" action="#" method="post" autocomplete="on">
            <input class="vh" type="text" name="username" autocomplete="username" value="Fairbairn" readonly tabindex="-1" aria-hidden="true">
            <input class="field" id="token" name="password" type="password" autocomplete="current-password" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub token">
            <div class="row-actions"><button class="btn ink" id="connect" type="submit">Connect</button></div>
          </form>
          <p class="aside">Your phone will offer to save the token in Passwords, under Fairbairn, and fill it in next time.</p>`}`}
      ${message ? `<p class="flash" role="status">${esc(message)}</p>` : ""}
      <div class="foot"></div>`, "sync");

    const busy = text => { document.querySelectorAll("#app button").forEach(b => b.disabled = true); const p = document.createElement("p"); p.className = "flash"; p.textContent = text; $(".row-actions").after(p); };
    const connect = token => {
      busy("Connecting…");
      S.connect(token).then(plan => plan ? keep(plan) : done(), err => sync(why(Object.assign(err, { repo: true })), true));
    };
    if (saved) {
      $("#now").onclick = () => { busy("Syncing…"); S.sync().then(() => sync("Synced.")).catch(err => sync(why(err) + SAFE)); };
      $("#off").onclick = () => { S.disconnect(); sync("Disconnected. Your books stay on this device."); };
    } else if (reuse) $("#reuse").onclick = () => connect();
    // A real form with a username and a password field, so iOS offers to keep the token in
    // Passwords and fills it in after the browser's data is cleared (Abhi, 2026-12-21).
    else $("#tokenform").onsubmit = e => {
      e.preventDefault();
      const token = $("#token").value.trim();
      if (token) connect(token); else $("#token").focus();
    };
  }
  const done = () => sync(`Done. ${Fb.words.capital(Fb.words.books(M.liveBooks(S.load()).length))} in your repository.`);

  // This device has something that isn't saved: one of them stays.
  function keep(plan) {
    const choice = (which, text, note) => `<div class="row-actions"><button class="btn ink" data-keep="${which}">${text}</button></div><div class="m">${note}</div>`;
    render(`${back("#/sync", "Sync")}
      <h1 class="heading">There are books on this device</h1>
      <p class="aside">Some books or changes here aren't saved on GitHub. Which do you want to keep?</p>
      ${choice("here", "Keep what's here", "Replaces what's saved on GitHub.")}
      ${choice("saved", "Keep what's saved", "Replaces what's on this device.")}
      <p class="flash" role="status"></p>
      <div class="foot"></div>`, "sync");
    $(".back")?.addEventListener("click", () => sync());   // the address hasn't changed, so the link alone wouldn't
    document.querySelectorAll("[data-keep]").forEach(b => b.onclick = () => {
      document.querySelectorAll("[data-keep]").forEach(b => b.disabled = true);
      $(".flash").textContent = "Connecting…";
      plan.keep(b.dataset.keep).then(done, err => sync(why(Object.assign(err, { repo: true })), true));
    });
  }

  function licenses() {
    render(`${back("#/sources", "Sources")}
      <h1 class="heading">Licenses</h1>
      ${label("Fairbairn")}<p class="aside">MIT License. The code is at <a href="https://github.com/ivaturi/fairbairn" target="_blank" rel="noopener">github.com/ivaturi/fairbairn</a>.</p>
      ${label("Typefaces")}<p class="aside">Lora, by Cyreal; Space Grotesk, by Florian Karsten; Newsreader, by Production Type; Inter, by Rasmus Andersson; and Cinzel, by the Cinzel Project Authors. All under the SIL Open Font License 1.1:
        <a href="/fonts/Lora-OFL.txt">Lora</a>, <a href="/fonts/SpaceGrotesk-OFL.txt">Space Grotesk</a>, <a href="fonts/Newsreader-OFL.txt">Newsreader</a>, <a href="fonts/Inter-OFL.txt">Inter</a>, <a href="fonts/Cinzel-OFL.txt">Cinzel</a>.</p>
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
    render(`${back("#/settings", "Settings")}<h1 class="heading">Release notes</h1><p class="aside">Loading…</p>`, "versions");
    fetch(`CHANGELOG.md?v=${VERSION}`).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(md => {
      if (Fb.ui.app.dataset.view !== "versions") return;
      const list = parseChangelog(md);
      render(`${back("#/settings", "Settings")}
        <h1 class="heading">Release notes</h1>
        ${list.map((v, k) => `<section class="version${k ? "" : " current"}">
          <h2><span class="v-number">${esc(v.number)}</span><span class="v-name">${inline(v.name)}</span>${v.date ? `<span class="v-date">${esc(Fb.words.day(v.date))}</span>` : ""}</h2>
          <ul>${((v.parts[0] || {}).items || []).map(i => `<li>${inline(i)}</li>`).join("")}</ul>
        </section>`).join("")}
        <div class="foot"></div>`, "versions");
    }).catch(() => render(`${back("#/settings", "Settings")}<h1 class="heading">Release notes</h1>
      <p class="aside">Couldn't load it. Check you're online and try again.</p>`, "versions"));
  }

  Fb.screens = Object.assign(Fb.screens || {}, { settings, customize, sync, sources, licenses, versions });
  Fb.changelog = { parse: parseChangelog };
})(globalThis.Fb = globalThis.Fb || {});
