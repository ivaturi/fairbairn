// Routes: #/  #/list/<status>  #/book/<id>  #/add  #/start/<id>  #/end/<id>/<finished|abandoned>
//         #/reading/<id>  #/edit/<id>  #/sync
(function (Fb) {
  const sc = Fb.screens;
  const routes = {
    "": () => sc.home(),
    list: kind => sc.list(kind),
    book: id => sc.book(id),
    add: () => sc.add(),
    start: id => sc.start(id),
    end: (id, outcome) => sc.end(id, outcome === "abandoned" ? "abandoned" : "finished"),
    reading: id => sc.reading(id),
    edit: id => sc.edit(id),
    sync: () => sc.sync()
  };
  function route() {
    const [, name = "", ...args] = (location.hash || "#/").split("/");
    (routes[name] || routes[""])(...args);
  }
  if (Fb.store.ENV === "dev") document.body.classList.add("dev");
  window.addEventListener("hashchange", route);
  route();

  // Pull from the gist in the background; redraw read-only views when it lands.
  if (Fb.store.hasToken()) {
    Fb.store.sync().then(() => { if (["home", "list", "book"].includes(Fb.ui.app.dataset.view)) route(); }).catch(() => {});
  }
})(globalThis.Fb);
