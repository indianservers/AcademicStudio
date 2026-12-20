import { aimerLinks } from "./aimer.js";
import "./aimer.css";

export function aimerPanel(c, ch, items, topic, h) {
  const links = aimerLinks(c, ch, items, topic);
  if (!links.length) return "";
  const anchor = (url, label, extra = "") =>
    '<a href="' +
    h(url) +
    '" target="_blank" rel="noopener noreferrer" ' +
    extra +
    ">" +
    h(label) +
    ' <span aria-hidden="true">↗</span></a>';
  const item = (r) =>
    anchor(
      r.url,
      (r.chapterOnly ? "Chapter · " : "") + r.title,
      r.site === "tools" ? 'data-platform title="Subject platform"' : "",
    );
  const first = links[0];
  return (
    '<section class="aimerLinks" aria-label="AIMER Society learning resources"><div class="aimerLine"><strong><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 15l6-6m-5-1 3-3a4.3 4.3 0 0 1 6 6l-3 3m-2 2-3 3a4.3 4.3 0 0 1-6-6l3-3"/></svg>AIMER Society</strong>' +
    item(first) +
    "</div>" +
    "<details><summary>" +
    (links.length > 1 ? "More (" + (links.length - 1) + ")" : "Directory") +
    "</summary><div>" +
    links.slice(1).map(item).join("") +
    anchor("https://tools.aimersociety.com/#subjects", "All AIMER tools") +
    "</div></details></section>"
  );
}
