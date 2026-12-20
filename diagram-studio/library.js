import { biology } from "./biology.js";
import { chemistry } from "./chemistry.js";
export const diagrams = [
  ...biology.map((d) => ({ ...d, subject: "Biology" })),
  ...chemistry.map((d) => ({ ...d, subject: "Chemistry" })),
].map((d, id) => ({ ...d, id }));
export const esc = (t) =>
  String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function drawing(d, mode = "Study", thumbnail = false) {
  const color = d.subject === "Biology" ? "#087861" : "#424fc4";
  const art = `<g stroke-linejoin="round" stroke-linecap="round">${d.art}</g>`;
  if (thumbnail)
    return `<svg viewBox="0 0 360 300" aria-hidden="true">${art}</svg>`;
  if (d.title === "Plant cell" && mode === "Worksheet") {
    const pins = d.parts
      .map(({ x, y }, i) => {
        const cx = i < 2 ? -48 : 408,
          cy = i % 2 ? 212 : 82;
        const px = 180 + (x - 180) * 1.16,
          py = 150 + (y - 150) * 0.89;
        return `<path d="M${cx} ${cy} L${px} ${py}" stroke="#142820" stroke-width="2"/><circle cx="${px}" cy="${py}" r="4" fill="#16241f" stroke="white"/><circle cx="${cx}" cy="${cy}" r="12" fill="white" stroke="#15262b" stroke-width="1.5"/><text x="${cx}" y="${cy + 5}" font-family="Arial" font-weight="bold" text-anchor="middle" font-size="14">${i + 1}</text>`;
      })
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plant cell" viewBox="-93 16 546 268" width="1092" height="536"><g transform="translate(180 150) scale(1.16 .89) translate(-180 -150)">${art}</g>${pins}</svg>`;
  }
  const keys = d.parts
    .map(({ label, x, y }, i) => {
      const left = i < 2,
        base = left ? -18 : 378,
        cy = i % 2 ? 230 : 70,
        dir = left ? -1 : 1;
      const tx = left ? -96 : 456;
      const name =
        mode === "Study"
          ? `<text x="${tx}" y="${cy + 4}" font-size="${label.length > 16 ? 12 : 13}" fill="#172c44" text-anchor="middle" font-weight="600">${esc(label)}</text>`
          : `<path d="M${tx - 53} ${cy + 7}h106" stroke="#7b899e" stroke-dasharray="3 2"/>`;
      return `<g><path d="M${base} ${cy} L${base - dir * 16} ${cy} L${x} ${y}" stroke="white" stroke-width="3" opacity=".8" fill="none"/><path d="M${base} ${cy} L${base - dir * 16} ${cy} L${x} ${y}" stroke="${color}" stroke-width="1.3" fill="none"/><circle cx="${x}" cy="${y}" r="4" fill="${color}" stroke="white" stroke-width="1.3"/><rect x="${tx - 69}" y="${cy - 17}" width="138" height="34" rx="8" stroke="#d5e0e9" fill="white"/>${name}<circle cx="${base}" cy="${cy}" r="10" fill="${color}"/><text x="${base}" y="${cy + 4}" text-anchor="middle" font-weight="bold" font-size="11" fill="white">${i + 1}</text></g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(d.title)}" viewBox="-180 -18 720 336" width="1440" height="672" font-family="Arial, sans-serif"><title>${esc(d.title)}</title><rect x="-180" y="-18" width="720" height="336" fill="white"/>${art}${keys}</svg>`;
}
export const shuffle = (parts) => {
  const a = parts.map((p) => p.label);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export function score(item, answers) {
  return item.parts.map((p, i) => answers[i] === p.label);
}
