import {restoreSelection} from "./navigation.js";
import { curriculumUpdate, catalogueTopics } from "./catalog/explorer-directory.js";
import { buildGraph } from "./brain/graph.js";
import "./curriculum-home.css";
import { aimerPanel } from "./catalog/aimer-ui.js";
import { bindTrail } from "./curriculum-trail.js";
import { subjectIcon as symbol } from "./subject-icons.js";

import { exampleFor } from "./curriculum-notes.js";
import { teachingPack, bindPack } from "./teaching-pack.js";

const tabs = [
  "Explore Syllabus",
  "Lesson Plans",
  "Question Bank",
  "Worksheets",
  "Workbook Studio",
  "Mind Maps",
  "Resources",
  "Syllabus Tracker",
];
const tabIcons = [
  "BookOpen",
  "CalendarDays",
  "Library",
  "Copy",
  "BookMarked",
  "Network",
  "Folder",
  "Activity",
];
const views = new WeakMap();
export function workbench(course) {
  if (!views.has(course))
    views.set(course, { chapter: 0, topic: 0, tab: 0, folded: false });
  return views.get(course);
}

const paths = {
  School: ["Board", "Class"],
  "Higher Secondary": ["Board", "Stream", "Year"],
  Engineering: ["University", "Regulation", "Branch", "Semester"],
  Degree: ["University", "Programme", "Semester"],
};
const names = {
  School: "Schools",
  "Higher Secondary": "Higher Secondary",
  Engineering: "Engineering",
  Degree: "Degree Colleges",
};
const icons = {
  "Education level": "School",
  Board: "Landmark",
  University: "Landmark",
  Class: "GraduationCap",

  Year: "CalendarDays",
  Semester: "CalendarDays",
  Stream: "Network",
  Branch: "Network",
  Regulation: "FileText",
  Programme: "GraduationCap",
};
function pathFor(x, db, seg) {
  const level = seg(x);
  const values = {
    "Education level": names[level],
    Board: x.board || db.board,
    Class: /^\d+$/.test(x.grade) ? "Class " + x.grade : x.grade,
    University:
      x.authority ||
      x.university ||
      (x.board !== "University" ? x.board : null),
    Stream: x.stream || (!/^\d+$/.test(x.grade) ? x.grade : null),
    Year: x.year || x.term,
    Regulation: x.regulation,
    Branch: x.branch || x.grade?.replace(/^b\.?\s*tech\.?\s+/i, ""),
    Semester: x.term,
    Programme: x.programme || x.grade,
  };
  return ["Education level", ...paths[level]].map((label) => ({
    label,
    value: String(values[label] || "Not specified"),
  }));
}
const prefKey = (cloud) =>
  "academic-studio:curriculum:" +
  JSON.stringify([cloud.user?.uid || "local", cloud.owner || "local"]);
