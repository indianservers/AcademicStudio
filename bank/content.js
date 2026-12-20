import { canEdit, uid, actor, stamp } from "./model.js";
import { knowledge, job } from "./service.js";
import { generateAI } from "./generation.js";
export const kinds = [
  "Chapter notes",
  "Revision summary",
  "Flashcards",
  "Teaching plan",
  "Concept diagram",
  "Presentation",
  "Worked examples",
  "Study guide",
  "Glossary",
];
export function resourceCurrent(c, r, cloud) {
  const k = knowledge(c, r, cloud);
  return !!k && k.id === r.knowledgeId;
}
export function resource(c, t, cloud, data, k, previous) {
  canEdit(cloud);
  if (!k || !data.body?.trim() || !data.language?.trim())
    throw Error("Approved material and nonempty content are required.");
  const r = {
    id: uid(),
    ...t,
    knowledgeId: k.id,
    kind: data.kind,
    language: data.language,
    body: data.body,
    origin: data.origin || "Manual",
    previous: previous?.id || null,
    version: (previous?.version || 0) + 1,
    createdBy: actor(cloud),
    createdAt: stamp(),
    references: k.references,
    approved: false,
  };
  c.resources ??= [];
  c.resources.unshift(r);
  return r;
}
export async function generateContent(c, t, d, cloud) {
  const k = knowledge(c, t, cloud);
  if (!k)
    throw Error(
      "Approve this topic in Academic Search → Knowledge Studio first.",
    );
  if (
    c.resources?.some(
      (r) =>
        r.kind === d.kind &&
        r.language === d.language &&
        r.knowledgeId === k.id,
    )
  )
    throw Error(
      "A current version exists. Open the library to reuse or revise it.",
    );
  const parts = [k.definition, k.explanation, k.example].filter(Boolean);
  let body, usage;
  if (d.mode === "AI-assisted") {
    const json = await generateAI(cloud, "resource", {
      ...t,
      stage: c.stage,
      grade: c.grade,
      subject: c.subject,
      kind: d.kind,
      language: d.language,
      evidence: parts.join("\n").slice(0, 6500),
    });
    body = json.data.body;
    usage = json.usage;
  } else {
    const map = {
      Flashcards: parts.map((p) => t.topic + " — " + p),
      "Worked examples": [k.example],
      Glossary: [k.definition],
      "Revision summary": [k.definition || k.explanation],
      "Teaching plan": [
        "Introduce " + t.topic,
        k.definition,
        k.explanation,
        k.example,
        "Check understanding with a learner explanation.",
      ],
    };
    body = (map[d.kind] || parts).filter(Boolean).join("\n\n");
    if (!body) throw Error("The selected knowledge is missing this component.");
  }
  const r = resource(c, t, cloud, { ...d, body, origin: d.mode }, k);
  job(c, cloud, d.kind + " · " + t.topic, 1, { usage, resourceId: r.id });
  return r;
}
const xml = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
function wrap(text) {
  const lines = [];
  for (const word of text
    .split(/\s+/)
    .flatMap((w) => w.match(/.{1,48}/gu) || [])) {
    if (lines.length && (lines.at(-1) + " " + word).length < 50)
      lines[lines.length - 1] += " " + word;
    else lines.push(word);
  }
  return lines;
}
export function diagram(r) {
  let y = 30,
    svg = "";
  const parts = [r.topic, ...r.body.split(/\n+/).filter(Boolean)];
  for (const [i, p] of parts.entries()) {
    const lines = wrap(p),
      height = 44 + lines.length * 26,
      x = i ? 310 : 30;
    if (i)
      svg +=
        '<path d="M 100 ' +
        (i === 1 ? y - 36 : y - 36) +
        " V " +
        (y + height / 2) +
        " H " +
        x +
        '" stroke="#8e91d1" stroke-width="3" fill="none"/>';
    svg +=
      '<rect x="' +
      x +
      '" y="' +
      y +
      '" width="640" height="' +
      height +
      '" rx="16" fill="' +
      (i ? "#e9edff" : "#30228d") +
      '"/>' +
      lines
        .map(
          (s, j) =>
            '<text x="' +
            (x + 23) +
            '" y="' +
            (y + 40 + j * 26) +
            '" font-size="21" font-family="Arial" fill="' +
            (i ? "#14215b" : "white") +
            '">' +
            xml(s) +
            "</text>",
        )
        .join("");
    y += height + 36;
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ' +
    y +
    '" width="1000" height="' +
    y +
    '">' +
    svg +
    "</svg>"
  );
}
export async function deck(r) {
  const Pptx = (await import("pptxgenjs")).default;
  const pptx = new Pptx();
  pptx.layout = "LAYOUT_WIDE";
  const title = pptx.addSlide();
  title.background = { color: "272069" };
  title.addText(r.topic, {
    x: 0.9,
    y: 2.4,
    w: 11.4,
    h: 1.4,
    fontSize: 42,
    bold: true,
    color: "FFFFFF",
    fit: "shrink",
  });
  title.addText(r.chapter + "  /  " + r.language, {
    x: 0.92,
    y: 4,
    w: 11,
    h: 0.7,
    fontSize: 19,
    color: "B5F3DF",
  });
  const sections = r.body.split(/\n\n+/).filter(Boolean);
  const refs = r.references
    .map((x) => x.source + (x.page ? " · p. " + x.page : ""))
    .join("\n");
  if (refs) sections.push(refs);
  sections.forEach((p, i) => {
    const slide = pptx.addSlide();
    slide.addText(refs && i === sections.length - 1 ? "References" : r.topic, {
      x: 0.8,
      y: 0.6,
      w: 11.7,
      h: 0.8,
      fontSize: 30,
      color: "30228D",
      bold: true,
      fit: "shrink",
    });
    slide.addText(p, {
      x: 0.8,
      y: 1.7,
      w: 11.5,
      h: 4.6,
      fontSize: 23,
      color: "172453",
      valign: "middle",
      fit: "shrink",
      paraSpaceAfter: 10,
    });
    slide.addText("Academic Studio     /     " + (i + 2), {
      x: 0.8,
      y: 6.75,
      w: 11,
      h: 0.3,
      fontSize: 11,
      color: "087965",
    });
  });
  return new Blob([await pptx.write({ outputType: "arraybuffer" })], {
    type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  });
}
export function contentUI({
  c,
  cloud,
  work,
  btn,
  esc,
  form,
  field,
  topicField,
  mapping,
  pill,
  list,
  save,
}) {
  const resources = c.resources || [];
  work.innerHTML =
    '<div class="row"><h2>Academic Content Studio</h2>' +
    btn("Create resource", "resource", "primary") +
    "</div>" +
    list(resources, (r) => {
      const active = resourceCurrent(c, r, cloud);
      return (
        '<div class="item"><div class="row"><h2>' +
        esc(r.topic + " · " + r.kind) +
        "</h2>" +
        pill(
          !active ? "Reassess" : r.approved ? "Approved" : "Draft",
          active && r.approved,
        ) +
        "</div><p>" +
        esc(r.language + " · v" + r.version + " · " + r.origin) +
        "</p><article>" +
        esc(r.body) +
        "</article>" +
        (r.kind === "Concept diagram"
          ? '<div class="qdiagram">' + diagram(r) + "</div>"
          : "") +
        "<p>" +
        esc(r.references.map((x) => x.source).join(" · ")) +
        "</p>" +
        (active
          ? '<div class="tabs">' +
            btn("Revise", "revise:" + r.id) +
            btn("Translate", "translate:" + r.id) +
            (r.approved
              ? btn("Download PPTX", "deck:" + r.id) +
                btn("Download SVG", "svg:" + r.id) +
                btn("Download notes", "notes:" + r.id)
              : btn("Approve resource", "approveResource:" + r.id, "primary")) +
            "</div>"
          : "") +
        "</div>"
      );
    });
  return async (a, id) => {
    if (a === "resource") {
      form(
        "Create resource",
        topicField() +
          field("kind", "Resource type", kinds[0], kinds) +
          field("mode", "Method", "Approved extract", [
            "Approved extract",
            "AI-assisted",
          ]) +
          field("language", "Language of material", "English") +
          "<p>Extracts retain the original language. AI-assisted generation sends selected knowledge to OpenAI.</p>",
        (d) => generateContent(c, mapping(d), d, cloud),
        "Create draft",
      );
      return;
    }
    const r = resources.find((x) => x.id === id);
    if (!r || !resourceCurrent(c, r, cloud)) return;
    const t = { topic: r.topic, chapter: r.chapter },
      k = knowledge(c, t, cloud);
    if (a === "approveResource") {
      r.approved = true;
      r.reviewer = actor(cloud);
      r.reviewedAt = stamp();
      save();
    }
    if (a === "revise" || a === "translate") {
      form(
        a === "revise" ? "Revise resource" : "Translate resource",
        field("language", "Language", a === "revise" ? r.language : "") +
          field("body", "Source text", r.body, "area") +
          (a === "translate"
            ? "<p>Send only this text and language to OpenAI. Review before approval.</p>"
            : ""),
        async (d) => {
          if (a === "translate") {
            const result = await generateAI(cloud, "translation", {
              language: d.language,
              text: d.body,
            });
            d.body = result.data.body;
            d.origin = "AI translation";
            job(c, cloud, "Translation · " + r.topic, 1, {
              usage: result.usage,
            });
          }
          resource(c, t, cloud, { ...d, kind: r.kind }, k, r);
        },
        "Save draft",
      );
    }
    if (["deck", "svg", "notes"].includes(a) && r.approved) {
      const file =
        a === "deck"
          ? await deck(r)
          : a === "svg"
            ? new Blob([diagram(r)], { type: "image/svg+xml" })
            : new Blob([r.body], { type: "text/plain" });
      const link = document.createElement("a");
      link.download =
        r.topic + "." + { deck: "pptx", svg: "svg", notes: "txt" }[a];
      link.href = URL.createObjectURL(file);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    }
  };
}
