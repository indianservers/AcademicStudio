export const ink = "#30516a",
  green = "#46ab75",
  mint = "#bce9c1",
  blue = "#60abe9",
  sky = "#d2eafa",
  red = "#e76362",
  pink = "#f9bbbb",
  gold = "#f3b341",
  cream = "#ffe6a5",
  violet = "#9771d7",
  lilac = "#e0d3fa",
  white = "#ffffff";
export const repeat = (count, fn) =>
  Array.from({ length: count }, (_, i) => fn(i)).join("");
export const group = (transform, body) =>
  `<g transform="${transform}">${body}</g>`;
export const rotate = (a, x, y, body) => group(`rotate(${a} ${x} ${y})`, body);
export const oval = (x, y, w, h, fill, stroke = ink, sw = 2) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const dot = (x, y, r, fill, stroke = ink, sw = 2) =>
  oval(x, y, r, r, fill, stroke, sw);
export const rect = (x, y, w, h, r, fill, stroke = ink, sw = 2) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const path = (d, fill = "none", stroke = ink, sw = 2) =>
  `<path d="${d}" stroke="${stroke}" fill="${fill}" stroke-width="${sw}"/>`;
export const line = (x, y, u, v, color = ink, w = 2) =>
  path(`M${x} ${y}L${u} ${v}`, "none", color, w);
export const text = (x, y, t, size = 15, color = ink) =>
  `<text x="${x}" y="${y}" fill="${color}" text-anchor="middle" font-size="${size}" font-family="Arial,sans-serif" font-weight="600">${t}</text>`;
export function arrow(x, y, u, v, color = ink) {
  return (
    line(x, y, u, v, color, 3) +
    rotate(
      (Math.atan2(v - y, u - x) * 180) / Math.PI,
      u,
      v,
      path(`M${u} ${v}l-10 -5v10Z`, color, color),
    )
  );
}
export const plate = (
  title,
  unit,
  caption,
  question,
  answer,
  art,
  ...parts
) => ({
  title,
  unit,
  caption,
  question,
  answer,
  art,
  parts: parts.map(([label, x, y]) => ({ label, x, y })),
});
export const ring = (x, y, r, n, fn) =>
  repeat(n, (i) =>
    fn(
      x + r * Math.cos((i * 2 * Math.PI) / n),
      y + r * Math.sin((i * 2 * Math.PI) / n),
      i,
    ),
  );
export const curve = (d, color, w) => path(d, "none", color, w);
export const bead = (x, y, r, color) =>
  dot(x, y, r, color) +
  dot(x - r * 0.3, y - r * 0.35, r * 0.24, "#ffffff88", "none");
