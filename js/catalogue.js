// Looking books up in Open Library (openlibrary.org), a free catalogue run by the Internet Archive.
// Only what you type in the search box is sent. Offline or failing, it returns nothing and adding still works.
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

  Fb.catalogue = { find };
})(globalThis.Fb = globalThis.Fb || {});
