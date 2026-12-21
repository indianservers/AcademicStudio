import {
  createElement,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Download,
  Folder,
  UserRound,
  Eye,
  Check,
  Presentation,
  Network,
  ClipboardList,
  House,
  Layers,
  NotebookPen,
  BookText,
  Menu,
  X,
} from "lucide";
import {
  toolbar,
  planWeek,
  customize,
  present,
  historyLog,
} from "./pack-tools.js";
import {
  resources,
  extended,
  presets,
  teacherOnly,
  scopedEntries,
  entryName,
  levelTask,
  resourceIds,
} from "./pack-model.js";
import { scopeFor } from "./materials.js";
import { loadCurriculumLibrary } from "./curriculum-library.js";
import { practiceFor, supportsPractice } from "./school-practice.js";
import { openWorksheet } from "./worksheet-generator.js";
import { subjectIcon } from "./subject-icons.js";

import { paginate, downloadPack } from "./teaching-pack-export.js";
import "./teaching-pack.css";
import { planContext, loadOptions, makePages } from "./lesson-document.js";
import { openLesson } from "./lesson-viewer.js";
import { aimerPanel } from "./catalog/aimer-ui.js";

const svg = (shape) => {
  const e = createElement(shape);
  e.setAttribute("aria-hidden", "true");
  return e.outerHTML;
};
const definitions = [
  ["Teaching plan", 0, NotebookPen, "#dceeff", ["PDF / DOCX", "PDF", "DOCX"]],
  ["Teacher reference notes", 21, BookText, "#d5fcf2", ["PDF", "DOCX"]],
  ["Classroom presentation", 2, Presentation, "#eee6ff", ["PPTX", "PDF"]],
  ["Visual mind map", 5, Network, "#d1f8ee", ["PDF"]],
  ["Student workbook", 3, BookOpen, "#eae3ff", ["PDF", "DOCX"]],
  ["Practice worksheet", 1, ClipboardList, "#fff2db", ["PDF", "DOCX"]],
  ["Homework sheet", 11, House, "#edfacc", ["PDF", "DOCX"]],
  ["Question bank", 4, Layers, "#deefff", ["DOCX", "PDF"]],
];
const extraNames = [
  ...extended.slice(0, 4).map((x) => x[0]),
  "Solved examples",
  "Classroom activity",
  "Interactive quiz",
  "Revision notes",
  "Remedial exercises",
  "Exit assessment",
  "Mock test",
];
extraNames.forEach((title, j) =>
  definitions.push([
    title,
    resourceIds[8 + j],
    [ClipboardList, Layers, BookOpen, NotebookPen][j % 4],
    ["#dceeff", "#d5fcf2", "#eee6ff"][j % 3],
    ["PDF", "DOCX"],
  ]),
);
const sections = [
  ["Before class", [0, 1, 8, 9, 10, 11]],
  ["In the classroom", [2, 3, 4, 12, 13, 14]],
  ["After class", [5, 6, 7, 15, 16, 17, 18]],
];
const cover = (i) =>
  `<span class="tpCover tpCover${i}" style="--tint:${definitions[i][3]}" aria-hidden="true">${definitions[i][0]}${svg(definitions[i][2])}</span>`;

