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
  // So the edition's own title comes first, and the work only fills what the edition lacks.
  // Author records have the same trouble (Murakami's name is stored as 村上春樹), so when the title is in
  // Latin letters and the name isn't, the name is taken from the record's other spellings.
  const OL = "https://openlibrary.org";
  const latin = t => /^[\p{Script=Latin}\p{P}\p{Zs}\d]+$/u.test(t || "");
  const flip = t => t.includes(",") ? t.split(",").map(x => x.trim()).reverse().join(" ") : t;   // "Murakami, Haruki" -> "Haruki Murakami"
  function nameFor(rec, title) {
    if (!rec || !rec.name) return "";
    if (latin(rec.name) || !latin(title)) return rec.name;
    const others = [rec.personal_name && flip(rec.personal_name), ...(rec.alternate_names || [])]
      .filter(n => n && latin(n) && n !== n.toUpperCase() && n.trim().includes(" "));
    return others[0] || rec.name;
  }
  // The edition's binding, as one of the app's copy formats ("" when it doesn't say).
  const bindingOf = f => { const t = String(f || "").toLowerCase();
    return /audio|cd\b/.test(t) ? "audiobook" : /e-?book|kindle|electronic|epub|digital/.test(t) ? "ebook"
      : /hard|cloth|library binding/.test(t) ? "hardback" : /paper|soft|trade|mass market|pocket|tankobon/.test(t) ? "paperback" : ""; };
  // ---- Libris, the Swedish national library catalogue (libris.kb.se; open data, CC0) ----
  // Open Library knows few Swedish books, so a Swedish ISBN (978-91) asks Libris first, and any other book
  // asks it last, when Open Library and Google Books both miss.
  // A Libris record says "Pengar på autopilot : steg för steg : …" and "Farhad, Andra, 1993-":
  // keep the main title, and turn the name around without its years.
  const LIBRIS = "https://libris.kb.se/xsearch";
  const swedish = isbn => /^97891/.test(isbn);
  const first = x => Array.isArray(x) ? x.find(Boolean) || "" : x || "";
  function libName(c) {
    const parts = String(c || "").split(",").map(x => x.trim()).filter(x => x && !/\d{4}/.test(x));
    return parts.length === 2 ? `${parts[1]} ${parts[0]}` : parts.join(" ");
  }
  function fromLibris(rec, isbn) {
    if (!rec || !rec.title) return null;
    const title = String(first(rec.title)).split(" : ")[0].replace(/[\s/:;,.]+$/, "").trim();
    if (!title) return null;
    const creators = (Array.isArray(rec.creator) ? rec.creator : [rec.creator]).map(libName).filter(Boolean);
    const year = ((Array.isArray(rec.date) ? rec.date : [rec.date]).join(" ").match(/\d{4}/) || [""])[0];
    return { title, author: creators.slice(0, 2).join(" & "), year, olKey: "", isbn, via: "Libris", binding: "" };
  }
  async function libris(isbn) {
    const j = await getJson(`${LIBRIS}?query=isbn:${isbn}&format=json&n=1`);
    return fromLibris(j && j.xsearch && j.xsearch.list && j.xsearch.list[0], isbn);
  }

  async function byIsbn(isbn) {
    if (swedish(isbn)) { const m = await libris(isbn); if (m) return m; }
    return (await openOrGoogle(isbn)) || (swedish(isbn) ? null : await libris(isbn));
  }

  async function openOrGoogle(isbn) {
    const [e, ol, g] = await Promise.all([
      getJson(`${OL}/isbn/${isbn}.json`),
      getJson(`${BASE}?isbn=${isbn}&fields=${FIELDS},author_key&limit=1`),
      getJson(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&maxResults=1`)
    ]);
    const d = (ol && ol.docs && ol.docs[0]) || {};
    const ed = e && e.title ? e : null;
    const v = g && g.items && g.items[0] && g.items[0].volumeInfo;
    if (ed || d.title) {
      let title = ed ? (ed.subtitle && ed.title.length < 40 ? `${ed.title}: ${ed.subtitle}` : ed.title) : d.title;
      // Some Open Library records are cut off mid-word ("…About Runn"). Mend it from Google Books, or else from
      // another edition of the same work, but only where the longer title carries on the same word.
      const workKey = d.key || ((ed && ed.works && ed.works[0] && ed.works[0].key) || "");
      const mends = t => t && t.length > title.length && t.toLowerCase().startsWith(title.toLowerCase()) && /\p{L}/u.test(t[title.length]);
      if (v && mends(v.title)) title = v.title;
      else if (ed && workKey) {
        const eds = await getJson(`${OL}${workKey}/editions.json?limit=50`);
        const longer = ((eds && eds.entries) || []).map(x => x.title).filter(mends).sort((x, y) => x.length - y.length)[0];
        if (longer) title = longer;
      }
      const keys = ((ed && ed.authors) || []).map(a => a && a.key).filter(Boolean);
      if (!keys.length) keys.push(...(d.author_key || []).map(k => `/authors/${k}`));
      const recs = await Promise.all(keys.slice(0, 2).map(k => getJson(`${OL}${k}.json`)));
      const names = recs.map(r => nameFor(r, title)).filter(Boolean);
      return {
        title,
        author: names.length ? names.join(" & ") : (d.author_name || []).slice(0, 2).join(" & "),
        year: d.first_publish_year || "", olKey: workKey, isbn, via: "Open Library", binding: bindingOf(ed && ed.physical_format)
      };
    }
    if (v && v.title) {
      return { title: v.title, author: (v.authors || []).slice(0, 2).join(" & "), year: (v.publishedDate || "").slice(0, 4), olKey: "", isbn, via: "Google Books" };
    }
    return null;
  }

  Fb.catalogue = { find, byIsbn, bindingOf, fromLibris };
})(globalThis.Fb = globalThis.Fb || {});
