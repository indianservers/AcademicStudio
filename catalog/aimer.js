import pages from "./aimer-pages.json" with { type: "json" };
import { chapterNames } from "./aimer-chapters.js";

// Match whole curriculum labels. A word such as "energy" must not connect
// a nutrition lesson to an electrical engineering experiment.
function key(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/&/g, " and ")
    .replace(/factorization/g, "factorisation")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
const index = new Map(),
  routes = new Map();
function register(row, label) {
  const id = key(label);
  if (
    !id ||
    /^(practice|applications|introduction|concepts|general|tools|examples|properties|solutions|basics|overview|theory|graphs|problems|model|intro|summary|calculations|definitions|formulas|measurement tools)$/.test(
      id,
    )
  )
    return;
  if (!index.has(id)) index.set(id, new Set());
  index.get(id).add(row);
}
for (const [site, path, title] of pages) {
  const url =
    site === "tools"
      ? "https://" + path + ".aimersociety.com/"
      : "https://" + site + ".aimersociety.com/" + path;
  const grade = Number(
    (path.match(/(?:class-|concept=c)(\d+)\b/i) ||
      title.match(/^class (\d+):/i))?.[1],
  );
  const row = { site, path, title, url, grade };
  routes.set(path, row);
  if (site === "tools") continue;
  const clean = title
    .replace(/^class \d+:\s*|^live | \(class \d+\)$/gi, "")
    .replace(
      / (interactive (tool|lab)|formulas|studio|explorer|visualizer|subject home|topic|simulator)$/i,
      "",
    );
  register(row, clean);
  // The maths directory supplies a class, chapter and activity in its slug.
  // Strip only an exact title suffix to recover the parent chapter.
  const parent = key(path).match(
    /^syllabus lab syllabus concept class \d+ (.+)$/,
  )?.[1];
  const suffix = " " + key(clean);
  if (parent?.endsWith(suffix)) register(row, parent.slice(0, -suffix.length));
  if (
    /^(geometry|trigonometry|formulas|math|topics|optics|motion|mechanics|electricity|thermodynamics|magnetism|electronics|experiments)\//.test(
      path,
    )
  )
    register(row, path.split("/").at(-1));
}
const aliases = {
  "geometry/parallel-lines": "parallel and intersecting lines|transversals",
  "geometry/geometric-constructions":
    "playing with constructions|constructions",
  "theorems/geometry/sss-congruence-theorem-6":
    "geometric twins|congruence of triangles",
  "visual-proofs/algebraic-identities/square-of-sum":
    "algebraic identities|exploring algebraic identities",
  "visual-proofs/algebraic-identities/distributive-law-area-model":
    "distributive law|we distribute yet things multiply",
  "visual-proofs/algebraic-identities/equation-as-a-balance":
    "finding the unknown|linear equations in one variable|simple equations",
  "experiments/electric-power":
    "electric energy|electrical energy|electrical power|electric power",
  "experiments/heating-effect-current":
    "electricity magnetic and heating effects|heating effect",
  "experiments/magnetic-field-current":
    "electricity magnetic and heating effects|magnetic effects of electric current",
  "experiments/heat-and-temperature": "temperature and its measurement|heat",
  "experiments/distance-time-graph":
    "measurement of time and motion|motion and time|distance time graphs",
  "experiments/force-and-pressure":
    "exploring forces|pressure winds storms and cyclones|pressure",
  "experiments/atomic-interactions": "particulate nature of matter",
  "topics/astronomy":
    "earth moon and the sun|beyond earth|keeping time with the skies|solar system",
  "#/simulations/chromatography-separation":
    "chromatography|separation of mixtures|exploring mixtures and their separation",
  "#/simulations/distillation-crystallisation":
    "methods of separation in everyday life|separation of substances|distillation|crystallisation|exploring mixtures and their separation",
  "#/simulations/tafel-plot": "corrosion",
  "#/visuals/inorganic/salt-analysis": "common salts|qualitative analysis",
  "visual-proofs/number-theory/fundamental-theorem-arithmetic-factor-trees":
    "prime factors|prime factorisation|factor trees|fundamental theorem of arithmetic|real numbers",
  "theorems/number-theory/fundamental-theorem-of-arithmetic-4":
    "prime factorisation|prime factors",
  "visual-proofs/number-theory/gcd-lcm-product-relation":
    "HCF|GCD|LCM|HCF and LCM|highest common factor|least common multiple",
  "visual-proofs/number-theory/lcm-grid-alignment": "LCM|least common multiple",
  "visual-proofs/number-theory/irrationality-of-square-root-2":
    "irrational numbers|irrationality|real numbers",
  "visual-proofs/number-theory/gcd-euclidean-algorithm":
    "HCF|GCD|euclids division algorithm",
  "visual-proofs/geometry/similar-triangles-proportional-sides":
    "similarity of triangles|similar triangles|basic proportionality theorem|triangles",
  "visual-proofs/coordinate-geometry/section-formula":
    "section formula|coordinate geometry",
  "visual-proofs/coordinate-geometry/distance-formula": "coordinate geometry",
  "geometry/pythagorean-theorem": "pythagoras theorem|right triangles",
  "visual-proofs/sequences-and-series/arithmetic-progression-equal-steps":
    "arithmetic progression|arithmetic progressions",
  "syllabus-lab/syllabus-concept-class-10-quadratic-equations-discriminant":
    "nature of roots|quadratic equations",
  "theorems/algebra/polynomial-root-factor-theorem-4":
    "zeroes|zeros of a polynomial|quadratic polynomials|factor theorem",
  "probability-statistics":
    "statistics|probability|classical probability|central tendency|data handling",
  "concept-studio/motion-kinematics":
    "motion|kinematics|motion in a straight line|motion in a plane",
  "concept-studio/force-newton":
    "laws of motion|force and laws of motion|newtons laws of motion|force",
  "concept-studio/waves-sound": "sound|sound waves|waves",
  "concept-studio/work-energy-power": "work and energy|work energy and power",
  "topics/optics":
    "light|reflection of light|refraction of light|light reflection and refraction|optics",
  "optics/reflection":
    "reflection of light|laws of reflection|light reflection and refraction",
  "optics/refraction":
    "refraction of light|laws of refraction|light reflection and refraction",
  "experiments/human-eye-defects":
    "human eye|vision|the human eye and the colourful world|defects of vision",
  "experiments/prism-dispersion":
    "dispersion of light|white light|the human eye and the colourful world",
  "experiments/ohms-law":
    "electricity|ohms law|resistance|electric resistance|resistors|current electricity",
  "experiments/series-parallel-resistance":
    "resistors|series and parallel circuits|resistance|circuits|combination of resistors",
  "electricity/circuits":
    "electric circuits|electric circuit|electricity and circuits|electricity|domestic circuits",
  "magnetism/field-lines":
    "magnetic fields|magnetic field|magnetic effects of electric current",
  "magnetism/lorentz-force": "magnetic force|lorentz force",
  "magnetism/induction":
    "electromagnetic induction|magnetic effects of electric current",
  "#/balancer":
    "chemical reactions and equations|chemical equations|balancing chemical equations|balancing equations|chemical reactions",
  "#/simulations/reaction-leftovers":
    "chemical reactions|reaction types|stoichiometry|limiting reagent",
  "#/table":
    "elements|periodic classification of elements|modern periodic table|periodic table of elements|classification of elements and periodicity in properties",
  "#/trends":
    "periodic properties|periodicity|periodic classification of elements",
  "#/atom":
    "atoms|structure of atom|structure of the atom|atomic structure|atoms and molecules",
  "#/simulations/atom-builder":
    "atoms|atomic structure|structure of the atom|structure of atom|subatomic particles",
  "#/molecule":
    "molecules|atoms and molecules|chemical bonding|carbon and its compounds|carbon bonding|hydrocarbons",
  "#/simulations/acid-base-solutions":
    "acids bases and salts|acids and bases|acidity|ph|ph scale|indicators|neutralisation",
  "#/lab/titration": "titration|acid base titration|neutralisation",
  "#/simulations/states-matter":
    "matter|matter in our surroundings|states of matter",
  "#/simulations/gas-properties": "gas laws|gases",
  "#/compare": "metals and non metals|metals and nonmetals|reactivity series",
  "#/visuals/organic/isomerism": "isomerism|structural isomerism|hydrocarbons",
  "#/modules/iupac": "nomenclature|iupac nomenclature",
  "#/visuals/bio/nucleic-acids": "dna|rna|nucleic acids|heredity|inheritance",
};
for (const [path, names] of Object.entries(aliases)) {
  const row = routes.get(path);
  if (row) for (const name of names.split("|")) register(row, name);
}
export const missingRoutes = Object.keys(aliases).filter(
  (path) => !routes.has(path),
);

