// Load only same-origin static assets. Go installs the message handler when ready.
/* global Go, importScripts */
importScripts("./sanitizer/wasm_exec.js");
const go = new Go();
WebAssembly.instantiateStreaming(fetch("./sanitizer/preview.wasm"), go.importObject)
  .then(({ instance }) => go.run(instance))
  .catch(() => self.postMessage("unavailable"));
