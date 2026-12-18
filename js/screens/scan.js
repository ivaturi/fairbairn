// Scan: point the camera at the barcode on the back. The book is looked up by its ISBN and shown
// with one button to add it. If it's already in your library, it says so and opens it instead.
// If the camera isn't allowed, or the code won't read, type the ISBN or take a photo.
(function (Fb) {
  const { esc, render, go, $, CHECK } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;
  let stopCamera = null;

  function halt() { if (stopCamera) { stopCamera(); stopCamera = null; } }
  // Leaving the screen any way at all turns the camera off.
  window.addEventListener("hashchange", () => { if (!location.hash.startsWith("#/scan")) halt(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && Fb.ui.app.dataset.view === "scan") halt(); });

  const leave = () => `<a class="exit" href="${Fb.nav.prev().href}">never mind</a>`;

  function scan() {
    halt();
    render(`<div class="context">Scan a book</div>
      <h1 class="ask">Point at the barcode on the back</h1>
      <div class="viewfinder"><video id="video" playsinline muted></video><div class="guide"></div>
        <div class="vf-note" id="note">Starting the camera…</div></div>
      <div class="manual">
        <input class="field" id="isbn" inputmode="numeric" placeholder="Or type the ISBN" autocomplete="off" aria-label="ISBN">
        <label class="addline photo">or take a photo of the barcode<input id="photo" type="file" accept="image/*" capture="environment" hidden></label>
      </div>
      <div class="grow"></div>
      <div class="bottom">${leave()}</div>`, "scan");

    const note = $("#note");
    if (!Fb.scanner.supported()) note.textContent = "This browser can't use the camera here. Type the ISBN below.";
    else {
      Fb.scanner.start($("#video"), isbn => found(isbn))
        .then(stop => { if (Fb.ui.app.dataset.view === "scan") { stopCamera = stop; note.textContent = ""; } else stop(); })
        .catch(err => {
          note.textContent = err && err.name === "NotAllowedError"
            ? "Camera not allowed. Allow it for this site in Settings › Safari › Camera, or type the ISBN below."
            : "The camera didn't start. Type the ISBN below, or take a photo.";
        });
    }
    const typed = $("#isbn");
    typed.oninput = () => {
      const isbn = Fb.isbn.normal(typed.value);
      if (isbn) { halt(); found(isbn); }
    };
    $("#photo").onchange = async e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      note.textContent = "Reading the photo…";
      const isbn = await Fb.scanner.fromPhoto(file).catch(() => "");
      if (isbn) { halt(); found(isbn); } else note.textContent = "Couldn't read a book barcode in that photo. Try again closer, or type the ISBN.";
    };
  }

  // A barcode read: show it at once, then what the catalogues know.
  async function found(isbn) {
    const mine = M.findSame(S.load(), { isbn, title: "\u0000", author: "\u0000" });
    if (mine) return already(mine);
    render(`<div class="context">${CHECK} ISBN ${esc(isbn)}</div>
      <h1 class="ask">Looking it up…</h1>
      <div class="grow"></div><div class="bottom">${leave()}</div>`, "scan-result");
    const m = await Fb.catalogue.byIsbn(isbn);
    if (Fb.ui.app.dataset.view !== "scan-result") return;   // left while looking
    if (!m) return unknown(isbn);
    const same = M.findSame(S.load(), m);
    if (same) return already(same, isbn);
    render(`<div class="context">${CHECK} Found it</div>
      <h1 class="title">${esc(m.title)}</h1>
      ${m.author ? `<div class="author">${esc(m.author)}</div>` : ""}
      <div class="status">${esc([m.year, `ISBN ${isbn}`].filter(Boolean).join(" · "))}</div>
      <div class="actions"><button class="btn ink" id="add">Add it</button><a class="btn plain" href="#/scan">scan another</a></div>
      <p class="aside">Details from ${esc(m.via)}${m.via === "Google Books" ? " (Powered by Google)" : ""}.</p>
      <div class="grow"></div><div class="bottom">${leave()}</div>`, "scan-result");
    $("#add").onclick = () => {
      const b = S.addBook({ title: m.title, author: m.author, year: m.year, olKey: m.olKey, isbn, from: "" });
      go(`#/added/${b.id}`);
    };
  }

  // Already in the library: say so, and open it. A scanned ISBN fills in a missing one.
  function already(b, isbn) {
    if (isbn && !b.isbn) S.updateBook(b.id, { isbn });
    const data = S.load();
    const line = Fb.search.statusLine(data, b);
    render(`<div class="context">${CHECK} Already in your library</div>
      <h1 class="title">${esc(b.title)}</h1>
      ${b.author ? `<div class="author">${esc(b.author)}</div>` : ""}
      <div class="status">${esc(line)}${b.addedAt ? ` · added ${esc(W.dayThisYear(b.addedAt.slice(0, 10)))}` : ""}</div>
      <div class="actions"><a class="btn ink" href="#/book/${b.id}">Open it</a><a class="btn plain" href="#/scan">scan another</a></div>
      <div class="grow"></div><div class="bottom">${leave()}</div>`, "scan-result");
  }

  // Not in any catalogue: type the title, and it's saved with the ISBN for Tidy up to finish later.
  function unknown(isbn) {
    render(`<div class="context">ISBN ${esc(isbn)}</div>
      <h1 class="ask">Not found in Open Library or Google Books</h1>
      <p class="aside">Type the title and it's saved with this ISBN. You can add the author later.</p>
      <input class="field" id="title" placeholder="Title" autocapitalize="words" enterkeyhint="done" aria-label="Title">
      <div class="actions"><button class="btn ink" id="add" disabled>Add it</button><a class="btn plain" href="#/scan">scan another</a></div>
      <div class="grow"></div><div class="bottom">${leave()}</div>`, "scan-result");
    const t = $("#title"), add = $("#add");
    t.oninput = () => { add.disabled = !t.value.trim(); };
    const save = () => {
      if (!t.value.trim()) return t.focus();
      const b = S.addBook({ title: t.value.replace(/\s+/g, " ").trim(), author: "", isbn, asTyped: true, from: "" });
      go(`#/added/${b.id}`);
    };
    add.onclick = save;
    t.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); save(); } };
  }

  Fb.screens = Object.assign(Fb.screens || {}, { scan });
})(globalThis.Fb = globalThis.Fb || {});
