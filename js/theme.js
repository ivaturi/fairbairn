// The theme, the texture, the typeface and light or dark. On the launchpad's site, /looks.js has the list of them and the page where you choose, and /themes.css the fonts and colors.
// Loaded in the head, before anything shows, so the page never opens in the wrong colors.
// Fairbairn follows the launchpad's choice ("launchpad.look.v1": { theme, texture, font, mode }) until it has its own, kept in "fairbairn.look.v1"
// with the same shape, each part only when it differs. With no choice anywhere, it is slate in dark, with Space Grotesk.
// A launchpad choice without a theme or a mode is from before slate, and means ocean or light.
// Without those two files, it falls back to simple, from themes/paper.css.
(function (Fb) {
  const DEV = /\/dev\//.test(location.pathname);   // dev keeps its own, like its books (js/store.js)
  const OWN = `fairbairn${DEV ? "-dev" : ""}.look.v1`, LAUNCHPAD = "launchpad.look.v1";
  const root = document.documentElement;
  const Looks = window.Looks, available = !!Looks && getComputedStyle(root).getPropertyValue("--grain") !== "";   // only themes.css sets it
  let own = {}, launchpad = {};

  const parse = key => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } };
  const followed = chosen => Object.keys(chosen).length ? { theme: "ocean", font: "space", mode: "light", ...chosen } : { theme: "slate", font: "space", mode: "dark" };
  const followedMode = () => launchpad.mode === "dark" ? "dark" : "light";
  function read() { own = parse(OWN); launchpad = followed(parse(LAUNCHPAD)); show(); }
  function save() {
    try { if (own.theme || own.texture || own.font || own.mode) localStorage.setItem(OWN, JSON.stringify(own)); else localStorage.removeItem(OWN); } catch (e) {}   // it still changes, until the page is closed
    show();
  }
  function show() {
    const theme = available ? Looks.theme(own.theme) || Looks.theme(launchpad.theme) || "slate" : "simple";
    root.dataset.theme = theme;
    if (available) {
      root.dataset.texture = Looks.texture(own.texture) || Looks.texture(launchpad.texture, theme);
      root.dataset.font = Looks.font(own.font) || Looks.font(launchpad.font) || "space";
    }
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
    available,
    // What looks.js asks, to show the choices and make one. null: the same as the launchpad, for a theme its light or dark too.
    kinds: ["theme", "texture", "font"], follows: true,
    own: kind => Looks[kind](own[kind]),
    pick(kind, id) {
      if (id) own[kind] = id; else { delete own[kind]; if (kind === "theme") delete own.mode; }
      save();
    },
    dark: () => root.dataset.mode === "dark",
    // Back to what the launchpad has means following it again.
    toggle() {
      const mode = root.dataset.mode === "dark" ? "light" : "dark";
      if (mode === followedMode()) delete own.mode; else own.mode = mode;
      save();
    }
  };
})(globalThis.Fb = globalThis.Fb || {});
