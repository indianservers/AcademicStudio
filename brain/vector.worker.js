import { pipeline, env } from "@huggingface/transformers";
import wasm from "../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm?url";
env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
env.backends.onnx.wasm.wasmPaths = {
  wasm: new URL(wasm, self.location.href).href,
};
let model;
self.onmessage = async ({ data: { texts, config } }) => {
  try {
    model ??= await pipeline("feature-extraction", config.id, {
      revision: config.revision,
      dtype: "q8",
      device: "wasm",
      progress_callback: (p) => {
        if (p.status === "progress")
          self.postMessage({
            progress: p.file + " · " + Math.round(p.progress) + "%",
          });
      },
    });
    const vectors = (
      await model(texts, { pooling: "mean", normalize: true })
    ).tolist();
    self.postMessage({ vectors });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
