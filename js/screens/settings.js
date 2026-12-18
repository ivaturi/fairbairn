// Settings: sync, a copy of your books, and where things come from.
(function (Fb) {
  const { esc, render, $, back, label } = Fb.ui, S = Fb.store, M = Fb.model;
  const VERSION = "0.3";

  function settings(message) {
    const on = S.hasToken(), data = S.load();
    const n = M.liveBooks(data).length;
    render(`${back("#/", "Home")}
      <h1 class="heading">Settings</h1>
      ${label("Sync")}
      ${on ? `<div class="t-sans">Synced to your private GitHub gist</div>
          <div class="m">Every device with the same token shares your books.</div>
          <div class="row-actions"><button class="btn ink" id="now">Sync now</button><button class="link" id="off">disconnect</button></div>`
        : `<div class="t-sans">Only on this device</div>
          <p class="aside">To keep your books when you change phones, or share them with the iPad, store them in a private GitHub gist.
            Make a fine-grained token with <em>Gists: read and write</em> and nothing else, then paste it here once on each device.
            <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Make a token</a></p>
          <input class="field" id="token" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub token">
          <div class="row-actions"><button class="btn ink" id="connect">Connect</button></div>`}
      ${message ? `<p class="flash">${esc(message)}</p>` : ""}

      ${label("Your books")}
      <button class="item" id="download"><div class="body"><div class="t-sans">Download a copy</div>
        <div class="m">All ${Fb.words.books(n)} and their readings, as a file</div></div></button>

      ${label("About")}
      <div class="t-sans">Fairbairn ${VERSION}${S.ENV === "dev" ? " · dev" : ""}</div>
      <div class="motto">keeper of your red book</div>
      <p class="aside">Book details come from <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>, a free catalogue run by the Internet Archive.
        When you search, what you type is sent to them, and nothing else. A scanned barcode's ISBN goes to them too,
        and, if they don't know the book, to <a href="https://books.google.com" target="_blank" rel="noopener">Google Books</a>.
        The camera picture never leaves your phone.</p>
      <a class="addline" href="#/licenses">Licenses ›</a>
      <div class="foot"></div>`, "settings");

    const busy = text => { document.querySelectorAll("#app button").forEach(b => b.disabled = true); const p = document.createElement("p"); p.className = "flash"; p.textContent = text; $(".row-actions").after(p); };
    if (on) {
      $("#now").onclick = () => { busy("Syncing…"); S.sync().then(() => settings("Synced.")).catch(() => settings("Couldn't reach GitHub. Everything is still here on this device.")); };
      $("#off").onclick = () => { S.disconnect(); settings("Disconnected. Your books stay on this device."); };
    } else {
      $("#connect").onclick = () => {
        const token = $("#token").value.trim();
        if (!token) return $("#token").focus();
        busy("Connecting…");
        S.connect(token).then(() => settings("Done. Your books are now in your gist."))
          .catch(() => settings("That token didn't work. Check it can read and write gists."));
      };
    }
    $("#download").onclick = () => {
      const blob = new Blob([JSON.stringify(S.load(), null, 2)], { type: "application/json" });
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `fairbairn-${Fb.words.today()}.json` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
  }

  function licenses() {
    render(`${back("#/settings", "Settings")}
      <h1 class="heading">Licenses</h1>
      ${label("Fairbairn")}<p class="aside">MIT License. The code is at <a href="https://github.com/ivaturi/fairbairn" target="_blank" rel="noopener">github.com/ivaturi/fairbairn</a>.</p>
      ${label("Typefaces")}<p class="aside">Newsreader, by Production Type, and Inter, by Rasmus Andersson. Both under the SIL Open Font License 1.1:
        <a href="fonts/Newsreader-OFL.txt">Newsreader</a>, <a href="fonts/Inter-OFL.txt">Inter</a>.</p>
      ${label("Book details")}<p class="aside">From <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>, run by the Internet Archive,
        and for scanned books it doesn't know, Google Books (Powered by Google).</p>
      ${label("Barcode reader")}<p class="aside"><a href="https://github.com/Sec-ant/zxing-wasm" target="_blank" rel="noopener">zxing-wasm</a>, by Ze-Zheng Wu, under the
        <a href="vendor/zxing-wasm/LICENSE.txt">MIT License</a>. It builds on <a href="https://github.com/zxing-cpp/zxing-cpp" target="_blank" rel="noopener">zxing-cpp</a>,
        under the <a href="vendor/zxing-wasm/zxing-cpp-LICENSE.txt">Apache License 2.0</a>. It runs on your phone; nothing is sent anywhere.</p>
      <div class="foot"></div>`, "licenses");
  }

  Fb.screens = Object.assign(Fb.screens || {}, { settings, licenses });
})(globalThis.Fb = globalThis.Fb || {});
