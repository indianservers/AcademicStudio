import { assemble } from "./engine.js";
self.onmessage = ({ data: { course, exam, refresh } }) => {
  try {
    self.postMessage({ sets: assemble(course, exam, refresh) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
