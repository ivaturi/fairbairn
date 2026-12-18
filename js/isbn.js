// ISBNs: the number in a book's barcode. Pure, no DOM. Tested by tools/test.mjs.
// A book's barcode is an EAN-13 that starts 978 or 979 and is the ISBN-13 itself.
(function (Fb) {
  const digits = s => String(s || "").replace(/[^0-9Xx]/g, "").toUpperCase();

  function valid13(s) {
    if (!/^\d{13}$/.test(s)) return false;
    const sum = [...s.slice(0, 12)].reduce((t, c, k) => t + +c * (k % 2 ? 3 : 1), 0);
    return (10 - sum % 10) % 10 === +s[12];
  }
  function valid10(s) {
    if (!/^\d{9}[\dX]$/.test(s)) return false;
    const sum = [...s].reduce((t, c, k) => t + (c === "X" ? 10 : +c) * (10 - k), 0);
    return sum % 11 === 0;
  }
  // ISBN-10 → ISBN-13, so one book has one number however it was typed.
  function to13(s10) {
    const core = "978" + s10.slice(0, 9);
    const sum = [...core].reduce((t, c, k) => t + +c * (k % 2 ? 3 : 1), 0);
    return core + ((10 - sum % 10) % 10);
  }

  // Typed or scanned text → a valid ISBN-13, or "" if it isn't one.
  function normal(text) {
    const s = digits(text);
    if (s.length === 13 && /^97[89]/.test(s) && valid13(s)) return s;
    if (s.length === 10 && valid10(s)) return to13(s);
    return "";
  }
  // Is a scanned barcode a book's? (EAN-13 starting 978/979 with a good check digit)
  const isBookBarcode = text => /^97[89]\d{10}$/.test(text) && valid13(text);

  Fb.isbn = { normal, isBookBarcode };
})(globalThis.Fb = globalThis.Fb || {});
