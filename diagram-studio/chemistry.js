import {
  plate as D,
  repeat as rep,
  rotate,
  group,
  oval as o,
  dot as c,
  rect as b,
  path as p,
  line as l,
  text as t,
  arrow as a,
  ring,
  curve as s,
  bead,
  ink,
  green,
  mint,
  blue,
  sky,
  red,
  pink,
  gold,
  cream,
  violet,
  lilac,
  white,
} from "./art.js";
const atom = "Atomic structure",
  bond = "Bonding",
  lab = "Laboratory",
  sep = "Separation",
  rx = "Reactions",
  matter = "Matter";
const ball = (x, y, color, sym, r = 24) =>
  bead(x, y, r, color) + t(x, y + 5, sym, 15, color === ink ? white : ink);
const link = (x, y, u, v, w = 8) =>
  l(x, y, u, v, ink, w + 3) + l(x, y, u, v, "#b8c8da", w);
const beaker = (x, y, w, h, fill, level = 0.6) =>
  b(x + 3, y + h * (1 - level), w - 6, h * level - 3, 6, fill, "none") +
  s(
    `M${x - 9} ${y}h9v${h - 9}q0 9 9 9h${w - 18}q9 0 9 -9v-${h - 9}h9`,
    ink,
    3,
  ) +
  rep(4, (i) => l(x + 4, y + 15 + i * h * 0.19, x + 16, y + 15 + i * h * 0.19));
const axes = (y, x) =>
  a(52, 250, 52, 34) +
  a(52, 250, 333, 250) +
  t(56, 24, y, 13) +
  t(257, 277, x, 14);
const flask = group(
  "translate(0 0)",
  p(
    "M153 47V123L71 252Q65 268 86 268H274Q295 268 289 252L207 123V47",
    sky,
    ink,
    3,
  ) +
    p("M112 192H248L285 254Q290 264 273 264H87Q70 264 75 254Z", mint, green) +
    b(145, 39, 70, 10, 4, white),
);
const salt = (x, y, i) =>
  ball(x, y, i % 2 ? sky : mint, i % 2 ? "Na⁺" : "Cl⁻", i % 2 ? 16 : 22);
const drops = (x, y, n = 3) =>
  rep(n, (i) => p(`M${x} ${y + i * 19}q-11 14 0 14q11 0 0 -14Z`, blue));