function selection(x, db, seg) {
  return [
    ...pathFor(x, db, seg).map((p) => p.value),
    x.subject,
    x.mappingId || x.courseCode || "",
    x.section,
    x.term,
    x.institution || db.name,
  ];
}
export function restoreCourse(db, cloud, seg, suffix = "") {
  try {
    const pref = JSON.parse(localStorage.getItem(prefKey(cloud) + suffix));
    if (!pref) return 0;
    let best = 0,
      score = 0;
    for (const [i, x] of db.courses.entries()) {
      if (x.bankId && x.bankId === pref.id) return i;
      if (names[seg(x)] !== pref.values[0]) continue;
      const values = selection(x, db, seg);
      let n = 0;
      while (n < values.length && values[n] === pref.values[n]) n++;
      if (n === values.length) return i;
      if (n > score) {
        score = n;
        best = i;
      }
    }
    return best;
  } catch {
    return 0;
  }
}
export function rememberCourse(x, db, cloud, seg) {
  try {
    const record = JSON.stringify({
      id: x.bankId,
      values: selection(x, db, seg),
    });
    localStorage.setItem(prefKey(cloud), record);
    localStorage.setItem(prefKey(cloud) + ":" + seg(x), record);
  } catch {
    /* Private browsing may disable storage. */
  }
}
export function curriculum({ db, c, cloud, seg, topics, esc: h, icon, btn }) {
  const editable = cloud.role !== "Viewer",
    path = pathFor(c, db, seg);
  let pool = db.courses.map((x, i) => ({ x, i, path: pathFor(x, db, seg) }));
  const steps = path.map(({ label, value }, i) => {
    const options = new Map();
    for (const item of pool) {
      const v = item.path[i].value;
      if (!options.has(v) || item.x === c) options.set(v, item.i);
    }
    if (i === 0) {
      for (const [level, name] of Object.entries(names)) {
        if (!options.has(name) || name === value) continue;
        const previous = restoreCourse(db, cloud, seg, ":" + level);
        if (seg(db.courses[previous]) === level) options.set(name, previous);
      }
    }
    pool = pool.filter((item) => item.path[i].value === value);
    return { label, options: [...options].map(([name, id]) => ({ name, id })) };
  });
  const subjectName = (x) =>
    pool.filter((t) => t.x.subject === x.subject).length > 1
      ? [x.subject, x.courseCode, x.regulation, x.section, x.institution]
          .filter(Boolean)
          .join(" · ")
      : x.subject;
  steps.push({
    label: "Subject",
    options: pool.map(({ x, i }) => ({ name: subjectName(x), id: i })),
  });
  const select = steps
    .map(
      ({ label, options }) =>
        `<label><span>${label}</span><div>${label === "Subject" ? symbol(c) : icon(icons[label])}<select aria-label="${label}" data-course-step>${options.map(({ name, id }) => `<option value="${id}" ${db.courses[id] === c ? "selected" : ""}>${label === "Subject" ? symbol(db.courses[id]) : ""}${h(name)}</option>`).join("")}</select></div></label>`,
    )
    .join("");
  const state = workbench(c);
  const suggestions =
    c.catalogue && !c.chapters.length ? catalogueTopics(c) : [];
  // Preview the mapped syllabus without appending it to the teacher's course.
  const preview = workspace.mode === "teacher" && !c.catalogue
    ? {...c,chapters:structuredClone(c.chapters)} : c;
  if(preview!==c) curriculumUpdate(preview)?.apply();
  const chapters = suggestions.length
    ? [{ name: "Suggested topics", topics: suggestions.join(","), done: 0 }]
    : preview.chapters;
  const graph = buildGraph({ courses: [{ ...preview }], relationships: [] }, cloud);
  const nodes = new Map(graph.byCourse[0].map((n) => [n.xi + ":" + n.ti, n]));
  const entries = chapters.map((ch, i) => ({
    ch,
    items: (suggestions.length ? suggestions : topics(ch)).map((title, j) => {
      const node = nodes.get(i + ":" + j);
      const detail = ch.topicDetails?.find((t) => t.title === title);
      const sample = exampleFor(c, ch.name, title);
      return {
        title,
        node,
        sample,
        detail,
        done: ch.breakdown?.[j]?.complete ?? j < ch.done,
        concepts: detail?.concepts?.length
          ? detail.concepts
          : sample?.concepts || [],
      };
    }),
  }));
  restoreSelection(state,entries);
  if (!entries[state.chapter]) state.chapter = 0;
  const { ch, items = [] } = entries[state.chapter] || {};
  if (!items[state.topic]) state.topic = 0;
  const current = items[state.topic];
  const all = entries.flatMap((e) => e.items);
  const completed = all.filter((t) => t.done).length;
  const active = (yes) => `aria-pressed="${!!yes}"`;
  const tree = entries
    .map(
      ({ ch, items }, i) => `
    <details name="cx-chapter" ${i === state.chapter && !state.folded ? "open" : ""}>
      <summary>${icon("ChevronRight")}<span>${h(ch.name)}</span><small>${items.filter((t) => t.done).length}/${items.length}</small></summary>
      ${items.map((t, j) => `<button data-topic="${i}:${j}" ${active(state.chapter === i && state.topic === j)}>${icon(t.done ? "CircleCheck" : "Circle")}${h(t.title)}</button>`).join("")}
    </details>`,
    )
    .join("");
  const aimer = aimerPanel(c,ch,items,current,h);
  const ref =
    c.reference && /^https:\/\//i.test(c.reference)
      ? `<a target="_blank" rel="noopener noreferrer" href="${h(c.reference)}">Curriculum source ↗</a>`
      : "";
  const update = editable && curriculumUpdate(c);
  const actions = editable && !c.catalogue;
  const title = current?.title || ch?.name || c.subject;
  const lessons = c.lessons || [];
  const questions = editable
    ? (c.questions || []).filter(
        (q) =>
          !["Superseded", "Archived", "Rejected"].includes(q.status) &&
          q.chapter === ch?.name,
      )
    : [];
  const relevant = (l) =>
    l.chapter === ch?.name && (!l.topic || l.topic === current?.title);
  const lessonList = (plans) =>
    plans
      .map(
        (l) =>
          `<details class="cxRecord"><summary>${h(l.topic || l.chapter)} · ${h(l.span || "Daily")} · ${h(l.date)} · ${l.approved ? "Approved" : "Draft"}</summary><p>${h(l.body)}</p>${actions && !l.done ? btn("Edit", "lesson:" + lessons.indexOf(l)) : ""}</details>`,
      )
      .join("");
  const call = (label, name, ic) =>
    `<button type="button" data-cx="${name}" aria-label="${h(label || "Hide syllabus")}">${icon(ic)}${h(label)}</button>`;
  const tab = (i, label) =>
    `<button data-tab="${i}">${h(label)}${icon("ChevronRight")}</button>`;
  function explore() {
    const note =
      current?.node?.verified ||
      (current?.detail?.definition || current?.detail?.explanation
        ? current.detail
        : current?.sample);
    const notes = (c.teachingNotes || []).filter(
      (n) =>
        editable &&
        (!n.chapter || n.chapter === ch?.name) &&
        (!n.topic || n.topic === current?.title),
    );
    const chips = (list, concept = false) =>
      list
        .map((t) =>
          concept && actions
            ? `<button data-concept="${h(t)}" title="Generate for this concept">${h(t)} ${icon("Sparkles")}</button>`
            : `<span>${h(t)}</span>`,
        )
        .join("");
    const explanation = (n) =>
      `<p>${h(n.definition)}</p><p>${h(n.explanation)}</p>${n.example ? `<div class="cxExample"><strong>Worked example</strong><p>${h(n.example)}</p></div>` : ""}`;
    return `<article class="cxReading">
      ${current ? `<small>${h(ch.name)}　/　Topic ${state.topic + 1} of ${items.length}</small>` : ""}
      <h1>${h(title)}</h1>
      ${aimer}
      ${/^https:\/\/(ncert\.nic\.in|cbseacademic\.nic\.in)\//.test(ch?.sourceUrl) ? `<small>Suggested study guide · <a href="${h(ch.sourceUrl)}" target="_blank" rel="noopener noreferrer">${ch.sourceUrl.includes("//ncert.")?"NCERT contents":"CBSE syllabus"} ↗</a></small>` : ""}
      ${ch?.outcome ? `<div class="cxOutcome">${icon("CircleCheck")}<div><strong>Learning outcome</strong>${h(ch.outcome)}</div></div>` : ""}
      ${current?.detail?.subtopics?.length ? `<h3>Subtopics</h3><div class="cxChips">${chips(current.detail.subtopics)}</div>` : ""}
      ${current?.concepts.length ? `<h3>Key concepts</h3><div class="cxChips">${chips(current.concepts, true)}</div>` : ""}
      ${note?.definition || note?.explanation ? `<h3>Explanation</h3>${explanation(note)}` : ""}
      ${notes.map((n) => `<h3>${h(n.concept || n.topic || n.chapter || c.subject)} · AI draft</h3>${explanation(n)}`).join("")}
      ${!note?.definition && !note?.explanation && !notes.length ? `<p>${current ? "No explanation saved yet." : ch ? "Add topics to this chapter." : "Choose a mapped subject or add a chapter to begin."} ${actions && current ? "Generate an explanation or link a reference in Resources." : ""}</p>` : ""}
      ${current?.node?.evidence?.map((s) => `<p>Reference · ${h(s.name || s.title)}</p>`).join("") || ""}
      ${actions && current ? btn("Edit subtopics & concepts", "detail:" + state.chapter, "FileText") : ""}
      ${lessons.some(relevant) ? `<h3>Teaching plans</h3>${lessonList(lessons.filter(relevant))}` : ""}
      ${!c.catalogue ? `<div class="cxLinks">${editable ? tab(2, questions.length + (questions.length === 1 ? " chapter question" : " chapter questions")) : ""}${tab(7, completed + " of " + all.length + " topics complete")}</div>` : ""}
    </article>`;
  }
  function pane() {
    if (!state.tab) return explore();
    if (c.catalogue)
      return `<h2>${tabs[state.tab]}</h2><p>Add this subject to your workspace to use its teaching tools.</p>${ref}${state.tab===6?aimer:""}`;
    switch (state.tab) {
      case 1:
        return `<div class="row"><h2>Lesson Plans</h2>${editable ? btn("Plan lesson", "lesson", "Plus") : ""}</div>${lessonList(lessons) || "<p>No plans yet. Generate a daily, weekly or chapter plan.</p>"}`;
      case 2:
        return '<div class="bank"></div>';
      case 3:
      case 4: {
        const book = state.tab === 4;
        const records = (c.sheets || [])
          .map((s, i) =>
            !!s.workbook === book && (editable || s.approved)
              ? `<div class="cxLine"><div><strong>${h(s.title)}</strong><p>${h(s.date)} · ${s.approved ? "Approved" : "Draft"}</p></div>${btn("Open", "practice:" + i)}</div>`
              : "",
          )
          .join("");
        return `<div class="row"><h2>${tabs[state.tab]}</h2>${editable ? btn(book ? "Create workbook" : "Build from question bank", book ? "workbook" : "sheet:" + state.chapter, "Plus") : ""}</div><p>${book ? "Combine chapter exercises and learning material in a printable workbook." : "Prepare practice exercises, assignments and answer keys."}</p>${records || "<p>No saved material yet.</p>"}`;
      }
      case 5:
        return `<h2>Mind Maps</h2><p>Explore connections in ${h(c.subject)}. Start from a chapter or topic, then rearrange and edit the map.</p>${call("Open mind map canvas", "mind", "Network")}`;
      case 6:
        return ref + aimer + '<div class="libRoot"></div>';
      case 7:
        return `<h2>Syllabus Tracker</h2><p>${completed} complete · ${all.length - completed} pending</p>${entries
          .map(
            ({ ch, items }, i) =>
              `<div class="cxLine"><div><strong>${h(ch.name)}</strong><p>${h(
                items
                  .filter((t) => !t.done)
                  .map((t) => t.title)
                  .join(", ") || "Complete",
              )}</p></div>${actions ? btn("Update progress", "track:" + i) : ""}</div>`,
          )
          .join("")}`;
    }
  }
  const menu = `<button type="button" data-action="menu" aria-label="Toggle navigation">${icon("PanelLeft")}</button><button type="button" data-action="sharePage" title="Copy page link" aria-label="Copy page link">${icon("Link")}</button>`;
  state.library={ch,items,current,path,entries}
  if(workspace.mode!=="admin"){
    if(workspace.mode==="teacher" && !workspace.allResources)
      return teachingPack({menu,select,c,state,path,entries,h,cloud,db});
    const source = /^https?:\/\//i.test(ch?.sourceUrl) ? ch.sourceUrl : "";
    const notes = (state.whole ? items : [current]).filter(t=>t?.detail?.concepts?.length);
    const caption = ch?.name.startsWith("Syllabus skills ·") ? "Language skills only · Prescribed texts pending"
      : /^Part [AB] ·/.test(ch?.name) ? "Selected vocational skills"
      : source.includes("//ncert.") || source.includes("//cbseacademic.") ? "Suggested learning paths" : "Syllabus sections";
    const sections = source.startsWith("https://ncert.nic.in/") ? ch.sections : null;
    const guide = source && (notes.length || sections?.length) ? `<details class="cxRecord"><summary>Study guide · Subtopics and concepts</summary>
      ${sections?.length ? `<h3>NCERT chapter sections</h3><ul>${sections.map(([page,label])=>`<li><a target="_blank" rel="noopener noreferrer" href="${h(source.split("#")[0])}#page=${Number(page)}">${h(label)} · p. ${Number(page)}</a></li>`).join("")}</ul>`:""}
      ${notes.map(t=>{
        const sub=t.detail.subtopics?.filter(label=>label!==t.title) || [];
        return `<p><strong>${h(t.title)}</strong>${sub.length?" · "+h(sub.join(" · ")):""}<br>Key concepts · ${h(t.concepts.join(" · "))}</p>`
      }).join("")}
      <small>${caption} · <a href="${h(source)}" target="_blank" rel="noopener noreferrer">${source.includes("//ncert.")?"NCERT contents":source.includes("//cbseacademic.")?"CBSE syllabus":"Source document"} ↗</a></small></details>` : "";
    return teacherHome({menu,select,tree,cloud,h,icon,completed,total:all.length,c,state,ref,guide,update})
  }
  return `<div class="cx">
    <div class="cxSteps">${menu}${select}</div>
    <div class="cxBar"><div class="row">${symbol(c)}<h2>${h(c.subject)}</h2><small>${h(db.year)}</small></div>
    <div class="row"><button data-coverage>Content coverage</button>${actions && ch ? `<button class="primary" data-cx="generate">${icon("Sparkles")}Generate with AI</button>` : ""}</div></div>
    ${update ? `<div class="cxSource"><span>CBSE study guide · ${update.count} missing chapters and additional topic details</span>${btn("Add missing content","extendCBSE","Plus","primary")}</div>` : ""}
    ${c.catalogue ? `<div class="cxSource"><span>${c.reference ? "Review the curriculum before teaching." : "Grade-band suggestions. Check against your syllabus."} ${ref}</span>${editable ? btn("Add to workspace", "useSubject", "Plus", "primary") : ""}</div>` : ""}
    <div class="cxMain ${state.hidden ? "cxWide" : ""}">
      <nav class="cxPanel" aria-label="Syllabus"><div class="row"><strong>Syllabus</strong>${call("", "fold", "PanelLeft")}</div>
        <small>${suggestions.length ? "" : chapters.length + (chapters.length === 1 ? " chapter · " : " chapters · ")}${all.length} ${all.length === 1 ? "topic" : "topics"}</small><progress max="${all.length || 1}" value="${completed}"></progress>
        ${tree}${actions ? btn("Add chapter", "chapter", "Plus") : ""}
      </nav>
      <div class="cxWork"><div class="cxTabs"><button data-cx="unfold" aria-label="Show syllabus">${icon("PanelLeft")}</button>${tabs.map((t, i) => `<button data-tab="${i}" ${active(i === state.tab)}>${icon(tabIcons[i])}${t}</button>`).join("")}</div>
      <div class="cxPane">${pane()}</div></div>
    </div></div>`;
}