const platforms = [
  [
    "biology",
    "Biology",
    /\b(biology|botany|zoology|life processes|reproduction|genetics|heredity|photosynthesis|respiration|ecosystems?|biodiversity|nutrition|living world|plant kingdom|animal kingdom|control and coordination|nervous system|excretion|organisms|tissues|cell the building block of life|diversity and classification)\b/,
  ],
  [
    "ml",
    "AI & machine learning",
    /\b(machine learning|deep learning|artificial intelligence|computer vision|neural networks|natural language processing|nlp)\b/,
  ],
  ["dbms", "Database management", /\b(databases?|dbms|rdbms|sql)\b/],
  [
    "os",
    "Operating systems",
    /\b(operating systems?|process scheduling|virtual memory|deadlocks?)\b/,
  ],
  [
    "algorithms",
    "Data structures & algorithms",
    /\b(data structures?|algorithms?|linked lists?|binary trees?|queues|stacks|sorting algorithms)\b/,
  ],
  [
    "digital",
    "Digital logic & VLSI",
    /\b(vlsi|digital logic|computer organi[sz]ation|logic gates?|digital circuits?|boolean algebra)\b/,
  ],
  [
    "electronics-lab",
    "Electronics labs",
    /\b(electronics|transistors?|diodes?|semiconductors?)\b/,
  ],
  [
    "statistics",
    "Probability & statistics",
    /\b(statistics|probability|standard deviation|central tendency|data handling|statistical inference)\b/,
  ],
  [
    "analytics",
    "Business intelligence",
    /\b(business intelligence|business analytics|data analytics)\b/,
  ],
  [
    "iq-labs",
    "IQ labs",
    /\b(logical reasoning|mental ability|aptitude tests?)\b/,
  ],
];

