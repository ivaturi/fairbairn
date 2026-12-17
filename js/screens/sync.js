// Sync: connect a gist-only token once per device, or sync now.
(function (Fb) {
  const { esc, render, app } = Fb.ui, S = Fb.store;

  function sync(message) {
    const on = S.hasToken();
    render(`<a class="quiet" href="#/">Fairbairn</a>
      <h1 class="heading">${on ? "Synced to your gist" : "Keep your books safe"}</h1>
      ${on
        ? `<p class="prose">Your books are kept in a private gist on your GitHub account, and every device with the same token shares them.</p>`
        : `<p class="prose">Your books live in this browser. To keep them when you change phones, or share them with the iPad, store them in a private GitHub gist.</p>
           <p class="prose">Make a fine-grained token with <em>Gists: read and write</em> and nothing else, then paste it here once on each device. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Make a token</a></p>
           <input id="token" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub token">`}
      ${message ? `<p class="prose ink">${esc(message)}</p>` : ""}
      <div class="grow"></div>
      <div class="bottom">${on ? `<span class="actions"><button class="action" id="now">Sync now</button><button class="quiet" id="off">disconnect</button></span>`
                              : `<button class="action" id="connect">Connect</button>`}
        <a class="exit" href="#/">${on ? "done" : "never mind"}</a></div>`, "sync");

    const busy = text => {
      app.querySelectorAll("button").forEach(b => b.disabled = true);
      const p = Object.assign(document.createElement("p"), { className: "prose", textContent: text });
      app.querySelector(".grow").before(p);
    };
    const $ = sel => app.querySelector(sel);
    if (on) {
      $("#now").onclick = () => { busy("Syncing…"); S.sync().then(() => sync("Synced.")).catch(() => sync("Couldn't reach GitHub. Everything is still here on this device.")); };
      $("#off").onclick = () => { S.disconnect(); sync("Disconnected. Your books stay on this device."); };
    } else {
      $("#connect").onclick = () => {
        const token = $("#token").value.trim();
        if (!token) return;
        busy("Connecting…");
        S.connect(token).then(() => sync("Done. Your books are now in your gist."))
          .catch(() => sync("That token didn't work. Check it can read and write gists."));
      };
    }
  }

  Fb.screens = Object.assign(Fb.screens || {}, { sync });
})(globalThis.Fb = globalThis.Fb || {});
