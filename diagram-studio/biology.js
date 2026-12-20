import { plantArt } from "./plant-art.js";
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
  text,
  arrow,
  ring,
  curve as s,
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
const cell = "Cells",
  plant = "Plants",
  body = "Human biology",
  gen = "Genetics",
  eco = "Ecology";
const nucleus = (x, y, r) =>
  c(x, y, r, lilac, violet, 4) + c(x + 3, y - 3, r * 0.37, violet);
const mito = (x, y) =>
  rotate(
    -22,
    x,
    y,
    o(x, y, 30, 13, cream) +
      s(`M${x - 20} ${y}q5 -15 10 0t10 0t10 0t10 0`, red, 3),
  );
const chlor = (x, y) =>
  o(x, y, 23, 12, green) +
  rep(3, (i) => l(x - 12 + i * 10, y - 6, x - 12 + i * 10, y + 6, mint, 4));
const membrane = rep(14, (i) => {
  let x = 24 + i * 24;
  return rep(2, (j) => {
    let y = 98 + j * 108,
      k = j ? -1 : 1;
    return (
      l(x - 4, y, x - 6, y + k * 47, gold, 5) +
      l(x + 4, y, x + 8, y + k * 47, gold, 5) +
      c(x, y, 10, blue)
    );
  });
});
const helix = (phase, color) =>
  s(
    "M" +
      Array.from({ length: 261 }, (_, i) => [
        50 + i,
        150 + 62 * Math.cos((i * Math.PI) / 65 + phase),
      ]).join("L"),
    color,
    9,
  );
const tube = (d, w, color) => s(d, ink, w + 4) + s(d, color, w);
const leaf = (x, y, angle) =>
  rotate(
    angle,
    x,
    y,
    p(`M${x} ${y}q-64 -36 0 -88q64 52 0 88Z`, green) +
      l(x, y, x, y - 73, mint, 3),
  );
const nerve = (x, y) =>
  rep(6, (i) =>
    rotate(
      i * 60,
      x,
      y,
      s(`M${x} ${y}l-13 -35l6 -31m-6 31l-24 -17m24 17l18 -18`, violet, 4),
    ),
  );
const rows = (x, y, n, m, w, h, color) =>
  rep(n, (i) => rep(m, (j) => b(x + i * w, y + j * h, w - 2, h - 2, 4, color)));
