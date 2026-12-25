// About: the page to send a friend who has never seen Fairbairn. It has its own address, #/about,
// and like a shared page it stands alone: no margin, no way back, just what this is and a way in.
(function (Fb) {
  const { render, label, SPINE_SMALL } = Fb.ui;

  function about() {
    render(`<div class="viewer"><a class="mark plain" href="#/" aria-label="Open Fairbairn">${SPINE_SMALL}<span>Fairbairn</span></a>
      <h1 class="heading">A quiet place to keep track of your books</h1>
      <p class="prose">What you're reading, what you've read and when, and what's waiting on the shelf. It also remembers who you borrowed a book from, and when it's due back.</p>
      <p class="prose">Scan the barcode or type a title, and the book is saved. Everything else can wait.</p>
      <div class="row-actions"><a class="btn ink" href="#/">Open Fairbairn</a></div>

      ${label("What it leaves out")}
      <p class="prose">No account, no ads, no followers, no reading goals.</p>

      ${label("Where your books live")}
      <p class="prose">On your own device, in this browser. If you clear the browser's data, they go too.</p>
      <p class="prose">To back them up, or see them on another device, connect a free GitHub account in Settings. Your books are then kept in a private repository in your account, with a page for each that you can read there.</p>
      <p class="prose">Titles you look up and barcodes you scan are sent to Open Library, Libris (for Swedish books) and sometimes Google Books, to find the book's details.</p>

      ${label("The name")}
      <p class="prose">In <em>The Lord of the Rings</em>, the Fairbairns are the hobbit family who looked after the Red Book, the story of Bilbo and Frodo, down the generations. This one looks after yours.</p>

      <p class="foot-note">Built with Claude. Free and open source. <a href="https://github.com/ivaturi/fairbairn" target="_blank" rel="noopener">See the code</a></p></div>`, "about");
  }

  Fb.screens = Object.assign(Fb.screens || {}, { about });
})(globalThis.Fb = globalThis.Fb || {});
