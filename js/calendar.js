// "Add to calendar": a one-event .ics file for a library due date, with an alert three days before.
// The phone's calendar does the reminding, so Fairbairn needs no server.
(function (Fb) {
  const ics = s => String(s).replace(/[\\;,]/g, c => "\\" + c).replace(/\n/g, "\\n");

  function dueEvent(book, due, stamp = new Date().toISOString()) {
    const d = due.replace(/-/g, "");
    const next = new Date(Date.parse(due) + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
    return [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Fairbairn//EN", "BEGIN:VEVENT",
      `UID:fairbairn-${book.id}-${d}`,
      `DTSTAMP:${stamp.replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next}`,
      `SUMMARY:${ics("Return " + book.title)}`,
      "BEGIN:VALARM", "TRIGGER:-P3D", "ACTION:DISPLAY", `DESCRIPTION:${ics(book.title + " is due back in 3 days")}`, "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
  }

  const href = (book, due) => "data:text/calendar;charset=utf-8," + encodeURIComponent(dueEvent(book, due));

  Fb.calendar = { dueEvent, href };
})(globalThis.Fb = globalThis.Fb || {});
