// Routes:
//   #/                       Home: reading now
//   #/library/<filter>[/select]  all | unread | read | abandoned; select: tick books, then act on them
//   #/book/<id>              a book
//   #/start/<id>             start a reading: what it's on
//   #/copy/<bookId>/<id|new> a copy you own or borrowed
//   #/reading/<id>           change a reading
//   #/edit/<id>[/from]       change a book's details
//   #/added/<id>[/scan]      just added (from the scanner: with "Scan another")
//   #/scan                   scan a barcode
//   #/fix/<id>               a book saved as typed
//   #/sharing  #/shared/<gist id>   (your shared page's switch; the page a friend sees)
//   #/about                  what Fairbairn is: the page to send a friend
//   #/shelves  (then #/library/mine|borrowed|toget, or #/shelf/<id> for one of your own)
//   #/shelf/<id>/choose[/<filter>]   tick books on and off a shelf of yours
//   #/series/<id>[/<kind>]   a series of volumes (One Piece); kind: read | mine | borrowed | toget | all
//   #/tidy  #/activity/<kind>  #/stats/<year>  #/settings  #/customize  #/sync  #/sources  #/licenses  #/versions
(function (Fb) {
  const sc = Fb.screens;
  const routes = {
    "": () => sc.home(),
    library: (f, m) => sc.library(f, m),
    shelf: (id, m, f) => sc.shelf(id, m, f),
    shelves: () => sc.shelves(),
    series: (id, k) => sc.series(id, k),
    book: id => sc.book(id),
    start: id => sc.start(id),
    copy: (b, c) => sc.copy(b, c || "new"),
    reading: id => sc.reading(id),
    edit: (id, f) => sc.edit(id, f),
    added: (id, from) => sc.added(id, from),
    scan: () => sc.scan(),
    fix: id => sc.fix(id),
    tidy: () => sc.tidy(),
    activity: f => sc.activity(f),
    stats: y => sc.stats(y),
    settings: () => sc.settings(),
    customize: () => sc.customize(),
    sharing: () => sc.sharing(),
    shared: id => sc.shared(id),
    about: () => sc.about(),
    sync: () => sc.sync(),
    sources: () => sc.sources(),
    licenses: () => sc.licenses(),
    versions: () => sc.versions()
  };

  // Where "‹ back" goes: the screen you came from, named, or Home.
  const NAMES = { "": "Reading now", library: "Library", shelves: "Shelves", shelf: "Shelf", series: "Series", sharing: "Sharing", tidy: "Tidy up", activity: "Activity", stats: "Stats", book: "Back", settings: "Settings" };
  const trail = [];
  const nameOf = hash => (hash.split("/")[1] || "");
  Fb.nav = {
    prev() {
      for (let k = trail.length - 2; k >= 0; k--) {
        const n = nameOf(trail[k]);
        if (n in NAMES && trail[k] !== trail[trail.length - 1]) return { href: trail[k], text: NAMES[n] };
      }
      return { href: "#/", text: "Reading now" };
    }
  };

  function route() {
    if (location.hash === "#sync") return location.replace("#/sync");   // from the launchpad, where every app's sync page is #sync
    const hash = location.hash || "#/";
    if (trail.length > 1 && trail[trail.length - 2] === hash) trail.pop();
    else if (trail[trail.length - 1] !== hash) trail.push(hash);
    if (trail.length > 30) trail.shift();
    Fb.ui.closeSheet();
    const [, name = "", ...args] = hash.split("/");
    document.title = name === "about" ? "About Fairbairn" : "Fairbairn";
    (routes[name] || routes[""])(...args.map(decodeURIComponent));
    Fb.margin.show(hash, Fb.nav.prev().href);
  }

  if (Fb.store.ENV === "dev") document.body.classList.add("dev");
  window.addEventListener("hashchange", route);
  route();

  // Sync happens by itself: when the app opens, when you come back to it (so another device's
  // changes show up), and after every change (in store.js). Read-only views redraw when it lands,
  // but not while you're searching or typing.
  function pull() {
    if (!Fb.store.hasToken()) return;
    Fb.store.sync().then(() => {
      const app = Fb.ui.app;
      if (["home", "library", "shelves", "shelf", "series", "book", "activity", "stats", "tidy", "settings"].includes(app.dataset.view)
          && !app.classList.contains("searching") && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) route();
    }).catch(() => { if (Fb.ui.app.dataset.view === "settings") route(); });   // it says there that something is wrong
  }
  pull();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) pull(); });
})(globalThis.Fb);
