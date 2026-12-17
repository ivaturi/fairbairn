// Tiny view helpers shared by every screen.
(function (Fb) {
  const app = document.getElementById("app");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function render(html, view) {
    app.innerHTML = `<div class="fade" style="display:contents">${html}</div>`;
    app.dataset.view = view;
    window.scrollTo(0, 0);
    return app;
  }
  const go = hash => { location.hash = hash; };
  // A muted control that needs a second tap, for things that can't be undone.
  function armTwice(el, armedText, action) {
    let armed = false;
    el.onclick = () => {
      if (armed) return action();
      armed = true; el.classList.add("armed"); el.textContent = armedText;
    };
  }
  Fb.ui = { app, esc, render, go, armTwice };
})(globalThis.Fb = globalThis.Fb || {});
