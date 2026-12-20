// Deterministic examples are labelled explicitly so they cannot be mistaken for cited data.
const examples = [
  [/^linear equations?$/i, "y = x + 1", (x) => x + 1],
  [/^quadratic equations?$/i, "y = x² − 1", (x) => x * x - 1],
  [/^polynomials?$/i, "y = x³ − 2x", (x) => x * x * x - 2 * x],
  [/^arithmetic progressions?$/i, "aₙ = n − 1", (n) => n - 1, "sequence"],
  [/^real numbers?$/i, "Real number line", null, "line"],
  [/^(?:trigonometry|sine function)$/i, "y = sin(x)", Math.sin],
  [/^exponential functions?$/i, "y = 2ˣ", (x) => 2 ** x],
  [/^absolute value$/i, "y = |x|", Math.abs],
];
export function plot(node) {
  if (node.asset || node.hidePlot) return "";
  const match = examples.find(([re]) => re.test(node.title.trim()));
  if (/^mathematics$/i.test(node.title))
    return '<svg class="mm-plot" viewBox="0 0 180 120" role="img" aria-label="Unit circle with radius at 30 degrees"><rect width="180" height="120" fill="#eff6ff"/><circle cx="90" cy="60" r="48" fill="#daebff" stroke="#2767da" stroke-width="1.7"/><path d="M22 60H158M90 4V116" stroke="#587baf"/><path d="M90 60L131.57 36V60Z" stroke="#008e80" fill="#b0e8d8" stroke-width="2"/><circle cx="131.57" cy="36" r="4" fill="#1456c4"/><text x="103" y="42" font-size="12">1</text><text x="101" y="74" font-size="12">30°</text></svg>';
  if (!match) return "";
  const [, caption, fn, mode] = match;
  let marks = "";
  const line = mode === "line";
  for (let i = -2; i <= 2; i++)
    marks += `<path d="M${60 + i * 20} ${line ? 42 : 8}V${line ? 54 : 88} ${line ? "" : "M10 " + (48 + i * 20) + "H110"}" stroke="#fff" opacity="${line ? 0.9 : 0.18}"/>`;
  if (line)
    for (let i = -2; i <= 2; i++)
      marks += `<text x="${60 + i * 20}" y="67" fill="white" text-anchor="middle" font-size="11">${i}</text>`;
  if (mode === "sequence") {
    for (let i = 1; i <= 5; i++)
      marks += `<circle cx="${i * 18 + 6}" cy="${78 - 15 * fn(i)}" r="4" fill="#fff"/>`;
  } else if (fn) {
    let d = "";
    for (let i = 0; i <= 200; i++) {
      const x = (i - 100) / 40;
      d += (i ? "L" : "M") + (60 + 20 * x) + " " + (48 - 20 * fn(x));
    }
    marks += `<path d="M60 5V92" stroke="#fff" opacity=".65"/><path d="${d}" stroke="#fff" stroke-width="3" fill="none"/>`;
  }
  return `<svg class="mm-plot" viewBox="0 0 120 120" role="img" aria-label="Example plot of ${caption}"><rect width="120" height="120" rx="12" fill="${node.color || "#2063c6"}"/><svg width="120" height="92"><path d="${mode === "sequence" ? "M12 78H110" : "M10 48H110"}" stroke="white" opacity=".75"/>${marks}</svg><text x="60" y="${line ? 96 : 109}" font-size="${line ? 11 : 13}" fill="white" text-anchor="middle" font-family="Georgia,serif" xml:space="preserve">${caption}</text></svg>`;
}
