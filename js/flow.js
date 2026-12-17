// One question at a time. Answered questions fade into a sentence above the one in hand;
// tap a faded answer to go back to it. Later questions don't exist until it's their turn.
//
// Fb.flow.run({ state, steps, leaveTo, footer?, onDone })
//   steps:  functions (state) => question | null   (null skips the step)
//   question: (el, answer, state) => void           draws itself into el, calls answer(lines) when done
//   answer(lines): lines is { text, cls? } or a list of them, shown faded once answered
//   footer: { html, wire(app) } for an extra muted control beside "never mind"
(function (Fb) {
  const { esc, render, app } = Fb.ui;
  const W = Fb.words;

  function run({ state, steps, leaveTo, footer, onDone }) {
    let at = 0;
    const answered = [];   // [{ step, lines }]

    const faded = () => answered.map(a => a.lines
      .map(l => `<div class="said${l.cls ? " " + l.cls : ""}" data-back="${a.step}">${esc(l.text)}</div>`).join("")).join("");

    function advance() {
      for (; at < steps.length; at++) {
        const question = steps[at](state);
        if (question) return show(question);
      }
      onDone(state);
    }
    function answer(lines) {
      answered.push({ step: at, lines: [].concat(lines).filter(l => l && l.text) });
      at++;
      advance();
    }
    function backTo(step) {
      while (answered.length && answered[answered.length - 1].step >= step) answered.pop();
      at = step;
      advance();
    }
    function show(question) {
      const said = faded();
      render(`<div class="flow">${said}${said ? '<div class="gap"></div>' : ""}<div id="ask"></div></div>
        <div class="grow"></div>
        <div class="leave">${footer ? footer.html : ""}<a class="right" href="${leaveTo}">never mind</a></div>`, "flow");
      app.querySelectorAll("[data-back]").forEach(el => el.onclick = () => backTo(+el.dataset.back));
      if (footer && footer.wire) footer.wire(app);
      question(app.querySelector("#ask"), answer, state);
    }
    advance();
  }

  // ---- Questions ----

  // Tappable lines; tapping one answers. The current value, if any, is underlined.
  function choices(el, list, onPick, current) {
    el.innerHTML = list.map((c, k) =>
      `<button class="choice${current !== undefined && c.value === current ? " current" : ""}" data-k="${k}">${esc(c.label)}</button>`).join("");
    el.querySelectorAll("[data-k]").forEach(b => b.onclick = () => onPick(list[+b.dataset.k]));
  }

  // A plain pick-one: options [{ label, value }], stored in state[key]; the label is what's said back.
  const pick = (key, options) => (el, answer, st) =>
    choices(el, options, c => { st[key] = c.value; answer({ text: c.label + "." }); }, st[key]);

  const medium = pick("medium", W.MEDIA.map(([value, label]) => ({ value, label })));

  // When: the date it already has, today, yesterday, another day (the phone's date picker), maybe "don't remember".
  const when = (verb, key, { unknown = false } = {}) => (el, answer, st) => {
    const options = [];
    if (st[key]) options.push({ label: `${verb} ${W.day(st[key])}`, value: st[key] });
    options.push({ label: `${verb} today`, value: W.today() }, { label: `${verb} yesterday`, value: W.yesterday() }, { label: `${verb} another day…`, value: "pick" });
    if (unknown) options.push({ label: "Don't remember when", value: "" });
    const unique = options.filter((o, k) => options.findIndex(p => p.value === o.value) === k);
    const say = v => answer({ text: v ? `${verb} ${W.day(v)}.` : "Not sure when." });
    choices(el, unique, c => {
      if (c.value !== "pick") { st[key] = c.value; return say(c.value); }
      el.innerHTML = `<input class="field" type="date" max="${W.today()}" aria-label="${verb} on">`;
      const input = el.querySelector("input");
      input.focus();
      try { input.showPicker && input.showPicker(); } catch (e) {}
      input.onchange = () => { if (input.value) { st[key] = input.value; say(input.value); } };
    }, st[key]);
  };

  // Title and author, typed. Return moves on; the title wraps like prose.
  function titleAuthor(el, answer, st) {
    el.innerHTML = `<textarea class="field" id="title" rows="1" placeholder="Title" enterkeyhint="next" autocapitalize="words" aria-label="Title">${esc(st.title || "")}</textarea>
      <input class="field author" id="author" placeholder="Author" enterkeyhint="next" autocapitalize="words" aria-label="Author" value="${esc(st.author || "")}">
      <button class="next" id="next" hidden>next</button>`;
    const t = el.querySelector("#title"), a = el.querySelector("#author"), next = el.querySelector("#next");
    const fit = () => { t.style.height = "auto"; t.style.height = t.scrollHeight + "px"; next.hidden = !t.value.trim(); };
    const done = () => {
      if (!t.value.trim()) return t.focus();
      st.title = t.value.replace(/\s+/g, " ").trim();
      st.author = a.value.trim();
      answer([{ text: st.title }, { text: st.author, cls: "author" }]);
    };
    t.oninput = fit;
    t.onkeydown = ev => { if (ev.key === "Enter") { ev.preventDefault(); a.focus(); } };
    a.onkeydown = ev => { if (ev.key === "Enter") { ev.preventDefault(); done(); } };
    next.onclick = done;
    fit();
    setTimeout(() => (st.title ? a : t).focus(), 50);
  }

  // Where it came from: up to four past answers, then a line to type; typing filters them.
  function source(el, answer, st) {
    const data = Fb.store.load();
    el.innerHTML = `<div id="opts"></div><input class="field" id="from" placeholder="Somewhere else…" autocomplete="off" enterkeyhint="done" aria-label="Where it came from">`;
    const opts = el.querySelector("#opts"), input = el.querySelector("#from");
    const say = v => { st.from = v; answer({ text: v ? v + "." : "" }); };
    const draw = () => choices(opts, Fb.model.sourceChoices(data, input.value, W.today()).map(s => ({ label: s, value: s })), c => say(c.value), st.from);
    input.oninput = draw;
    input.onkeydown = ev => {
      if (ev.key !== "Enter") return;
      ev.preventDefault();
      say(Fb.model.canonicalSource(data, input.value, W.today()));
    };
    draw();
  }

  // Not a question: shows fixed lines (the book, the reading) as already said, then moves on.
  const context = lines => (el, answer) => answer(lines);

  Fb.flow = { run, ask: { choices, pick, medium, when, titleAuthor, source, context } };
})(globalThis.Fb = globalThis.Fb || {});
