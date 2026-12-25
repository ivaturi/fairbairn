// The margin: on an iPad (or any screen 700px or wider) Home's title page and contents line move
// into a quiet column on the left of every page, so the way to everything is always in the same place.
// The section you're in is in ink. A book shows the section you came from. While a question is
// being asked (start a reading, a copy, edit…), nothing is in ink, so the question is the one thing in focus.
// On a phone the margin is hidden by the stylesheet and the pages carry their own way around.
(function (Fb) {
  const { esc, SPINE_SMALL, GEAR } = Fb.ui;
  const nav = document.getElementById("margin");

  const LINKS = [["now", "#/", "Reading now"], ["library", "#/library/all", "Library"], ["unread", "#/library/unread", "Unread"],
    ["shelves", "#/shelves", "Shelves"], ["activity", "#/activity", "Activity"], ["stats", "#/stats/", "Stats"]];
  const SHELVES = ["mine", "borrowed", "toget", "gone"];
  const SETTINGS = ["settings", "sharing", "licenses", "versions", "sync", "sources"];

  // Which word in the margin is "here" for a screen; "" for none.
  function sectionOf(hash) {
    const [, name = "", arg = ""] = hash.split("/");
    if (name === "") return "now";
    if (name === "library") return arg === "unread" ? "unread" : SHELVES.includes(arg) ? "shelves" : "library";
    if (name === "tidy") return "library";
    if (name === "shelf") return "shelves";
    if (["shelves", "activity", "stats"].includes(name)) return name;
    if (SETTINGS.includes(name)) return "settings";
    return "";
  }

  function draw() {
    const year = Fb.words.today().slice(0, 4);
    nav.innerHTML = `<div class="named"><a class="mark" href="#/" aria-label="Fairbairn, home">${SPINE_SMALL}<span>Fairbairn</span></a>
        <a class="icon gear" data-section="settings" href="#/settings" aria-label="Settings">${GEAR}</a></div>
      <div class="motto">keeper of your red book</div>
      <div class="contents">${LINKS.map(([key, href, word]) =>
        `<a data-section="${key}" href="${key === "stats" ? href + year : href}">${esc(word)}</a>`).join("")}</div>`;
  }

  // hash: the screen now showing; from: the one before it (a book takes its section from there)
  function show(hash, from) {
    const name = hash.split("/")[1] || "";
    nav.hidden = name === "shared" || name === "about";   // pages a friend opens: not your app
    if (!nav.firstChild) draw();
    const here = name === "book" ? sectionOf(from || "#/") : sectionOf(hash);
    nav.querySelectorAll("[data-section]").forEach(a => {
      a.classList.toggle("on", a.dataset.section === here);
      if (a.dataset.section === here) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  Fb.margin = { show, sectionOf };
})(globalThis.Fb = globalThis.Fb || {});
