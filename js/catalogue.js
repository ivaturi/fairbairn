// Looking books up: Open Library (openlibrary.org), a free catalogue run by the Internet Archive,
// and, for a scanned barcode Open Library doesn't know, Google Books.
// Only what you type, or the ISBN you scan, is sent. Offline or failing, it returns nothing and adding still works.
(function (Fb) {
  const BASE = "https://openlibrary.org/search.json";
  const FIELDS = "key,title,author_name,first_publish_year,isbn";
  let last = null;   // the request in flight; a newer search cancels it

  // [{ title, author, year, olKey }]
  async function find(query, limit = 5) {
    const q = String(query || "").trim();
    if (q.length < 2) return [];
    if (last) last.abort();
    last = new AbortController();
    try {
      const res = await fetch(`${BASE}?q=${encodeURIComponent(q)}&fields=${FIELDS}&limit=${limit}`, { signal: last.signal });
      if (!res.ok) return [];
      const json = await res.json();
      return (json.docs || []).map(d => ({
        title: d.title || "",
        author: (d.author_name || []).slice(0, 2).join(" & "),
        year: d.first_publish_year || "",
        olKey: d.key || ""
      })).filter(m => m.title);
    } catch (e) {
      return [];
    }
  }

  // ---- By ISBN, for a scanned barcode: { title, author, year, olKey, isbn, via } or null ----
  async function getJson(url) {
    try {
      const res = await fetch(url);
      return res.ok ? await res.json() : null;
    } catch (e) { return null; }
  }
  // A scanned ISBN names one edition. Open Library's search answers with the *work* (all editions together),
  // whose title is often the original-language one: a Murakami in English came back in Japanese.
  // So the edition's own title and author come first, and the work only fills what the edition lacks.
  const OL = "https://openlibrary.org";
  async function editionOf(isbn) {
    const e = await getJson(`${OL}/isbn/${isbn}.json`);
    if (!e || !e.title) return null;
    const title = e.subtitle && e.title.length < 40 ? `${e.title}: ${e.subtitle}` : e.title;
    const keys = (e.authors || []).map(a => a && a.key).filter(Boolean).slice(0, 2);
    const names = (await Promise.all(keys.map(k => getJson(`${OL}${k}.json`)))).map(a => a && a.name).filter(Boolean);
    return { title, author: names.join(" & "), workKey: (e.works && e.works[0] && e.works[0].key) || "" };
  }
  async function byIsbn(isbn) {
    const [ed, ol] = await Promise.all([editionOf(isbn), getJson(`${BASE}?isbn=${isbn}&fields=${FIELDS}&limit=1`)]);
    const d = (ol && ol.docs && ol.docs[0]) || {};
    if (ed || d.title) {
      return {
        title: (ed && ed.title) || d.title,
        author: (ed && ed.author) || (d.author_name || []).slice(0, 2).join(" & "),
        year: d.first_publish_year || "", olKey: d.key || (ed && ed.workKey) || "", isbn, via: "Open Library"
      };
    }
    const g = await getJson(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&maxResults=1`);
    const v = g && g.items && g.items[0] && g.items[0].volumeInfo;
    if (v && v.title) {
      return { title: v.title, author: (v.authors || []).slice(0, 2).join(" & "), year: (v.publishedDate || "").slice(0, 4), olKey: "", isbn, via: "Google Books" };
    }
    return null;
  }

  Fb.catalogue = { find, byIsbn };
})(globalThis.Fb = globalThis.Fb || {});
