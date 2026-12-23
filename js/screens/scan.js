// Scan: point the camera at the barcode on the back of a book. As soon as it reads, the book is
// looked up by its ISBN and saved as Unread, with nothing to confirm: you land on "Added", where
// everything else is optional, and "Scan another" brings the camera straight back.
// Already in your library: it says so and opens nothing new. Not in any catalogue: type the title.
// No camera (refused, or none): type the ISBN, or take a photo of the barcode.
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
    render(`<h1 class="ask first">Point at the barcode</h1>
      <div class="viewfinder"><video id="video" playsinline muted></video><div class="guide"></div>
        <div class="vf-note" id="note">Starting the camera…</div></div>
      <button class="addline" id="typeit" type="button">Type the ISBN instead</button>
      <div class="manual" id="manual" hidden>
        <input class="field" id="isbn" inputmode="numeric" placeholder="ISBN" autocomplete="off" aria-label="ISBN">
        <label class="addline">Or take a photo of the barcode<input id="photo" type="file" accept="image/*" capture="environment" hidden></label>
      </div>
      <div class="grow"></div>
      <div class="bottom">${leave()}</div>`, "scan");

    const note = $("#note"), manual = () => { $("#typeit").hidden = true; $("#manual").hidden = false; };
    const noCamera = text => { note.textContent = text; $(".viewfinder").classList.add("off"); manual(); };
    if (!Fb.scanner.supported()) noCamera("This browser can't use the camera. Type the ISBN instead.");
    else {
      Fb.scanner.start($("#video"), found)
        .then(stop => { if (Fb.ui.app.dataset.view === "scan") { stopCamera = stop; note.textContent = ""; } else stop(); })
        .catch(err => noCamera(err && err.name === "NotAllowedError"
          ? "The camera isn't allowed. Allow it in Settings › Safari › Camera, or type the ISBN."
          : "The camera didn't start. Type the ISBN, or take a photo."));
    }

    $("#typeit").onclick = () => { manual(); $("#isbn").focus(); };
    const typed = $("#isbn");
    typed.oninput = () => { const isbn = Fb.isbn.normal(typed.value); if (isbn) { halt(); found(isbn); } };
    $("#photo").onchange = async e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      note.textContent = "Reading the photo…";
      const isbn = await Fb.scanner.fromPhoto(file).catch(() => "");
      if (isbn) { halt(); found(isbn); } else note.textContent = "No book barcode in that photo. Try closer, or type the ISBN.";
    };
  }

  // A barcode read. Already yours? Say so. Otherwise look it up and save it at once.
  async function found(isbn) {
    const mine = M.findSame(S.load(), { isbn, title: "\u0000", author: "\u0000" });
    if (mine) return already(mine);
    render(`<div class="context">${CHECK} ${esc(W.isbn(isbn))}</div>
      <h1 class="ask">Looking it up…</h1>
      <div class="grow"></div><div class="bottom">${leave()}</div>`, "scan-result");
    const m = await Fb.catalogue.byIsbn(isbn);
    if (Fb.ui.app.dataset.view !== "scan-result") return;   // left while looking
    if (!m) return unknown(isbn);
    const same = M.findSame(S.load(), m);
    if (same) return already(same, isbn);
    const b = S.addBook({ title: m.title, author: m.author, year: m.year, olKey: m.olKey, isbn, via: m.via, binding: m.binding || "", from: "" });
    go(`#/added/${b.id}/scan`);
  }

  // Already in the library: say so. A scanned ISBN fills in a missing one.
  function already(b, isbn) {
    if (isbn && !b.isbn) S.updateBook(b.id, { isbn });
    const line = Fb.search.statusLine(S.load(), b);
    render(`<div class="context">${CHECK} Already in your library</div>
      <h1 class="title">${esc(b.title)}</h1>
      ${b.author ? `<div class="author">${esc(b.author)}</div>` : ""}
      <div class="status">${esc(line)}</div>
      <div class="actions"><button class="btn ink" id="again">Scan another</button><a class="btn plain" href="#/book/${b.id}">open it</a></div>
      <div class="grow"></div><div class="bottom">${leave()}</div>`, "scan-result");
    $("#again").onclick = scan;   // the address is still #/scan, so a link wouldn't reopen it
  }

  // In no catalogue (or offline): the one time you have to type. Saved with its ISBN; Tidy up asks for the author later.
  function unknown(isbn) {
    const why = navigator.onLine === false ? "Couldn't look it up: you're offline." : "Libris, Open Library and Google Books don't know this one.";
    render(`<div class="context">${esc(W.isbn(isbn))}</div>
      <h1 class="ask">What's it called?</h1>
      <p class="aside">${esc(why)} Type the title and it's saved.</p>
      <input class="field" id="title" placeholder="Title" autocapitalize="words" enterkeyhint="done" aria-label="Title">
      <div class="actions"><button class="btn ink" id="add" hidden>Add it</button></div>
      <div class="grow"></div>
      <div class="bottom">${leave()}</div>`, "scan-result");
    const t = $("#title"), add = $("#add");
    t.focus();
    t.oninput = () => { add.hidden = !t.value.trim(); };
    const save = () => {
      if (!t.value.trim()) return t.focus();
      const b = S.addBook({ title: t.value.replace(/\s+/g, " ").trim(), author: "", isbn, asTyped: true, from: "" });
      go(`#/added/${b.id}/scan`);
    };
    add.onclick = save;
    t.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); save(); } };
  }

  Fb.screens = Object.assign(Fb.screens || {}, { scan });
})(globalThis.Fb = globalThis.Fb || {});
