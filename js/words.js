// How things are said: dates, media, copies and readings as plain English. Pure, no DOM.
(function (Fb) {
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const isoDay = d => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const override = globalThis.location ? new URLSearchParams(location.search).get("d") : null;   // ?d=YYYY-MM-DD for testing
  const today = () => override || isoDay(new Date());
  const yesterday = () => { const d = asDate(today()); d.setDate(d.getDate() - 1); return isoDay(d); };
  const asDate = iso => new Date(iso.slice(0, 10) + "T12:00:00");

  const day = iso => { const d = asDate(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const month = iso => { const d = asDate(iso); return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const monthName = iso => MONTHS[asDate(iso).getMonth()];
  const shortMonth = iso => monthName(iso).slice(0, 3);
  const dayThisYear = iso => iso.slice(0, 4) === today().slice(0, 4) ? day(iso).replace(/ \d{4}$/, "") : day(iso);
  const shortDay = iso => { const d = asDate(iso); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; };

  // "Added March", "Added last year", "Added 2023"
  function addedWhen(iso, now = today()) {
    if (!iso) return "";
    const y = iso.slice(0, 4), ny = now.slice(0, 4);
    if (y === ny) return monthName(iso);
    if (+ny - +y === 1) return "last year";
    return y;
  }

  // [stored value, what you tap]
  const MEDIA = [["paper", "On paper"], ["iPad", "On the iPad"], ["e-reader", "On an e-reader"], ["phone", "On my phone"], ["audiobook", "As an audiobook"]];
  const medium = m => ({ paper: "on paper", iPad: "on the iPad", "e-reader": "on an e-reader", phone: "on the phone", audiobook: "as an audiobook" }[m] || (m ? "on " + m : ""));

  // Copies: what kind of thing you have.
  const FORMATS = [["paperback", "Paperback"], ["hardback", "Hardback"], ["ebook", "Ebook"], ["audiobook", "Audiobook"]];
  const format = f => (FORMATS.find(([v]) => v === f) || [f, f ? capital(f) : "A copy"])[1];
  // Which reading media a copy is read on, so the format question can put it first.
  const MEDIA_FOR = { paperback: ["paper"], hardback: ["paper"], ebook: ["iPad", "e-reader", "phone"], audiobook: ["audiobook"] };

  const ORDINALS = ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth"];
  const ordinal = n => ORDINALS[n] || `${n}th`;
  const TIMES = ["", "", "second time", "third time", "fourth time", "fifth time"];
  const nthTime = n => TIMES[n] || `${n}th time`;
  const capital = s => s ? s[0].toUpperCase() + s.slice(1) : s;

  // "in 3 days", "tomorrow", "today", "2 days ago"
  function inDays(n) {
    if (n === 0) return "today";
    if (n === 1) return "tomorrow";
    if (n === -1) return "yesterday";
    return n > 0 ? `in ${n} days` : `${-n} days ago`;
  }

  // One reading as you'd say it: "Since 1 December 2026", "March to April 2023".
  function readingWhen(r) {
    if (!r.outcome) return r.start ? `Since ${day(r.start)}` : "Reading now";
    if (r.start && r.end) {
      const a = month(r.start), b = month(r.end);
      return a === b ? b : r.start.slice(0, 4) === r.end.slice(0, 4) ? `${monthName(r.start)} to ${b}` : `${a} to ${b}`;
    }
    return r.end ? month(r.end) : "Some time";
  }
  // The quiet line under it: "On paper · finished", "On the iPad · third time"
  function readingMeta(r, nth) {
    return [capital(medium(r.medium)), !r.outcome && nth > 1 ? nthTime(nth) : r.outcome === "abandoned" ? "abandoned" : r.outcome ? "finished" : ""]
      .filter(Boolean).join(" · ");
  }
  const reading = r => [readingWhen(r), medium(r.medium), r.outcome === "abandoned" ? "abandoned" : ""].filter(Boolean).join(", ");

  // A copy as a quiet line: "Owned · on the iPad", "Borrowed · due back 8 January"
  function copyMeta(c) {
    if (c.own === "borrowed") return [`Borrowed${c.lender ? ` from ${c.lender}` : ""}`, c.due ? `due back ${dayThisYear(c.due)}` : ""].filter(Boolean).join(" · ");
    return "Owned";
  }

  // Who it's from and when it's due, each only if you logged it: "From Anna · due back 8 January"
  const loanFrom = c => capital([c.lender ? `from ${c.lender}` : "", c.due ? `due back ${dayThisYear(c.due)}` : ""].filter(Boolean).join(" · "));

  // A loan that's over: "16 October to 2 December · returned"
  const loan = c => {
    const when = c.borrowed ? `${dayThisYear(c.borrowed)} to ${dayThisYear(c.returned)}` : `returned ${dayThisYear(c.returned)}`;
    const line = c.lender ? `from ${c.lender} · ${when}` : when;
    return line.charAt(0).toUpperCase() + line.slice(1);
  };

  // A moment, in local time: "today at 07:24", "yesterday at 21:10", "17 December at 09:02"
  function when(isoTime) {
    const d = new Date(isoTime);
    if (isNaN(d)) return "";
    const day = isoDay(d), time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    if (day === today()) return `today at ${time}`;
    if (day === yesterday()) return `yesterday at ${time}`;
    return `${dayThisYear(day)} at ${time}`;
  }

  const timesRead = n => n === 2 ? "read twice" : n > 2 ? `read ${n} times` : "";
  const books = n => `${n} ${n === 1 ? "book" : "books"}`;
  const isbn = s => `ISBN ${s}`;
  const list = xs => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];

  Fb.words = {
    MONTHS, today, yesterday, day, month, monthName, shortMonth, dayThisYear, shortDay, addedWhen,
    MEDIA, medium, FORMATS, format, MEDIA_FOR, ordinal, nthTime, capital, inDays,
    readingWhen, readingMeta, reading, copyMeta, loanFrom, loan, when, timesRead, books, list, isbn
  };
})(globalThis.Fb = globalThis.Fb || {});
