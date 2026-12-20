import { blank, make, arrange, palette, subset, uid } from "./graph.js";
import { modal, field } from "./ui.js";
import { esc } from "./canvas.js";
import { cache, fingerprint } from "../brain/sources.js";
import { collect, keywordIndex } from "../brain/search.js";
import { layouts, validateAI } from "../functions/map-schema.js";
export const templates = {
  "Chapter overview": ["Key concepts", "Definitions", "Applications", "Review"],
  "Scientific process": ["Inputs", "Process", "Outputs", "Evidence"],
  "Historical timeline": ["Origins", "Turning points", "Consequences"],
  "Formula revision": ["Equation", "Variables", "Units", "Worked example"],
  "Compare and contrast": [
    "First concept",
    "Second concept",
    "Common features",
    "Differences",
  ],
  "Cause and effect": ["Causes", "Mechanism", "Effects"],
  "Programming concepts": ["Syntax", "Data types", "Control flow", "Examples"],
  "Engineering system architecture": [
    "Components",
    "Interfaces",
    "Dependencies",
    "Constraints",
  ],
  "Examination revision": ["Essentials", "Questions", "Common mistakes"],
  "Project planning": ["Goals", "Milestones", "Resources", "Risks"],
  "Research paper analysis": ["Problem", "Method", "Results", "Limitations"],
  "Academic syllabus overview": ["Units", "Learning outcomes", "Assessment"],
  "Business process": ["Stakeholders", "Activities", "Decisions", "Outcomes"],
  "Human anatomy": ["Structures", "Functions", "Interactions"],
  "Algorithm breakdown": ["Inputs", "Procedure", "Correctness", "Complexity"],
};
export async function documents(c, repo, cloud, progress) {
  const known = (c.sources || []).filter(
    (s) => !s.owner || s.owner === (cloud.owner || "local"),
  );
  let files = [];
  const d = await modal(
    "Map PDF sources",
    `<label>Searchable PDFs · 15 MB each<input type="file" multiple accept="application/pdf"></label>${known.map((v, i) => `<label><input type="checkbox" name="s${i}">${esc(v.name)} ${v.approved ? "" : "(draft)"}</label>`).join("")}` +
      field("first", "First page", 1, "number") +
      field("last", "Last page (optional)", "", "number") +
      "<p>Signed-in uploads are stored in the course. Scans need a searchable text layer.</p>",
    "Extract",
    (el) =>
      (el.querySelector("input").onchange = (e) =>
        (files = [...e.target.files])),
  );
  if (!d) return;
  const start = Number(d.first),
    end = d.last ? Number(d.last) : Infinity;
  if (
    !Number.isInteger(start) ||
    start < 1 ||
    end < start ||
    (d.last && !Number.isInteger(end))
  )
    throw Error("Select a valid page range.");
  const docs = [];
  for (const [i, s] of known.entries())
    if (d["s" + i]) {
      const pages = s.hash
        ? cloud.user
          ? await cloud.results(s.id, "pages")
          : (await cache(s.id))?.pages
        : null;
      docs.push({
        name: s.name,
        id: s.id,
        pages: pages?.length
          ? pages
          : (s.units || []).map((u) => ({ text: u.name + "\n" + u.topics })),
      });
    }
  if (files.length > 6) throw Error("Select up to six PDFs.");
  for (const file of files) {
    if (
      !/\.pdf$/i.test(file.name) ||
      file.type !== "application/pdf" ||
      file.size > 15 * 1024 * 1024
    )
      throw Error("Select a PDF under 15 MB.");
    const hash = await fingerprint(file);
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = (
      await import("pdfjs-dist/build/pdf.worker.mjs?url")
    ).default;
    const task = pdf.getDocument({
      data: await file.arrayBuffer(),
      isEvalSupported: false,
    });
    const timeout = setTimeout(() => task.destroy(), 90000);
    try {
      const doc = await task.promise,
        pages = [];
      if (Math.min(doc.numPages, end) - start >= 200)
        throw Error("Select at most 200 pages at once.");
      for (let page = start; page <= Math.min(doc.numPages, end); page++) {
        progress(
          "Extracting " + file.name + " · " + page + " / " + doc.numPages,
        );
        const p = await doc.getPage(page);
        const text = (await p.getTextContent()).items
          .map((t) => (t.str || "") + (t.hasEOL ? "\n" : " "))
          .join("")
          .trim();
        pages[page - 1] = { text };
        p.cleanup();
      }
      if (!pages.some((p) => p.text))
        throw Error(
          "No searchable text in this range. Run OCR before importing.",
        );
      const id = uid();
      await repo.pdf(file, id);
      docs.push({ name: file.name, id, pages, hash });
    } finally {
      clearTimeout(timeout);
      await task.destroy();
    }
  }
  const parts = [];
  for (const doc of docs)
    doc.pages.forEach((p, i) => {
      if (i + 1 < start || i + 1 > end || !p.text?.trim()) return;
      for (const text of p.text.match(/[\s\S]{1,4000}/g))
        parts.push({
          title:
            doc.name +
            " · " +
            (doc.hash || doc.pages[i].ordinal != null ? "p. " : "section ") +
            (i + 1),
          text,
          ref: doc.id,
        });
    });
  if (!parts.length)
    throw Error("No text available. Select documents and a valid range.");
  if (parts.length > 500) throw Error("Narrow the page range.");
  const result = await modal(
    "Review extracted text",
    "<p>Edit or remove passages before creating the map. Use Generate with AI afterwards to extract concepts.</p>" +
      parts.map((p, i) => field("p" + i, p.title, p.text, "area")).join(""),
    "Create source map",
  );
  if (!result) return;
  const g = blank(docs.map((v) => v.name).join(", "), "PDF");
  for (const [i, p] of parts.entries()) {
    const text = result["p" + i].trim();
    if (!text) continue;
    const n = make(text.split("\n")[0].slice(0, 85), g.nodes[0].id, {
      description: text,
      origin: "Source",
      source: p.title + " · " + p.ref,
      color: palette[i % 6],
    });
    g.nodes.push(n);
  }
  arrange(g, "Radial", true);
  return g;
}
async function run(repo, request) {
  const controller = new AbortController();
  let dialog;
  const closed = modal(
    "AI processing",
    '<p role="status">Submitting…</p>',
    "",
    (el) => {
      dialog = el;
      el.querySelector("button").textContent = "Cancel";
    },
  );
  closed.then(() => controller.abort());
  try {
    return await repo.job(
      request,
      (t) => (dialog.querySelector("p").textContent = t),
      controller.signal,
    );
  } finally {
    dialog.close();
  }
}
const actions = [
  "Explain",
  "Simplify",
  "University explanation",
  "Expand subtopics",
  "Real-world examples",
  "Generate formulas",
  "Prerequisites",
  "Related concepts",
  "Revision notes",
  "Flashcards",
  "Practice questions",
  "MCQ",
  "Short answer",
  "Descriptive questions",
  "Numerical problems",
  "Fill in the blanks",
  "Case studies",
  "Viva questions",
  "Translate branch",
  "Summarize branch",
  "Verify accuracy",
  "Supporting passages",
];
export async function generate({ g, n, c, ci, db, cloud, repo, selected }) {
  if (repo.local)
    throw Error(
      "AI requires Google sign-in and Firebase Functions configured for this workspace.",
    );
  const d = await modal(
    selected ? "AI · " + n.title : "Generate with AI",
    field(
      "task",
      "Action",
      selected ? "Explain" : "Build map",
      selected ? actions : ["Build map"],
    ) +
      field("level", "Education level", c.stage || c.segment) +
      field("grade", "Class / semester", [c.grade, c.term].join(" ")) +
      field("subject", "Subject", c.subject) +
      field("language", "Language", "English", [
        "English",
        "Telugu",
        "Hindi",
        "Tamil",
        "Kannada",
        "Malayalam",
        "Marathi",
        "Sanskrit",
        ...(c.languages || []),
      ]) +
      field("branches", "Branches · 1–20", 5, "number") +
      field("depth", "Depth · 1–8", 3, "number") +
      field("complexity", "Detail", "Standard", [
        "Quick revision",
        "Standard",
        "Detailed",
        "Advanced",
      ]) +
      field("layout", "Layout", g.layout, layouts) +
      field("images", "Illustration suggestions", "Yes", ["Yes", "No"]) +
      field("examples", "Examples", "Yes", ["Yes", "No"]) +
      field("grounding", "Grounding", "Source only", [
        "Source only",
        "Enriched",
      ]) +
      field("notes", "Teacher notes or custom request", "", "area") +
      "<p>The selected content and matching course references go to the configured AI provider. Review before applying.</p>",
    "Generate",
  );
  if (!d) return;
  const selectedNodes = selected
    ? [n, ...subset(g, [n.id]).nodes.filter((v) => v !== n)]
    : g.nodes;
  const sources = selectedNodes.map((v) => ({
    ref: (v.source || v.title).slice(0, 500),
    text: [v.title, v.description, v.outcome]
      .filter(Boolean)
      .join("\n")
      .slice(0, 6000),
  }));
  const translating = d.task === "Translate branch";
  const { rows } = translating
    ? { rows: [] }
    : await collect(db.courses, cloud, ci);
  const extra = keywordIndex(rows)(selected ? n.title : g.nodes[0].title)
    .filter(({ d }) => d.chunk || d.kid)
    .slice(0, 5);
  for (const { d } of extra)
    sources.push({
      ref: String(d.reference || d.title).slice(0, 500),
      text: d.text.slice(0, 1800),
    });
  if (d.notes.trim()) sources.push({ ref: "Teacher notes", text: d.notes });
  if (sources.length > 300 || JSON.stringify(sources).length > 90000)
    throw Error("Narrow the selection to a branch or fewer pages.");
  d.depth = Number(d.depth);
  d.branches = Number(d.branches);
  const result = validateAI(
    await run(repo, { settings: d, sources }),
    sources.length,
    d.depth,
    d.branches,
  );
  if (translating) {
    const translations = selectedNodes.map((node, i) => {
      const v = result.nodes.find((t) => t.citation === i);
      if (!v)
        throw Error(
          "A concept was missed during translation. Select a smaller branch.",
        );
      return {
        id: node.id,
        language: d.language,
        title: v.title,
        description: v.description,
      };
    });
    const review = await modal(
      "Review bilingual labels",
      translations
        .map(
          (v, i) =>
            "<p>" +
            esc(selectedNodes[i].title) +
            " → <b>" +
            esc(v.title) +
            "</b><br>" +
            esc(v.description) +
            "</p>",
        )
        .join(""),
      "Add translations",
    );
    if (!review) return;
    return { translations };
  }
  const graph = blank(result.nodes[0].title, g.source);
  graph.nodes = [];
  graph.layout = d.layout;
  graph.language = d.language;
  for (const [i, v] of result.nodes.entries()) {
    const ref = sources[v.citation];
    graph.nodes.push(
      make(v.title, i ? graph.nodes[v.parent].id : null, {
        description: v.description,
        type: i ? v.type : "Central concept",
        color: palette[i % 6],
        source: ref?.ref || "",
        origin: "AI",
        verified: false,
        alt: v.illustration,
      }),
    );
  }
  graph.edges = result.edges.map((e) => ({
    id: uid(),
    relation: e.relation,
    from: graph.nodes[e.from].id,
    to: graph.nodes[e.to].id,
  }));
  const review = await modal(
    "Review proposed concepts",
    graph.nodes
      .map(
        (v, i) =>
          `<p><b>${i + 1}. ${esc(v.title)}</b><br>${esc(v.description)}<small>${esc(v.source || "Unverified")}</small></p>`,
      )
      .join("") +
      field("mode", "Apply as", selected ? "Merge branch" : "Separate map", [
        "Separate map",
        "New version",
        "Merge branch",
        "Update selected",
      ]),
    "Accept",
  );
  if (!review) return;
  arrange(graph, graph.layout, true);
  return { graph, mode: review.mode };
}
export async function illustrate(n, repo, ai) {
  let file, alt;
  if (ai) {
    if (repo.local)
      throw Error(
        "AI illustrations require Google sign-in and a configured image provider.",
      );
    const d = await modal(
      "Generate illustration",
      field(
        "prompt",
        "Illustration brief",
        n.alt || n.description || n.title,
        "area",
      ) +
        "<p>The image provider receives this brief and the concept title. Review scientific accuracy before approval.</p>",
      "Generate",
    );
    if (!d) return;
    const r = await run(repo, {
      image: true,
      sources: [{ ref: n.title, text: d.prompt }],
    });
    const url = await repo.asset(r.asset);
    if (
      !(await modal(
        "Review illustration",
        `<img src="${esc(url)}" style="max-width:100%" alt="Generated preview">`,
        "Use image",
      ))
    )
      return;
    return { asset: r.asset, alt: d.prompt, imageReview: true };
  }
  const d = await modal(
    "Illustrate " + n.title,
    '<input type="file" name="file" accept="image/jpeg,image/png,image/webp" required>' +
      field("alt", "Alternative text", n.title),
    "Attach",
  );
  if (!d) return;
  file = d.file;
  alt = d.alt;
  if (file.size > 6000000 || !/^image\/(jpeg|png|webp)$/.test(file.type))
    throw Error("Choose a JPEG, PNG or WebP under 6 MB.");
  const img = await createImageBitmap(file),
    canvas = document.createElement("canvas"),
    scale = Math.min(1, 1200 / Math.max(img.width, img.height));
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.88),
  );
  return { asset: await repo.image(blob), alt, imageReview: false };
}
