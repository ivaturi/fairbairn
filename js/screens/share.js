// Sharing: a page that shows what you're reading, at a link only the people you give it to know.
// #/sharing is the switch and the choices; #/shared/<id> is the read-only page a friend opens.
(function (Fb) {
  const { esc, render, $, $$, back, label, toast } = Fb.ui, S = Fb.store, W = Fb.words;
  const CHOICES = [["now", "Reading now"], ["finished", "Finished this year"], ["unread", "Unread"], ["ratings", "Ratings"]];
  const linkFor = id => `${location.origin}${location.pathname}#/shared/${id}`;

  function sharing(message) {
    const p = S.share.prefs(), id = S.share.id(), on = p.on && id;
    const own = Fb.model.shelvesList(S.load()), chosen = p.show.shelves || [];
    if (!S.hasToken()) {
      render(`${back("#/settings", "Settings")}
        <h1 class="heading">Sharing</h1>
        <p class="aside">Your shared page is a gist in your GitHub account. Connect sync in Settings first, then come back here.</p>`, "sharing");
      return;
    }
    render(`${back("#/settings", "Settings")}
      <h1 class="heading">Sharing</h1>
      <p class="aside">Share a page that shows what you're reading. It stays up to date by itself, and only people with the link can open it.</p>
      <label class="switch"><span>Share my reading</span><input type="checkbox" id="on"${on ? " checked" : ""}><b aria-hidden="true"></b></label>
      ${on ? `
        ${label("What to show")}
        ${CHOICES.map(([k, t]) => `<label class="check"><input type="checkbox" data-show="${k}"${p.show[k] ? " checked" : ""}><i aria-hidden="true"></i>${t}</label>`).join("")}
        ${own.length ? label("Your shelves") + own.map(sh => `<label class="check"><input type="checkbox" data-shelf="${sh.id}"${chosen.includes(sh.id) ? " checked" : ""}><i aria-hidden="true"></i>${esc(sh.name)}</label>`).join("") : ""}
        ${label("Your name on the page")}
        <input class="field" id="name" type="text" autocomplete="given-name" placeholder="e.g. Abhi" value="${esc(p.name)}">
        ${label("Your link")}
        <div class="linkbox" id="link">${esc(linkFor(id))}</div>
        <div class="row-actions"><button class="btn ink" id="send">Share link</button><button class="btn plain" id="copy">Copy</button><a class="btn plain" href="${esc(linkFor(id))}" target="_blank" rel="noopener">Look</a></div>
        <p class="aside">Turn it off any time: the page is deleted and the link stops working. Your loans, where books came from and anything else stay private.</p>`
      : ""}
      ${message ? `<p class="flash">${esc(message)}</p>` : ""}`, "sharing");

    const busy = text => { $$("#app input, #app button").forEach(x => x.disabled = true); const f = document.createElement("p"); f.className = "flash"; f.textContent = text; Fb.ui.app.append(f); };
    const fail = err => sharing(err && (err.status === 403 || err.status === 404) ? "Your token can't make gists, and the shared page is one. On GitHub, give it Gists: read and write." : "Couldn't reach GitHub. Try again in a moment.");
    $("#on").onchange = e => {
      if (e.target.checked) { busy("Making your page…"); S.share.set({}).then(() => sharing("Your page is ready. Share the link with whoever you like.")).catch(fail); }
      else { busy("Taking the page down…"); S.share.stop().then(() => sharing("Sharing is off. The old link no longer works.")).catch(fail); }
    };
    if (!on) return;
    $$("[data-show]").forEach(el => el.onchange = () => {
      const show = Object.assign({}, p.show, { [el.dataset.show]: el.checked });
      S.share.set({ show }).then(() => sharing("Updated.")).catch(fail);
    });
    $$("[data-shelf]").forEach(el => el.onchange = () => {
      const shelves = chosen.filter(x => x !== el.dataset.shelf).concat(el.checked ? [el.dataset.shelf] : []);
      S.share.set({ show: Object.assign({}, p.show, { shelves }) }).then(() => sharing("Updated.")).catch(fail);
    });
    $("#name").onchange = e => S.share.set({ name: e.target.value.trim() }).then(() => sharing("Updated.")).catch(fail);
    const url = linkFor(id);
    $("#copy").onclick = () => navigator.clipboard.writeText(url).then(() => sharing("Link copied."), () => sharing("Couldn't copy. Press and hold the link to copy it."));
    $("#send").onclick = () => navigator.share ? navigator.share({ title: "What I'm reading", url }).catch(() => {}) : $("#copy").onclick();
  }

  // The page a friend sees. No back, no settings: just the books.
  function shared(id) {
    render(`<div class="viewer"><div class="mark plain">${Fb.ui.SPINE_SMALL}<span>Fairbairn</span></div><p class="aside">Opening…</p></div>`, "shared");
    S.share.read(id).then(page => {
      const dots = b => b.rating ? ` <span class="dots" aria-label="${b.rating} of 5">${"<i></i>".repeat(b.rating)}</span>` : "";
      const row = (b, extra) => `<div class="slim-row"><div class="t">${esc(b.title)}</div><div class="a">${esc(b.author)}${dots(b)}${extra ? ` <span class="whisper">${esc(extra)}</span>` : ""}</div></div>`;
      const section = (title, items, extra) => items && items.length ? `<h2 class="label">${title}</h2><div class="rows slim">${items.map(b => row(b, extra && extra(b))).join("")}</div>` : "";
      const year = (page.updatedAt || "").slice(0, 4);
      const any = (page.now || []).length + (page.finished || []).length + (page.unread || []).length + (page.shelves || []).length;
      render(`<div class="viewer"><div class="mark plain">${Fb.ui.SPINE_SMALL}<span>Fairbairn</span></div>
        <div class="whose"><div class="motto">from the red book of</div><div class="who">${esc(page.name || "a reader")}</div>
          ${page.updatedAt ? `<div class="m">updated ${esc(W.when(page.updatedAt))}</div>` : ""}</div>
        ${section("Reading now", page.now, b => b.since ? `since ${W.dayThisYear(b.since)}` : "")}
        ${section(`Finished in ${year}`, page.finished)}
        ${section("Waiting to be read", page.unread)}
        ${(page.shelves || []).map(sh => section(esc(sh.name), sh.books)).join("")}
        ${any ? "" : `<p class="aside">Nothing to show just now.</p>`}
        <p class="foot-note">Kept with Fairbairn, a quiet reading log.</p></div>`, "shared");
    }).catch(err => {
      render(`<div class="viewer"><div class="mark plain">${Fb.ui.SPINE_SMALL}<span>Fairbairn</span></div>
        <p class="between">${err.status === 0 ? "Couldn't reach the page. Check you're online and try again." : "This page isn't shared any more."}</p></div>`, "shared");
    });
  }

  Fb.screens = Object.assign(Fb.screens || {}, { sharing, shared });
})(globalThis.Fb = globalThis.Fb || {});