const grid = (n, m, fn) => rep(n, (i) => rep(m, (j) => fn(i, j)));
const metal = (x, y) => ball(x, y, cream, "+", 16);
const electrode = (x, y) => b(x, y, 19, 123, 3, "#63778b");
const carbon = (x, y) => ball(x, y, ink, "C");
const oxygen = (x, y) => ball(x, y, pink, "O");
const hydrogen = (x, y) => ball(x, y, white, "H", 16);
const e = (x, y) => c(x, y, 5, violet);
export const chemistry = [
  D(
    "Helium atom",
    atom,
    "A simplified shell model of neutral helium-4 shows two protons, two neutrons and two electrons.",
    "Why does this atom have zero net charge?",
    "Two positive proton charges balance two negative electron charges.",
    c(180, 150, 110, "#f5faff", blue) +
      ball(160, 130, pink, "+") +
      ball(200, 130, sky, "0") +
      ball(160, 170, sky, "0") +
      ball(200, 170, pink, "+") +
      ball(70, 150, lilac, "−", 13) +
      ball(290, 150, lilac, "−", 13),
    ["Proton", 151, 123],
    ["Electron", 70, 150],
    ["Neutron", 204, 119],
    ["Electron shell", 262, 223],
  ),
  D(
    "Electron shells of sodium",
    atom,
    "A neutral sodium atom has eleven electrons distributed as 2, 8 and 1 in this shell model.",
    "What ion forms when the outer electron is lost?",
    "The atom becomes Na⁺ with ten electrons.",
    rep(3, (i) => c(180, 150, 51 + 38 * i, "none", blue)) +
      ball(180, 150, cream, "11+", 28) +
      ring(180, 150, 51, 2, e) +
      ring(180, 150, 89, 8, e) +
      e(307, 150),
    ["Second shell", 117, 87],
    ["First shell", 145, 187],
    ["Nucleus", 195, 140],
    ["Valence electron", 307, 150],
  ),
  D(
    "Hydrogen isotopes",
    atom,
    "The three isotopes have the same proton count and different neutron counts.",
    "Which isotope has two neutrons?",
    "Tritium, or hydrogen-3, has one proton and two neutrons.",
    rep(3, (i) => {
      let x = 62 + i * 118;
      return (
        c(x, 147, 53, sky, blue) +
        e(x, 94) +
        ball(x, 143, pink, "+", 14) +
        (i ? ball(x - 14, 166, white, "0", 13) : "") +
        (i === 2 ? ball(x + 14, 166, white, "0", 13) : "") +
        t(x, 233, ["¹H", "²H", "³H"][i], 22)
      );
    }),
    ["Electron", 62, 94],
    ["Protium", 66, 166],
    ["Proton", 296, 140],
    ["Neutron", 311, 167],
  ),
  D(
    "Periodic table regions",
    atom,
    "Elements are grouped by the subshell being filled. Helium belongs to the s block despite its position above neon.",
    "Which block contains the main transition series?",
    "The d block contains the transition series.",
    grid(18, 7, (i, j) => {
      if (
        (j === 0 && i !== 0 && i !== 17) ||
        (j < 3 && j > 0 && i > 1 && i < 12)
      )
        return "";
      return b(
        19 + i * 18,
        56 + j * 19,
        16,
        17,
        2,
        i < 2 || j === 0 ? sky : i < 12 ? cream : mint,
      );
    }) + grid(14, 2, (i, j) => b(55 + i * 18, 213 + j * 19, 16, 17, 2, lilac)),
    ["s block", 27, 101],
    ["d block", 113, 142],
    ["p block", 280, 102],
    ["f block", 213, 239],
  ),
  D(
    "Ionic lattice",
    bond,
    "A two-dimensional slice of sodium chloride shows alternating positive and negative ions.",
    "What holds these ions together?",
    "Electrostatic attraction between oppositely charged ions stabilizes the lattice.",
    grid(7, 5, (i, j) => salt(51 + i * 43, 62 + j * 44, i + j)) +
      b(28, 39, 303, 222, 10, "none", violet, 2) +
      b(243, 170, 43, 48, 4, "none", red, 3),
    ["Chloride ion", 51, 62],
    ["Sodium ion", 94, 150],
    ["Lattice boundary", 288, 39],
    ["Outlined anion", 282, 217],
  ),
  D(
    "Metallic bonding",
    bond,
    "A simplified metal model shows positive ion cores surrounded by delocalized electrons.",
    "Why can metals conduct electricity?",
    "Mobile electrons carry charge through the structure.",
    b(30, 36, 300, 222, 16, sky) +
      grid(5, 4, (i, j) => metal(62 + i * 58, 66 + j * 54)) +
      grid(5, 4, (i, j) => e(83 + i * 58, 84 + j * 54)) +
      a(104, 146, 244, 146, violet),
    ["Positive ion core", 62, 66],
    ["Free electron", 83, 192],
    ["Electron drift", 211, 146],
    ["Electron sea", 261, 203],
  ),
  D(
    "Water molecule",
    bond,
    "Two O–H bonds form a bent molecule. Two lone pairs occupy additional regions around oxygen.",
    "Why is water polar?",
    "The polar O–H bond dipoles do not cancel in the bent geometry.",
    link(180, 113, 79, 191) +
      link(180, 113, 281, 191) +
      oxygen(180, 113) +
      hydrogen(79, 191) +
      hydrogen(281, 191) +
      e(145, 72) +
      e(159, 65) +
      e(200, 65) +
      e(215, 72) +
      p("M142 143Q180 182 218 143") +
      t(180, 192, "104.5°"),
    ["Lone pair", 145, 72],
    ["Hydrogen", 79, 192],
    ["Oxygen", 195, 110],
    ["Covalent bond", 239, 160],
  ),
  D(
    "Carbon dioxide",
    bond,
    "Two double bonds extend in opposite directions in a linear molecule.",
    "Why is the molecule nonpolar even though each bond is polar?",
    "The two equal bond dipoles point in opposite directions and cancel.",
    rep(2, (i) => l(70, 141 + i * 18, 290, 141 + i * 18, ink, 5)) +
      oxygen(64, 150) +
      carbon(180, 150) +
      oxygen(296, 150) +
      rep(2, (i) =>
        rep(
          2,
          (j) => e(56 + i * 16, 108 + j * 84) + e(288 + i * 16, 108 + j * 84),
        ),
      ) +
      t(180, 232, "180°", 18),
    ["Oxygen", 48, 150],
    ["Double bond", 119, 160],
    ["Lone pair", 303, 108],
    ["Carbon", 186, 168],
  ),
  D(
    "Methane geometry",
    bond,
    "Four equivalent C–H bonds point toward the corners of a tetrahedron. Wedges indicate depth.",
    "What is the approximate H–C–H bond angle?",
    "The ideal tetrahedral angle is about 109.5°.",
    l(182, 150, 182, 42, ink, 6) +
      l(182, 150, 64, 202, ink, 6) +
      p("M182 150L221 262L249 245Z", ink) +
      rep(8, (i) =>
        l(206 + 13 * i, 150 - i, 206 + 13 * i, 153 + i * 2, ink, 4),
      ) +
      carbon(182, 150) +
      hydrogen(182, 42) +
      hydrogen(64, 202) +
      hydrogen(235, 252) +
      hydrogen(310, 155),
    ["Central carbon", 161, 147],
    ["Hydrogen", 60, 202],
    ["Receding bond", 272, 149],
    ["Projecting bond", 226, 233],
  ),
  D(
    "Hydrogen bonding",
    bond,
    "A partial positive charge on hydrogen attracts the oxygen of a neighbouring water molecule.",
    "Which interaction links the two molecules?",
    "A hydrogen bond links the donor hydrogen and the acceptor oxygen.",
    link(70, 151, 133, 151) +
      link(70, 151, 51, 91) +
      link(239, 151, 287, 91) +
      link(239, 151, 293, 211) +
      oxygen(70, 151) +
      oxygen(239, 151) +
      hydrogen(133, 151) +
      hydrogen(51, 91) +
      hydrogen(287, 91) +
      hydrogen(293, 211) +
      rep(7, (i) => c(157 + 8 * i, 151, 2, violet)) +
      t(129, 185, "δ+") +
      t(240, 194, "δ−"),
    ["Donor oxygen", 66, 142],
    ["Donor hydrogen", 135, 159],
    ["Hydrogen bond", 187, 151],
    ["Acceptor oxygen", 244, 168],
  ),
  D(
    "Particle states",
    matter,
    "Solid particles occupy ordered positions. Liquid particles remain close but rearrange. Gas particles are widely spaced.",
    "Which state is easiest to compress?",
    "A gas has large spaces between its particles.",
    rep(3, (i) => b(13 + i * 118, 53, 98, 183, 8, "#f3f9ff")) +
      grid(4, 5, (i, j) => bead(29 + i * 22, 130 + j * 22, 10, blue)) +
      grid(4, 5, (i, j) =>
        bead(
          147 + i * 21 + 3 * Math.sin(i + j),
          125 + j * 22 + 6 * Math.cos(i),
          9,
          green,
        ),
      ) +
      rep(7, (i) => bead(271 + (i % 2) * 47, 71 + i * 24, 8, red)) +
      a(280, 117, 310, 93, red),
    ["Solid", 53, 173],
    ["Liquid", 161, 196],
    ["Particle motion", 295, 105],
    ["Gas", 319, 191],
  ),
  D(
    "Diffusion",
    matter,
    "Particles spread from a region of high concentration until the concentration becomes more uniform.",
    "Do particles stop moving at equilibrium?",
    "Random motion continues, with no net movement down a concentration gradient.",
    b(21, 57, 129, 185, 10, sky) +
      b(210, 57, 129, 185, 10, sky) +
      rep(20, (i) =>
        c(36 + (i % 4) * 15, 80 + Math.floor(i / 4) * 33, 6, violet),
      ) +
      rep(20, (i) =>
        c(227 + (i % 4) * 31, 80 + Math.floor(i / 4) * 33, 6, violet),
      ) +
      a(159, 150, 199, 150),
    ["Concentrated region", 47, 109],
    ["Solvent", 126, 197],
    ["Solute particle", 288, 111],
    ["Uniform mixture", 257, 211],
  ),
  D(
    "Heating curve",
    matter,
    "At constant pressure, a pure substance can absorb heat during a phase change without a rise in temperature.",
    "Why is the upper plateau flat?",
    "Energy goes into vaporization while liquid and gas coexist at the boiling point.",
    axes("Temperature", "Heat added") +
      s("M55 235L102 184H161L223 96H283L323 45", red, 5),
    ["Melting", 126, 184],
    ["Warming solid", 76, 211],
    ["Boiling", 260, 96],
    ["Warming liquid", 192, 139],
  ),
  D(
    "Solubility curve",
    matter,
    "At a given temperature, the curve gives the maximum mass of solute that dissolves at equilibrium for a fixed mass of solvent.",
    "What does a point below the curve indicate?",
    "The solution is unsaturated and can dissolve more solute.",
    axes("Solubility", "Temperature") +
      p("M53 227Q217 216 311 48L311 249H53Z", sky, "none") +
      s("M53 227Q217 216 311 48", blue, 4) +
      c(104, 94, 6, red) +
      c(130, 206, 5, blue) +
      c(234, 223, 6, green) +
      l(275, 110, 275, 249, violet, 2),
    ["Supersaturated", 104, 94],
    ["Saturated", 130, 206],
    ["Fixed temperature", 275, 169],
    ["Unsaturated", 234, 223],
  ),
  D(
    "Paper chromatography",
    sep,
    "A solvent moves through paper and carries components of a mixture different distances.",
    "How is the retention factor calculated?",
    "Divide the distance travelled by the spot from the baseline by the distance travelled by the solvent front.",
    beaker(63, 40, 234, 226, sky, 0.12) +
      b(119, 37, 123, 216, 3, "#fff9e7") +
      l(119, 211, 242, 211, ink, 2) +
      l(119, 72, 242, 72, blue, 3) +
      o(180, 99, 14, 8, violet) +
      o(180, 134, 12, 10, red) +
      o(180, 177, 14, 8, gold) +
      l(51, 36, 310, 36, ink, 7),
    ["Paper", 132, 148],
    ["Baseline", 142, 211],
    ["Solvent front", 226, 72],
    ["Solvent", 268, 250],
  ),
  D(
    "Gravity filtration",
    sep,
    "A porous barrier retains an insoluble solid while liquid passes through into a container.",
    "Which material remains on the filter paper?",
    "The insoluble residue remains on the paper.",
    beaker(92, 179, 176, 100, sky, 0.54) +
      p("M52 41L167 143V198H193V143L308 41Z", sky, blue, 3) +
      p("M72 44L180 132L288 44Z", white) +
      rep(18, (i) =>
        c(
          138 + (i % 6) * 15 + Math.floor(i / 6) * 4,
          74 + Math.floor(i / 6) * 10,
          5,
          gold,
        ),
      ) +
      drops(180, 202, 1),
    ["Filter paper", 115, 79],
    ["Filtrate", 129, 251],
    ["Residue", 208, 86],
    ["Funnel stem", 192, 156],
  ),
  D(
    "Separating funnel",
    sep,
    "Immiscible liquids settle into distinct layers according to density.",
    "Which layer drains first through the tap?",
    "The denser lower layer reaches the outlet first.",
    p(
      "M155 26V53C53 69 91 162 165 194V264H195V194C269 162 307 69 205 53V26Z",
      sky,
      ink,
      3,
    ) +
      p("M99 110Q97 84 118 75H242Q263 84 261 110Z", cream, gold) +
      l(99, 111, 261, 111, ink, 2) +
      b(144, 17, 72, 21, 5, violet) +
      b(130, 205, 99, 17, 3, ink) +
      c(180, 214, 13, white),
    ["Upper liquid", 135, 97],
    ["Lower liquid", 143, 145],
    ["Stopper", 205, 27],
    ["Stopcock", 218, 215],
  ),
  D(
    "Simple distillation",
    sep,
    "Vapour travels from a heated mixture to a cooled condenser. The condensed liquid collects separately.",
    "What change of state occurs in the condenser?",
    "Vapour loses heat and becomes a liquid.",
    c(80, 184, 56, sky) +
      p("M27 174H133A54 54 0 0 1 27 174", mint) +
      b(64, 48, 32, 88, 2, sky) +
      l(80, 16, 80, 80, red, 5) +
      rotate(
        26,
        98,
        80,
        b(142, 58, 132, 44, 5, sky, blue) +
          b(87, 74, 219, 12, 4, white) +
          l(154, 58, 154, 36, blue, 7) +
          l(263, 102, 263, 125, blue, 7),
      ) +
      beaker(242, 193, 85, 81, sky, 0.45) +
      drops(286, 177, 2) +
      b(29, 244, 101, 21, 4, gold),
    ["Thermometer", 80, 44],
    ["Boiling flask", 51, 196],
    ["Condenser", 216, 139],
    ["Distillate", 290, 257],
  ),
  D(
    "Evaporation and crystallization",
    sep,
    "As solvent leaves an evaporating dish, the dissolved substance becomes more concentrated and can form crystals.",
    "What happens to the nonvolatile solute?",
    "It remains in the dish as solvent escapes.",
    p("M35 134Q172 342 325 134Z", sky, ink, 5) +
      o(180, 134, 145, 31, white) +
      o(180, 141, 121, 20, sky, blue) +
      rep(5, (i) =>
        rotate(
          21 + i * 12,
          105 + i * 34,
          143,
          b(96 + i * 34, 135, 18, 18, 2, cream, gold),
        ),
      ) +
      rep(3, (i) => s(`M${108 + i * 70} 92q-25 -22 0 -42t0 -34`, blue, 4)) +
      b(85, 243, 190, 20, 5, red),
    ["Water vapour", 109, 91],
    ["Evaporating dish", 73, 182],
    ["Crystals", 236, 145],
    ["Heat source", 227, 251],
  ),
  D(
    "Conical flask",
    lab,
    "The narrow neck and broad base allow a liquid to be mixed by swirling with less splashing.",
    "Is the flask suitable for measuring an exact volume?",
    "No. Use calibrated volumetric glassware for precise volume measurements.",
    flask +
      rep(4, (i) => l(110 + i * 12, 204 - i * 18, 135 + i * 12, 204 - i * 18)),
    ["Neck", 154, 88],
    ["Graduations", 123, 204],
    ["Rim", 204, 43],
    ["Solution", 218, 237],
  ),
  D(
    "Volumetric flask",
    lab,
    "A single mark on a long neck indicates the calibrated volume at the specified temperature.",
    "Which part of a concave meniscus is read at eye level?",
    "Read the lowest point of the meniscus at the calibration line.",
    p(
      "M162 32V126C53 171 90 273 137 273H223C270 273 307 171 198 126V32Z",
      sky,
      ink,
      3,
    ) +
      p("M164 34H196V75Q180 88 164 75Z", white, "none") +
      b(151, 17, 58, 20, 5, violet) +
      l(154, 82, 207, 82, red, 2) +
      s("M164 75Q180 88 196 75", blue, 3),
    ["Calibration mark", 159, 82],
    ["Bulb", 116, 209],
    ["Stopper", 195, 27],
    ["Meniscus", 190, 79],
  ),
  D(
    "Acid–base titration",
    lab,
    "A burette delivers a solution of known concentration into a measured sample until an endpoint is observed.",
    "How is the volume delivered obtained?",
    "Subtract the initial burette reading from the final reading.",
    b(44, 268, 265, 11, 3, ink) +
      l(70, 268, 70, 25, ink, 7) +
      l(70, 76, 184, 76, ink, 7) +
      b(167, 13, 26, 120, 3, sky) +
      rep(10, (i) => l(168, 22 + i * 11, 180, 22 + i * 11)) +
      b(151, 130, 59, 9, 2, ink) +
      l(180, 139, 180, 156, ink, 5) +
      drops(180, 158, 1) +
      group("translate(108 158) scale(.4)", flask),
    ["Stand", 70, 115],
    ["Sample solution", 159, 251],
    ["Burette", 188, 49],
    ["Stopcock", 204, 134],
  ),
  D(
    "Galvanic cell",
    rx,
    "In a zinc–copper cell, zinc is oxidized and copper ions are reduced. Electrons flow through the wire toward copper.",
    "What does the salt bridge do?",
    "It allows ion migration to maintain electrical neutrality in each half-cell.",
    beaker(24, 133, 132, 132, sky) +
      beaker(204, 133, 132, 132, blue) +
      s("M61 101V46H299V101", ink, 4) +
      a(133, 46, 210, 46, red) +
      t(174, 30, "e⁻") +
      electrode(51, 95) +
      electrode(290, 95) +
      s("M299 101V215", "#bf693a", 17) +
      s("M126 209V112Q178 48 235 112V209", ink, 20) +
      s("M126 209V112Q178 48 235 112V209", cream, 15) +
      t(91, 244, "Zn²⁺") +
      t(271, 244, "Cu²⁺"),
    ["Zinc anode", 57, 119],
    ["Zinc ion solution", 87, 214],
    ["Salt bridge", 223, 99],
    ["Copper cathode", 300, 145],
  ),
  D(
    "Exothermic reaction",
    rx,
    "Products have lower enthalpy than reactants. The peak represents a transition state.",
    "What is the sign of the enthalpy change?",
    "It is negative because the products have lower enthalpy.",
    axes("Enthalpy", "Reaction progress") +
      s("M54 141H108C150 142 145 62 177 62S212 216 265 216H326", red, 5) +
      a(105, 140, 105, 62, violet) +
      a(283, 141, 283, 209, green) +
      l(108, 141, 313, 141, "#aab7bd"),
    ["Activation energy", 105, 97],
    ["Reactants", 75, 141],
    ["Transition state", 180, 62],
    ["Products", 305, 216],
  ),
  D(
    "Catalyst effect",
    rx,
    "An alternative pathway has a lower activation energy. Both pathways have the same starting and final energy levels.",
    "Does a catalyst change the reaction enthalpy?",
    "No. It changes the pathway while the energy difference between reactants and products stays the same.",
    axes("Enthalpy", "Reaction progress") +
      s("M56 183H91C128 183 145 51 193 51S241 132 279 132H324", violet, 5) +
      s("M91 183C129 183 137 101 193 101S237 132 279 132", green, 5),
    ["Uncatalysed path", 154, 78],
    ["Reactants", 73, 183],
    ["Catalysed path", 212, 103],
    ["Products", 304, 132],
  ),
];
