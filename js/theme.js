// Themes: each one is a stylesheet in themes/ that sets the colour and typeface tokens.
// Only Paper exists for now; the choice is remembered per device, ready for a picker in Settings.
(function (Fb) {
  const THEMES = { paper: { name: "Paper", file: "themes/paper.css", paper: "#f6f5f1" } };
  const KEY = "fairbairn.theme";
  const current = () => THEMES[globalThis.localStorage && localStorage.getItem(KEY)] ? localStorage.getItem(KEY) : "paper";

  function apply(id = current()) {
    const t = THEMES[id] || THEMES.paper;
    const link = document.getElementById("theme");
    if (link && !link.href.endsWith(t.file)) link.href = t.file;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t.paper;
  }
  function set(id) { if (THEMES[id]) { localStorage.setItem(KEY, id); apply(id); } }

  Fb.theme = { THEMES, current, apply, set };
})(globalThis.Fb = globalThis.Fb || {});
