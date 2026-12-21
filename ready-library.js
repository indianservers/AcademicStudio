import { studyBar } from "./self-study.js";
import { paginate } from "./teaching-pack-export.js";
import { types } from "./materials.js";
import "./ready-library.css";

export const order = [0, 3, 2, 1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
export const groups = {
  "All resources": order,
  "Teaching plans": [0, 9, 12, 14],
  Workbooks: [3, 11],
  Slides: [2, 5],
  Assessments: [1, 4, 8],
  "Study aids": [6, 7, 10, 13],
};
const names = [
  "Teaching Plan",
  "Practice Worksheet",
  "Classroom Slides",
  "Student Workbook",
  "Question Bank",
  "Visual Mind Map",
];
export function libraryHeader(select, cloud, icon, menu) {
  return `<div class="readyHead">${menu}
 <button type="button" class="readyLogo" data-library-home aria-label="Academic Studio home">${icon("BookOpen")}<div>Academic Studio<small>by Indian Servers</small></div></button>
 <div class="cxSteps">${select}</div>
 <button data-find-resources aria-label="Search resources">${icon("Search")}</button>
 <button data-filter="saved" aria-label="Saved Resources" aria-pressed="false">${icon("Bookmark")}Saved Resources</button>
 <details class="readyAccount"><summary role="button" aria-label="Account menu">${icon("CircleUserRound")}${icon("ChevronDown")}</summary>
 <div>${!cloud.user || cloud.role === "Owner" || cloud.publisher ? '<button data-action="mode:admin">Administration</button>' : ""}
 <button data-action="auth">${cloud.user ? "Sign out" : "Google sign-in"}</button></div></details></div>`;
}
export function workspaceTitle(c, state, icon, h) {
  const { ch } = state.library;
  return `<div class="readyTitle">
 <span class="workspaceIcon">${icon("LayoutGrid")}</span>
 <div class="workspaceIntro"><h1>Your teaching workspace</h1>
 <div class="workspacePath"><span>${h(c.subject)}</span><span data-trail-steps></span></div></div>
 <button data-subject-map aria-expanded="${state.study==="subject-map"}">${icon("Network")}Subject Mind Map</button>
 ${
   ch
     ? `<button data-bookmark aria-label="Save all resources" aria-pressed="false" title="Save all resources for this selection">${icon("Bookmark")}</button>
 <button data-pack-open>${icon("Download")}Download chapter pack</button>`
     : `<button data-pack-open>${icon("Download")}Subject teaching pack</button>`
 }</div>`;
}
export function toolbar(c, state, icon, h) {
  const { ch, current } = state.library;
  const topic = state.whole ? null : current?.title;
  return `<h2 class="topicTitle">${h(topic || ch?.name || c.subject)}</h2>
 <nav class="readyPath courseTrail" aria-label="Breadcrumb">
 <button data-trail-home aria-label="First topic">${icon("House")}</button>
 <button data-trail-subject>${h(c.subject)}</button>
 ${ch ? `<button data-whole aria-label="${topic ? "Whole chapter" : "Selected topic"}" title="${topic ? "Whole chapter" : "Selected topic"}">${h(ch.name)}</button>` : ""}
 ${topic ? `<b>${h(topic)}</b>` : ""}
 </nav>
 ${state.study==="subject-map"?'<div class="curriculumCanvas">Opening subject map…</div>':""}
 ${studyBar(state,icon)}
 <label class="readySearch">${icon("Search")}<input type="search" aria-label="Find a resource" placeholder="Search resources in ${h(topic || ch?.name || c.subject)}"></label>
 <div class="teachTools">${Object.entries(groups)
   .map(
     ([name, list]) =>
       `<button data-filter="${name}" aria-pressed="${list === order}">${name} (${list.length})</button>`,
   )
   .join("")}</div>`;
}
function documentSample(i, body, topic, concepts, h) {
  if (i === 5) {
    const nodes = concepts.length
      ? concepts.slice(0, 4)
      : ["Key ideas", "Examples", "Practice", "Review"];
    return `<div class="miniMap"><strong>${h(topic)}</strong>${nodes.map((n) => `<span>${h(n)}</span>`).join("")}</div>`;
  }
  const lines = (body || types[i][2])
    .split(/\n+/)
    .map((line) => line.replace(/^[#*\s]+|\*\*/g, "").trim())
    .filter((line) => line && line !== topic && line !== types[i][0])
    .slice(0, 9);
  const style = i === 0 ? "schedule" : i === 10 ? "flashcards" : "";
  return `<div class="sampleText ${style}">${lines.map((line) => `<div>${h(line)}</div>`).join("")}</div>`;
}
export function resourceCard({
  plan,
  i,
  body,
  source,
  saved,
  topic,
  concepts,
  h,
  icon,
}) {
  const [name] = types[i];
  const title = names[i] || name;
  const duration = plan?.duration;
  const count =
    body &&
    (plan?.count ??
      (i === 2 ? body.split(/\n\s*\n/).length : paginate({ body }).length));
  const unit = i === 2 ? "slide" : "page";
  const tone = [5, 9, 11].includes(i) ? "mint" : i === 2 ? "aqua" : "violet";
  return `<article class="readyCard ${tone}">
 <div class="readyCover" aria-hidden="true"><strong>${title}</strong><b>${h(topic)}</b>${documentSample(i, body, topic, concepts, h)}</div>
 <div class="readyInfo"><div class="readyName"><h3>${duration ? duration + "-Minute " : ""}${title}</h3>
 <button data-save="${i}" aria-label="Favourite ${name}" aria-pressed="${saved}">${icon("Bookmark")}</button></div>
 <div class="readyFacts">
 ${count ? `<div>${icon(i === 2 ? "Presentation" : "FileText")}PDF · ${count} ${unit}${count === 1 ? "" : "s"}</div>` : ""}
 ${duration ? `<div>${icon("Clock")}${duration} min</div>` : ""}
 <small class="${body ? "available" : "pending"}" title="${h(source)}">${icon("CircleCheck")}${!body ? "On request" : source.startsWith("Published") ? h(source.replace("Published", "Reviewed")) : source.startsWith("NCERT-based") || source.startsWith("Syllabus practice") ? h(source.split(" · ")[0]) : "Ready"}</small></div>
 <div class="readyActions"><button data-preview="${i}">${body ? "Preview" : "Request"}</button>${body ? `<button data-export="${i}" aria-label="Download ${name}">${icon("Download")}Download</button>` : ""}</div></div></article>`;
}
