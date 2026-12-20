// Layered vector artwork. Keep the worksheet's four stable annotation targets.
const palette = {
  wall: ["#f7ffb0", "#99be29", "#477519"],
  sap: ["#ffffeb", "#e1ef9b", "#b1c84f"],
  water: ["#f5ffff", "#9edcf4", "#4799c0"],
  purple: ["#f2b2ee", "#a358bd", "#562378"],
  leaf: ["#e5ff64", "#94cd15", "#337306"],
  gold: ["#ffeda0", "#ffa03b", "#ae4a18"],
};
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
export const plantArt = `<defs>${Object.entries(palette)
  .map(
    ([id, colors]) =>
      `<radialGradient id="plant-${id}" cx=".36" cy=".32" r=".75">${colors.map((color, i) => `<stop offset="${i / 2}" stop-color="${color}"/>`).join("")}</radialGradient>`,
  )
  .join("")}</defs>
<path fill="url(#plant-wall)" stroke="#456a10" stroke-width="2" d="M35 35 Q50 16 102 20L275 9Q327 11 334 45L347 225Q349 268 314 278L78 290Q29 284 25 235L20 79Z"/>
<path fill="url(#plant-sap)" stroke="#638b15" stroke-width="6" d="M39 49Q44 32 97 31L278 21Q317 22 321 56L334 219Q336 259 305 266L82 277Q41 275 39 235L31 83Z"/>
${repeat(110, (i) => `<circle cx="${49 + ((i * 71) % 260)}" cy="${48 + ((i * 89) % 210)}" r="${(i % 3) + 0.7}" fill="#82913e" stroke="#fbffbb" opacity=".65"/>`)}
<path d="M117 118C132 61 239 59 273 109S277 211 229 219S113 226 110 186Q107 153 117 118Z" stroke="#568eae" stroke-width="4" fill="url(#plant-water)"/>
<path d="M124 139Q136 81 210 87" fill="none" stroke="white" stroke-width="5" opacity=".68"/>
${repeat(5, (i) => `<path fill="none" stroke="#9960ab" stroke-width="4" d="M${51 + i * 4} ${110 - i * 6}q75 -20 66 50t-53 ${53 + i * 4}"/>`)}
<circle cx="83" cy="154" r="37" fill="url(#plant-purple)" stroke="#602980" stroke-width="3"/>
${repeat(34, (i) => `<circle cx="${83 + Math.sin(i * 3) * 29}" cy="${154 + Math.cos(i * 3) * 29}" r="2" fill="#652976" stroke="#edbfe6"/>`)}
<circle cx="76" cy="150" r="14" fill="url(#plant-purple)" stroke="#642877"/>
${[
  [86, 66, -20],
  [160, 51, -8],
  [236, 49, 12],
  [300, 95, 74],
  [303, 174, -80],
  [249, 244, -10],
  [92, 245, 19],
]
  .map(
    ([x, y, a]) =>
      `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="32" ry="17" fill="url(#plant-leaf)" stroke="#47771a" stroke-width="2"/><path d="M-25 0H25" stroke="#528e13" stroke-width="2"/>${repeat(3, (j) => repeat(5, (k) => `<ellipse cx="${j * 15 - 15}" cy="${6 - k * 3}" rx="6" ry="2.4" fill="#57990c" stroke="#d4fb4c"/>`))}</g>`,
  )
  .join("")}
${[
  [166, 246, -12],
  [293, 48, 35],
]
  .map(
    ([x, y, a]) =>
      `<g transform="translate(${x} ${y}) rotate(${a})"><ellipse rx="24" ry="12" fill="url(#plant-gold)" stroke="#ac5822"/><path d="M-18 0q3 -14 6 0t6 0t6 0t6 0t6 0t6 0" stroke="#b34d21" stroke-width="2" fill="none"/></g>`,
  )
  .join("")}
${repeat(5, (i) => `<path stroke="#d28339" stroke-width="4" fill="none" d="M284 ${213 + i * 7}q18 8 32 -4"/>`)}`;
