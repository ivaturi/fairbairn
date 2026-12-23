// The theme (autumn, ocean or simple), the typeface (Lora or Space Grotesk) and light or dark. The fonts and colors are in /themes.css on the launchpad's site.
// Loaded in the head, before anything shows, so the page never opens in the wrong colors.
// Fairbairn follows the launchpad's choice ("launchpad.look.v1": { theme, font, mode }) until it has its own, kept in "fairbairn.look.v1"
// with the same shape, each part only when it differs. With no choice anywhere, it is ocean in light, with Space Grotesk.
// Without themes.css, it falls back to simple, from themes/paper.css.
(function (Fb) {
  const DEV = /\/dev\//.test(location.pathname);   // dev keeps its own, like its books (js/store.js)
  const OWN = `fairbairn${DEV ? "-dev" : ""}.look.v1`, LAUNCHPAD = "launchpad.look.v1", THEMES = ["autumn", "ocean", "simple"], FONTS = ["lora", "space"];
  const root = document.documentElement;
  const available = getComputedStyle(root).getPropertyValue("--grain") !== "";   // only themes.css sets it
  let own = {}, launchpad = {};

  const parse = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } };
  const followedMode = () => launchpad.mode === "dark" ? "dark" : "light";
  function read() { own = parse(OWN); launchpad = parse(LAUNCHPAD); show(); }
  function save() {
    try { if (own.theme || own.font || own.mode) localStorage.setItem(OWN, JSON.stringify(own)); else localStorage.removeItem(OWN); } catch (e) {}   // it still changes, until the page is closed
    show();
  }
  function show() {
    const theme = [own.theme, launchpad.theme].find(x => THEMES.includes(x)) || "ocean";
    root.dataset.theme = available ? theme : "simple";
    if (available) root.dataset.font = [own.font, launchpad.font].find(x => FONTS.includes(x)) || "space";
    root.dataset.mode = own.mode || followedMode();
    // The bar around the page on a phone.
    document.querySelector("meta[name=theme-color]").content = getComputedStyle(root).getPropertyValue("--paper").trim();
    const sun = document.getElementById("mode");
    if (sun) sun.setAttribute("aria-checked", root.dataset.mode === "dark");
  }

  read();
  addEventListener("storage", read);
  addEventListener("pageshow", read);   // back from the launchpad, where the theme may have changed

  Fb.theme = {
    THEMES, FONTS, available,
    own: () => THEMES.includes(own.theme) ? own.theme : null,
    ownFont: () => FONTS.includes(own.font) ? own.font : null,
    dark: () => root.dataset.mode === "dark",
    // null: the same as the launchpad, for a theme its light or dark too.
    pick(theme) { if (theme) own.theme = theme; else { delete own.theme; delete own.mode; } save(); },
    pickFont(font) { if (font) own.font = font; else delete own.font; save(); },
    // Back to what the launchpad has means following it again.
    toggle() {
      const mode = root.dataset.mode === "dark" ? "light" : "dark";
      if (mode === followedMode()) delete own.mode; else own.mode = mode;
      save();
    }
  };
})(globalThis.Fb = globalThis.Fb || {});