export const biology = [
  D(
    "Plant cell",
    cell,
    "A rigid wall surrounds the membrane. A large central vacuole helps maintain pressure.",
    "Which organelle captures light energy?",
    "Chloroplasts contain chlorophyll and carry out photosynthesis.",
    plantArt,
    ["Cell wall", 28, 90],
    ["Nucleus", 65, 163],
    ["Central vacuole", 225, 154],
    ["Chloroplast", 249, 244],
  ),
  D(
    "Animal cell",
    cell,
    "The plasma membrane encloses cytoplasm and membrane-bound organelles.",
    "Where is most of the cell’s DNA found?",
    "The nucleus contains most of the DNA. Mitochondria also contain DNA.",
    p(
      "M45 144C26 59 147 6 216 40S345 124 309 204S178 278 117 257S49 206 45 144Z",
      sky,
      blue,
      5,
    ) +
      nucleus(136, 130, 53) +
      mito(243, 92) +
      mito(104, 214) +
      rep(4, (i) => s(`M207 ${163 + i * 12}q31 18 66 -3`, violet, 7)) +
      ring(180, 149, 97, 12, (x, y) => c(x, y, 4, gold)),
    ["Cell membrane", 65, 81],
    ["Nucleus", 110, 139],
    ["Mitochondrion", 239, 92],
    ["Golgi apparatus", 244, 191],
  ),
  D(
    "Bacterial cell",
    cell,
    "A bacterial chromosome occupies a nucleoid region without a nuclear envelope.",
    "How does a flagellum help this cell?",
    "Its rotation can propel the bacterium through liquid.",
    s("M258 146C331 71 287 265 344 201", green, 7) +
      b(26, 69, 254, 162, 81, mint, green, 8) +
      b(38, 81, 230, 138, 69, "#ebf8dc") +
      ring(149, 150, 54, 16, (x, y) => c(149 + 1.63 * (x - 149), y, 4, blue)) +
      s("M95 156Q65 94 150 140T214 126Q161 218 136 165T95 156Z", violet, 5) +
      o(224, 180, 13, 9, "none", red, 3),
    ["Cell wall", 50, 96],
    ["Nucleoid", 133, 157],
    ["Plasmid", 225, 180],
    ["Flagellum", 307, 156],
  ),
  D(
    "Mitochondrion",
    cell,
    "The inner membrane folds into cristae that increase surface area for respiration.",
    "What advantage do many cristae provide?",
    "More inner membrane is available for proteins involved in ATP production.",
    b(20, 61, 320, 178, 88, cream, red, 5) +
      p(
        "M80 94Q32 138 72 197Q94 217 113 209L119 141Q127 122 137 145L142 215H173L179 146Q191 130 197 148L202 214H239L240 150Q257 128 262 154L268 207Q350 145 275 92L222 88L216 149Q209 166 202 142L198 85H160L154 145Q145 160 140 141L136 85Z",
        pink,
        red,
        4,
      ) +
      o(86, 148, 15, 23, "none", violet, 4),
    ["Outer membrane", 88, 63],
    ["Mitochondrial DNA", 72, 147],
    ["Crista", 214, 142],
    ["Matrix", 286, 142],
  ),
  D(
    "Chloroplast",
    cell,
    "Thylakoids form stacks called grana. The surrounding fluid is the stroma.",
    "Where does the Calvin cycle occur?",
    "The Calvin cycle takes place in the stroma.",
    o(180, 150, 160, 101, mint, green, 5) +
      o(180, 150, 150, 91, "#e4f8cc", green) +
      l(66, 144, 287, 144, green, 6) +
      rep(3, (i) => rep(5, (j) => o(93 + i * 86, 182 - j * 15, 31, 9, green))),
    ["Envelope", 51, 91],
    ["Granum", 91, 153],
    ["Stroma", 229, 94],
    ["Thylakoid", 267, 183],
  ),
  D(
    "Plasma membrane",
    cell,
    "Water-facing heads and inward-facing tails form a phospholipid bilayer.",
    "Why do the tails point inward?",
    "The nonpolar tails interact less with water inside the bilayer.",
    membrane +
      b(212, 70, 55, 160, 24, violet) +
      b(232, 68, 14, 164, 6, white) +
      s("M132 95L133 58L107 40M133 58L157 33", green, 5) +
      c(107, 40, 8, mint) +
      c(157, 33, 8, mint),
    ["Polar head", 49, 98],
    ["Fatty acid tails", 92, 175],
    ["Carbohydrate chain", 155, 34],
    ["Channel protein", 258, 134],
  ),
  D(
    "DNA double helix",
    gen,
    "Two sugar–phosphate backbones wind around complementary pairs of bases.",
    "Which base pairs with adenine in DNA?",
    "Thymine pairs with adenine. Cytosine pairs with guanine.",
    rep(13, (i) => {
      let x = 60 + i * 20,
        y = 62 * Math.cos(((x - 50) * Math.PI) / 65);
      return l(x, 150 + y, x, 150, green, 7) + l(x, 150, x, 150 - y, gold, 7);
    }) +
      helix(0, blue) +
      helix(Math.PI, violet) +
      text(36, 91, "3′") +
      text(36, 221, "5′") +
      text(326, 91, "5′") +
      text(326, 220, "3′"),
    ["3′ end", 50, 88],
    ["Base pair", 120, 150],
    ["Backbone", 251, 209],
    ["Nitrogenous base", 300, 126],
  ),
  D(
    "Duplicated chromosome",
    gen,
    "Sister chromatids remain joined near the centromere after DNA replication.",
    "What separates during anaphase of mitosis?",
    "Sister chromatids move toward opposite poles.",
    s("M103 33L180 150L90 265", violet, 34) +
      s("M256 33L180 150L274 265", violet, 34) +
      o(180, 150, 28, 19, gold) +
      rep(
        2,
        (i) => c(103 + i * 153, 33, 16, red) + c(90 + i * 184, 265, 16, red),
      ),
    ["Telomere", 103, 33],
    ["Left chromatid", 120, 225],
    ["Centromere", 190, 150],
    ["Right chromatid", 240, 222],
  ),
  D(
    "Flower structure",
    plant,
    "Pollen reaches the stigma. A pollen tube can grow through the style toward an ovule.",
    "Which structure develops into a seed?",
    "An ovule develops into a seed after fertilization.",
    s("M180 209V287", green, 14) +
      p(
        "M180 237Q47 168 51 42Q125 33 180 189Q235 33 309 42Q313 168 180 237",
        pink,
        red,
      ) +
      rep(2, (i) => {
        let x = 114 + i * 132;
        return s(`M180 222L${x} 94`, green, 5) + o(x, 88, 11, 22, gold);
      }) +
      s("M180 218V60", green, 13) +
      o(180, 60, 25, 9, mint) +
      o(180, 214, 35, 40, mint) +
      c(172, 210, 8, gold) +
      c(190, 226, 8, gold),
    ["Petal", 78, 78],
    ["Anther", 114, 88],
    ["Stigma", 196, 60],
    ["Ovary", 203, 219],
  ),
  D(
    "Leaf cross-section",
    plant,
    "The palisade layer captures light. Air spaces in the spongy layer allow gases to diffuse.",
    "What is the role of a stoma?",
    "It is a pore through which carbon dioxide, oxygen and water vapour can pass.",
    b(25, 55, 310, 183, 7, "#eff9dc") +
      rows(26, 54, 10, 1, 31, 28, mint) +
      rows(26, 84, 15, 1, 20, 62, green) +
      rep(16, (i) =>
        o(47 + (i % 8) * 37, 163 + Math.floor(i / 8) * 34, 15, 12, mint),
      ) +
      o(238, 171, 35, 29, cream) +
      o(238, 160, 21, 9, blue) +
      rows(26, 215, 10, 1, 31, 26, mint) +
      l(25, 49, 334, 49, green, 6),
    ["Upper epidermis", 65, 69],
    ["Palisade layer", 87, 112],
    ["Vascular bundle", 238, 169],
    ["Spongy layer", 268, 197],
  ),
  D(
    "Stomatal pore",
    plant,
    "Two guard cells change shape to regulate the opening in the epidermis.",
    "What usually happens when guard cells gain water?",
    "They become more turgid and the pore opens.",
    rows(18, 22, 5, 4, 65, 64, "#eff8e4") +
      rep(2, (i) =>
        group(
          i ? "translate(360 0) scale(-1 1)" : "",
          p(
            "M158 45C29 18 26 282 158 255C194 227 121 213 125 150S194 72 158 45Z",
            mint,
            green,
            4,
          ) +
            c(95, 149, 14, lilac) +
            rep(5, (j) => c(90 + Math.abs(2 - j) * 18, 76 + j * 37, 6, green)),
        ),
      ) +
      o(180, 150, 38, 75, white, ink),
    ["Epidermal cell", 50, 47],
    ["Guard cell", 91, 184],
    ["Pore", 189, 150],
    ["Chloroplast", 252, 113],
  ),
  D(
    "Root hair cell",
    plant,
    "A long projection brings a large area of cell membrane into contact with soil water.",
    "Why is this shape useful?",
    "It increases the area available for absorbing water and dissolved mineral ions.",
    rows(29, 30, 2, 3, 65, 79, mint) +
      p(
        "M90 110H144Q146 132 211 132L314 133Q347 149 315 165L210 168Q150 169 145 190H90Z",
        cream,
        green,
        4,
      ) +
      b(99, 119, 41, 62, 14, sky) +
      nucleus(167, 150, 14) +
      rep(5, (i) => c(210 + i * 26, 208 + (i % 2) * 20, 10, gold)) +
      arrow(264, 212, 264, 173, blue),
    ["Cell wall", 89, 115],
    ["Vacuole", 122, 160],
    ["Nucleus", 168, 150],
    ["Root hair", 292, 146],
  ),
  D(
    "Bean seed",
    plant,
    "A bean seed contains an embryo and two food-storing cotyledons inside a protective coat.",
    "What emerges first during typical bean germination?",
    "The radicle grows out to form the primary root.",
    p(
      "M55 151C13 50 202 5 278 80S298 266 183 267S102 202 119 181Q77 181 55 151Z",
      cream,
      "#975c36",
      12,
    ) +
      p("M118 177Q144 115 202 136L143 163Q169 179 131 222Z", mint, green, 3) +
      p("M156 150Q149 97 188 101L186 131Z", green),
    ["Seed coat", 67, 76],
    ["Radicle", 134, 199],
    ["Plumule", 172, 119],
    ["Cotyledon", 246, 172],
  ),
  D(
    "Plant transport",
    plant,
    "Xylem carries water and minerals. Phloem carries sugars from sources to sinks.",
    "Can phloem transport sugars toward roots?",
    "Roots can act as sinks for sugars made in leaves.",
    tube("M171 250V55", 32, mint) +
      leaf(153, 149, -55) +
      leaf(190, 117, 56) +
      s(
        "M173 220L94 266M173 229L231 275M172 220L160 284M130 246L97 235M211 261L265 252",
        green,
        8,
      ) +
      arrow(163, 220, 163, 65, blue) +
      arrow(179, 90, 179, 214, red),
    ["Leaf", 96, 116],
    ["Xylem", 163, 176],
    ["Phloem", 180, 135],
    ["Root", 224, 269],
  ),
  D(
    "Stem vascular bundle",
    plant,
    "In a typical dicot stem, a strip of cambium separates phloem from xylem.",
    "What does vascular cambium produce?",
    "It produces secondary xylem inward and secondary phloem outward.",
    rows(35, 30, 9, 7, 32, 34, "#edf8df") +
      o(180, 145, 93, 117, mint) +
      rows(125, 71, 6, 2, 19, 22, gold) +
      b(109, 118, 142, 17, 5, green) +
      rep(3, (i) => c(133 + 47 * i, 164, 20, sky)) +
      c(156, 206, 17, sky) +
      c(205, 206, 17, sky),
    ["Ground tissue", 60, 74],
    ["Xylem vessel", 135, 164],
    ["Phloem", 213, 99],
    ["Cambium", 234, 126],
  ),

  D(
    "Neuron",
    body,
    "A neuron receives signals through dendrites and conducts impulses along its axon.",
    "How does myelin affect conduction?",
    "It insulates the axon and allows faster conduction between exposed gaps.",
    nerve(85, 150) +
      s("M85 150H294L337 109M294 150L336 150M294 150L337 196", violet, 6) +
      c(85, 150, 33, lilac) +
      nucleus(85, 150, 13) +
      rep(4, (i) => b(134 + i * 40, 134, 31, 32, 12, cream)) +
      rep(3, (i) => c(337, 109 + i * 43, 6, red)),
    ["Dendrite", 72, 114],
    ["Cell body", 66, 165],
    ["Myelin sheath", 230, 148],
    ["Axon terminal", 336, 152],
  ),
  D(
    "Human eye",
    body,
    "The cornea and lens focus incoming light onto the retina at the back of the eye.",
    "Where do light-sensitive cells occur?",
    "Rods and cones occur in the retina.",
    tube("M273 179L338 216", 27, cream) +
      o(184, 150, 124, 117, sky, ink, 5) +
      s("M187 42C323 41 342 242 185 258", red, 9) +
      p("M82 83Q11 151 82 217Q109 151 82 83Z", sky, blue, 4) +
      s("M89 84L101 129M89 216L101 171", green, 9) +
      o(122, 150, 23, 57, white, blue, 3) +
      l(26, 133, 121, 133, gold, 3) +
      l(121, 133, 295, 150, gold, 3) +
      l(26, 170, 121, 170, gold, 3) +
      l(121, 170, 295, 150, gold, 3),
    ["Cornea", 50, 146],
    ["Lens", 123, 170],
    ["Retina", 284, 96],
    ["Optic nerve", 322, 206],
  ),
  D(
    "Respiratory system",
    body,
    "Air passes from the trachea into the bronchi and smaller airways of each lung.",
    "What happens to the diaphragm during inhalation?",
    "It contracts and flattens, increasing the volume of the chest cavity.",
    rep(2, (i) =>
      group(
        i ? "translate(360 0) scale(-1 1)" : "",
        p("M159 80Q116 31 68 114T41 243Q111 216 156 229Z", pink, red, 4) +
          tube("M178 106L109 151", 13, sky) +
          s("M111 149L68 138M111 149L82 199M111 149L128 196", blue, 6),
      ),
    ) +
      tube("M180 26V106", 22, sky) +
      rep(7, (i) => l(170, 32 + i * 10, 190, 32 + i * 10, blue, 3)) +
      s("M38 268Q171 201 321 268", red, 11),
    ["Bronchus", 135, 132],
    ["Right lung", 71, 177],
    ["Trachea", 184, 56],
    ["Diaphragm", 270, 247],
  ),
  D(
    "Heart chambers",
    body,
    "The right side pumps blood toward the lungs. The left side sends blood to the body. Anatomical right appears on the viewer’s left.",
    "Which chamber pumps into the aorta?",
    "The left ventricle pumps blood into the aorta.",
    p("M166 123Q21 166 68 78Q134 31 166 95Z", sky, blue, 5) +
      p("M171 137Q42 139 86 201L173 259Z", blue, ink, 5) +
      p("M187 123Q328 167 287 81Q224 33 187 93Z", pink, red, 5) +
      p("M191 138Q319 131 269 209L188 259Z", pink, red, 13) +
      arrow(125, 112, 125, 160) +
      arrow(223, 112, 223, 160),
    ["Right atrium", 103, 99],
    ["Right ventricle", 142, 185],
    ["Left atrium", 252, 99],
    ["Left ventricle", 224, 198],
  ),
  D(
    "Digestive tract",
    body,
    "Food passes down the oesophagus to the stomach and then through the intestines.",
    "Where are most digested nutrients absorbed?",
    "Most absorption takes place in the small intestine.",
    tube("M158 20V84", 18, pink) +
      p(
        "M146 77Q159 80 189 64Q263 36 253 106Q237 160 176 127Q127 105 133 152L102 154Q90 110 146 104Z",
        pink,
        red,
        4,
      ) +
      tube(
        "M116 154H234Q257 164 229 177H128Q100 191 128 200H229Q251 213 223 224H105",
        16,
        cream,
      ) +
      tube(
        "M87 231V149Q85 130 111 130H254Q276 130 276 148V229Q276 249 253 249H181V281",
        23,
        pink,
      ),
    ["Oesophagus", 154, 43],
    ["Large intestine", 84, 199],
    ["Stomach", 222, 92],
    ["Small intestine", 205, 179],
  ),
  D(
    "Kidney section",
    body,
    "The outer cortex surrounds the medulla. Urine collects in the renal pelvis and drains through the ureter.",
    "Where does the ureter carry urine?",
    "The ureter carries urine from the kidney to the bladder.",
    p(
      "M239 118C334 69 211 3 130 43S23 205 124 253S303 211 235 175Q183 147 239 118Z",
      pink,
      red,
      7,
    ) +
      rep(5, (i) =>
        rotate(
          -82 + i * 41,
          190,
          149,
          p("M89 126Q67 148 90 172L166 150Z", red),
        ),
      ) +
      tube("M180 150Q256 133 273 203V279", 16, cream) +
      o(186, 151, 25, 35, cream),
    ["Renal cortex", 92, 72],
    ["Medullary pyramid", 119, 151],
    ["Renal pelvis", 196, 147],
    ["Ureter", 273, 249],
  ),
  D(
    "Blood components",
    body,
    "Blood contains red cells, white cells and platelets suspended in plasma.",
    "Which component is essential for the formation of a platelet plug?",
    "Platelets adhere and aggregate at a damaged blood vessel.",
    b(18, 41, 324, 212, 51, "#fff0bf", gold, 4) +
      rep(7, (i) => {
        const x = [69, 122, 84, 156, 222, 281, 275][i],
          y = [92, 157, 206, 83, 207, 182, 80][i];
        return o(x, y, 31, 22, red) + o(x, y, 15, 10, pink, red);
      }) +
      c(221, 126, 39, white, violet, 3) +
      c(207, 123, 14, violet) +
      c(226, 135, 14, violet) +
      c(235, 113, 12, violet) +
      rep(4, (i) => c(151 + i * 9, 218 - (i % 2) * 9, 4, violet)),
    ["Red blood cell", 67, 91],
    ["Platelets", 160, 210],
    ["White blood cell", 220, 117],
    ["Plasma", 315, 138],
  ),
  D(
    "Synapse",
    body,
    "A signal at the axon terminal can release neurotransmitter into the synaptic cleft.",
    "What binds the chemical messenger on the receiving cell?",
    "Specific receptor proteins bind the neurotransmitter.",
    p("M122 19V51Q21 103 81 150H278Q339 102 235 51V19", lilac, violet, 4) +
      rep(4, (i) => {
        const x = 105 + i * 50;
        return (
          c(x, 112, 20, white) +
          ring(x, 112, 10, 5, (a, b) => c(a, b, 3, green))
        );
      }) +
      rep(7, (i) => c(96 + i * 27, 168 + (i % 3) * 9, 4, green)) +
      b(44, 211, 272, 69, 21, sky, blue, 4) +
      rep(5, (i) => s(`M${86 + i * 46} 196v22h18v-22`, violet, 7)),
    ["Vesicle", 105, 95],
    ["Synaptic cleft", 74, 178],
    ["Neurotransmitter", 231, 186],
    ["Receptor", 279, 220],
  ),
  D(
    "Alveolus and capillary",
    body,
    "Oxygen and carbon dioxide diffuse across a thin barrier between alveolar air and blood.",
    "Which gas moves from blood into the alveolus?",
    "Carbon dioxide diffuses into the alveolus and is exhaled.",
    p(
      "M151 23V65C40 84 67 228 179 228C294 230 322 86 207 65V23",
      sky,
      blue,
      4,
    ) +
      tube("M66 81C6 256 226 327 304 183L319 101", 23, pink) +
      arrow(137, 175, 115, 240, red) +
      arrow(242, 234, 216, 170, blue) +
      text(116, 165, "O₂") +
      text(251, 165, "CO₂") +
      o(179, 265, 14, 8, red),
    ["Alveolar air", 125, 106],
    ["Oxygen diffusion", 126, 207],
    ["Carbon dioxide", 232, 213],
    ["Capillary", 306, 170],
  ),
  D(
    "Food chain",
    eco,
    "Arrows show the direction of energy transfer when organisms feed.",
    "How does energy enter this food chain?",
    "The grass captures energy from sunlight by photosynthesis.",
    s("M57 130V66", green, 6) +
      leaf(57, 116, -25) +
      arrow(100, 87, 224, 87) +
      o(271, 91, 34, 19, mint) +
      rep(3, (i) => s(`M${255 + i * 13} 99l-18 21`, green, 4)) +
      c(304, 80, 13, green) +
      arrow(274, 127, 274, 169) +
      o(269, 222, 43, 33, green) +
      c(246, 193, 12, mint) +
      c(242, 189, 4, ink) +
      arrow(212, 225, 141, 225) +
      s("M27 247Q13 200 63 222T114 196", violet, 16) +
      o(111, 193, 16, 9, lilac),
    ["Grass", 53, 78],
    ["Snake", 64, 222],
    ["Grasshopper", 277, 93],
    ["Frog", 277, 218],
  ),
];
