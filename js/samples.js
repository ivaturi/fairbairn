// Sample books for the dev site only: a library of 30 to try things on, without typing them in.
// Every record's id starts with "sample-", so adding them twice changes nothing, and removing
// them takes away only these (the rest of the dev library stays).
(function (Fb) {
  const S = Fb.store;
  // title, author, where it came from, rating, status, days ago (added / started / finished), copy
  // status: unread | reading | read | abandoned;  copy: owned | borrowed | "" (none)
  const BOOKS = [
    ["Kallocain", "Karin Boye", "Akademibokhandeln", 3, "read", 300, "owned"],
    ["Doktor Glas", "Hjalmar Söderberg", "Second-hand", 5, "read", 400, "owned"],
    ["Röda rummet", "August Strindberg", "At the library", 0, "unread", 40, "borrowed"],
    ["Utvandrarna", "Vilhelm Moberg", "Anna recommended it", 4, "read", 200, "owned"],
    ["Gösta Berlings saga", "Selma Lagerlöf", "In a shop", 0, "unread", 20, ""],
    ["Hemsöborna", "August Strindberg", "Second-hand", 4, "read", 500, "owned"],
    ["Aniara", "Harry Martinson", "Akademibokhandeln", 0, "reading", 9, "owned"],
    ["Pippi Långstrump", "Astrid Lindgren", "A gift", 5, "read", 900, "owned"],
    ["Stoner", "John Williams", "Anna recommended it", 4, "read", 120, "owned"],
    ["Norwegian Wood", "Haruki Murakami", "In a shop", 0, "unread", 12, ""],
    ["The Stranger", "Albert Camus", "At the library", 0, "unread", 5, ""],
    ["A Gentleman in Moscow", "Amor Towles", "Akademibokhandeln", 0, "reading", 21, "owned"],
    ["Hamnet", "Maggie O'Farrell", "At the library", 4, "read", 60, "borrowed-returned"],
    ["Trust", "Hernan Diaz", "In a shop", 0, "abandoned", 80, "owned"],
    ["Tyll", "Daniel Kehlmann", "Second-hand", 3, "read", 250, "owned"],
    ["Manic", "Terri Cheney", "At the library", 3, "reading", 30, "borrowed"],
    ["The Dawn of Everything", "David Graeber & David Wengrow", "Anna recommended it", 0, "abandoned", 150, "owned"],
    ["The Remains of the Day", "Kazuo Ishiguro", "Second-hand", 5, "read", 700, "owned"],
    ["Klara and the Sun", "Kazuo Ishiguro", "In a shop", 0, "unread", 3, "owned"],
    ["SPQR", "Mary Beard", "Akademibokhandeln", 0, "reading", 80, "owned"],
    ["The Anarchy", "William Dalrymple", "A gift", 0, "unread", 90, "owned"],
    ["Middlemarch", "George Eliot", "Second-hand", 5, "read", 1200, "owned"],
    ["Piranesi", "Susanna Clarke", "At the library", 4, "read", 45, "borrowed-returned"],
    ["The Left Hand of Darkness", "Ursula K. Le Guin", "In a shop", 5, "read", 330, "owned"],
    ["A Wizard of Earthsea", "Ursula K. Le Guin", "Second-hand", 0, "unread", 60, "owned"],
    ["Lord Nevermore", "Agneta Pleijel", "At the library", 0, "unread", 15, ""],
    ["Beartown", "Fredrik Backman", "Anna recommended it", 3, "read", 180, "owned"],
    ["The Emigrants", "W. G. Sebald", "Second-hand", 0, "abandoned", 220, "owned"],
    ["Small Things Like These", "Claire Keegan", "In a shop", 4, "read", 25, "owned"],
    ["Ett år av magiskt tänkande", "Joan Didion", "At the library", 0, "unread", 8, "borrowed"]
  ];
  const SHELVES = [["Swedish classics", [0, 1, 2, 3, 4, 5, 6, 7, 25]], ["Next up", [9, 18, 20]], ["Le Guin", [23, 24]], ["Lent by Anna", [3, 8, 16, 26]]];

  const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  const iso = n => new Date(Date.now() - n * 864e5).toISOString();

  function add() {
    const books = [], readings = [], copies = [], shelves = [], placements = [];
    BOOKS.forEach(([title, author, from, rating, status, ago, copy], i) => {
      const id = `sample-b${i}`;
      books.push({ id, title, author, from, rating, addedAt: iso(ago + 10), deleted: false });
      if (status === "reading") readings.push({ id: `sample-r${i}`, bookId: id, start: day(ago), end: "", medium: "paper", outcome: null, deleted: false });
      if (status === "read" || status === "abandoned")
        readings.push({ id: `sample-r${i}`, bookId: id, start: day(ago + 20), end: day(ago), medium: "paper", outcome: status === "read" ? "finished" : "abandoned", deleted: false });
      if (copy === "owned") copies.push({ id: `sample-c${i}`, bookId: id, format: "paperback", own: "owned", due: "", addedAt: iso(ago + 10), deleted: false });
      if (copy.startsWith("borrowed")) copies.push({ id: `sample-c${i}`, bookId: id, format: "paperback", own: "borrowed", lender: "the library",
        borrowed: day(Math.min(ago, 25)), due: day(Math.min(ago, 25) - 28), returned: copy === "borrowed-returned" ? day(ago - 2) : "", addedAt: iso(ago), deleted: false });
    });
    SHELVES.forEach(([name, members], k) => {
      const sid = `sample-s${k}`;
      shelves.push({ id: sid, name, addedAt: iso(100 - k), deleted: false });
      members.forEach(i => placements.push({ id: Fb.model.placementId(sid, `sample-b${i}`), shelfId: sid, bookId: `sample-b${i}`, deleted: false }));
    });
    // A loan due back soon, so the red line on Home shows.
    copies.find(c => c.id === "sample-c15").due = day(-2);
    for (const [kind, recs] of Object.entries({ books, readings, copies, shelves, placements })) S.putRecords(kind, recs);
  }

  function remove() {
    const data = S.load();
    for (const kind of Fb.model.KINDS)
      S.putRecords(kind, Object.keys(data[kind]).filter(id => id.startsWith("sample-")).map(id => ({ id, deleted: true })));
  }
  const count = () => Fb.model.liveBooks(S.load()).filter(b => b.id.startsWith("sample-")).length;

  Fb.samples = { add, remove, count };
})(globalThis.Fb = globalThis.Fb || {});