export function teachingPack({
  menu,
  select,
  c,
  state,
  path,
  entries,
  h,
  cloud,
  db,
}) {
  const chapters = entries.length
    ? entries
    : [{ ch: { name: c.subject }, items: [] }];
  if (state.restorePack) {
    state.entireSubject = !!state.restorePack.entireSubject;
    state.week = state.restorePack.week || null;
    state.packTopic = state.restorePack.topic ?? -1;
    state.packChapter = chapters.findIndex(
      (entry) => entry.ch.name === state.restorePack.chapter,
    );
    (state.packSettings ??= new Map()).set(
      state.restorePack.selectionId || state.restorePack.id,
      state.restorePack.settings,
    );
    delete state.restorePack;
  }
  if (!chapters[state.packChapter]) state.packChapter = 0;
  const entireSubject = !!state.entireSubject && chapters.length > 1;
  const { ch, items } = entireSubject
    ? { ch: { name: c.subject }, items: [] }
    : chapters[state.packChapter];
  const week = state.week;
  const topic = items[state.packTopic];
  const suggested = entries.length === 1 && ch.name === "Suggested topics";
  const subjectView = entireSubject || !entries.length || suggested;
  const description = week?.length
    ? week.length + " lessons · " + week[0].date
    : topic
      ? ch.name + " · " + topic.title
      : entireSubject
        ? chapters.length + " chapters"
        : suggested
          ? "Suggested topics · Check against your syllabus"
          : !entries.length
            ? "Subject template · No chapters mapped"
            : ch.name;
  const grade = path.find((p) => p.label === "Class")?.value;
  const parts = path
    .slice(2)
    .filter((p) => p.value !== "Not specified")
    .map(({ label, value }) =>
      /^\d+$/.test(value) ? label + " " + value : value,
    );
  const subtitle = [
    ...(grade ? [grade + " " + c.subject] : [c.subject, ...parts]),
    path[1].value,
  ]
    .filter((value) => value && value !== "Not specified")
    .join(" · ");
  state.packContext = {
    chapters,
    ch,
    items,
    path,
    subtitle,
    db,
    entireSubject,
  };
  return `<div class="cx tp">
 <div class="tpTop"><div class="row">${menu}
 <button class="tpBrand" data-pack="library" aria-label="Academic Studio home">${svg(BookOpen)}<span>Academic Studio<small>by Indian Servers</small></span></button></div>
 <div class="cxSteps">${select}</div>
 <div class="tpMenus"><button data-pack="saved" aria-label="Saved Resources">${svg(Folder)}<span>Saved Resources</span>${svg(ChevronDown)}</button>
 <button data-pack="account" aria-label="Account menu">${svg(UserRound)}</button></div>
 </div>
 <div class="tpLayout">
 <nav class="tpRail" aria-label="Chapters"><h2>Chapters</h2>
 ${chapters.map(({ ch }, i) => `<button data-chapter="${i}" aria-current="${!entireSubject && i === state.packChapter}"><span>${i + 1}.</span>${h(ch.name)}${svg(!entireSubject && i === state.packChapter ? ChevronRight : ChevronDown)}</button>`).join("")}
 ${chapters.length > 1 ? `<button data-chapter="all" aria-current="${entireSubject}">${svg(Layers)}All chapters ${svg(ChevronRight)}</button>` : ""}</nav>
 <div class="tpBody">
 <nav class="tpCrumb courseTrail" aria-label="Breadcrumb"><button data-pack="chapters" aria-label="Choose chapter">${svg(Menu)}</button><button data-pack="library">${svg(ArrowLeft)}All resources</button><span data-trail-steps></span><button data-trail-subject>${h(c.subject)}</button>${subjectView ? "" : `<b>${h(ch.name)}</b>`}${topic ? `<b>${h(topic.title)}</b>` : ""}</nav>
 <div class="tpTitle"><div><h1>${week?.length ? "Weekly" : topic ? "Topic" : subjectView ? "Subject" : "Chapter"} Teaching Pack</h1><p>${h(description)} · ${h(subtitle)}</p></div>
 <button data-pack="complete">${svg(Download)}Download complete pack</button></div>
 ${toolbar(chapters, state, h)}
 ${week?.length || entireSubject ? "" : aimerPanel(c, ch, items, topic, h)}
 <div class="tpGrid">
 <div class="tpList">
 <div class="tpRow tpLabels"><input type="checkbox" aria-label="Select all resources" id="tpAll" checked><label for="tpAll">Select all <span id="packTotal">(8 resources)</span></label><span>Length</span><span>Format</span><span>Preview</span></div>
 ${sections
   .map(
     ([name, indices], section) =>
       `<h3>${name} <span data-section="${section}"></span><button data-more="${section}" aria-expanded="false">More +</button></h3>${indices
         .map((i) => {
           const [title, , , , formats] = definitions[i];
           return `<div class="tpRow" data-section-row="${section}" ${i >= 8 ? "hidden" : ""}><input type="checkbox" id="tp${i}" data-item="${i}" ${i < 8 ? "checked" : ""}>
 <label for="tp${i}">${cover(i)}<span>${title}${i === 7 ? "<span data-answers> with answers</span>" : ""}<small data-origin></small></span></label>
 <span data-length></span><select aria-label="${title} format" data-format="${i}">${formats.map((f) => `<option>${f}</option>`).join("")}</select>
 <button data-view="${i}" aria-label="Preview ${title}">${svg(Eye)}<span>Preview</span></button></div>`;
         })
         .join("")}`,
   )
   .join("")}
 </div>
 <div class="tpSummary"><h2>Pack summary</h2>
 <div class="tpCount">${svg(Check)}<strong aria-live="polite"></strong></div>
 <div class="tpBooks" aria-hidden="true">${[0, 2, 4, 7].map(cover).join("")}<div class="tpFront"><strong>${h(ch.name)}</strong>Teaching Pack<small>${h(subtitle)}</small>${/math/i.test(c.subject) ? "<b>π</b>" : subjectIcon(c)}</div></div>
 <label>${path.some((p) => p.label === "University") ? "Institution" : "School"} name <span>(optional)</span><input id="tpSchool" placeholder="Enter name" maxlength="100" value="${h(c.institution || db.name || "")}"></label>
 <label>Language<select id="tpLanguage">${["English", "Hindi", "Telugu", "Tamil", "Kannada", "Malayalam", "Marathi", "Bengali", "Gujarati", "Urdu"].map((v) => `<option>${v}</option>`).join("")}</select></label>
 <label class="tpChoice"><input id="tpKeys" type="checkbox" checked>Include answer keys</label>
 <fieldset><legend>Output</legend>
 <label class="tpChoice"><input type="radio" name="tpOutput" value="zip" checked>ZIP file – all original documents</label>
 <label class="tpChoice"><input type="radio" name="tpOutput" value="pdf">Combined printable PDF</label></fieldset>
 <button data-pack="quiz">Run interactive quiz</button>
 <div role="status"></div>
 <button data-pack="download">${svg(Download)}Download teaching pack</button>
 <button data-pack="save">Save pack</button>
 </div></div></div></div></div>`;
}