export function aimerLinks(course, chapter, items = [], topic) {
  const subject = key(course.subject),
    ch = key(chapter?.name);
  const maths =
    /math|algebra|calculus|statistics|geometry|trigonometry|probability|numeracy|discrete structures|quantitative methods/.test(
      subject,
    );
  const physics =
    /physic(?!al education)|electronics|electrical|mechanic|optics|astronomy|thermodynamics|engineering science/.test(
      subject,
    );
  const chemistry = /chem|pharma|material science/.test(subject);
  const science =
    /^(general science|science|physical science|science at advanced level|environmental studies|the world around us)$/.test(
      subject,
    );
  const biology = /biology|biotech|botany|zoology|life science|genetics/.test(
    subject,
  );
  const computing =
    /computer|computing|software|coding|artificial intelligence|information technology|data science|informatics/.test(
      subject,
    );
  const grade = Number(course.grade);
  const found = new Map();
  function add(label, rank) {
    let name = key(label);
    if (name === "energy" && ch.includes("electric")) name = "electric energy";
    if (name === "power" && ch.includes("electric")) name = "electric power";
    if (
      name === "energy" &&
      /life processes|food|nutrition|respiration|plant/.test(ch)
    )
      return;
    if (name === "reflection" && maths && !/symmetr|transform|geometr/.test(ch))
      return;
    if (name === "equations" && ch.includes("chemical reactions"))
      name = "chemical equations";
    if (name === "fields" && ch.includes("magnetic")) name = "magnetic fields";
    if (name === "force" && ch.includes("magnetic")) name = "magnetic force";
    if (name === "similarity" && ch.includes("triangle"))
      name = "similar triangles";
    if (name === "distance" && ch === "coordinate geometry")
      name = "distance formula";
    if (name === "current" && !/electric|circuit/.test(ch)) return;
    if (name === "roots" && !ch.includes("quadratic")) return;
    for (const row of index.get(name) || []) {
      if (row.grade && row.grade !== grade) continue;
      if (
        grade <= 10 &&
        /engineering-concept|advanced-mathematics/.test(row.path)
      )
        continue;
      if (
        row.site === "maths" &&
        !maths &&
        !(
          computing &&
          /graph theory|boolean algebra|discrete mathematics|set theory/.test(
            name,
          )
        )
      )
        continue;
      if (row.site === "physics" && !physics && !science) continue;
      if (
        row.site === "chemistry" &&
        !chemistry &&
        !science &&
        !(biology && row.path.startsWith("#/visuals/bio"))
      )
        continue;
      const score = rank + (row.grade ? 2 : 0);
      if (!found.has(row.url) || found.get(row.url).score < score)
        found.set(row.url, {
          ...row,
          score,
          chapterOnly: !!topic && rank === 5,
        });
    }
  }
  const selected = topic ? [topic] : items;
  if (topic) add(topic.title, 30);
  if (!topic || ch !== "suggested topics") add(ch, topic ? 5 : 30);
  if (!topic || ch !== "suggested topics") {
    const related = chapterNames[ch];
    if (related) add(related, topic ? 5 : 30);
    if (ch.startsWith("introduction to ")) add(ch.slice(16), topic ? 5 : 30);
  }
  for (const entry of selected) {
    if (!topic) add(entry.title, 15);
    for (const text of [
      ...(entry.concepts || []),
      ...(entry.detail?.subtopics || []),
    ])
      add(text, topic ? 20 : 8);
  }
  const context = [
    topic?.title,
    chapter?.name,
    course.subject,
    ...(!topic ? items.map((t) => t.title) : []),
  ].map(key);
  if (
    maths ||
    physics ||
    science ||
    biology ||
    chemistry ||
    computing ||
    /algorithm|operating system|database|digital logic|vlsi|analytics|machine learning|reasoning|business intelligence|data structure|business statistics|economics/.test(
      subject,
    )
  ) {
    for (const [host, title, pattern] of platforms) {
      if (host === "biology" && !science && !biology) continue;
      const row = routes.get(host);
      if (row && context.some((x) => pattern.test(x)))
        found.set(row.url, {
          ...row,
          title,
          score: topic && pattern.test(key(topic.title)) ? 25 : 3,
        });
    }
  }
  const matches = [...found.values()];
  const direct = matches.some((r) => r.score >= 20);
  return matches
    .filter((r) => !direct || !r.chapterOnly)
    .sort((a, b) => b.score - a.score)
    .filter((r, i, all) => all.findIndex((x) => x.title === r.title) === i)
    .slice(0, 12);
}
