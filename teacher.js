import { loadCurriculumLibrary } from "./curriculum-library.js";
import {practiceFor,supportsPractice} from "./school-practice.js";
import {openWorksheet} from "./worksheet-generator.js";
import { aimerPanel } from "./catalog/aimer-ui.js";
import { bindStudy } from "./self-study.js";
import { buildPack, scopeFor, types } from "./materials.js";
import "./teacher.css";
import {planContext,loadOptions,makePages} from "./lesson-document.js";
import {openLesson} from "./lesson-viewer.js";
import {
  libraryHeader,
  workspaceTitle,
  toolbar,
  resourceCard,
  groups,
  order,
} from "./ready-library.js";
export const workspace = { mode: "teacher", allResources: true };
const service = () => import("./publication.js");
export function teacherHome({
  menu,
  select,
  tree,
  cloud,
  h,
  icon,
  completed,
  total,
  c,
  state,
  ref,
  guide,
  update,
}) {
  const review = workspace.mode === "review";
  const { ch, current } = state.library;
  const title = state.whole ? ch?.name : current?.title || ch?.name;
  return `<div class="cx teach ${review ? "" : "readyLibrary"}">
 ${
   review
     ? `
 <div class="teachHead">${menu}<div class="teachBrand">${icon("GraduationCap")}<div>Academic Studio<small>by Indian Servers</small></div></div>
 <strong>Academic Administration</strong>
 <div class="row"><button data-action="mode:teacher">Teacher workspace</button>
 <button data-action="auth">${cloud.user ? "Sign out" : "Google sign-in"}</button></div></div>
 <div class="cxSteps">${select}</div>`
     : libraryHeader(select, cloud, icon, menu) + workspaceTitle(c,state,icon,h)
 }
 <div class="cxMain"><nav class="cxPanel" aria-label="Syllabus">${review ? "" : `<h2 class="readySubject">${h(c.subject)}${/^\d+$/.test(c.grade) ? " · Class "+h(c.grade) : ""}</h2>`}<div class="row"><strong>Chapter Navigator</strong>${icon("BookOpen")}</div>
 ${review ? "" : '<button class="browseChapters" aria-expanded="false">Browse chapters</button>'}
 <small class="topicCount">${completed} of ${total} topics complete <span>${Math.round(completed*100/(total||1))}%</span></small><progress max="${total || 1}" value="${completed}"></progress>
 ${update ? `<button data-action="extendCBSE">Add missing content${update.count ? " · " + update.count + " chapters" : ""}</button>` : ""}
 ${tree.replaceAll('aria-pressed="true"', state.whole ? 'aria-pressed="false"' : 'aria-pressed="true"')}
 ${!c.catalogue && cloud.role !== "Viewer" && c.chapters[state.chapter] ? `<button data-action="track:${state.chapter}">${icon("Activity")}Update progress</button>` : c.catalogue && cloud.role !== "Viewer" ? '<button data-action="useSubject">Add to workspace</button>' : ""}
 ${ref || (/^https?:\/\//i.test(ch?.sourceUrl) ? `<a target="_blank" rel="noopener noreferrer" href="${h(ch.sourceUrl)}">Curriculum source &#8599;</a>` : "")}</nav>
 <section class="cxWork">
 ${
   review
     ? `
 <div class="row"><div><small>${h(c.subject)}　/　${state.whole ? "Chapter " + (state.chapter + 1) : h(ch?.name)}</small><h1>${h(title || c.subject)}</h1></div>
 ${ch && current ? `<button data-whole>${icon("Layers")}${state.whole ? "Selected topic" : "Whole chapter"}</button>` : ""}</div>
 ${guide}
 <div class="teachTools"><button data-filter="all" aria-pressed="true">Review & publish</button>
 <button data-coverage>Content coverage</button><button data-inbox>Requests</button><button data-bulk="one">Draft missing resources</button><button data-bulk="subject">Draft entire subject</button>
 <input type="search" aria-label="Find a resource" placeholder="Find a resource…"></div>
 `
     : toolbar(c, state, icon, h)
 }
 ${!review&&ch&&supportsPractice(c)&&!import.meta.env.LOCAL_STUDIO?'<div class="wsActions"><button data-school-plan disabled>Lesson plan</button><button data-school-sheet disabled>Worksheet generator</button></div>':''}
 ${ch && !import.meta.env.LOCAL_STUDIO ? `<div class="teachTools">
 ${cloud.user ? `${review ? "" : '<button data-contribute="write">Suggest an edit</button>'}
 <button data-contribute="community">Editor community</button>
 <button data-contribute="chapters">Contribute by chapter</button>
 <button data-contribute="mine">My submissions</button>
 ${cloud.publisher ? '<button data-contribute="queue">Review submissions</button>' : ""}` : '<button data-action="auth">Sign in to register as an editor</button>'}
 </div>` : ""}
 <small role="status"></small><div class="materialGrid"></div>
 ${aimerPanel(c,ch,state.library.items,state.whole?null:current,h)}
 ${review ? "" : guide}
 </section></div></div>`;
}
const directions = [
  "Give measurable objectives and a timed sequence adding up to the class duration. Honour the switches for real-life examples, homework and assessment.",
  "Write six graduated problems with space for working and a separate worked key.",
  "Write six slides, each with a heading and up to three short points. Include a demonstration and an exit question.",
  "Alternate modelled solutions, partly completed examples and independent practice. Finish with reflection and a key.",
  "Write eight distinct questions. Indicate difficulty, marks, a worked answer and a common error for each.",
  "Use a text tree with a clear root, labelled branches and specific examples at the leaves.",
  "Include key terms, concise rules, worked application, common pitfalls and three recall prompts.",
  "Show three different worked problems with reasoning for each step and a final check.",
  "Set a balanced 20-mark assessment. Show marks for each item, a time limit and a separate marking scheme.",
  "Give materials, grouping, time, precise learner instructions and a debrief with expected observations.",
  "Give ten short front and back pairs. Test a single idea on each card.",
  "Create four tasks that need no special materials, a time estimate and a separate answer key.",
  "Use a safe paper-based investigation. Include aim, materials, procedure, observation table and expected conclusion.",
  "Synthesize the chapter topics and explain how they connect. Include a short worked illustration.",
  "Diagnose a specific misconception. Follow with a simpler model, guided retry and mastery check.",
];
async function generate(cloud, scope, i, evidence, settings) {
  if (!cloud.user)
    throw Error("Sign in with an approved account to generate new material.");
  const response = await fetch("/api/draft", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + (await cloud.token()),
    },
    body: JSON.stringify({
      bank: false,
      phase3: "resource",
      curriculum: JSON.parse(scope),
      resource: types[i][0],
      instructions:
        directions[i] +
        " Return complete classroom material, separated into sections by blank lines. Follow the selected settings." +
        ([1,3,4,11].includes(i)
          ? " Put all exercises first. Place all answers and marking notes together at the end under the exact standalone heading Teacher guide. Never interleave answers with questions."
          : " Put any separate answer key under Teacher guide."),
      evidence: evidence.slice(0, 13000),
      ...settings,
    }),
  });
  const result = await response.json();
  if (!response.ok || !result.data?.body)
    throw Error(result.error || "Generation unavailable.");
  return result.data.body;
}
export async function bindTeacher(
  root,
  c,
  state,
  render,
  { cloud, esc: h, paint, icon, mind },
) {
  const { ch, items, current, path } = state.library;
  const subjectMap = root.querySelector("[data-subject-map]");
  if(subjectMap) subjectMap.onclick=()=>{
    state.study=state.study==="subject-map"?undefined:"subject-map";
    render();
  };
  const canvas=root.querySelector(".curriculumCanvas");
  if(canvas){
    const scope=state.study==="subject-map"?"subject":state.whole?"chapter":"topic";
    const edit=cloud.role==="Viewer"?null:(button,graph)=>mind(button,{graph,scope});
    import("./mind-mapping/study-canvas.js").then(({mountStudyCanvas})=>{
      if(!canvas.isConnected)return;
      if(scope!=="subject" && (!ch || (scope==="topic" && !current))){canvas.remove();return}
      mountStudyCanvas(canvas,c,state,scope,edit);
    }).catch(error=>{canvas.textContent="Cannot display this map. "+error.message});
  }
  const grid = root.querySelector(".materialGrid"),
    status = root.querySelector("[role=status]");
  root.querySelector("[data-find-resources]")?.addEventListener("click", () =>
    root.querySelector(".readySearch input")?.focus());
  if (!ch) {
    status.textContent = "No chapters are mapped to this subject yet.";
    if (c.authority === "JNTUH" && c.regulation === "R25" && c.mappingId) {
      const draft = await import("./catalog/jntuh-draft.json").catch(()=>null);
      const match = draft?.default.find(row=>row.id===c.mappingId);
      if (match && grid?.isConnected) {
        status.textContent = "The final syllabus is pending. JNTUH has published a draft for this subject.";
        grid.innerHTML = `<details class="cxRecord" style="grid-column:1/-1">
          <summary>Review JNTUH draft · ${h(match.title)}</summary>
          <p>For reference only. Units and semester placements may change.</p>
          ${match.units.map(unit=>`<p><a href="${h(match.url)}#page=${unit.page}" target="_blank" rel="noopener noreferrer">${h(unit.name)} · ${h(unit.title)} ↗</a><br>${h(unit.concepts.join(" · "))}</p>`).join("")}
        </details>`;
      }
    }
    return;
  }
  const target = state.whole ? null : current;
  const scope = scopeFor(c, path, ch, target);
  let catalogue,practice;
  try {
    catalogue = await loadCurriculumLibrary(c);
    if(supportsPractice(c)&&workspace.mode!=="review"&&!import.meta.env.LOCAL_STUDIO)
      practice=await practiceFor(c,ch,target,catalogue);
  } catch {
    if (status.isConnected) status.textContent = "Could not load the subject resources. Reload to retry.";
    return;
  }
  if (!grid?.isConnected || root.querySelector(".materialGrid") !== grid) return;
  const shared = catalogue.get(ch, target);
  root.querySelectorAll(".wsActions button").forEach(b=>b.disabled=false);
  const pack = shared ?? buildPack(ch, items, target);
  const review = workspace.mode === "review" && cloud.publisher;
  const key =
    "academic-materials:" + JSON.stringify([cloud.user?.uid || "local", scope]);
  const saved = JSON.parse(localStorage.getItem(key) || "[]");
  const drafts = {};
  let records = {},
    filter = "All resources",
    loaded = !cloud.user;
  const search = root.querySelector("input[type=search]");
  const label = (i) =>
    types[i][0] + " · " + (i === 13 ? ch.name : target?.title || ch.name);
  const body = (i) => drafts[i] ?? records[i]?.body ?? pack[i];
  const refreshStudy = bindStudy(root,state,catalogue,body,h,render);
  const authorText = i => i !== 22 || records[i] ? body(i) :
    (target ? [target] : items).map(t => {
      const idea = t.sample?.definition || t.sample?.explanation || t.concepts?.join(" · ") ||
        catalogue.get(ch,t)?.[6]?.split("\n").find(Boolean) || "";
      return [t.title, idea].join(" | ").replace(/[\r\n]+/g," ");
    }).join("\n");
  const lesson = () => ({
    ...planContext({c,ch,items,target,path,cloud,published:records[0]}),
    practice,preparedPlan: practice ? undefined : shared?.[0]
  });
  function planInfo(){
    const ctx=lesson(), opts=loadOptions(ctx);
    return {duration:opts.duration,count:makePages(ctx,opts).length};
  }
  const source = (i) =>
    drafts[i]
      ? "Editorial draft"
      : records[i]
        ? "Published · v" + records[i].version
        : shared ? catalogue.label(ch, target)
        : !pack[i]
          ? "Awaiting content"
          : (target ? [target] : items).every((t) => t.sample)
            ? "Built-in"
            : (target ? [target] : items).every(t=>t.sample || (t.detail?.subtopics?.length && t.concepts.length))
              ? "Guided recall"
              : "Practice template";
  function draw() {
    if (!review) {
      const bookmark = root.querySelector("[data-bookmark]");
      bookmark.setAttribute("aria-pressed", saved.length === types.length);
      bookmark.title =
        saved.length === types.length
          ? "Remove saved resources for this selection"
          : "Save all resources for this selection";
      bookmark.setAttribute("aria-label", bookmark.title);
      const query = search.value.trim().toLowerCase();
      const list =
        filter === "saved"
          ? order.filter((i) => saved.includes(i))
          : groups[filter];
      grid.innerHTML =
        list
          .filter(i=>!import.meta.env.LOCAL_STUDIO||records[i])
          .filter((i) =>
            [
              ...types[i],
              i === 2
                ? "slides presentation"
                : i === 3
                  ? "student"
                  : i === 1
                    ? "practice"
                    : "",
              label(i),
            ]
              .join(" ")
              .toLowerCase()
              .includes(query),
          )
          .map((i) =>
            resourceCard({
              i,
              plan:i===0?planInfo():null,
              body: body(i),
              source: source(i),
              saved: saved.includes(i),
              c,
              topic: i === 13 ? ch.name : target?.title || ch.name,
              concepts: target?.concepts || items.map((t) => t.title),
              h,
              icon,
            }),
          )
          .join("") || (import.meta.env.LOCAL_STUDIO ? "<p>No approved MySQL resources match this selection.</p>" : "<p>No matching resources for this selection.</p>");
      paint();
      return;
    }
    grid.innerHTML =
      types
        .map(([name, pic, desc], i) => {
          if (
            (filter === "saved" && !saved.includes(i)) ||
            !name.toLowerCase().includes(search.value.trim().toLowerCase())
          )
            return "";
          return `<article style="--tone:${["#2859cd", "#087b65", "#b65120", "#8144b5", "#146885"][i % 5]}">
 <div class="row"><span>${icon(i === 2 ? "Presentation" : pic)}</span>
 <button data-save="${i}" aria-label="Favourite ${name}" aria-pressed="${saved.includes(i)}">${icon("Star")}</button></div>
 <h3>${name}</h3><p>${desc}</p><small>${source(i)}</small>
 <div class="row"><button data-preview="${i}">${review ? "Review" : body(i) ? "Preview" : "Request"}</button>
 ${body(i) ? `<button data-export="${i}" aria-label="Download ${name}">${icon("Download")}</button>` : ""}</div></article>`;
        })
        .join("") || "<p>No matching resources for this selection.</p>";
    paint();
  }
  draw();
  if (import.meta.env.LOCAL_STUDIO && !review) {
    const {localApproved}=await import("./local-library/client.js");
    try {
      [records]=await localApproved([scope]);
      loaded=true;
      if(grid.isConnected) draw();
    } catch {
      status.textContent="Could not load local MySQL resources.";
    }
  } else if (cloud.user) {
    status.textContent = "Checking the shared library…";
    service()
      .then((s) =>
        Promise.all([
          s.published(scope),
          review ? s.published(scope, true) : {},
        ]),
      )
      .then(([data, pending]) => {
        if (!grid.isConnected) return;
        records = data;
        refreshStudy?.();
        for (const [i, row] of Object.entries(pending)) drafts[i] = row.body;
        loaded = true;
        status.textContent = "";
        if (root.isConnected) draw();
      })
      .catch(
        () =>
          (status.textContent =
            "Shared library unavailable. Showing local materials."),
      );
  }
  root.querySelector("[data-library-home]")?.addEventListener("click",()=>{
    Object.assign(state,{chapter:0,topic:0,whole:false,folded:false,study:undefined});
    render();
  });
  search.oninput = draw;
  root.querySelector("[data-whole]")?.addEventListener("click", () => {
    state.study = undefined;
    state.whole = !state.whole;
    render();
  });
  function draft(i, text) {
    drafts[i] = text;
    draw();
  }
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    try {
      if (d.contribute) {
        if(d.contribute==="community"){
          const {community}=await import("./community.js");
          return community({uid:cloud.user.uid,scope:scopeFor(c,path,ch,null),h,render});
        }
        if (d.contribute === "chapters") {
          const {chapterBoard} = await import("./chapter-board.js");
          return chapterBoard({uid:cloud.user.uid,scope:scopeFor(c,path,ch,null),h,render});
        }
        if (d.contribute === "write" && !loaded)
          throw Error("Wait for the shared library to load or reload to retry.");
        const { contributions } = await import("./contributions.js");
        return contributions({mode:d.contribute, uid:cloud.user.uid, scope, records, body:authorText, h, render,chapterScope:scopeFor(c,path,ch,null)});
      }
      if(d.schoolPlan!=null)return preview(0,false);
      if(d.schoolSheet!=null)return openWorksheet([practice],h);
      if (d.filter) {
        filter =
          filter === "saved" && d.filter === "saved"
            ? "All resources"
            : d.filter;
        root
          .querySelectorAll("[data-filter]")
          .forEach((x) =>
            x.setAttribute("aria-pressed", x.dataset.filter === filter),
          );
        draw();
      }
      if (d.bookmark != null) {
        saved.splice(
          0,
          saved.length,
          ...(saved.length === types.length ? [] : order),
        );
        localStorage.setItem(key, JSON.stringify(saved));
        draw();
      }
      if (d.save != null) {
        const i = +d.save;
        if (saved.includes(i)) saved.splice(saved.indexOf(i), 1);
        else saved.push(i);
        localStorage.setItem(key, JSON.stringify(saved));
        draw();
      }
      if (d.preview != null || d.export != null) {
        if (review && !loaded)
          throw Error("Load the shared library before reviewing.");
        preview(+(d.preview ?? d.export), d.export != null);
      }
      if (review && d.inbox != null) {
        const rows = await (await service()).inbox();
        alert(
          rows
            .map(
              (r) =>
                r.type +
                " · " +
                JSON.parse(r.scope).filter(Boolean).join(" / "),
            )
            .join("\n") || "No requests yet.",
        );
      }
      if (review && d.bulk != null) {
        if (!loaded) throw Error("Wait for the shared library to load.");
        if (root.dataset.busy) return;
        const jobs =
          d.bulk === "subject"
            ? state.library.entries.flatMap(({ ch, items }) =>
                [null, ...items].map((item) => ({ ch, items, item })),
              )
            : [{ ch, items, item: target }];
        if (
          !confirm(
            "Generate missing drafts for " +
              jobs.length +
              " selections? Up to " +
              jobs.filter(job => !catalogue.get(job.ch, job.item)).length * types.length +
              " AI requests. Leave this view to stop after the current request.",
          )
        )
          return;
        root.dataset.busy = "yes";
        try {
          const library = await service();
          let count = 0;
          for (const job of jobs) {
            if (!root.isConnected) return;
            const id = scopeFor(c, path, job.ch, job.item);
            const [live, pending] = await Promise.all([
              library.published(id),
              library.published(id, true),
            ]);
            const prepared = catalogue.get(job.ch, job.item);
            const content = prepared ?? buildPack(job.ch, job.items, job.item);
            for (const [i, [name]] of types.entries()) {
              if (!root.isConnected) return;
              if (live[i] || pending[i]) continue;
              status.textContent =
                "Drafting " +
                name +
                " · " +
                (job.item?.title || job.ch.name) +
                "…";
              const result = await library.draftOnce(id, i, () => prepared?.[i] ?? generate(
                cloud,
                id,
                i,
                content[i] || content[6],
                {
                  source: job.ch.sourceUrl || c.reference,
                  outcome: job.ch.outcome,
                },
              ));
              if(!result) continue;
              if (id === scope) draft(i, result);
              count++;
            }
          }
          status.textContent = count + " new drafts saved for review.";
        } finally {
          delete root.dataset.busy;
        }
      }
    } catch (err) {
      status.textContent = err.message;
    } finally {
      b.disabled = false;
    }
  });

  function preview(i, downloads, editor=false) {
    if(i===0&&!review&&!editor)
      return openLesson(root,lesson(),{cloud,advanced:()=>preview(i,false,true),afterClose:draw});
    const dlg = document.createElement("dialog");
    dlg.className = "teachPreview";
    document.body.append(dlg);
    dlg.onclose = () => dlg.remove();
    let text = body(i);
    const plan = i === 0;
    const field = (name, title, choices) =>
      `<label>${title}<select name="${name}">${choices.map((x) => "<option>" + x + "</option>").join("")}</select></label>`;
    dlg.innerHTML = `<div class="row"><strong>${h(label(i))}</strong><button data-do="close">Close</button></div>
 <small>${h(c.subject)} · ${h(ch.name)} · ${source(i)}</small>
 <div class="row">${text ? '<button data-do="custom">Customize</button>' : ""}
 ${review ? '<button data-do="generate">Generate draft</button><button data-do="save">Save draft</button>' : '<button data-do="request">Request resource</button>'}</div>
 <form hidden>${plan ? field("duration", "Class duration (minutes)", [40, 30, 45, 50, 60, 90]) + field("method", "Teaching method", ["Activity based", "Direct instruction", "Inquiry based"]) : ""}
 ${field("language", "Language", ["English", "Hindi", "Telugu", "Tamil", "Kannada"])}
 ${field("ability", "Student ability", ["Mixed ability", "Foundation", "Extension"])}
 ${plan ? ["Real-life examples", "Homework activities", "Classroom assessment"].map((v, j) => `<label><input type="checkbox" name="${["life", "homework", "assessment"][j]}" checked> ${v}</label>`).join("") : ""}
 <button class="primary">Generate personalized ${plan ? "plan" : "copy"}</button></form>
 <p role="status"></p>
 <textarea aria-label="Resource text" maxlength="30000" ${review ? "" : "readonly"}>${h(text)}</textarea>
 ${review ? `<label><input type="checkbox" data-approved> I checked accuracy, syllabus alignment, age suitability and answers.</label><button data-do="publish">Approve & publish</button>` : ""}
 <div class="row exports"><button data-do="pdf">PDF</button><button data-do="print">Print</button><button data-do="docx">Word</button><button data-do="pptx">PowerPoint</button></div>`;
    const area = dlg.querySelector("textarea"),
      form = dlg.querySelector("form"),
      msg = dlg.querySelector("p"),
      approved = dlg.querySelector("[data-approved]");
    function changed() {
      if (approved) approved.checked = false;
      msg.textContent =
        "Private copy · Review before teaching. You can edit the text below.";
    }
    area.oninput = changed;
    if (!text && !review) {
      area.hidden = true;
      dlg.querySelector(".exports").hidden = true;
    }
    async function run(b, fn) {
      b.disabled = true;
      msg.textContent = "Working…";
      try {
        await fn();
      } catch (err) {
        msg.textContent = err.message;
      } finally {
        b.disabled = false;
      }
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      const settings = Object.fromEntries(new FormData(form));
      for (const k of ["life", "homework", "assessment"])
        if (plan) settings[k] = !!settings[k];
      run(form.querySelector("button"), async () => {
        area.value =
          plan && settings.language === "English" && !records[i] && !drafts[i]
            ? buildPack(ch, items, target, settings)[0]
            : await generate(cloud, scope, i, area.value, settings);
        area.readOnly = false;
        changed();
        form.hidden = true;
      });
    };
    dlg.onclick = (e) => {
      const b = e.target.closest("[data-do]");
      if (!b) return;
      const a = b.dataset.do;
      if (a === "close") return dlg.close();
      if (a === "custom") {
        form.hidden = !form.hidden;
        area.readOnly = false;
        return;
      }
      run(b, async () => {
        const value = area.value.trim();
        if (a === "request") {
          if (!cloud.user)
            throw Error(
              "Sign in to send a request to academic administration.",
            );
          await (await service()).request(scope, types[i][0], cloud.user.uid);
          msg.textContent = "Request sent.";
          b.hidden = true;
          return;
        }
        if (review && a === "generate") {
          area.value = await generate(cloud, scope, i, value || pack[6], {});
          changed();
          return;
        }
        if (!value) throw Error("Add content first.");
        if (review && a === "save") {
          await (await service()).saveDraft(scope, i, value);
          draft(i, value);
          msg.textContent = "Draft saved for editorial review.";
          return;
        }
        if (review && a === "publish") {
          if (!loaded || !approved.checked)
            throw Error("Load the library and complete the review first.");
          const previous = records[i]?.version || 0;
          await (await service()).publish(scope, i, value, previous);
          records[i] = { body: value, version: previous + 1 };
          draft(i, undefined);
          dlg.close();
          return;
        }
        if (["pdf", "print", "docx", "pptx"].includes(a))
          await (
            await import("./material-export.js")
          ).exportMaterial(
            a,
            label(i),
            value,
            [c.subject, ...path.slice(1).map((p) => p.value)].join(" · "),
          );
        msg.textContent = "";
      });
    };
    dlg.showModal();
    if (downloads) dlg.querySelector(".exports button").focus();
  }
}
