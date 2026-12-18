zxing-wasm 3.1.9 (reader build), https://github.com/Sec-ant/zxing-wasm, MIT License (LICENSE.txt).
It compiles zxing-cpp (https://github.com/zxing-cpp/zxing-cpp, Apache License 2.0) to WebAssembly.
Copied from the npm package unchanged: dist/iife/reader/index.js → zxing-reader.js, dist/reader/zxing_reader.wasm.
Loaded only when you open the scanner; the .wasm is served from here, never from a CDN.
zxing-cpp's Apache 2.0 license: zxing-cpp-LICENSE.txt.
