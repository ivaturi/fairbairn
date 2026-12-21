// A series (One Piece, Demon Slayer): where you are with it, and which volumes you have, have
// borrowed or still need. Each volume is an ordinary book; this page only gathers them.
//   #/series/<id>          the series: "Read up to volume 24", the next one, then your volumes
//   #/series/<id>/<kind>   one group of its volumes: read | mine | borrowed | toget | all
// The volumes show as sentences or as a numbered grid; the choice is remembered for every series.
(function (Fb) {
  const { esc, render, go, $, $$, back, label } = Fb.ui, M = Fb.model, W = Fb.words, S = Fb.store;
  const VIEW_KEY = "fairbairn.series.view";
  const view = () => localStorage.getItem(VIEW_KEY) === "grid" ? "grid" : "list";

  function series(id, kind) {
    const data = S.load(), s = data.series[id];
    if (!s || s.deleted) return go("#/library/all");
    if (kind) return group(data, s, kind);
    const st = M.seriesState(data, s), prev = Fb.nav.prev();
    const open = st.reading[0], next = st.next, done = st.total && st.upTo >= st.total && !open;

    render(`${back(prev.href, prev.text)}
      <h1 class="title${s.name.length > 30 ? " long" : ""}">${esc(s.name)}</h1>
      ${s.author ? `<div class="author">${esc(s.author)}</div>` : ""}
      <div class="status">Series · ${st.total ? `${st.total} ${st.total === 1 ? "volume" : "volumes"} so far` : "no volumes yet"} · <button class="quiet link" id="edit">edit</button></div>
      <div class="where">${open ? `Reading volume ${open}` : st.upTo ? `Read up to volume ${st.upTo}` : "Not started yet"}</div>
      <div class="actions">${open ? `<a class="btn ink" href="#/book/${st.books.get(open).id}">Open volume ${open}</a>`
        : done ? "" : `<button class="btn ink" id="start">Start volume ${next}</button>`}</div>
      ${open || done ? done ? `<div class="nexthave">You've read all ${st.total} so far.</div>` : "" : `<div class="nexthave">${esc(nextLine(data, st, next))}</div>`}

      <div class="labelline">${label("Your volumes")}<span class="switch">${["list", "grid"].map(v =>
        `<button class="${v === view() ? "on" : ""}" data-view="${v}">${v}</button>`).join(" · ")}</span></div>
      ${view() === "grid" ? grid(st) : sentences(s, st)}
      <div class="foot"></div>`, "series");
    Fb.float.attach();

    $$(".switch [data-view]").forEach(b => b.onclick = () => { localStorage.setItem(VIEW_KEY, b.dataset.view); series(id); });
    $("#edit").onclick = () => settings(s, st);
    const start = $("#start");
    // The next volume opens on "start reading"; one you have no book for yet (read on an app, say) is made first.
    if (start) start.onclick = () => {
      const b = st.books.get(next) || S.addVolume(s.id, next);
      go(`#/start/${b.id}`);
    };
  }

  // Do you have the next volume to hand?
  function nextLine(data, st, n) {
    const b = st.books.get(n), c = b && M.copiesOf(data, b.id)[0];
    if (!c) return `You don't have volume ${n} yet.`;
    if (c.own !== "borrowed") return `Volume ${n} is on your shelf.`;
    return `Volume ${n} is borrowed${c.due ? `, due back ${W.shortDay(c.due)}` : ""}.`;
  }

  // The volumes as sentences, like the Shelves page: each leads to its volumes.
  function sentences(s, st) {
    const rows = [
      ["read", st.read, "Read", st.read.length ? lastFinished(s, st) : ""],
      ["mine", st.mine, "On your shelf", ""],
      ["borrowed", st.borrowed, "Borrowed", st.due ? `next due back ${W.shortDay(st.due)}` : ""],
      ["toget", st.toget, "To get", ""]
    ].filter(([, nums]) => nums.length);
    if (!rows.length) return `<p class="aside">No volumes yet. Scan one, or start volume 1 above.</p>`;
    return `<div class="rows slim shelves">${rows.map(([k, nums, words, sub]) => `<a class="slim-row" href="#/series/${s.id}/${k}">
        <div class="t">${words} ${M.ranges(nums)}</div>${sub ? `<div class="a">${esc(sub)}</div>` : ""}</a>`).join("")}</div>
      <a class="aside golink" href="#/series/${s.id}/all">All ${st.total} volumes ›</a>`;
  }
  function lastFinished(s, st) {
    const data = S.load();
    const ends = st.read.map(n => M.lastEnded(data, st.books.get(n).id)).filter(r => r && r.end).sort((a, b) => b.end.localeCompare(a.end));
    return ends[0] ? `last finished ${W.shortDay(ends[0].end)}${ends[0].medium ? ", " + W.medium(ends[0].medium) : ""}` : "";
  }

  // Every volume as a number: ink once read, a red underline when it's yours, red when borrowed,
  // grey when you still need it. A number with a book opens it.
  function grid(st) {
    if (!st.total) return `<p class="aside">No volumes yet. Scan one, or start volume 1 above.</p>`;
    const has = k => new Set(st[k]);
    const read = has("read"), mine = has("mine"), borrowed = has("borrowed"), reading = has("reading");
    const cells = [];
    for (let n = 1; n <= st.total; n++) {
      const b = st.books.get(n);
      const cls = ["v", read.has(n) || reading.has(n) ? "read" : "", mine.has(n) ? "own" : "", borrowed.has(n) ? "borr" : ""].filter(Boolean).join(" ");
      cells.push(b ? `<a class="${cls}" href="#/book/${b.id}">${n}</a>` : `<span class="${cls}">${n}</span>`);
    }
    return `<div class="vgrid">${cells.join("")}</div>
      <div class="vkey"><span><i class="k read"></i>read</span><span><i class="k own"></i>yours</span><span><i class="k borr"></i>borrowed</span><span>grey: to get</span></div>`;
  }

  // One group of volumes. Numbers with no book yet are summed up in a line under the list.
  const GROUPS = { read: "Read", mine: "On your shelf", borrowed: "Borrowed", toget: "To get", all: "All volumes" };
  function group(data, s, kind) {
    if (!GROUPS[kind]) return go(`#/series/${s.id}`);
    const st = M.seriesState(data, s);
    const nums = kind === "all" ? [...Array(st.total)].map((_, i) => i + 1) : st[kind];
    const books = nums.map(n => st.books.get(n)).filter(Boolean);
    const missing = nums.filter(n => !st.books.get(n));
    render(`${back(`#/series/${s.id}`, s.name)}
      <h1 class="heading">${GROUPS[kind]}</h1>
      <div class="sortline"><span>${esc(s.name)} · ${nums.length} ${nums.length === 1 ? "volume" : "volumes"}</span></div>
      <div class="rows slim">${books.map(b => `<a class="slim-row" href="#/book/${b.id}"><div class="t">${esc(b.title)}</div>
        <div class="a">${esc(volMeta(data, b))}</div></a>`).join("")}</div>
      ${missing.length ? `<p class="aside">${books.length ? "And " : ""}${M.ranges(missing)}: not in your library yet.</p>` : ""}
      <div class="foot"></div>`, "series");
    Fb.float.attach();
  }
  function volMeta(data, b) {
    const st = M.status(data, b), c = M.copiesOf(data, b.id)[0];
    const has = !c ? "" : c.own === "borrowed" ? `borrowed${c.due ? `, due ${W.shortDay(c.due)}` : ""}` : "on your shelf";
    return [W.capital(st), has].filter(Boolean).join(" · ");
  }

  // The series' name and how many volumes are out so far (it can't know by itself), or let it go.
  function settings(s, st) {
    const wrap = Fb.ui.openSheet();
    wrap.innerHTML = `<div class="sheetshade"></div>
      <div class="sheet" role="dialog" aria-label="Series settings">
        <h2 class="sheet-title">${esc(s.name)}</h2>
        <p class="sheet-sub">${st.books.size} in your library</p>
        <input class="field newshelf" id="sname" type="text" value="${esc(s.name)}" enterkeyhint="done" autocomplete="off" aria-label="Series name">
        <label class="totalline">Volumes out so far <input class="field total" id="stotal" type="number" inputmode="numeric" min="0" max="999" value="${st.total || ""}"></label>
        <button class="link danger" id="remove">stop keeping this as a series</button>
        <button class="btn ink sheet-done" id="sheetdone">Done</button>
      </div>`;
    const name = wrap.querySelector("#sname"), total = wrap.querySelector("#stotal");
    const done = () => {
      const t = name.value.trim(), n = Math.max(0, Math.min(999, parseInt(total.value, 10) || 0));
      const patch = {};
      if (t && t !== s.name) patch.name = t;
      if (n !== (s.total || 0)) patch.total = n;
      if (Object.keys(patch).length) S.updateSeries(s.id, patch);
      Fb.ui.closeSheet(); series(s.id);
    };
    [name, total].forEach(f => f.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); done(); } });
    wrap.querySelector(".sheetshade").onclick = done;
    wrap.querySelector("#sheetdone").onclick = done;
    Fb.ui.armTwice(wrap.querySelector("#remove"), "tap again to stop. The volumes stay in your library as books.", () => { S.deleteSeries(s.id); go("#/library/all"); });
  }

  // The quiet line under a volume's author, on its page and when it's just been added:
  // which series it's in (with "Not part of it?"), or, if its title looks like a volume, "Make it one".
  // onChange redraws the line's screen.
  // The quiet line under a volume's author, on its page and when it's just been added:
  // which series it's in (with "change"), or, if its title looks like a volume, "Make it one".
  // Anything the guess gets wrong, "choose" fixes: pick one of your series and the volume number.
  // added: on the Added screen, where a just-scanned book always gets "Part of a series? Choose".
  function volumeLine(bookId, added = false) {
    const data = S.load(), b = data.books[bookId];
    if (!b) return "";
    const s = b.seriesId && data.series[b.seriesId];
    const choose = text => `<button class="q" data-series="choose">${text}</button>`;
    if (s && !s.deleted) return `<div class="serline">Volume ${b.volume} of <a href="#/series/${s.id}">${esc(s.name)}</a>. ${choose("Not right?")}</div>`;
    const p = !b.notSeries && M.parseVolume(b.title), known = p && M.seriesNamed(data, p.name);
    if (known) return `<div class="serline">Looks like volume ${p.volume} of ${esc(known.name)}. <button class="q" data-series="make">Add it</button> or ${choose("choose another")}</div>`;
    const some = M.seriesList(data).length;
    if (p) return `<div class="serline">Looks like ${p.volume === 1 ? "the start" : "part"} of a series. <button class="q" data-series="make">Make it one</button>${some ? ` or ${choose("add it to one of yours")}` : ""}</div>`;
    // No volume number in the title: offer your series when it's just been added, or when its author writes one.
    const sameAuthor = b.author && M.seriesList(data).some(x => M.fold(x.author) === M.fold(b.author));
    return some && (added || sameAuthor) ? `<div class="serline">Part of a series? ${choose("Choose it")}</div>` : "";
  }
  function wireVolumeLine(bookId, onChange) {
    $$("[data-series]").forEach(el => el.onclick = () => {
      const how = el.dataset.series;
      if (how === "choose") return chooseSeries(bookId, onChange);
      S.makeSeries(bookId);
      onChange();
    });
  }

  // ---- Choose the series a book belongs to: one of yours or a new one, and its volume number ----
  function chooseSeries(bookId, onChange) {
    const data = S.load(), b = data.books[bookId], p = M.parseVolume(b.title);
    const list = M.seriesList(data);
    // The likely one first ticked: the one it's in, the one its title names, or one by the same author.
    const guess = (b.seriesId && data.series[b.seriesId] && !data.series[b.seriesId].deleted && b.seriesId)
      || (p && M.seriesNamed(data, p.name) || {}).id
      || (list.find(x => b.author && M.fold(x.author) === M.fold(b.author)) || {}).id || "";
    let picked = guess, naming = !list.length, typedVolume = false;
    const nextFor = id => { if (!id) return ""; const have = [...M.seriesState(data, data.series[id]).books.keys()]; return Math.max(0, ...have) + 1; };   // after the highest you have
    const volumeFor = id => b.seriesId === id && b.volume ? b.volume : p ? p.volume : nextFor(id);
    const wrap = Fb.ui.openSheet(), close = () => { Fb.ui.closeSheet(); onChange(); };
    const draw = () => {
      const vol = wrap.querySelector("#svol"), keep = vol && typedVolume ? vol.value : volumeFor(picked) || "";
      wrap.innerHTML = `<div class="sheetshade"></div>
        <div class="sheet" role="dialog" aria-label="Add to a series">
          <h2 class="sheet-title">Add to a series</h2>
          <p class="sheet-sub">${esc(b.title)}</p>
          <div class="picks">${list.map(x => { const st = M.seriesState(data, x);
            return `<button class="pick-row${x.id === picked ? " on" : ""}" role="radio" aria-checked="${x.id === picked}" data-pick="${x.id}">
              <span class="tick" aria-hidden="true"><i class="box"></i></span><span class="body"><span class="t">${esc(x.name)}</span>
              <span class="a">${st.books.size ? `volumes ${esc(M.ranges([...st.books.keys()]))}` : "no volumes yet"}</span></span></button>`; }).join("")}</div>
          ${naming ? `<input class="field newshelf" id="sname" type="text" placeholder="Name the new series" value="${esc(p ? p.name : "")}" enterkeyhint="done" autocomplete="off">`
            : `<button class="addline indent" id="newseries">+ New series…</button>`}
          <label class="totalline">Volume <input class="field total" id="svol" type="number" inputmode="numeric" min="1" max="999" value="${esc(String(keep))}"></label>
          ${b.seriesId ? `<button class="link danger" id="leave">not part of a series</button>` : ""}
          <button class="btn ink sheet-done" id="sheetdone">Done</button>
        </div>`;
      wrap.querySelectorAll("[data-pick]").forEach(el => el.onclick = () => { picked = el.dataset.pick; naming = false; draw(); });
      wrap.querySelector("#newseries")?.addEventListener("click", () => { picked = ""; naming = true; draw(); wrap.querySelector("#sname").focus(); });
      wrap.querySelector("#svol").oninput = () => { typedVolume = true; };
      wrap.querySelector("#leave")?.addEventListener("click", () => { S.leaveSeries(bookId); close(); });
      wrap.querySelector(".sheetshade").onclick = () => { Fb.ui.closeSheet(); };
      wrap.querySelector("#sheetdone").onclick = done;
    };
    function done() {
      const n = Math.max(0, Math.min(999, parseInt(wrap.querySelector("#svol").value, 10) || 0));
      const name = wrap.querySelector("#sname"), typed = name && name.value.trim();
      const id = naming && typed ? (M.seriesNamed(S.load(), typed) || S.addSeries(typed, b.author || "")).id : picked;
      if (id && n) S.fileIn(bookId, id, n);
      close();
    }
    draw();
  }

  Fb.series = { volumeLine, wireVolumeLine, chooseSeries };
  Fb.screens = Object.assign(Fb.screens || {}, { series });
})(globalThis.Fb = globalThis.Fb || {});
