/* Worker for suite-ai.js: loads the sentence-embedding model and embeds text off the page's main thread, so a slow
   or software-only GPU can never freeze the page. Messages: {id, op: "load", device} and {id, op: "embed", texts}. */
// Vendored copy of @huggingface/transformers 4.3.0 dist/transformers.min.js (the file the CDN served at the bare
// package URL), loaded from this origin instead of a third-party CDN. Provenance and SRI hash: vendor/VENDOR.json;
// tests/test_claim_integrity.py fails if the bytes stop matching that hash. ONNX Runtime still fetches its WASM from
// a version-pinned CDN path at run time (OPEN_ITEMS.md).
import { pipeline } from "./vendor/transformers-4.3.0.min.js";

const MODEL = "Xenova/all-MiniLM-L6-v2";
let extractor = null;

self.onmessage = async ({ data: m }) => {
  try {
    if (m.op === "load") {
      const opts = { dtype: m.device === "webgpu" ? "fp32" : "q8", device: m.device,
        progress_callback: (e) => { if (e.status === "progress" && e.total) self.postMessage({ id: m.id, progress: `Downloading ${e.file}: ${Math.round(e.loaded / e.total * 100)}%` }); } };
      extractor = await pipeline("feature-extraction", MODEL, opts);
      await extractor("warm-up", { pooling: "mean", normalize: true });
      self.postMessage({ id: m.id, ok: true });
    } else if (m.op === "embed") {
      const out = await extractor(m.texts, { pooling: "mean", normalize: true });
      const data = Float32Array.from(out.data);
      self.postMessage({ id: m.id, ok: true, dims: out.dims, data }, [data.buffer]);
    }
  } catch (e) { self.postMessage({ id: m.id, error: String(e && e.message || e) }); }
};
