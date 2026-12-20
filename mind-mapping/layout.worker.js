import { arrange } from "./graph.js";
self.onmessage = ({ data: { graph, layout, reset } }) => {
  try {
    arrange(graph, layout, reset);
    postMessage({ graph });
  } catch {
    postMessage({ error: "Unable to lay out the map." });
  }
};
