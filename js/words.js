// How things are said: dates, media and readings as plain English. Pure, no DOM.
(function (Fb) {
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const isoDay = d => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const override = globalThis.location ? new URLSearchParams(location.search).get("d") : null;   // ?d=YYYY-MM-DD for testing
  const today = () => override || isoDay(new Date());
  const yesterday = () => { const d = asDate(today()); d.setDate(d.getDate() - 1); return isoDay(d); };
  const asDate = iso => new Date(iso + "T12:00:00");

  const day = iso => { const d = asDate(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const month = iso => { const d = asDate(iso); return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const dayThisYear = iso => iso.slice(0, 4) === today().slice(0, 4) ? day(iso).replace(/ \d{4}$/, "") : day(iso);

  // [stored value, what you tap]
  const MEDIA = [["paper", "On paper"], ["iPad", "On the iPad"], ["e-reader", "On an e-reader"], ["phone", "On my phone"], ["audiobook", "As an audiobook"]];
  const medium = m => ({ paper: "on paper", iPad: "on the iPad", "e-reader": "on an e-reader", phone: "on the phone", audiobook: "as an audiobook" }[m] || (m ? "on " + m : ""));

  const ORDINALS = ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth"];
  const ordinal = n => ORDINALS[n] || `${n}th`;
  const capital = s => s ? s[0].toUpperCase() + s.slice(1) : s;

  // One reading as you'd say it: "Since 1 December 2026, on the iPad", "March to April 2023, on paper, put down".
  function reading(r) {
    let when;
    if (!r.outcome) when = r.start ? `Since ${day(r.start)}` : "Reading now";
    else if (r.start && r.end) {
      const a = month(r.start), b = month(r.end);
      when = a === b ? b : r.start.slice(0, 4) === r.end.slice(0, 4) ? `${MONTHS[asDate(r.start).getMonth()]} to ${b}` : `${a} to ${b}`;
    } else when = r.end ? month(r.end) : "Some time";
    return [when, medium(r.medium), r.outcome === "abandoned" ? "put down" : ""].filter(Boolean).join(", ");
  }

  const timesRead = n => n === 2 ? "read twice" : n > 2 ? `read ${n} times` : "";
  const books = n => `${n} ${n === 1 ? "book" : "books"}`;

  Fb.words = { today, yesterday, day, month, dayThisYear, MEDIA, medium, ordinal, capital, reading, timesRead, books };
})(globalThis.Fb = globalThis.Fb || {});
