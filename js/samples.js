// Sample books for the dev site only: a library of 100 to try things on, without typing them in.
// Every record's id starts with "sample-", so adding them twice changes nothing, and removing
// them takes away only these (the rest of the dev library stays).
(function (Fb) {
  const S = Fb.store;
  // title, author, where it came from, rating, status, days ago (added / started / finished), copy
  // status: unread | reading | read | abandoned;  copy: owned | borrowed | "" (none)
  // title, author, where it came from, rating, status, days ago (added / started / finished), copy, shelves
  // status: unread | reading | read | abandoned;  copy: owned | borrowed | borrowed-returned | "" (none)
  // shelves: one letter per shelf, from SHELVES below
  const BOOKS = [
    ["Kallocain", "Karin Boye", "A gift", 4, "read", 811, "owned", "SF"],
    ["Doktor Glas", "Hjalmar Söderberg", "In a shop", 0, "unread", 189, "owned", "S"],
    ["Röda rummet", "August Strindberg", "Anna recommended it", 3, "read", 179, "owned", "S"],
    ["Utvandrarna", "Vilhelm Moberg", "Anna recommended it", 5, "read", 872, "owned", "SA"],
    ["Gösta Berlings saga", "Selma Lagerlöf", "A gift", 4, "read", 1294, "owned", "S"],
    ["Hemsöborna", "August Strindberg", "Akademibokhandeln", 5, "read", 815, "borrowed-returned", "S"],
    ["Aniara", "Harry Martinson", "In a shop", 0, "reading", 13, "borrowed", "SFP"],
    ["Pippi Långstrump", "Astrid Lindgren", "Akademibokhandeln", 4, "read", 1110, "owned", "S"],
    ["Nils Holgerssons underbara resa", "Selma Lagerlöf", "Akademibokhandeln", 2, "read", 373, "owned", "S"],
    ["Markurells i Wadköping", "Hjalmar Bergman", "In a shop", 0, "unread", 51, "", "S"],
    ["Martin Bircks ungdom", "Hjalmar Söderberg", "Anna recommended it", 5, "read", 424, "", "S"],
    ["Pelle Erobreren", "Martin Andersen Nexø", "In a shop", 4, "read", 956, "borrowed-returned", "S"],
    ["Barabbas", "Pär Lagerkvist", "A gift", 4, "read", 371, "", "S"],
    ["Dvärgen", "Pär Lagerkvist", "Anna recommended it", 4, "read", 1078, "borrowed-returned", "S"],
    ["Rid i natt!", "Vilhelm Moberg", "Akademibokhandeln", 0, "unread", 313, "owned", "S"],
    ["Bröderna Lejonhjärta", "Astrid Lindgren", "Adlibris", 0, "unread", 86, "owned", "SN"],
    ["Mio, min Mio", "Astrid Lindgren", "Akademibokhandeln", 0, "abandoned", 866, "borrowed-returned", "S"],
    ["Lord Nevermore", "Agneta Pleijel", "Adlibris", 5, "read", 1176, "borrowed-returned", "S"],
    ["Stoner", "John Williams", "Anna recommended it", 2, "read", 720, "owned", "A"],
    ["Norwegian Wood", "Haruki Murakami", "Akademibokhandeln", 0, "unread", 235, "borrowed", "N"],
    ["The Stranger", "Albert Camus", "A gift", 0, "unread", 244, "", "N"],
    ["A Gentleman in Moscow", "Amor Towles", "Anna recommended it", 0, "reading", 17, "", "A"],
    ["Hamnet", "Maggie O'Farrell", "Anna recommended it", 5, "read", 1398, "borrowed-returned", "A"],
    ["Trust", "Hernan Diaz", "At the library", 5, "read", 1372, "borrowed-returned", ""],
    ["Tyll", "Daniel Kehlmann", "Akademibokhandeln", 4, "read", 1254, "owned", ""],
    ["Manic", "Terri Cheney", "A gift", 4, "read", 267, "owned", ""],
    ["The Dawn of Everything", "David Graeber & David Wengrow", "Anna recommended it", 5, "read", 168, "owned", "HA"],
    ["The Remains of the Day", "Kazuo Ishiguro", "Adlibris", 4, "read", 283, "owned", ""],
    ["Klara and the Sun", "Kazuo Ishiguro", "A gift", 0, "unread", 144, "owned", "FN"],
    ["Never Let Me Go", "Kazuo Ishiguro", "Second-hand", 5, "read", 475, "owned", "F"],
    ["SPQR", "Mary Beard", "Second-hand", 5, "read", 400, "", "H"],
    ["The Anarchy", "William Dalrymple", "At the library", 5, "read", 376, "borrowed-returned", "H"],
    ["White Mughals", "William Dalrymple", "In a shop", 5, "read", 759, "owned", "H"],
    ["Poland", "Adam Zamoyski", "A gift", 0, "reading", 34, "borrowed", "H"],
    ["The Silk Roads", "Peter Frankopan", "A gift", 0, "abandoned", 1344, "", "H"],
    ["Postwar", "Tony Judt", "Anna recommended it", 2, "read", 1148, "owned", "H"],
    ["Bloodlands", "Timothy Snyder", "Anna recommended it", 5, "read", 1302, "owned", "H"],
    ["The Guns of August", "Barbara W. Tuchman", "Second-hand", 4, "read", 905, "owned", "H"],
    ["A Distant Mirror", "Barbara W. Tuchman", "In a shop", 0, "unread", 2, "owned", "H"],
    ["Danubia", "Simon Winder", "Akademibokhandeln", 4, "read", 1259, "owned", "H"],
    ["Germania", "Simon Winder", "A gift", 5, "read", 307, "owned", "H"],
    ["The Habsburgs", "Martyn Rady", "Akademibokhandeln", 4, "read", 974, "owned", "H"],
    ["Istanbul", "Orhan Pamuk", "Anna recommended it", 5, "read", 986, "owned", "H"],
    ["The Last Theorem", "Arthur C. Clarke & Frederik Pohl", "Akademibokhandeln", 0, "reading", 38, "", "F"],
    ["Rendezvous with Rama", "Arthur C. Clarke", "Second-hand", 0, "unread", 356, "owned", "F"],
    ["Childhood's End", "Arthur C. Clarke", "Second-hand", 5, "read", 743, "", "F"],
    ["The Left Hand of Darkness", "Ursula K. Le Guin", "At the library", 0, "abandoned", 1084, "borrowed-returned", "F"],
    ["The Dispossessed", "Ursula K. Le Guin", "Adlibris", 0, "unread", 358, "owned", "FN"],
    ["A Wizard of Earthsea", "Ursula K. Le Guin", "Adlibris", 4, "read", 731, "owned", "F"],
    ["Dune", "Frank Herbert", "A gift", 5, "read", 678, "owned", "F"],
    ["Foundation", "Isaac Asimov", "Adlibris", 0, "unread", 124, "owned", "F"],
    ["Solaris", "Stanisław Lem", "Anna recommended it", 0, "unread", 267, "owned", "F"],
    ["The Three-Body Problem", "Liu Cixin", "Anna recommended it", 3, "read", 575, "owned", "F"],
    ["Hyperion", "Dan Simmons", "Adlibris", 0, "unread", 230, "borrowed-returned", "F"],
    ["Neuromancer", "William Gibson", "Akademibokhandeln", 0, "abandoned", 749, "owned", "F"],
    ["Station Eleven", "Emily St. John Mandel", "Anna recommended it", 4, "read", 694, "owned", "FA"],
    ["The Ministry for the Future", "Kim Stanley Robinson", "Adlibris", 0, "unread", 314, "owned", "FN"],
    ["Project Hail Mary", "Andy Weir", "Adlibris", 0, "abandoned", 707, "", "F"],
    ["Piranesi", "Susanna Clarke", "Adlibris", 0, "unread", 200, "", "F"],
    ["The Book of the New Sun", "Gene Wolfe", "Adlibris", 4, "read", 891, "", "F"],
    ["Middlemarch", "George Eliot", "Anna recommended it", 2, "read", 813, "owned", ""],
    ["Anna Karenina", "Leo Tolstoy", "Second-hand", 0, "unread", 373, "owned", "N"],
    ["War and Peace", "Leo Tolstoy", "Anna recommended it", 4, "read", 1212, "borrowed-returned", ""],
    ["The Brothers Karamazov", "Fyodor Dostoevsky", "A gift", 5, "read", 974, "borrowed-returned", ""],
    ["Crime and Punishment", "Fyodor Dostoevsky", "Akademibokhandeln", 5, "read", 271, "owned", "C"],
    ["Madame Bovary", "Gustave Flaubert", "Akademibokhandeln", 0, "abandoned", 1333, "owned", ""],
    ["The Leopard", "Giuseppe Tomasi di Lampedusa", "Adlibris", 0, "abandoned", 891, "owned", "H"],
    ["Buddenbrooks", "Thomas Mann", "Second-hand", 0, "unread", 130, "owned", ""],
    ["The Magic Mountain", "Thomas Mann", "In a shop", 0, "unread", 393, "owned", "N"],
    ["Beartown", "Fredrik Backman", "Anna recommended it", 4, "read", 127, "borrowed-returned", "A"],
    ["A Man Called Ove", "Fredrik Backman", "Anna recommended it", 5, "read", 1359, "owned", "A"],
    ["The Emigrants", "W. G. Sebald", "Adlibris", 0, "abandoned", 864, "borrowed-returned", "H"],
    ["Austerlitz", "W. G. Sebald", "In a shop", 5, "read", 313, "owned", "H"],
    ["Small Things Like These", "Claire Keegan", "Akademibokhandeln", 0, "unread", 313, "", ""],
    ["Foster", "Claire Keegan", "In a shop", 4, "read", 972, "", ""],
    ["Ett år av magiskt tänkande", "Joan Didion", "In a shop", 4, "read", 1400, "owned", ""],
    ["Mördare utan ansikte", "Henning Mankell", "Akademibokhandeln", 3, "read", 1150, "owned", "CS"],
    ["Brandvägg", "Henning Mankell", "Anna recommended it", 3, "read", 1042, "owned", "C"],
    ["Roseanna", "Maj Sjöwall & Per Wahlöö", "At the library", 0, "unread", 228, "", "CS"],
    ["Den skrattande polisen", "Maj Sjöwall & Per Wahlöö", "In a shop", 4, "read", 210, "owned", "CS"],
    ["Män som hatar kvinnor", "Stieg Larsson", "In a shop", 0, "unread", 262, "borrowed", "C"],
    ["Isprinsessan", "Camilla Läckberg", "In a shop", 4, "read", 1434, "borrowed-returned", "C"],
    ["The Big Sleep", "Raymond Chandler", "In a shop", 0, "abandoned", 534, "borrowed-returned", "C"],
    ["The Long Goodbye", "Raymond Chandler", "Anna recommended it", 5, "read", 283, "owned", "C"],
    ["The Talented Mr Ripley", "Patricia Highsmith", "Second-hand", 3, "read", 1377, "owned", "C"],
    ["Gone Girl", "Gillian Flynn", "Anna recommended it", 4, "read", 253, "borrowed-returned", "CA"],
    ["In Cold Blood", "Truman Capote", "A gift", 2, "read", 1320, "owned", "C"],
    ["Den allvarsamma leken", "Hjalmar Söderberg", "Second-hand", 4, "read", 960, "", "S"],
    ["Fänrik Ståls sägner", "Johan Ludvig Runeberg", "A gift", 5, "read", 336, "borrowed-returned", "SP"],
    ["Dikter", "Edith Södergran", "Anna recommended it", 5, "read", 1058, "owned", "SP"],
    ["Leaves of Grass", "Walt Whitman", "A gift", 4, "read", 191, "owned", "P"],
    ["Ariel", "Sylvia Plath", "A gift", 5, "read", 905, "owned", "P"],
    ["The Waste Land", "T. S. Eliot", "In a shop", 5, "read", 608, "borrowed-returned", "P"],
    ["Selected Poems", "Tomas Tranströmer", "Akademibokhandeln", 4, "read", 217, "owned", "SP"],
    ["Gitanjali", "Rabindranath Tagore", "Adlibris", 4, "read", 556, "owned", "P"],
    ["Odes", "John Keats", "Anna recommended it", 2, "read", 532, "owned", "P"],
    ["The Overstory", "Richard Powers", "Anna recommended it", 0, "abandoned", 1171, "owned", "A"],
    ["Lincoln in the Bardo", "George Saunders", "Adlibris", 4, "read", 120, "", ""],
    ["Wolf Hall", "Hilary Mantel", "At the library", 0, "unread", 39, "borrowed-returned", "HN"],
    ["Bring Up the Bodies", "Hilary Mantel", "In a shop", 0, "unread", 44, "borrowed", "H"]
  ];
  const SHELVES = [
    ["Swedish classics", "S"],
    ["Next up", "N"],
    ["Science fiction", "F"],
    ["Places and history", "H"],
    ["Lent by Anna", "A"],
    ["Crime", "C"],
    ["Poetry", "P"]
  ];

  const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  const iso = n => new Date(Date.now() - n * 864e5).toISOString();

  function add() {
    remove();   // an older, smaller sample set goes first
    const books = [], readings = [], copies = [], shelves = [], placements = [];
    BOOKS.forEach(([title, author, from, rating, status, ago, copy, codes], i) => {
      const id = `sample-b${i}`;
      books.push({ id, title, author, from, rating, addedAt: iso(ago + 10), deleted: false });
      if (status === "reading") readings.push({ id: `sample-r${i}`, bookId: id, start: day(ago), end: "", medium: "paper", outcome: null, deleted: false });
      if (status === "read" || status === "abandoned")
        readings.push({ id: `sample-r${i}`, bookId: id, start: day(ago + 20), end: day(ago), medium: "paper", outcome: status === "read" ? "finished" : "abandoned", deleted: false });
      if (copy === "owned") copies.push({ id: `sample-c${i}`, bookId: id, format: "paperback", own: "owned", due: "", addedAt: iso(ago + 10), deleted: false });
      if (copy.startsWith("borrowed")) copies.push({ id: `sample-c${i}`, bookId: id, format: "paperback", own: "borrowed", lender: "the library",
        borrowed: day(Math.min(ago, 25)), due: day(Math.min(ago, 25) - 28), returned: copy === "borrowed-returned" ? day(Math.max(ago - 2, 0)) : "", addedAt: iso(ago), deleted: false });
      for (const code of codes) placements.push({ id: Fb.model.placementId(`sample-s${code}`, id), shelfId: `sample-s${code}`, bookId: id, deleted: false });
    });
    SHELVES.forEach(([name, code], k) => shelves.push({ id: `sample-s${code}`, name, addedAt: iso(100 - k), deleted: false }));
    // Loans due back a week apart, the first in two days, so one red line shows on Home.
    copies.filter(c => c.own === "borrowed" && !c.returned).forEach((c, k) => { c.due = day(-2 - 7 * k); });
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
