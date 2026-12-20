import { mkdirSync, copyFileSync } from "node:fs";
const dest = new URL("../functions/brain/", import.meta.url);
mkdirSync(dest, { recursive: true });
copyFileSync(new URL("./chunk.js", import.meta.url), new URL("chunk.js", dest));