export function bindCurriculum(root, { course, pick, render, generate, mind,...helpers }) {
  const state = workbench(course);
  const cx = root.querySelector(".cx");
  cx.querySelector("[data-coverage]")?.addEventListener("click",async()=>{
    const {coverageDashboard}=await import("./pack-coverage.js")
    coverageDashboard({...state.library,c:course,cloud:helpers.cloud,h:helpers.esc,render})
  })
  for (const el of cx.querySelectorAll("[data-course-step]"))
    el.onchange = () => pick(+el.value);
  bindTrail(cx, state.library?.path);
  if(cx.classList.contains("tp")){
    return bindPack(cx,course,state,{...helpers,render,pick,library(target,row){
      if(!target){
        workspace.allResources=true;
        render();
        return;
      }
      const view=workbench(target);
      view.restorePack=row;
    }});
  }
  if(workspace.mode!=="admin")bindTeacher(cx,course,state,render,{...helpers,mind})
  if(workspace.mode==="teacher"&&cx.querySelector("[data-pack-open]")){
    const link=cx.querySelector("[data-pack-open]");
    link.onclick=()=>{
      state.packChapter=state.chapter;
      state.packTopic=-1;
      state.week=null;
      state.entireSubject=false;
      workspace.allResources=false;
      render();
    };
  }
  function show(tab) {
    state.tab = tab;
    const scroll = cx.querySelector(".cxPanel").scrollTop;
    render();
    root.querySelector(".cxPanel").scrollTop = scroll;
    root
      .querySelector(".cxTabs [aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (matchMedia("(max-width:720px)").matches && (tab !== 0 || workspace.mode === "teacher"))
      root.querySelector(".cxWork").scrollIntoView();
    else window.scrollTo(0, 0);
  }
  cx.querySelectorAll(".cxPanel summary").forEach(
    (el, i) =>
      (el.onclick = (e) => {
        e.preventDefault();
        if (state.chapter === i && !state.folded && (workspace.mode==="admin"||state.whole)) {
          state.folded = true;
          el.parentElement.open = false;
          return;
        }
        Object.assign(state, { chapter: i, topic: 0, folded: false,whole:true,study:undefined });
        show(0);
      }),
  );
  cx.onclick = (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const { tab, topic, cx: action, concept } = button.dataset;
    if (tab !== undefined) return show(+tab);
    if (topic) {
      const [i, j] = topic.split(":").map(Number);
      Object.assign(state, { chapter: i, topic: j, folded: false,whole:false,study:undefined });
      show(0);
      if (matchMedia("(max-width:720px)").matches)
        root.querySelector(".cxWork").scrollIntoView();
    }
    if (action === "fold" || action === "unfold") {
      state.hidden = action === "fold";
      cx.querySelector(".cxMain").classList.toggle("cxWide", state.hidden);
    }
    if (action === "generate" || concept) generate(concept);
    if (action === "mind") mind(button);
  };
}
import {workspace,teacherHome,bindTeacher} from "./teacher.js";
