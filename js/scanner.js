// The camera half of scanning: shows the back camera in a <video>, reads barcodes from it a few
// times a second, and calls back with the first book barcode it sees.
// The reader is zxing-wasm (vendor/zxing-wasm, MIT; zxing-cpp inside, Apache 2.0). It's loaded only
// when the scanner opens, and its WebAssembly file is served from this site, never a CDN.
(function (Fb) {
  const DIR = "vendor/zxing-wasm/";
  const OPTIONS = { formats: ["EAN13"], tryHarder: true, maxNumberOfSymbols: 1 };
  let ready = null;

  function load() {
    if (ready) return ready;
    ready = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = DIR + "zxing-reader.js";
      s.onload = () => {
        const Z = globalThis.ZXingWASM;
        Z.prepareZXingModule({ overrides: { locateFile: (path, prefix) => path.endsWith(".wasm") ? DIR + path : prefix + path }, fireImmediately: true })
          .then(() => resolve(Z), reject);
      };
      s.onerror = () => { ready = null; reject(new Error("scanner didn't load")); };
      document.head.append(s);
    });
    return ready;
  }

  // Reads a photo (a File or Blob) instead of the live camera. Resolves to an ISBN-13 or "".
  async function fromPhoto(file) {
    const Z = await load();
    const found = await Z.readBarcodes(file, OPTIONS);
    const hit = found.map(r => r.text).find(Fb.isbn.isBookBarcode);
    return hit || "";
  }

  // Starts the camera in `video`; calls onCode(isbn) once. Returns stop().
  // Rejects with err.name "NotAllowedError" if camera access is refused.
  async function start(video, onCode) {
    const [Z, stream] = await Promise.all([load(), navigator.mediaDevices.getUserMedia({
      audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }
    })]);
    video.srcObject = stream;
    video.setAttribute("playsinline", "");
    video.muted = true;
    await video.play().catch(() => {});

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let stopped = false, busy = false;

    const stop = () => {
      stopped = true;
      stream.getTracks().forEach(t => t.stop());
      video.srcObject = null;
    };
    async function tick() {
      if (stopped) return;
      if (!busy && video.videoWidth) {
        busy = true;
        // The middle band of the picture, where the guide box is; a smaller image reads faster.
        const w = video.videoWidth, h = video.videoHeight;
        const cw = Math.round(w * 0.8), ch = Math.round(h * 0.5);
        canvas.width = cw; canvas.height = ch;
        ctx.drawImage(video, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, cw, ch);
        try {
          const found = await Z.readBarcodes(ctx.getImageData(0, 0, cw, ch), OPTIONS);
          const hit = found.map(r => r.text).find(Fb.isbn.isBookBarcode);
          if (hit && !stopped) { stop(); if (navigator.vibrate) navigator.vibrate(40); onCode(hit); return; }
        } catch (e) { /* a bad frame; try the next */ }
        busy = false;
      }
      setTimeout(tick, 120);
    }
    tick();
    return stop;
  }

  const supported = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

  Fb.scanner = { load, start, fromPhoto, supported };
})(globalThis.Fb = globalThis.Fb || {});