// Only strip a clearly marked end section. Older published banks can interleave
// questions and solutions, so their unmarked text is not a safe student copy.
function beforeKey(body) {
  return body
    .split(
      /\r?\n[ \t]*(?:#{1,6}[ \t]*)?\**(?:teacher guide|answer keys?|self-check)\**[ \t]*:?\**[ \t]*(?:\r?\n|$)/i,
      1,
    )[0]
    .trimEnd();
}
function documents(c, context, keys, cloud, published, profile, catalogue) {
  const { ch, items } = context;
  const topics = (
    items.length ? items : [{ title: ch.name, concepts: [] }]
  ).map((t) => {
    const note =
      t.node?.verified || (t.detail?.definition ? t.detail : t.sample);
    return {
      ...t,
      sample: note
        ? {
            definition: note.definition || "",
            explanation: note.explanation || "",
            check: note.check,
            example: note.example || "",
          }
        : undefined,
    };
  });
  const { pack: built, ready } = resources(
    c,
    ch,
    topics,
    context.target ? topics[0] : null,
    profile,
    catalogue,
  );
  const focus = context.target?.title || ch.name;
  const lessons = context.target
    ? []
    : (c.lessons || [])
        .filter((l) => l.approved && l.chapter === ch.name)
        .map((l) => l.body);
  const bank =
    context.target || cloud.role === "Viewer"
      ? []
      : (c.questions || []).filter((q) => q.approved && q.chapter === ch.name);
  return definitions.map(([title, id], i) => {
    let body = published[id]?.body || built[id];
    let fallback = false;
    if (i === 0 && !published[id] && lessons.length)
      body = lessons.join("\n\n") + "\n\n" + body;
    if (i === 7 && !published[id]) {
      const pairs = beforeKey(built[4]).split(/\n\n(?=\d+\. )/);
      if (!keys && !built[4].includes("Teacher guide"))
        body = pairs.map((pair) => pair.split("\n")[0]).join("\n\n");
      else if (!keys) body = beforeKey(body);
      body += bank
        .map(
          (q, j) =>
            "\n\n" +
            (pairs.length + j + 1) +
            ". " +
            q.text +
            "\n" +
            [...(q.options || []), keys ? q.answer : ""]
              .filter(Boolean)
              .join("\n"),
        )
        .join("");
    }
    if (!keys) {
      if (published[id] && [1, 3, 4, 8, 11, 15, 19, 20].includes(id)) {
        const student = beforeKey(body);
        if (!student.trim() || student === body.trimEnd()) {
          fallback = true;
          body =
            i === 7
              ? built[4]
                  .split(/\n\n(?=\d+\. )/)
                  .map((pair) => pair.split("\n")[0])
                  .join("\n\n")
              : built[id];
        }
      }
      body = beforeKey(body).replace(/^Look for · .*$/gm, "");
    }
    if (
      keys &&
      i === 6 &&
      !published[id] &&
      !ready &&
      built[1].includes("Teacher guide")
    )
      body += "\n\n" + built[1].slice(built[1].indexOf("Teacher guide"));
    if (!keys) body = body.replace(/^Award .*per question\.$/gm, "");
    if (!import.meta.env.LOCAL_STUDIO && [4, 5, 6, 7, 16].includes(i) && profile.level) {
      const [work, ...key] = body.split(/\nTeacher guide\n/);
      body = [work + "\n\n" + levelTask(profile.level, focus), ...key].join(
        "\nTeacher guide\n",
      );
    }
    return {
      origin:
        ready && id < 15
          ? catalogue?.label(ch)?.split(" · ")[0] || "NCERT-based"
          : topics.every((t) => t.node?.verified)
            ? "Verified source"
            : "Template",
      title: title + (i === 7 && keys ? " with answers" : ""),
      body,
      kind: i,
      fallback,
      version: fallback ? null : published[id]?.version,
      topics:
        i === 3 && !published[id]
          ? topics.map((t) => [
              t.title,
              ...t.concepts,
              ...(t.detail?.subtopics || []),
            ])
          : null,
    };
  });
}
export function bindPack(
  root,
  c,
  state,
  { render, pick, cloud, esc: h, library },
) {
  const context = state.packContext;
  const { ch, path, subtitle, db, entireSubject } = context;
  delete context.db;
  const rail = root.querySelector(".tpRail");
  const active = rail.querySelector('[aria-current="true"]');
  if (active.offsetTop + active.offsetHeight > rail.clientHeight)
    rail.scrollTop = active.offsetTop - rail.clientHeight / 2;
  const $ = (s) => root.querySelector(s),
    all = (s) => [...root.querySelectorAll(s)];
  const inputs = definitions.map((_, i) => $("#tp" + i)),
    formats = definitions.map((_, i) => $('[data-format="' + i + '"]')),
    status = $("[role=status]");
  const chapters = scopedEntries(
    context.chapters,
    state.packChapter,
    state.packTopic,
    state.week,
    entireSubject,
  );
  const multi = entireSubject || !!state.week?.length;
  const scopeSelect = $("#packScope");
  scopeSelect.value = state.week?.length
    ? "week"
    : entireSubject
      ? "all"
      : String(chapters[0]?.target ? state.packTopic : -1);
  if (!chapters.length) {
    status.textContent =
      "This selection has changed. Choose a chapter to continue.";
    return;
  }
  const packLabel = state.week?.length
    ? "Week of " + state.week[0].date
    : entireSubject
      ? "All chapters"
      : entryName(chapters[0]);
  let profile = {},
    edits = {},
    plansByLesson = {},
    expanded = new Set(),
    previousKeys = true;
  const edition = $("#packEdition"),
    preset = $("#packPreset");
  let exercises=[];
  function lesson(j, opts) {
    const ctx = planContext({
      c,
      ...chapters[j],
      path,
      cloud,
      published: published[j]?.[0],
      school: opts.school,
    });
    const settings = {
      ...loadOptions(ctx),
      ...(profile.duration
        ? {
            duration: profile.duration,
            method: profile.method,
            ability:
              profile.level === "Advanced"
                ? "Extension"
                : profile.level === "Foundation"
                  ? "Foundation"
                  : "Mixed ability",
          }
        : {}),
      ...plansByLesson[j],
      ...(chapters[j].date ? { date: chapters[j].date } : {}),
      keys: opts.keys,
      header: !!opts.school,
      school: opts.school,
    };
    ctx.practice=exercises[j];
    ctx.packOptions = settings;
    ctx.onPackChange = (next) => {
      plansByLesson[j] = structuredClone(next);
    };
    return { ctx, opts: settings, pages: makePages(ctx, settings) };
  }
  const shelf =
    "teaching-packs:" +
    JSON.stringify([cloud.user?.uid || "local", cloud.owner || "local"]);
  const identity = (course) =>
    JSON.stringify([
      course.bankId || course.mappingId,
      course.board,
      course.authority,
      course.grade,
      course.subject,
      course.term,
      course.branch,
      course.stream,
      course.regulation,
      course.courseCode,
    ]);
  const id = JSON.stringify([
    identity(c),
    state.week?.length
      ? chapters.map(entryName)
      : entireSubject
        ? null
        : entryName(chapters[0]),
  ]);
  const history = historyLog(shelf, packLabel + " · " + subtitle, dialog, h);
  const saved = () => JSON.parse(localStorage.getItem(shelf) || "[]");
  const settings = () => ({
    items: inputs.map((el) => el.checked && !el.disabled),
    profile,
    edits,
    plansByLesson,
    edition: edition.value,
    preset: preset.value,
    formats: formats.map((el) => el.value),
    school: $("#tpSchool").value,
    language: $("#tpLanguage").value,
    keys: $("#tpKeys").checked,
    output: $("[name=tpOutput]:checked").value,
  });
  const draft = (state.packSettings ??= new Map());
  const old =
    draft.get(id) ||
    saved().find((r) => (r.selectionId || r.id) === id)?.settings;
  if (old) {
    plansByLesson = old.plansByLesson || {};
    profile = old.profile || {};
    edits = old.edits || {};
    edition.value = old.edition || "Teacher";
    preset.value = old.preset || "Essentials";
    inputs.forEach((el, i) => {
      el.checked = old.items[i];
      if (old.formats[i]) formats[i].value = old.formats[i];
    });
    $("#tpSchool").value = old.school;
    $("#tpLanguage").value = old.language;
    $("#tpKeys").checked = old.keys;
    if (old.output === "pdf") $('[value="pdf"]').checked = true;
  }
  const editKey = (j, i, o) =>
    JSON.stringify([j, i, o.edition, o.keys, o.language, profile.level]);
  function showOptions() {
    const student = edition.value === "Student";
    $("#tpKeys").disabled = student;
    if (student) $("#tpKeys").checked = false;
    for (const [section, [, ids]] of sections.entries()) {
      const isOpen =
        expanded.has(section) ||
        ids.some(
          (i) =>
            i >= 8 && inputs[i].checked && !(student && teacherOnly.has(i)),
        );
      const toggle = $('[data-more="' + section + '"]');
      toggle.textContent = isOpen ? "Fewer −" : "More +";
      toggle.setAttribute("aria-expanded", isOpen);
      let count = 0;
      for (const i of ids) {
        inputs[i].disabled = (student && teacherOnly.has(i)) ||
          (import.meta.env.LOCAL_STUDIO && !published.some(row=>row[definitions[i][1]]));
        const row = inputs[i].closest(".tpRow");
        row.hidden = inputs[i].disabled || (!import.meta.env.LOCAL_STUDIO && !isOpen && i >= 8);
        if (!row.hidden) count++;
      }
      const heading = toggle.parentElement;
      if (import.meta.env.LOCAL_STUDIO) {
        toggle.hidden = true;
      } else if (student && section === 0) {
        inputs[8].closest(".tpRow").hidden = false;
        count = 1;
        toggle.hidden = true;
      } else toggle.hidden = false;
      heading.hidden = import.meta.env.LOCAL_STUDIO ? count===0 :
        student &&
        section === 0 &&
        !(isOpen || ids.some((i) => !teacherOnly.has(i)));
      $('[data-section="' + section + '"]').textContent = "(" + count + ")";
    }
  }
  let catalogue,
    cachedKeys,
    published = [],
    docs = [],
    loading = true,
    busy = false;
  function refresh() {
    showOptions();
    const opts = settings(),
      n = opts.items.filter(Boolean).length;
    const total = inputs.filter((el) => !el.closest(".tpRow").hidden).length;
    $("#packTotal").textContent = "(" + total + " resources)";
    $("#tpAll").checked = n === total && n > 0;
    $("#tpAll").indeterminate = n > 0 && n < total;
    $(".tpCount strong").textContent =
      n +
      " resource" +
      (n === 1 ? "" : "s") +
      " selected" +
      (state.week?.length
        ? " per lesson"
        : entireSubject
          ? " per chapter"
          : "");
    $("[data-answers]").hidden = !opts.keys;
    if (cachedKeys !== opts.keys) {
      docs = chapters.map((entry, j) =>
        documents(
          c,
          entry,
          opts.keys,
          cloud,
          published[j] || {},
          profile,
          catalogue,
        ),
      );
      cachedKeys = opts.keys;
    }
    if (opts.language !== "English") docs.forEach((row) => delete row[0].plan);
    if (opts.language === "English")
      docs.forEach((row, j) => (row[0].plan = lesson(j, opts)));
    all("[data-length]").forEach((el) => {
      const i = +el.parentElement.querySelector("[data-item]").dataset.item;
      const badge = el.parentElement.querySelector("[data-origin]");
      const approved = docs.filter((row) => row[i].version).length;
      const replacements = docs.filter((row) => row[i].fallback).length;
      badge.textContent = replacements
        ? (entireSubject ? replacements + " chapters · " : "") +
          "Template · No separate key"
        : approved
          ? entireSubject
            ? approved + " of " + docs.length + " published"
            : "Published · v" + docs[0][i].version
          : "";
      if (!badge.textContent)
        badge.textContent = [...new Set(docs.map((row) => row[i].origin))].join(
          " · ",
        );
      if (docs.some((_, j) => edits[editKey(j, i, opts)]))
        badge.textContent = "Edited copy";
      badge.classList.toggle("tpFallback", replacements > 0);
      const unit =
        i === 7
          ? "question"
          : i === 2 && opts.output === "zip" && formats[i].value === "PPTX"
            ? "slide"
            : "page";
      const count = docs.reduce((total, chapterDocs) => {
        const original = chapterDocs[i],
          edited = edits[editKey(docs.indexOf(chapterDocs), i, opts)];
        const d = edited ? { body: edited } : original;
        return (
          total +
          (unit === "question"
            ? (beforeKey(d.body).match(/^\d+[.)]\s+/gm) || []).length
            : unit === "slide"
              ? d.body.split(/\n\s*\n/).length
              : (d.plan?.pages.length ?? (d.pages ??= paginate(d).length)))
        );
      }, 0);
      el.textContent = count
        ? count + " " + unit + (count === 1 ? "" : "s")
        : "—";
      formats[i].disabled = opts.output === "pdf" || !inputs[i].checked;
    });
    $("[data-pack=download]").disabled = !n || busy || loading;
    $("[data-pack=complete]").disabled = busy || loading || !total;
    all("[data-pack=present],[data-pack=quiz]").forEach(
      (el) => (el.disabled = busy || loading),
    );
    all("[data-view]").forEach((el) => (el.disabled = busy || loading));
    if(import.meta.env.LOCAL_STUDIO){
      $("[data-pack=present]").disabled ||= inputs[2].disabled;
      $("[data-pack=quiz]").disabled ||= inputs[14].disabled;
    }
    $("[data-pack=save]").disabled = !n || busy;
  }
  refresh();
  {
    status.textContent = "Checking shared resources…";
    loadCurriculumLibrary(c)
      .then(async (data) => {
        catalogue = data;
        if(supportsPractice(c)&&!import.meta.env.LOCAL_STUDIO){
          exercises=await Promise.all(chapters.map(({ch,target})=>practiceFor(c,ch,target,data)));
          if(!rail.isConnected||root.querySelector(".tpRail")!==rail)return null;
          const actions=document.createElement("div");
          actions.className="wsActions";
          actions.innerHTML='<button type="button">Worksheet generator</button>';
          actions.firstChild.onclick=()=>openWorksheet(exercises,h);
          $("[data-view='1']").closest(".tpRow").after(actions);
        }
        cachedKeys = undefined;
        return cloud.user ? import("./publication.js") : null;
      })
      .then(async (m) => {
        if (import.meta.env.LOCAL_STUDIO) {
          const {localApproved}=await import("./local-library/client.js");
          return localApproved(chapters.map(entry=>scopeFor(c,path,entry.ch,entry.target)));
        }
        if (!m) return [];
        const rows = [];
        for (let offset = 0; offset < chapters.length; offset += 6) {
          if (!root.isConnected) return [];
          rows.push(
            ...(await Promise.all(
              chapters
                .slice(offset, offset + 6)
                .map((entry) =>
                  m.published(scopeFor(c, path, entry.ch, entry.target)),
                ),
            )),
          );
        }
        return rows;
      })
      .then((data) => {
        published = data;
        cachedKeys = undefined;
        status.textContent = import.meta.env.LOCAL_STUDIO ? data.some(row=>Object.keys(row).length)
          ? "Only approved MySQL resources are available here."
          : "No approved MySQL resources for this selection yet." : "";
        if(import.meta.env.LOCAL_STUDIO && !old){
          preset.value="Complete Chapter";
          inputs.forEach(el=>el.checked=true);
        }
      })
      .catch(() => {
        status.textContent =
          import.meta.env.LOCAL_STUDIO ? "Local MySQL is unavailable." : "Shared library unavailable. Using local materials.";
      })
      .finally(() => {
        loading = false;
        if (root.isConnected) refresh();
      });
  }
  function weekDialog() {
    planWeek(dialog, h, context.chapters, state, (week) => {
      state.week = week;
      state.entireSubject = false;
      state.packTopic = -1;
      state.packChapter = week[0].chapter;
      render();
    });
  }
  function remember() {
    refresh();
    draft.set(id, settings());
  }
  root.onchange = (e) => {
    if (e.target.matches("[data-course-step]")) return;
    if (e.target === scopeSelect) {
      const next = scopeSelect.value;
      if (next === "week") {
        scopeSelect.value = state.week?.length
          ? "week"
          : entireSubject
            ? "all"
            : String(state.packTopic ?? -1);
        weekDialog();
        return;
      }
      state.week = null;
      state.entireSubject = next === "all";
      state.packTopic = state.entireSubject ? -1 : +next;
      render();
      return;
    }
    if (e.target === preset && presets[preset.value]) {
      const selected = presets[preset.value];
      edition.value =
        preset.value === "Student Study Pack" ? "Student" : "Teacher";
      expanded.clear();
      inputs.forEach((el, i) => (el.checked = selected.includes(i)));
      $("#tpKeys").checked = edition.value === "Teacher";
    }
    if (e.target === edition) {
      if (edition.value === "Student") previousKeys = $("#tpKeys").checked;
      else $("#tpKeys").checked = previousKeys;
    }
    if (e.target.id === "tpAll" || inputs.includes(e.target))
      preset.value = "Custom";
    if (e.target.id === "tpAll")
      inputs.forEach((el) => {
        if (!el.closest(".tpRow").hidden) el.checked = e.target.checked;
      });
    status.textContent =
      $("#tpLanguage").value === "English"
        ? ""
        : "Translation uses AI on preview or download and requires sign-in.";
    remember();
  };
  $("#tpSchool").oninput = () => draft.set(id, settings());
  function dialog(title, html) {
    const dlg = document.createElement("dialog");
    dlg.className = "tpDialog";
    dlg.innerHTML = `<div class="row"><h2>${h(title)}</h2><button aria-label="Close">${svg(X)}</button></div>${html}`;
    document.body.append(dlg);
    dlg.querySelector("button").onclick = () => dlg.close();
    dlg.onclose = () => dlg.remove();
    dlg.showModal();
    return dlg;
  }
  async function translate(doc, language) {
    if (language === "English") return doc;
    if (!cloud.user)
      throw Error("Sign in with an approved account for translation.");
    const res = await fetch("/api/draft", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + (await cloud.token()),
      },
      body: JSON.stringify({
        bank: false,
        phase3: "translation",
        language,
        text: doc.body,
      }),
    });
    const r = await res.json().catch(() => ({}));
    if (!res.ok || !r.data?.body)
      throw Error(r.error || "Translation unavailable.");
    return { ...doc, body: r.data.body, topics: null };
  }
  root.onclick = async (e) => {
    const b = e.target.closest("button");
    if (!b || busy) return;
    const { pack, view, chapter } = b.dataset;
    if (b.dataset.more != null) {
      const section = +b.dataset.more;
      if (b.getAttribute("aria-expanded") === "true") {
        expanded.delete(section);
        if (
          sections[section][1].some(
            (i) => i >= 8 && inputs[i].checked && !inputs[i].disabled,
          )
        ) {
          status.textContent =
            "Clear extra selections in this group to collapse it.";
          return;
        }
      } else expanded.add(section);
      refresh();
      return;
    }
    if (pack === "week") return weekDialog();
    if (pack === "history") return history.show();
    if (pack === "custom")
      return customize(dialog, h, profile, "", (data) => {
        for (const plan of Object.values(plansByLesson)) {
          delete plan.duration;
          delete plan.method;
          delete plan.ability;
        }
        profile = data;
        cachedKeys = undefined;
        remember();
        status.textContent =
          data.duration + " minutes · " + data.method + " · " + data.level;
      });
    if (chapter != null) {
      state.week = null;
      state.packTopic = -1;
      state.entireSubject = chapter === "all";
      if (!state.entireSubject) state.packChapter = +chapter;
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (pack === "chapters") return $(".tpRail").classList.toggle("tpOpen");
    if (pack === "library") {
      state.chapter = Math.min(
        state.packChapter,
        Math.max(0, state.library.entries.length - 1),
      );
      state.topic = state.packTopic >= 0 ? state.packTopic : 0;
      state.whole = !(state.packTopic >= 0);
      state.folded = false;
      library();
      return;
    }
    if (pack === "account") {
      dialog(
        "Academic Studio",
        `<div class="tpOptions">${!cloud.user || cloud.role === "Owner" || cloud.publisher ? '<button data-action="mode:admin">Administration</button>' : ""}<button data-action="auth">${cloud.user ? "Sign out" : "Google sign-in"}</button></div>`,
      ).addEventListener("click", function (e) {
        if (e.target.closest("[data-action]")) this.close();
      });
      return;
    }
    const opts = settings();
    try {
      if (pack === "save") {
        const row = {
          id: JSON.stringify([id, opts.edition]),
          selectionId: id,
          course: identity(c),
          chapter: ch.name,
          entireSubject,
          topic: state.packTopic,
          week: state.week,
          label: packLabel + " · " + subtitle + " · " + opts.edition,
          updated: Date.now(),
          settings: opts,
        };
        localStorage.setItem(
          shelf,
          JSON.stringify([
            row,
            ...saved().filter(
              (r) =>
                r.id !== row.id && !(r.id === id && opts.edition === "Teacher"),
            ),
          ]),
        );
        status.textContent = "Pack settings saved on this device.";
        if (cloud.user) {
          await (await import("./pack-cloud.js")).savePack(cloud, row);
          status.textContent = "Pack saved on this device and in your account.";
        }
        return;
      }
      if (pack === "saved") {
        let rows = saved();
        if (cloud.user) {
          try {
            const remote = await (
              await import("./pack-cloud.js")
            ).savedPacks(cloud);
            const byId = new Map(rows.map((r) => [r.id, r]));
            for (const r of remote)
              if (!byId.has(r.id) || (byId.get(r.id).updated || 0) < r.updated)
                byId.set(r.id, r);
            rows = [...byId.values()].sort((a, b) => b.updated - a.updated);
          } catch {
            status.textContent =
              "Cloud saves unavailable. Showing this device.";
          }
        }
        const dlg = dialog(
          "Saved Resources",
          `<div class="tpOptions">${rows.map((r, i) => `<button data-restore="${i}">${h(r.label)}</button>`).join("") || "<p>No saved packs on this device yet.</p>"}</div>`,
        );
        dlg.onclick = (e) => {
          const el = e.target.closest("[data-restore]");
          if (!el) return;
          const row = rows[+el.dataset.restore],
            index = db.courses.findIndex(
              (course) => identity(course) === row.course,
            );
          if (index < 0) {
            el.textContent = "Course no longer available";
            return;
          }
          dlg.close();
          library(db.courses[index], row);
          pick(index);
        };
        return;
      }
      if (loading) return;
      busy = true;
      refresh();
      const selected = docs.flatMap((chapterDocs, j) =>
        chapterDocs
          .map((d, i) => ({
            ...d,
            format: opts.formats[i],
            chapter: entryName(chapters[j]),
            j,
            editKey: editKey(j, i, opts),
            folder: multi
              ? String(j + 1).padStart(2, "0") + " - " + entryName(chapters[j])
              : null,
          }))
          .filter(
            (d, i) =>
              (!import.meta.env.LOCAL_STUDIO || (d.version && !d.fallback)) &&
              !inputs[i].disabled &&
              (pack === "present"
                ? i === 2
                : pack === "quiz"
                  ? i === 14
                  : view != null
                    ? +view === i
                    : pack === "complete" || opts.items[i]),
          ),
      );
      const replacements = selected.filter((file) => file.fallback);
      if (
        view == null &&
        replacements.length &&
        !confirm(
          "Answers cannot be separated from " +
            replacements.length +
            " published resources. Download practice templates with different questions for those resources?\n\n" +
            replacements
              .slice(0, 6)
              .map((d) => d.chapter + " · " + d.title)
              .join("\n"),
        )
      )
        return;
      if (
        opts.language !== "English" &&
        cloud.user &&
        !confirm(
          "Translate " +
            selected.length +
            " documents? This sends the selected material to OpenAI.",
        )
      )
        return;
      const files = [];
      for (const d of selected) {
        if (!root.isConnected) return;
        status.textContent =
          opts.language === "English"
            ? "Preparing resources…"
            : "Translating " + d.title + "…";
        const edit = edits[d.editKey];
        files.push(
          edit
            ? { ...d, body: edit, topics: null, edited: true }
            : await translate(d, opts.language),
        );
      }
      if (pack === "present" || pack === "quiz") {
        status.textContent = "";
        present(dialog, h, files, () =>
          history.record(pack === "quiz" ? "Quiz taught" : "Presented"),
        );
        return;
      }
      if (view != null) {
        const d = files[0];
        if (+view === 0) {
          status.textContent = "";
          const plans = files.map(
            (file, j) =>
              file.plan?.ctx ||
              planContext({
                c,
                ...chapters[j],
                path,
                cloud,
                translation: file.body,
                school: opts.school,
              }),
          );
          return openLesson(root, plans[0], {
            cloud,
            plans,
            format: d.format === "DOCX" ? "docx" : "pdf",
            afterClose: remember,
          });
        }
        const viewer = dialog(
          d.title,
          `<p>${h([opts.school, subtitle].filter(Boolean).join(" · "))}</p>${files.map((file) => `<h3>${h(file.chapter)}</h3><small>${file.fallback ? "Practice template · The published answers could not be separated. These questions may differ." : file.version ? (opts.language === "English" ? "Published material" : "Translated draft based on published material") + " · v" + h(file.version) : (file.edited ? "Edited copy" : h(file.origin)) + " · Review before teaching"}</small><div class="tpPreview">${h(file.body)}</div>`).join("")}`,
        );
        viewer.querySelectorAll(".tpPreview").forEach((el, index) => {
          const file = files[index];
          const edit = document.createElement("button");
          edit.textContent = file.edited ? "Edit saved copy" : "Edit copy";
          el.after(edit);
          edit.onclick = () => {
            const area = document.createElement("textarea");
            area.className = "packEdit";
            area.value = el.textContent;
            area.setAttribute("aria-label", "Edit " + d.title);
            el.replaceWith(area);
            area.focus();
            edit.textContent = "Apply edits";
            edit.onclick = () => {
              if (!area.value.trim()) return;
              edits[file.editKey] = area.value.trim();
              remember();
              viewer.close();
              status.textContent =
                "Edited copy ready. Save pack to keep your changes.";
            };
          };
        });
        status.textContent = "";
      } else {
        await downloadPack(
          files,
          opts,
          (state.week?.length
            ? packLabel
            : entireSubject || ch.name === "Suggested topics"
              ? c.subject
              : entryName(chapters[0])) +
            " - " +
            opts.edition,
          subtitle,
        );
        history.record(
          "Downloaded " + files.length + " resources · " + opts.edition,
        );
        status.textContent = "Download prepared.";
      }
    } catch (err) {
      status.textContent = err.message;
    } finally {
      busy = false;
      refresh();
    }
  };
}
