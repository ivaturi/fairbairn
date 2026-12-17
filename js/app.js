// Fairbairn: a quiet reading log. Plain JS, hash routes, no build step.
(function () {
  const S = window.FairbairnStore;
  const app = document.getElementById("app");

  // ---- Small helpers ----
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isoDay = d => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const override = new URLSearchParams(location.search).get("d");      // ?d=YYYY-MM-DD for testing
  const today = () => override || isoDay(new Date());
  const yesterday = () => { const d = new Date(today() + "T12:00:00"); d.setDate(d.getDate() - 1); return isoDay(d); };
  const asDate = iso => new Date(iso + "T12:00:00");
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const dayText = iso => { const d = asDate(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const monthText = iso => { const d = asDate(iso); return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const shortDay = iso => { const d = asDate(iso); return iso.slice(0, 4) === today().slice(0, 4) ? `${d.getDate()} ${MONTHS[d.getMonth()]}` : dayText(iso); };

  const MEDIA = [
    ["paper", "On paper"], ["iPad", "On the iPad"], ["e-reader", "On an e-reader"],
    ["phone", "On my phone"], ["audiobook", "As an audiobook"]
  ];
  const mediumPhrase = m => ({ paper: "on paper", iPad: "on the iPad", "e-reader": "on an e-reader", phone: "on the phone", audiobook: "as an audiobook" }[m] || (m ? "on " + m : ""));
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

  // One line per reading, as you'd say it: "March to April 2023, on paper".
  function readingLine(r) {
    let when;
    if (!r.outcome) when = r.start ? `Since ${dayText(r.start)}` : "Reading now";
    else if (r.start && r.end) {
      const a = monthText(r.start), b = monthText(r.end);
      if (a === b) when = b;
      else if (r.start.slice(0, 4) === r.end.slice(0, 4)) when = `${MONTHS[asDate(r.start).getMonth()]} to ${b}`;
      else when = `${a} to ${b}`;
    } else if (r.end) when = monthText(r.end);
    else when = "Some time";
    const parts = [when];
    if (r.medium) parts.push(mediumPhrase(r.medium));
    if (r.outcome === "abandoned") parts.push("put down");
    return parts.join(", ");
  }

  const LISTS = {
    want: "Want to read", noted: "Not read", read: "Read", abandoned: "Abandoned"
  };

  function books(data) { return Object.values(data.books).filter(b => !b.deleted); }
  function byStatus(data) {
    const out = { reading: [], want: [], noted: [], read: [], abandoned: [] };
    for (const b of books(data)) out[S.status(data, b)].push(b);
    return out;
  }
  const lastEnd = (data, b) => { const r = S.readingsOf(data, b.id).find(r => r.outcome); return r ? (r.end || "") : ""; };
  const openReading = (data, b) => S.readingsOf(data, b.id).find(r => !r.outcome);

  function render(html, name) {
    app.innerHTML = `<div class="fade" style="display:contents">${html}</div>`;
    app.dataset.view = name;
    window.scrollTo(0, 0);
  }
  const go = hash => { location.hash = hash; };

  // ---- Home: the book in hand, then a quiet contents page ----
  function showHome() {
    const data = S.load();
    const g = byStatus(data);
    const reading = g.reading
      .map(b => ({ b, r: openReading(data, b) }))
      .sort((x, y) => (y.r.start || "").localeCompare(x.r.start || "") || y.r.updatedAt.localeCompare(x.r.updatedAt));
    let top = "";
    if (reading.length) {
      const { b, r } = reading[0];
      const nth = S.readingsOf(data, b.id).length;
      const bits = [];
      if (nth > 1) bits.push(`${ordinalWord(nth)} reading`);
      if (r.medium) bits.push(mediumPhrase(r.medium));
      if (r.start) bits.push(`since ${shortDay(r.start)}`);
      top += `<div class="quiet">Reading now</div>
        <a href="#/book/${b.id}" style="display:block"><h1 class="focus-title">${esc(b.title)}</h1>${b.author ? `<div class="focus-author">${esc(b.author)}</div>` : ""}</a>
        ${bits.length ? `<div class="quiet" style="margin-top:8px">${esc(cap(bits.join(", ")))}.</div>` : ""}`;
      if (reading.length > 1) {
        top += `<div style="margin-top:36px;font-size:16px;line-height:1.6">Also reading ${reading.slice(1).map(({ b }) =>
          `<a href="#/book/${b.id}" style="text-decoration:underline;text-decoration-color:var(--ghost);text-underline-offset:4px">${esc(b.title)}</a>`).join(", ")}</div>`;
      }
    } else if (books(data).length) {
      top = `<div class="quiet">Not reading anything just now.</div>`;
    } else {
      top = `<h1 class="focus-title" style="font-size:34px">Fairbairn</h1><div class="note" style="margin-top:12px">Your books will live here.</div>`;
    }
    const contents = Object.keys(LISTS).filter(k => g[k].length)
      .map(k => `<a href="#/list/${k}">${LISTS[k]}<span class="n">${g[k].length}</span></a>`).join("");
    render(`${top}<div class="grow"></div>
      ${contents ? `<nav class="contents" aria-label="Lists">${contents}</nav>` : ""}
      <div class="bottom"><a class="action" href="#/add">Add a book</a><a class="quiet" href="#/sync">sync</a></div>`, "home");
  }
  const ordinalWord = n => ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth"][n] || `${n}th`;

  // ---- A list: the list is the focus ----
  function showList(kind) {
    const data = S.load();
    const g = byStatus(data);
    const list = g[kind] || [];
    const row = (b, sub) => `<a class="row${kind === "abandoned" ? " gone" : ""}" href="#/book/${b.id}"><div class="t">${esc(b.title)}</div><div class="a">${esc([b.author, sub].filter(Boolean).join(" · "))}</div></a>`;
    let body = "";
    let lead = "";
    if (kind === "read") {
      lead = `${list.length} ${list.length === 1 ? "book" : "books"}, by the year you last finished each`;
      const years = new Map();
      for (const b of list.sort((x, y) => lastEnd(data, y).localeCompare(lastEnd(data, x)))) {
        const y = lastEnd(data, b).slice(0, 4) || "Some time";
        if (!years.has(y)) years.set(y, []);
        years.get(y).push(b);
      }
      for (const [y, bs] of years) {
        body += `<div class="year">${y}</div><div class="rows">${bs.map(b => {
          const n = S.timesRead(data, b.id);
          return row(b, n === 2 ? "read twice" : n > 2 ? `read ${n} times` : "");
        }).join("")}</div>`;
      }
    } else if (kind === "abandoned") {
      lead = `${list.length} put down`;
      body = `<div class="rows" style="margin-top:30px">${list.sort((x, y) => lastEnd(data, y).localeCompare(lastEnd(data, x)))
        .map(b => row(b, lastEnd(data, b) ? `put down ${lastEnd(data, b).slice(0, 4)}` : "")).join("")}</div>`;
    } else {
      lead = `${list.length} ${list.length === 1 ? "book" : "books"}, newest first`;
      body = `<div class="rows" style="margin-top:30px">${list.sort((x, y) => (y.addedAt || "").localeCompare(x.addedAt || ""))
        .map(b => row(b, "")).join("")}</div>`;
    }
    if (!list.length) body = `<div class="note" style="margin-top:30px">Nothing here yet.</div>`;
    render(`<a class="quiet" href="#/">Fairbairn</a>
      <h1 class="heading">${LISTS[kind] || ""}</h1>
      <div class="quiet" style="margin-top:4px">${lead}</div>${body}`, "list");
  }

  // ---- A book: the title is the focus, its history is quiet ----
  const STATUS_WORD = { reading: "Reading", want: "Want to read", noted: "Not read", read: "Read", abandoned: "Put down" };
  function showBook(id) {
    const data = S.load();
    const b = data.books[id];
    if (!b || b.deleted) return go("#/");
    const st = S.status(data, b);
    const rs = S.readingsOf(data, id);
    const actions = st === "reading"
      ? `<a class="action" href="#/end/${id}/finished">Finished</a><a class="action muted" href="#/end/${id}/abandoned">Put down</a>`
      : `<a class="action" href="#/start/${id}">${rs.length ? "Read it again" : "Start reading"}</a>`;
    render(`<div class="bottom" style="margin-top:0"><a class="quiet" href="#/">Fairbairn</a><a class="quiet" href="#/edit/${id}">edit</a></div>
      <div class="quiet" style="margin-top:30px">${STATUS_WORD[st]}</div>
      <h1 class="focus-title">${esc(b.title)}</h1>
      ${b.author ? `<div class="focus-author">${esc(b.author)}</div>` : ""}
      ${b.from ? `<div class="note" style="margin-top:44px">${esc(b.from)}</div>` : ""}
      ${rs.length ? `<div class="readings">${rs.map(r => `<button data-r="${r.id}">${esc(readingLine(r))}</button>`).join("")}</div>` : ""}
      <div class="grow"></div>
      <div style="display:flex;gap:32px">${actions}</div>`, "book");
    app.querySelectorAll("[data-r]").forEach(el => el.onclick = () => go(`#/reading/${el.dataset.r}`));
  }

  // ---- Flows: one question at a time ----
  // A flow is a list of steps. Each step looks at the answers so far and returns null (skip) or
  // { said: "line shown faded once answered", ask: render fn }. Answered steps fade and read as a sentence.
  function runFlow({ steps, state, onDone, cancelTo, extra }) {
    let i = 0;
    const history = [];
    function said() {
      return history.map(h => h.lines.map(l => `<div class="said${l.cls ? " " + l.cls : ""}" data-back="${h.i}">${esc(l.text)}</div>`).join("")).join("");
    }
    function next() {
      while (i < steps.length) {
        const s = steps[i](state);
        if (s) return show(s);
        i++;
      }
      onDone(state);
    }
    function answer(lines) {
      history.push({ i, lines: [].concat(lines).filter(l => l && l.text) });
      i++;
      next();
    }
    function back(toStep) {
      // Tap a faded answer to go back to that question.
      while (history.length && history[history.length - 1].i >= toStep) history.pop();
      i = toStep;
      next();
    }
    function show(step) {
      const prior = said();
      render(`<div class="flow">${prior}${prior ? '<div class="gap"></div>' : ""}<div id="ask"></div></div>
        <div class="grow"></div>
        <div class="leave">${extra ? extra() : ""}<a class="right" href="${cancelTo}">never mind</a></div>`, "flow");
      app.querySelectorAll("[data-back]").forEach(el => el.onclick = () => back(+el.dataset.back));
      step.ask(app.querySelector("#ask"), answer, state);
      if (extra && extra.wire) extra.wire();
    }
    next();
  }

  // Tappable choices; tapping one answers the question.
  function choices(el, list, onPick, currentValue) {
    el.innerHTML = list.map((c, k) => `<button class="choice${c.dim ? " dim" : ""}${currentValue !== undefined && c.value === currentValue ? " current" : ""}" data-k="${k}">${esc(c.label)}</button>`).join("");
    el.querySelectorAll("[data-k]").forEach(b => b.onclick = () => onPick(list[+b.dataset.k]));
  }

  // When: today / yesterday / another day (native date picker) / maybe "don't remember".
  function askDate(verb, key, allowUnknown, current) {
    return (st) => ({
      ask(el, answer) {
        const opts = [];
        if (current && current(st)) opts.push({ label: `${verb} ${dayText(current(st))}`, value: current(st) });
        opts.push({ label: `${verb} today`, value: today() }, { label: `${verb} yesterday`, value: yesterday() }, { label: `${verb} another day…`, value: "pick" });
        if (allowUnknown) opts.push({ label: "Don't remember when", value: "" });
        const seen = new Set();
        const list = opts.filter(o => (seen.has(o.value) ? false : seen.add(o.value)));
        choices(el, list, c => {
          if (c.value !== "pick") { st[key] = c.value; return answer({ text: c.value ? `${verb} ${dayText(c.value)}.` : "Not sure when." }); }
          el.innerHTML = `<input class="field" type="date" max="${today()}" aria-label="${verb} on">`;
          const input = el.querySelector("input");
          input.focus();
          if (input.showPicker) try { input.showPicker(); } catch (e) {}
          input.onchange = () => { if (input.value) { st[key] = input.value; answer({ text: `${verb} ${dayText(input.value)}.` }); } };
        });
      }
    });
  }

  const askMedium = (st, answer, el) => choices(el, MEDIA.map(([value, label]) => ({ value, label })), c => {
    st.medium = c.value; answer({ text: c.label + "." });
  }, st.medium);

  // Where it came from: up to four of your own past answers, then a line to type; typing filters them.
  function askFrom(el, answer, st) {
    const data = S.load();
    el.innerHTML = `<div id="opts"></div><input class="field" id="from" placeholder="Somewhere else…" autocomplete="off" enterkeyhint="done" aria-label="Where it came from">`;
    const opts = el.querySelector("#opts"), input = el.querySelector("#from");
    const draw = () => choices(opts, S.sourceChoices(data, input.value, today()).map(s => ({ label: s, value: s })),
      c => { st.from = c.value; answer({ text: c.value + "." }); }, st.from);
    input.oninput = draw;
    input.onkeydown = ev => {
      if (ev.key !== "Enter") return;
      ev.preventDefault();
      st.from = S.canonicalSource(data, input.value);
      answer({ text: st.from ? st.from + "." : "" });
    };
    draw();
  }

  // Title and author, typed. Return moves on; the title wraps like prose.
  function askTitle(el, answer, st) {
    el.innerHTML = `<textarea class="field" id="title" rows="1" placeholder="Title" enterkeyhint="next" autocapitalize="words" aria-label="Title">${esc(st.title || "")}</textarea>
      <input class="field author" id="author" placeholder="Author" enterkeyhint="next" autocapitalize="words" aria-label="Author" value="${esc(st.author || "")}">
      <button class="next" id="next" hidden>next</button>`;
    const t = el.querySelector("#title"), a = el.querySelector("#author"), n = el.querySelector("#next");
    const grow = () => { t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; n.hidden = !t.value.trim(); };
    const done = () => {
      if (!t.value.trim()) return t.focus();
      st.title = t.value.replace(/\s+/g, " ").trim(); st.author = a.value.trim();
      answer([{ text: st.title }, { text: st.author, cls: "author" }]);
    };
    t.oninput = grow;
    t.onkeydown = ev => { if (ev.key === "Enter") { ev.preventDefault(); a.focus(); } };
    a.onkeydown = ev => { if (ev.key === "Enter") { ev.preventDefault(); done(); } };
    n.onclick = done;
    grow();
    setTimeout(() => (st.title ? a : t).focus(), 50);
  }

  // ---- Add a book ----
  function showAdd() {
    const st = {};
    runFlow({
      state: st, cancelTo: "#/",
      steps: [
        () => ({ ask: askTitle }),
        () => ({ ask: (el, answer) => choices(el, [
          { label: "I want to read it", value: "want" }, { label: "I am just noting it", value: "noted" },
          { label: "I am reading it", value: "reading" }, { label: "I have read it", value: "read" }
        ], c => { st.kind = c.value; answer({ text: c.label + "." }); }) }),
        s => (s.kind === "reading" || s.kind === "read") ? { ask: (el, answer) => askMedium(s, answer, el) } : null,
        s => s.kind === "reading" ? askDate("Started", "start", false)(s) : null,
        s => s.kind === "read" ? askDate("Finished", "end", true)(s) : null,
        () => ({ ask: askFrom })
      ],
      onDone(s) {
        const wish = s.kind === "noted" ? "noted" : "want";
        const b = S.addBook({ title: s.title, author: s.author, wish, from: s.from || "" });
        if (s.kind === "reading") S.addReading({ bookId: b.id, start: s.start || "", medium: s.medium || "" });
        if (s.kind === "read") S.addReading({ bookId: b.id, start: "", end: s.end || "", medium: s.medium || "", outcome: "finished" });
        go(s.kind === "reading" ? "#/" : `#/book/${b.id}`);
      }
    });
  }

  const bookLines = b => [{ text: b.title }, { text: b.author, cls: "author" }];

  // ---- Start a reading ----
  function showStart(id) {
    const data = S.load(), b = data.books[id];
    if (!b) return go("#/");
    const st = {};
    runFlow({
      state: st, cancelTo: `#/book/${id}`,
      steps: [
        () => ({ ask: (el, answer) => answer(bookLines(b)) }),
        () => ({ ask: (el, answer) => askMedium(st, answer, el) }),
        askDate("Started", "start", false)
      ],
      onDone() { S.addReading({ bookId: id, start: st.start, medium: st.medium }); go("#/"); }
    });
  }

  // ---- Finish or put down the open reading ----
  function showEnd(id, outcome) {
    const data = S.load(), b = data.books[id], r = b && openReading(data, b);
    if (!r) return go(`#/book/${id}`);
    const st = {};
    runFlow({
      state: st, cancelTo: `#/book/${id}`,
      steps: [
        () => ({ ask: (el, answer) => answer([...bookLines(b), { text: readingLine(r) + "." }]) }),
        askDate(outcome === "finished" ? "Finished" : "Put down", "end", false)
      ],
      onDone() { S.updateReading(r.id, { end: st.end, outcome }); go(`#/book/${id}`); }
    });
  }

  // ---- Change or forget a reading ----
  function showReading(rid) {
    const data = S.load(), r = data.readings[rid], b = r && data.books[r.bookId];
    if (!r || !b) return go("#/");
    const st = { medium: r.medium, start: r.start, end: r.end, outcome: r.outcome };
    let armed = false;
    const extra = () => `<button class="danger" id="forget">forget this reading</button>`;
    extra.wire = () => {
      const f = app.querySelector("#forget");
      if (f) f.onclick = () => {
        if (!armed) { armed = true; f.classList.add("armed"); f.textContent = "tap again to forget it"; return; }
        S.deleteReading(rid); go(`#/book/${b.id}`);
      };
    };
    runFlow({
      state: st, cancelTo: `#/book/${b.id}`, extra,
      steps: [
        () => ({ ask: (el, answer) => answer([...bookLines(b), { text: readingLine(r) + "." }]) }),
        () => ({ ask: (el, answer) => askMedium(st, answer, el) }),
        askDate("Started", "start", true, s => s.start),
        s => s.outcome ? askDate(s.outcome === "finished" ? "Finished" : "Put down", "end", true, x => x.end)(s) : null
      ],
      onDone() { S.updateReading(rid, { medium: st.medium, start: st.start, end: st.end }); go(`#/book/${b.id}`); }
    });
  }

  // ---- Edit or delete a book ----
  function showEdit(id) {
    const data = S.load(), b = data.books[id];
    if (!b || b.deleted) return go("#/");
    const st = { title: b.title, author: b.author, wish: b.wish, from: b.from };
    const hasReadings = S.readingsOf(data, id).length > 0;
    let armed = false;
    const extra = () => `<button class="danger" id="del">delete this book</button>`;
    extra.wire = () => {
      const f = app.querySelector("#del");
      if (f) f.onclick = () => {
        if (!armed) { armed = true; f.classList.add("armed"); f.textContent = "tap again to delete it"; return; }
        S.deleteBook(id); go("#/");
      };
    };
    runFlow({
      state: st, cancelTo: `#/book/${id}`, extra,
      steps: [
        () => ({ ask: askTitle }),
        s => hasReadings ? null : { ask: (el, answer) => choices(el, [
          { label: "I want to read it", value: "want" }, { label: "I am just noting it", value: "noted" }
        ], c => { s.wish = c.value; answer({ text: c.label + "." }); }, s.wish) },
        () => ({ ask: askFrom })
      ],
      onDone(s) { S.updateBook(id, { title: s.title, author: s.author, wish: s.wish, from: s.from || "" }); go(`#/book/${id}`); }
    });
  }

  // ---- Sync ----
  function showSync(msg) {
    const on = S.hasToken();
    render(`<a class="quiet" href="#/">Fairbairn</a>
      <h1 class="heading">${on ? "Synced to your gist" : "Keep your books safe"}</h1>
      ${on
        ? `<p class="prose">Your books are kept in a private gist on your GitHub account, and every device with the same key shares them.</p>`
        : `<p class="prose">Your books live in this browser. To keep them when you change phones, or share them with the iPad, store them in a private GitHub gist.</p>
           <p class="prose">Make a fine-grained token with <em>Gists: read and write</em> and nothing else, then paste it here once on each device. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Make a token</a></p>
           <input id="token" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub token">`}
      ${msg ? `<p class="prose ink">${esc(msg)}</p>` : ""}
      <div class="grow"></div>
      <div class="bottom">${on ? `<button class="action" id="now">Sync now</button><button class="quiet" id="off">disconnect</button>` : `<button class="action" id="save">Connect</button>`}</div>`, "sync");
    const busy = t => { app.querySelectorAll("button").forEach(b => b.disabled = true); const p = document.createElement("p"); p.className = "prose"; p.textContent = t; app.querySelector(".grow").before(p); };
    if (on) {
      app.querySelector("#now").onclick = () => { busy("Syncing…"); S.sync().then(() => showSync("Synced.")).catch(() => showSync("Couldn't reach GitHub. Everything is still here on this device.")); };
      app.querySelector("#off").onclick = () => { S.disconnect(); showSync("Disconnected. Your books stay on this device."); };
    } else {
      app.querySelector("#save").onclick = () => {
        const t = app.querySelector("#token").value.trim();
        if (!t) return;
        busy("Connecting…");
        S.connect(t).then(() => showSync("Done. Your books are now in your gist."))
          .catch(() => showSync("That token didn't work. Check it can read and write gists."));
      };
    }
  }

  // ---- Routes ----
  function route() {
    const [, name, a, b] = (location.hash || "#/").split("/");
    if (name === "list") return showList(a);
    if (name === "book") return showBook(a);
    if (name === "add") return showAdd();
    if (name === "start") return showStart(a);
    if (name === "end") return showEnd(a, b === "abandoned" ? "abandoned" : "finished");
    if (name === "reading") return showReading(a);
    if (name === "edit") return showEdit(a);
    if (name === "sync") return showSync();
    showHome();
  }
  window.addEventListener("hashchange", route);
  route();
  // Pull from the gist in the background; redraw read-only views when it lands.
  if (S.hasToken()) S.sync().then(() => { if (["home", "list", "book"].includes(app.dataset.view)) route(); }).catch(() => {});
})();
