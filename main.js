import { openDraftDrawer } from "./curriculum-drafts.js";
import { curriculumUpdate,catalogueTopics,directoryFor,createCourse } from "./catalog/explorer-directory.js";
import {curriculum,workbench,bindCurriculum,restoreCourse,rememberCourse} from "./curriculum-home.js"
import "./table-rows.js";
import {teaching,distribute} from "./catalog/teaching.js";
import "./catalog/studios.css";
import { mountBank } from "./bank/ui.js";
import { migrate, display } from "./bank/model.js";
import { available } from "./bank/service.js";
let bankState = {};
import { explorer } from "./brain/explorer.js";
import "./brain/explorer.css";
let graphState = {};
import { mountBrain } from "./brain/studio.js";
let brainSession = {},
  disposeBrain,
  chunkOrdinal;
document.addEventListener("keydown", (e) => {
  if (document.querySelector(".mm,.wb,.ds")) return;
  if (
    (e.ctrlKey || e.metaKey) &&
    e.key.toLowerCase() === "k" &&
    !modal.open &&
    db
  ) {
    e.preventDefault();
    brainSession = {};
    page = 14;
    render();
  }
});
import { renderLibrary } from "./brain/library.js";
import {
  cache,
  kinds,
  jobFor,
  fingerprint,
  newSource,
  reviewUnits,
  localEvidence,
} from "./brain/sources.js";
import { mountTools } from "./visual-tools.js";
import "@fontsource-variable/inter/index.css";
import { publish } from "./ingest";
import {
  House,
  BrainCircuit,
  Layers,
  CloudUpload,
  Landmark,
  Folder,
  Activity,
  BookMarked,
  Network,
  FlaskConical,
  ShieldCheck,
  ChartColumn,
  ChevronRight,
  Search,
  PanelLeft,
  History,
  Zap,
  CircleHelp,
} from "lucide";
import {
  createIcons,
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  ChartNoAxesCombined,
  CalendarDays,
  Library,
  FileText,
  Copy,
  ChartPie,
  Settings,
  Plus,
  Menu,
  X,
  ArrowRight,
  Sparkles,
  School,
  Check, DraftingCompass,Globe,Laptop,CircleCheck,Circle,
} from "lucide";
import { generate, worksheet } from "./paper.js";
import {
  progress,
  completeLesson,
  identity,
  validateQuestion,
} from "./curriculum.js";

import { Link, LayoutGrid, Star, Download, Presentation, Bookmark, CircleUserRound, ChevronDown, Clock } from "lucide";
import {readRoute,address,updateHead,copyLink} from "./navigation.js";
import { workspace } from "./teacher.js";
const icons = {
  Link,
  LayoutGrid, Star, Download, Presentation, Bookmark, CircleUserRound, ChevronDown, Clock,
  House,
  BrainCircuit,
  Layers,
  CloudUpload,
  Landmark,
  Folder,
  Activity,
  BookMarked,
  Network,
  FlaskConical,
  ShieldCheck,
  ChartColumn,
  ChevronRight,
  Search,
  PanelLeft,
  History,
  Zap,
  CircleHelp,
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  ChartNoAxesCombined,
  CalendarDays,
  Library,
  FileText,
  Copy,
  ChartPie,
  Settings,
  Plus,
  Menu,
  X,
  ArrowRight,
  Sparkles,
  School,
  Check, DraftingCompass,Globe,Laptop,CircleCheck,Circle,
};
const pages = [
  "Dashboard",
  "Syllabus Manager",
  "Syllabus Tracker",
  "Lesson Planner",
  "Question Bank",
  "Question Papers",
  "Worksheets",
  "Analytics",
  "Settings",
];
const symbols = Object.keys(icons).slice(1, 10);
const levels = ["Easy", "Medium", "Hard"],
  types = [
    "Short answer",
    "MCQ",
    "Fill in the blanks",
    "Matching",
    "Long answer",
    "Numerical",
    "Diagram",
    "Case study",
    "Oral prompt",
    "Observation",
    "Practical task",
    "Research analysis",
  ],
  bloom = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"];
const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("dialog"),
  esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const icon = (n) => '<i data-lucide="' + n + '"></i>',
  paint = () => createIcons({ icons }),
  btn = (name, action, s = "", cls = "") =>
    `<button type="button" class="${cls}" data-action="${action}">${s ? icon(s) : ""}${esc(name)}</button>`,
  primary = (name, a, s = "Plus") => btn(name, a, s, "primary");
const row = (a, b = "") => `<div class="row">${a}${b}</div>`,
  card = (a) => '<div class="card">' + a + "</div>",
  item = (a, b) => '<div class="item">' + row(a, b) + "</div>",
  title = (a, b) => row("<h2>" + esc(a) + "</h2>", b),
  badge = (a, c = "") => '<span class="badge ' + c + '">' + esc(a) + "</span>",
  info = (a, b) =>
    "<div><h3>" + esc(a) + "</h3><small>" + esc(b) + "</small></div>";
const field = (k, label, v = "", type = "text", required = true) =>
  `<label>${esc(label)}<${type === "area" ? "textarea" : Array.isArray(type) ? "select" : "input"} name="${k}" ${required ? "required" : ""} ${type === "number" ? 'min="0" max="10000"' : ""} ${typeof type === "string" && type !== "area" ? 'type="' + type + '" value="' + esc(v) + '">' : type === "area" ? ">" + esc(v) + "</textarea>" : ">" + type.map((t) => "<option " + (t === v ? "selected" : "") + ">" + esc(t) + "</option>").join("") + "</select>"}</label>`;
const day = (n = 0) =>
  new Date(Date.now() + 86400000 * n).toISOString().slice(0, 10);
function sample() {
  const chapters = [
    "Real Numbers",
    "Polynomials",
    "Linear Equations",
    "Quadratic Equations",
    "Arithmetic Progressions",
  ].map((name, i) => ({
    name,
    topics: [
      "Prime factors,HCF,LCM",
      "Degree,Zeros,Factorisation",
      "Graphing,Substitution,Elimination",
      "Roots,Discriminant,Formula",
      "Sequence,Common difference,Sum",
    ][i],
    done: [3, 3, 2, 1, 0][i],
    periods: 6,
    actual: [6, 6, 4, 2, 0][i],
    date: day(i * 7 - 10),
    outcome: "Solve problems involving " + name,
  }));
  const questions = [
    "Find the HCF of 12 and 18.|6",
    "What is the degree of x³ + 2?|3",
    "Solve 2x + 3 = 11.|x = 4",
    "Solve x² − 9 = 0.|x = ±3",
    "Find the next term in 3, 7, 11, …|15",
  ].map((q, i) => ({
    chapter: chapters[i].name,
    text: q.split("|")[0],
    answer: q.split("|")[1],
    marks: 2,
    level: "Easy",
    type: "Short answer",
    bloom: "Apply",
    approved: true,
  }));
  return {
    name: "Greenfield Academy",
    kind: "School",
    year: "2026–27",
    board: "CBSE",
    courses: [
      {
        subject: "Mathematics",
        grade: "10",
        section: "A",
        term: "1",
        teacher: "Ananya Rao",
        chapters,
        questions,
        lessons: [2, 3, 4].map((i, j) => ({
          chapter: chapters[i].name,
          date: day(j + 1),
          periods: 1,
          body: "Review prior knowledge. Model one example, then practise in pairs. Check understanding with an exit ticket.",
          approved: true,
        })),
        papers: [],
        sheets: [],
      },
    ],
  };
}
let db,
  c,
  index = 0,
  page = 0,
  cloud,
  unit,
  staff,
  subject,
  grade,
  term,
  section,
  outcome,
  focus = "",
  doc,
  keyView = false;
const key = "academic-studio-v1";

let scope = "",
  segment = 0,
  src = 0,
  pos = 0,
  topic = 0,
  query = "";

const seg = (x) => x.segment || (db.kind === "School" ? "School" : "Degree");
const sources = (x) => x.sources || [];
async function start() {
  cloud = await (await import("./cloud")).connect();
  if(cloud.user?.getIdTokenResult) cloud.publisher=(await cloud.user.getIdTokenResult()).claims.academicPublisher===true;
  const raw = cloud?.user ? await cloud.read() : localStorage.getItem(key);
  db = migrate(raw ? JSON.parse(raw) : initial());
  const directory=directoryFor(db);
  const saved=restoreCourse(directory,cloud,seg);
  if(saved<db.courses.length)index=saved;else previewSubject=directory.courses[saved];
  openLocation();
  window.addEventListener("popstate",openLocation);
}
let currentLink, restoring=false;
function openLocation(event){
  const directory=directoryFor(db);
  const route=readRoute(directory,cloud,event?.state?.selection);
  modal.close();
  if(!route){
    currentLink=null;
    updateHead("/unavailable/");
    document.querySelector("aside").replaceChildren();
    document.querySelector("header").replaceChildren();
    main.innerHTML='<section><h1>Page unavailable</h1><p>This page may require a different workspace or account.</p><a href="/">Open Academic Studio</a></section>';
    return;
  }
  const {target,params}=route;
  page=route.page;
  if(target&&!target.catalogue)index=db.courses.indexOf(target);
  if(page||target)previewSubject=target?.catalogue?target:null;
  workspace.mode=route.mode;
  workspace.allResources=!params.has("pack");
  if(!page)workbench(previewSubject||db.courses[index]).route=params;
  src=pos=topic=0;
  focus=query="";
  doc=null;
  graphState={};
  brainSession={};
  restoring=true;
  try{render()}finally{restoring=false}
}
function syncLocation(){
  const active=previewSubject||c;
  const next=address(page,active,workbench(active),workspace);
  if(next===currentLink&&!restoring)return;
  const landing=restoring&&!location.search&&location.pathname.endsWith("/");
  if(landing)history.replaceState({selection:next},"",location.href);
  else if(restoring)history.replaceState(null,"",next);
  else history.pushState(null,"",next);
  currentLink=next;
  updateHead(landing?location.pathname:next);
}
let queue = Promise.resolve();
function save(awaitCommit = false) {
  if (cloud.role === "Viewer") {
    render();
    return;
  }
  db.activity = [
    {
      date: new Date().toISOString(),
      subject: db.courses[index].subject,
      label:
        pages[page] ||
        {
          9: "Syllabus review",
          10: "Knowledge map",
          11: "Lesson studio",
          12: "Tools",
          13: "Source library",
          14: "Knowledge Studio",
          15: "Academic graph",
        }[page],
    },
    ...(db.activity || []),
  ].slice(0, 50);
  const data = JSON.stringify(migrate(db));
  const pending = queue
    .then(() =>
      cloud?.user ? cloud.write(data) : localStorage.setItem(key, data),
    );
  queue = pending.catch(() =>
      alert(
        "Save failed. Check permissions, workspace size or concurrent changes. Export a backup before reloading.",
      ),
    );
  render();
  if (awaitCommit === true) return pending;
}
const topics = (x) =>
    x.topics
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  pct = (x) => Math.round((100 * x.done) / topics(x).length),
  sum = (arr, f) => arr.reduce((n, x) => n + Number(f(x)), 0),
  coverage = (x) =>
    Math.round(
      (100 * sum(x.chapters, (t) => t.done)) /
        (sum(x.chapters, (t) => topics(t).length) || 1),
    );
const colors = ["#7259e5", "#089b85", "#ed8b33", "#4286e5", "#dc659c"];
const tile = (i, s) =>
  `<span class="icon" style="color:${colors[i % 5]};background:${colors[i % 5]}16">${icon(s)}</span>`;
const list = (arr, fn) =>
  arr.map(fn).join("") || '<p class="item">Nothing here yet.</p>';
import { mountExams } from "./exam/ui.js";
let examState = {};
let previewSubject=null
function activateSubject(){
 if(!previewSubject)return
 c=createCourse(previewSubject,db.name)
 const suggestions=catalogueTopics(previewSubject)
 if(!c.chapters.length && suggestions.length){
   c.chapters.push({name:"Suggested topics",topics:suggestions.map(t=>t.replaceAll(",", " ·")).join(","),periods:0,actual:0,done:0,date:"",outcome:""})
 }
 Object.assign(workbench(c),workbench(previewSubject))
 index=db.courses.push(c)-1
 previewSubject=null
 src=pos=topic=0
 focus=query=""
 doc=null
}
const catalogState={}
async function launchMind(launch,options={}) {
      if(previewSubject){
        if(cloud.role==="Viewer")return;
        activateSubject();
        save();
      }
      const course=c;
      const selection=page===0 && options.scope!=="subject"?workbench(course):null;
      launch.disabled = true;
      try {
        await queue;
        if (!cloud.user) {
          const existing = JSON.parse(localStorage.getItem(key) || 'null');
          if (!existing || !existing.courses[index]?.bankId) localStorage.setItem(key, JSON.stringify(db));
        }
        const {openMind} = await import("./mind-mapping/studio.js");
        const ensureCourse = async () => {
          if (!cloud.user || cloud.role !== "Owner") return;
          await queue;
          await cloud.ensureMapCourse(course.bankId, JSON.stringify(db));
        };
        let initialGraph=options.graph;
        if(!initialGraph && selection?.library?.ch){
          const {curriculumGraph}=await import("./mind-mapping/curriculum.js");
          initialGraph=curriculumGraph(course,selection,selection.whole||!selection.library.current?"chapter":"topic");
        }
        await openMind({db,c:course,cloud,save,ensureCourse,selection,initialGraph});
      } catch (error) {
        alert(error.message);
      } finally { launch.disabled = false; }
}
function render() {
  disposeBrain?.();
  disposeBrain = null;
  if (page !== 14) brainSession = {};
  if (page !== 15) graphState = {};
  c = db.courses[index];
  [unit, staff, subject, grade, term, section, outcome] = hierarchy({
    ...c,
    segment: seg(c),
  });
  rememberCourse(previewSubject||c,db,cloud,seg);
  shell();
  document.body.classList.toggle("studioMode",[1,16,17].includes(page));
  const ch = c.chapters,
    qs = c.questions,
    ready = qs.filter((q) => q.approved),
    late = ch.filter((x) => x.date && x.date < day() && pct(x) < 100);
  const stats =
    '<div class="grid stats">' +
    ["Syllabus covered", "Lessons planned", "Bank questions", "Papers created"]
      .map((l, i) =>
        card(
          row(
            tile(i, symbols[[2, 3, 4, 5][i]]),
            btn("", "go:" + [2, 3, 4, 5][i], "ArrowRight", "link"),
          ) +
            '<b class="metric">' +
            [coverage(c) + "%", c.lessons.length, qs.length, c.papers.length][
              i
            ] +
            "</b><p>" +
            l +
            "</p>",
        ),
      )
      .join("") +
    "</div>";
  const heading = (...actions) =>
    row("<h1>" + pages[page] + "</h1>", row(actions.join("")));
  let html = "";
  const admin=!cloud.user||cloud.role==="Owner";
  const directory=page===0?directoryFor(db):null
  if(page===0)html=curriculum({db:directory,c:previewSubject||c,cloud,seg,topics,esc,icon,btn})
  if(page===22&&admin)html=dashboard()
  if (page === 9) html = builder();
  if (page === 10) html = brain();
  if (page === 11) html = planner();
  if (page === 15) html = '<div class="explorer"></div>';
  if (page === 16 || page === 17) html = '<div class="subject-master">Loading engineering subjects…</div>';
  if (page === 14) html = '<div class="brainStudio"></div>';
  if (page === 13 || (page===23&&admin)) html = '<div class="libRoot"></div>';
  if (page === 12) html = '<div class="visual print"></div>';
  if (page === 1) html = '<div class="teaching"></div>';
  if (page === 2)
    html =
      heading(primary("Add " + unit.toLowerCase(), "chapter")) +
      (late.length ? badge(late.length + " overdue", "late") : "") +
      list(ch, (x, i) =>
        card(
          title(
            x.name,
            row(
              btn("Edit", "chapter:" + i),
              btn("Update progress", "track:" + i),
            ),
          ) +
            "<p>" +
            esc(x.outcome) +
            "</p>" +
            item(
              topics(x)
                .map((t, j) => badge(((x.breakdown?.[j]?.complete ?? (j < x.done)) ? "✓ " : "") + t))
                .join(" "),
              badge(pct(x) + "%"),
            ) +
            item(
              info(
                "Target · " + x.date,
                x.actual + " / " + x.periods + " periods · " + c.teacher,
              ),
              row(btn("Worksheet", "sheet:" + i), btn("Test", "paper:" + i)),
            ),
        ),
      );
  if (page === 4) html = '<div class="bank"></div>';
  if (page === 3) {
    const bank = page === 4;
    html =
      heading(
        btn("AI draft", "ai", "Sparkles"),
        bank ? btn("Import", "bulk") : "",
        primary(
          bank ? "Add question" : "Plan lesson",
          bank ? "question" : "lesson",
        ),
      ) +
      filter() +
      list(
        (bank ? qs : c.lessons)
          .map((x, i) => ({ ...x, i }))
          .filter((x) => !focus || x.chapter === focus),
        (x) =>
          card(
            title(
              x.chapter,
              badge(x.done ? "Completed" : x.approved ? "Approved" : "Draft"),
            ) +
              "<small>" +
              esc(
                bank
                  ? [x.type, x.level, x.marks + " marks", x.bloom, x.exam]
                      .filter(Boolean)
                      .join(" · ")
                  : x.date + " · " + x.periods + " periods",
              ) +
              "</small><article>" +
              esc(bank ? x.text : x.body) +
              "</article>" +
              (bank
                ? "<details><summary>Solution</summary>" +
                  esc(x.answer) +
                  "</details>"
                : "") +
              row(
                btn("Edit", (bank ? "question:" : "lesson:") + x.i),
                !x.approved
                  ? btn("Approve", "approve:" + x.i, "Check")
                  : !bank && !x.done
                    ? btn("Complete", "complete:" + x.i)
                    : "",
              ),
          ),
      );
  }
  if (page === 5 || page === 6)
    html = doc
      ? preview()
      : heading(
          primary(
            page === 5 ? "Create paper" : "Create worksheet",
            page === 5 ? "paper" : "sheet",
          ),
          page === 6 && cloud.role !== "Viewer" ? btn("Workbook Generator", "workbook", "BookOpen") : "",
        ) +
        list(page === 5 ? c.papers : c.sheets, (x, i) =>
          card(
            row(
              info(x.title, (x.workbook ? "Workbook · " + (x.approved ? "Approved" : "Draft") + " · " + x.sections.length + " sections · " : "") + x.date + " · " + x.total + " marks"),
              btn("Open", "open:" + i),
            ),
          ),
        );
  if (page === 7)
    html =
      heading() +
      stats +
      card(
        title("Teaching progress") +
          list(db.courses, (x) => {
            const a = sum(x.chapters, (t) => t.actual),
              p = sum(x.chapters, (t) => t.periods);
            return '<div class="item" data-row="link">' + row(
              info(
                x.teacher +
                  " · " +
                  x.subject +
                  " · " +
                  x.grade +
                  " " +
                  x.section,
                a +
                  " / " +
                  p +
                  " periods · " +
                  (progress(x, day(), x.weekly).forecast || "No forecast") +
                  " · " +
                  x.chapters.filter((t) => pct(t) === 100).length +
                  " of " +
                  x.chapters.length +
                  " complete",
              ),
              btn(coverage(x) + "%", "teaching:" + db.courses.indexOf(x), "", "rowLink"),
            ) + "</div>";
          }),
      ) +
      card(
        title("Approved questions") +
          list(levels, (l) =>
            item(l, ready.filter((q) => q.level === l).length),
          ),
      ) +
      card(
        title("Exam readiness") +
          list(ch, (x) =>
            item(
              esc(x.name),
              pct(x) < 100
                ? "Teaching pending"
                : ready.some((q) => q.chapter === x.name)
                  ? "Ready"
                  : "Needs questions",
            ),
          ),
      );
  if (page === 8)
    html =
      heading() +
      card(
        item(
          info(db.name, db.kind + " · " + db.board + " · " + db.year),
          btn("Institution", "institution"),
        ) +
          item(
            info(c.subject, c.teacher),
            row(
              btn("Edit", "course:" + index),
              btn("Add " + subject, "course"),
            ),
          ) +
          item(
            info(
              cloud?.user?.email || "Local workspace",
              "Signing in opens separate data.",
            ),
            cloud
              ? btn(cloud.user ? "Sign out" : "Google sign-in", "auth")
              : "Firebase unconfigured",
          ) +
          item(
            "Workspace JSON",
            row(btn("Export", "export"), btn("Restore", "restore")),
          ) +
          item("Remove all current data", btn("Start fresh", "reset")),
      );
  if(page===8)html=card(row("<h2>Workspace settings</h2>",btn("Academic Analytics","go:7","ChartColumn"))+(admin?row(btn("Administration & indexing","go:22","Settings"),btn("Document processing","go:23","FileText")):""))+html+account();
  if (page === 5 && doc) html = paperView();
  if (page === 5 && !doc) {
    if (examState.course !== c.bankId) examState = { course: c.bankId };
    html = '<div class="exam"></div>' + (examState.id || cloud.role === "Viewer" ? "" : '<div class="classic">' + html + "</div>");
  } else examState = {};
  syncLocation();
  main.innerHTML = "<section>" + html + "</section>";
  paint();
  bindViews();
  if(page===0)bindCurriculum(main,{
    course:previewSubject||c,render,mind:launchMind,cloud,paint,icon,esc,
    generate:concept=>{
      const course=c;
      openDraftDrawer({course,cloud,topics,concept,field,form,modal,esc,day,profile,addQuestions,isCurrent:()=>course===c&&db.courses.includes(course)})
    },
    pick(n){
    const entry=directory.courses[n]
    previewSubject=entry.catalogue?entry:null
    if(previewSubject)render()
    else switchCourse(n,0)
    }
  });
  if(page===1) teaching($(".teaching"),{db,c,topics,day,btn,icon,esc,paint,switchCourse,save,cloud,unit});
  if (page === 16 || page === 17) {
    const root = $(".subject-master");
    import("./catalog/ui.js").then(({ mount }) => {
      if (!root.isConnected) return;
      mount(root, {db, cloud, paint, btn, save, icon,state:catalogState, startTopics:page===17, esc, form, field, openCourse(course) {
        if (!db.courses.includes(course)) db.courses.push(course);
        index = db.courses.indexOf(course);
        segment = segments.indexOf("Engineering");
        scope = "";
        src = pos = topic = 0;
        page = 1;
        doc = null;
        render();
      }});
    }).catch(() => {root.textContent = "Could not load the catalogue. Reload to retry.";});
  }
  if (page === 5 && !doc) mountExams($(".exam"), {c,db,cloud,field,form,save,render,state:examState,flush:()=>queue});
  if (page === 4 || main.querySelector(".cx .bank")) {
    if (bankState.course !== c.bankId) {
      bankState = { course: c.bankId };
      if(page===0) bankState.chapter=c.chapters[workbench(c).chapter]?.name;
    }
    mountBank($(".bank"), {
      c,
      cloud,
      esc,
      field,
      form,
      save,
      state: bankState,
    });
  } else bankState = {};
  if (page === 15)
    disposeBrain = explorer($(".explorer"), {
      db,
      cloud,
      index,
      state: graphState,
      esc,
      setCourse: (ci) => {
        index = ci;
        c = db.courses[ci];
        shell();
        paint();
      },
      save: (state, ci) => {
        index = ci;
        graphState = state;
        save();
      },
      open: (node, si, ordinal) => {
        index = node.ci;
        src = si ?? 0;
        pos = node.xi;
        topic = node.ti;
        chunkOrdinal = ordinal;
        brainSession = { view: "studio", ci: index, xi: pos, ti: topic };
        page = si === undefined ? 14 : 13;
        render();
      },
    });
  if (page === 14)
    disposeBrain = mountBrain($(".brainStudio"), {
      db,
      cloud,
      index,
      esc,
      initial: brainSession,
      save: (state) => {
        brainSession = state;
        save();
      },
      navigate: (d) => {
        index = d.ci;
        src = d.si ?? 0;
        pos = d.xi ?? 0;
        topic = 0;
        focus = query = "";
        chunkOrdinal = d.ordinal;
        page = d.si != null ? 13 : d.type === "Lesson" ? 3 : 10;
        render();
      },
    });
  if (page === 13 || main.querySelector(".cx .libRoot") || (page===23&&admin))
    renderLibrary($(".libRoot"), {
      course: c,
      cloud,
      esc,
      administrative:page===23,
      select: selectSource,
      refresh: refreshJob,
      upload: () => uploadSource(false),
      initial: src,
      chunkOrdinal,
    });
  chunkOrdinal = undefined;
  if (page === 12)
    mountTools(
      main.querySelector(".visual"),
      c,
      esc,
      cloud.role === "Viewer" ? null : save,
    );
  if (page === 12) {
    const launch = document.createElement("button");
    launch.className = "primary";
    launch.textContent = "Mind Mapping Canvas";
    main.querySelector(".vhead").append(launch);
    const diagrams = document.createElement("button");
    diagrams.className = "primary";
    diagrams.textContent = "Diagram Studio";
    main.querySelector(".vhead").append(diagrams);
    if (page===12&&cloud.role !== "Viewer")
      main.querySelector(".vhead").insertAdjacentHTML("beforeend",btn("Workbook Generator","workbook","BookOpen"));
    diagrams.onclick = async () => {
      diagrams.disabled = true;
      try {
        const { openDiagrams } = await import("./diagram-studio/studio.js");
        if (!cloud.user && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(db));
        openDiagrams(c, cloud.user?.uid || "local");
      } catch (error) {
        alert(error.message);
      } finally {
        diagrams.disabled = false;
      }
    };
    launch.onclick = () => launchMind(launch);
  }
  if ($("#filter"))
    $("#filter").onchange = (e) => {
      focus = e.target.value;
      render();
    };
}
const names = () => c.chapters.map((x) => x.name);
function filter() {
  return (
    '<select id="filter" aria-label="Filter"><option value="">All ' +
    unit.toLowerCase() +
    "s</option>" +
    names()
      .map(
        (n) =>
          "<option " +
          (focus === n ? "selected" : "") +
          ">" +
          esc(n) +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}

function form(label, body, callback, submit = "Save") {
  modal.classList.toggle("cxDrawer",page===0);
  modal.innerHTML =
    "<form>" +
    title(label, btn("", "close", "X", "link")) +
    body +
    '<p role="alert"></p>' +
    (callback ? '<button class="primary">' + submit + "</button>" : "") +
    "</form>";
  modal.showModal();
  paint();
  $("dialog form").onsubmit = async (e) => {
    e.preventDefault();
    const button = e.submitter;
    button.disabled = true;
    const prevent = (e) => e.preventDefault();
    modal.addEventListener("cancel", prevent);
    const close = $("dialog [data-action=close]");
    close.disabled = true;
    try {
      const data = Object.fromEntries(new FormData(e.target));
      await callback(data);
      modal.close();
      if (!["Switch workspace", "Manage access"].includes(label)) save();
    } catch (err) {
      modal.querySelector("[role=alert]").textContent = err.message;
    } finally {
      button.disabled = false;
      close.disabled = false;
      modal.removeEventListener("cancel", prevent);
    }
  };
}
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
const valid = (q, other = []) => {
  check(
    names().includes(q.chapter) &&
      q.text?.trim() &&
      q.answer?.trim() &&
      levels.includes(q.level) &&
      Number.isInteger(+q.marks) &&
      +q.marks > 0,
    "Check chapter, question, solution, difficulty and marks.",
  );
  validateQuestion(q);
  const norm = identity;
  check(
    !other.some((t) => norm(t.text) === norm(q.text)),
    "Duplicate question · " + q.text,
  );
};
function addQuestions(arr) {
  const next = [...c.questions];
  for (const q of arr) {
    valid(q, next);
    next.push({ ...q, approved: false });
  }
  c.questions = next;
  focus = "";
}
document.addEventListener("click", async (e) => {
  const action = e.target.closest("[data-action]")?.dataset.action;
  if (!action) {
    if (!e.target.closest("aside")) $("aside").classList.remove("open");
    return;
  }
  const [a, b] = action.split(":");
  if(a==="sharePage")return copyLink(e.target.closest("button"),currentLink);
  if (a === "menu") {
    if (matchMedia("(max-width: 900px)").matches) $("aside").classList.toggle("open");
    else document.body.classList.toggle("navCollapsed");
    return;
  }
  $("aside").classList.remove("open");
  if (a === "home") {
    workspace.mode = "teacher";
    workspace.allResources = true;
    Object.assign(workbench(previewSubject || c), {chapter:0,topic:0,whole:false,folded:false,study:undefined});
    page = 0;
    render();
    return;
  }
  if(a==="mode"){
    if(b!=="teacher" && cloud.user && cloud.role!=="Owner" && !cloud.publisher)return;
    workspace.mode=b;
    if (b === "teacher") workspace.allResources = true;
    page=0;
    render();
    return;
  }
  if(a==="extendCBSE" && !previewSubject && cloud.role!=="Viewer"){
    const update=curriculumUpdate(c)
    if(update && confirm("Append missing CBSE chapters and topics? Existing lessons, questions and progress will be kept.")){
      update.apply()
      save()
    }
    return
  }
  if(previewSubject && (a==="mindMaps"||a==="workbook"||a==="useSubject"||a==="upload"||(a==="go" && ![0,8,16,17].includes(+b)))){
    if(cloud.role==="Viewer")return alert("Choose a workspace subject or ask a teacher to add this catalogue subject.")
    activateSubject();
    if(a==="useSubject"){save();return}
  }
  if (a === "mindMaps") return launchMind(e.target.closest("button"));
  if(a==="go" && +b!==0)previewSubject=null;
  const i = Number(b),
    ch = c.chapters,
    x = ch[i] || {},
    bank = page === 4,
    arr = bank ? c.questions : c.lessons,
    q = arr[i] || {};
  modal.close();
  if (
    cloud.role === "Viewer" &&
    ![
      "go",
      "menu",
      "unit",
      "auth",
      "source",
      "close",
      "help",
      "workspace",
      "teaching",
      "inspect",
      "practice",
      "segment",
      "open",
      "key",
      "word",
      "print",
      "join",
      "analytics",
      "export",
    ].includes(a) &&
    !a.startsWith("node-") &&
    !a.startsWith("source-")
  )
    return alert("This workspace is read-only.");
  if (a === "workbook" || ((a === "practice" || (a === "open" && page === 6)) && c.sheets[i]?.workbook)) {
    try {
      const {openWorkbook} = await import("./workbook/studio.js");
      openWorkbook({c,cloud,school:db.name,existing:a==="workbook"?null:c.sheets[i],initialChapter:page===0?c.chapters[workbench(c).chapter]?.name:null,save:()=>save(true),render,download});
    } catch (error) { alert(error.message); }
    return;
  }
  if (await extra(a, i)) return;
  if (a === "go") {
    if(i===22){scope="";segment=0}
    if([22,23].includes(i)&&cloud.user&&cloud.role!=="Owner")return;
    if (page !== 10 || i !== 11) pos = 0;
    src = topic = 0;
    query = "";
    page = i;
    doc = null;
    focus = "";
    render();
  }
  if (a === "new")
    form(
      "Create new",
      ["chapter", "lesson", "question", "paper", "sheet"]
        .map((v, j) =>
          btn(
            [unit, "Lesson plan", "Question", "Question paper", "Worksheet"][j],
            v,
            "Plus",
          ),
        )
        .join(""),
    );
  if (a === "auth") {
    await queue;
    try {
      await cloud.toggle();
      location.reload();
    } catch (err) {
      alert(
        err.code === "auth/configuration-not-found"
          ? "Enable Firebase Authentication and Google sign-in in the Firebase console."
          : err.message,
      );
    }
  }
  if (a === "institution")
    form(
      "Institution",
      field("name", "Institution", db.name) +
        field("kind", "Type", db.kind, typesOfInstitution) +
        field("board", "Board / University", db.board) +
        field("year", "Academic year", db.year),
      (d) => Object.assign(db, d),
    );
  if (a === "course") {
    const t = db.courses[i] || (previewSubject?{...previewSubject,subject:""}:{});
    const defaultSegment = t.segment || (page===0?seg(c):segments[segment || 1]);
    const preset = (group) =>
      ({
        School: ["School", "School", "CBSE"],
        "Higher Secondary": [
          "Intermediate",
          "Junior college",
          "Intermediate board",
        ],
        Engineering: ["Undergraduate", "Engineering college", "University"],
        Degree: ["Undergraduate", "Degree college", "University"],
      })[group];
    const [stage, kind, board] = preset(defaultSegment);

    form(
      b ? "Edit course" : "Add course",
      field(
        "segment",
        "Education segment",
        defaultSegment,
        segments.slice(1),
      ) +
        field("institution", "Institution name", t.institution || db.name) +
        field(
          "institutionType",
          "Institution type",
          t.institutionType || kind,
          typesOfInstitution,
        ) +
        field("stage", "Programme level", t.stage || stage, stages) +
        field("board", "Board / affiliation", t.board || board, boards) +
        field(
          "authority",
          "State / university / awarding body",
          t.authority,
          "text",
          false,
        ) +
        field("stream","Stream",t.stream||"","text",false)+field("regulation","Regulation",t.regulation||"","text",false)+field("branch","Branch",t.branch||"","text",false)+
        field("subject", "Subject / course / learning area", t.subject) +
        field("grade", "Class / programme / qualification", t.grade).replace(
          "<input",
          '<input list="grades"',
        ) +
        '<datalist id="grades">' +
        grades.map((g) => "<option>" + g + "</option>").join("") +
        "</datalist>" +
        field("section", "Section / batch", t.section) +
        field("term", "Term / semester / training period", t.term) +
        field("teacher", "Teacher / faculty / instructor", t.teacher) +
        field("weekly", "Periods per week", t.weekly || 0, "number"),
      (d) => {
        scope = "";
        segment = segments.indexOf(d.segment);
        src = pos = topic = 0;
        doc = null;
        focus = "";
        previewSubject=null;
        if (b) Object.assign(t, d);
        else
          index =
            db.courses.push({
              ...d,
              chapters: [],
              lessons: [],
              questions: [],
              sheets: [],
              papers: [],
            }) - 1;
      },
    );
    const fields = $("dialog form").elements;
    for (const control of [fields.stage, fields.institutionType, fields.board])
      control.onchange = () => (control.dataset.chosen = "yes");
    const adaptFields=()=>{
      for(const name of ["stream","regulation","branch"]){
        const input=fields[name]
        input.disabled=fields.segment.value!==(name==="stream"?"Higher Secondary":"Engineering")
        input.closest("label").hidden=input.disabled
      }
    }
    adaptFields()
    fields.segment.addEventListener("change",adaptFields)
    if (!b)
      fields.segment.onchange = () => {
        const [stage, kind, board] = preset(fields.segment.value);
        if (!fields.stage.dataset.chosen) fields.stage.value = stage;
        if (!fields.institutionType.dataset.chosen)
          fields.institutionType.value = kind;
        if (!fields.board.dataset.chosen) fields.board.value = board;
      };
    fields.grade.onchange = () => {
      if (grades.slice(0, 3).includes(fields.grade.value)) {
        fields.stage.value = "Early years";
        fields.segment.value = "School";
        adaptFields();
      }
    };
  }
  if (
    a === "reset" &&
    confirm(
      "Clear all courses and documents in this workspace and keep one empty course?",
    )
  ) {
    if (!cloud.user)
      for (const course of db.courses)
        for (const source of sources(course))
          if (source.hash) await cache(source.id, null);
    Object.assign(c, {
      chapters: [],
      lessons: [],
      questions: [],
      sheets: [],
      papers: [],
      sources: [],
      knowledge: [],
      collections: [],
      resources: [],
      templates: [],
      imports: [],
      bankJobs: [],
      exams: [],
    });

    bankState = {};
    db.activity = [];
    db.relationships = [];
    db.conflicts = [];
    delete c.graphKey;
    segment = 0;
    db.courses = [c];
    index = 0;
    save();
  }
  if (a === "export")
    download(
      new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }),
      "studio.json",
    );
  if (a === "restore")
    form(
      "Replace workspace",
      field("file", "Studio JSON backup", "", "file"),
      async (d) => {
        const obj = JSON.parse(await d.file.text());
        check(
          obj.courses?.length &&
            obj.courses.every(
              (t) =>
                typeof t.teacher === "string" &&
                ["chapters", "lessons", "questions", "sheets", "papers"].every(
                  (k) => Array.isArray(t[k]),
                ) &&
                t.chapters.every((x) => typeof x.topics === "string"),
            ),
          "Invalid backup",
        );
        if (confirm("Replace all workspace data?")) {
          db = obj;
          index = 0;
        }
      },
    );
  if(a==="detail"){
    const list=topics(x)
    form(x.name,list.map((title,j)=>{const t=x.topicDetails?.find(v=>v.title===title);return "<b>"+esc(title)+"</b>"+field("sub"+j,"Subtopics, one per line",t?.subtopics.join("\n")||"","area",false)+field("concept"+j,"Concepts, one per line",t?.concepts.join("\n")||"","area",false)}).join(""),d=>{
      const lines=v=>[...new Set(v.split("\n").map(t=>t.trim()).filter(Boolean))]
      x.topicDetails=list.map((title,j)=>({title,subtopics:lines(d["sub"+j]),concepts:lines(d["concept"+j])}))
    })
  }
  if (a === "chapter")
    form(
      unit,
      field("name", unit, x.name) +
        field("topics", "Topics in teaching order, comma separated", x.topics) +
        field("outcome", outcome, x.outcome, "area") +
        field("periods", "Planned periods", x.periods || 1, "number") +
        field("date", "Target date", x.date || day(), "date"),
      (d) => {
        check(
          topics(d).length &&
            d.name.trim() &&
            !ch.some((t) => t !== x && t.name === d.name),
          "Enter topics and a unique title.",
        );
        if(x.breakdown && (x.topics!==d.topics || +x.periods!==+d.periods)){
          const before=topics(x),after=topics(d)
          const removed=before.filter(t=>!after.includes(t))
          if(removed.length && !confirm("Remove recorded progress and notes for "+removed.join(", ")+"?")) throw Error("Edit cancelled.")
          const plans=distribute({...d,actual:0,done:0},after.length)
          x.breakdown=after.map((name,j)=>({...plans[j],...x.breakdown[before.indexOf(name)],plan:plans[j].plan}))
          x.done=x.breakdown.filter(t=>t.complete).length
          x.actual=x.breakdown.reduce((n,t)=>n+t.taught,0)
        }
        for (const t of [...c.lessons, ...c.questions, ...(c.teachingNotes||[])])
          if (t.chapter === x.name) t.chapter = d.name;
        Object.assign(x, d, {
          done: Math.min(x.done || 0, topics(d).length),
          actual: x.actual || 0,
        });
        if (!b) ch.push(x);
      },
    );
  if (a === "track")
    form(
      x.name,
      field(
        "done",
        "Completed topics in order",
        String(x.done),
        Array.from({ length: topics(x).length + 1 }, (_, j) => String(j)),
      ) + field("actual", "Periods taught", x.actual, "number"),
      (d) => {
        if(x.breakdown && (+d.actual!==+x.actual || +d.done!==+x.done)){
          if(!confirm("Redistribute teaching periods and completed topics in syllabus order? Topic notes will be retained."))throw Error("Update cancelled.")
          x.breakdown=distribute({...x,breakdown:null,actual:+d.actual,done:+d.done},topics(x).length).map((t,j)=>({...x.breakdown[j],...t}))
        }
        Object.assign(x, { actual: +d.actual, done: +d.done })
      },
    );
  if (
    ["lesson", "question", "paper", "sheet", "ai", "bulk"].includes(a) &&
    !ch.length
  )
    return alert("Add a syllabus " + unit.toLowerCase() + " first.");
  const chapter = field(
    "chapter",
    unit,
    q.chapter || (page===0 ? c.chapters[workbench(c).chapter]?.name : page === 11 ? c.chapters[pos]?.name : focus),
    names(),
  );
  const periods = field("periods", "Periods", q.periods || 1, "number");
  if (a === "lesson")
    form(
      "Lesson plan",
      chapter +
        field("date", "Start date", q.date || day(), "date") +
        field("span", "Schedule", q.span, ["Daily", "Weekly", "Chapter-wise", "Monthly"]) +
        periods +
        field(
          "body",
          "Objectives, activities, assessment and homework",
          q.body,
          "area",
        ),
      (d) => {
        check(+d.periods > 0, "Enter positive periods.");
        if (q.done) throw Error("Completed lessons are locked.");
        c.lessons[i >= 0 ? i : c.lessons.length] = { ...(d.chapter===q.chapter?q:{}), ...d, approved: false };
        if(page!==0)page = 3;
        focus = "";
      },
    );
  if (a === "question") {
    page = 4;
    render();
    $(".bank [data-q=new]")?.click();
    return;
  }
  if (a === "approve" && page === 3) {
    q.approved = true;
    save();
  }
  if (a === "complete") {
    completeLesson(c, i);
    save();
  }
  if (a === "bulk")
    form(
      "Bulk import",
      chapter +
        field(
          "lines",
          "One question per line · question | solution | marks | Easy, Medium or Hard",
          "",
          "area",
        ),
      (d) =>
        addQuestions(
          d.lines
            .trim()
            .split("\n")
            .map((line) => {
              const [text, answer, marks, level] = line
                .split("|")
                .map((s) => s.trim());
              return {
                chapter: d.chapter,
                text,
                answer,
                marks,
                level,
                type: types[0],
                bloom: bloom[0],
              };
            }),
        ),
    );
  if (a === "ai")
    form(
      "AI draft",
      chapter +
        (bank
          ? ""
          : periods +
            field("span", "Schedule", "Daily", [
              "Daily",
              "Weekly",
              "Monthly",
            ])) +
        field("prompt", "Instructions", "", "area") +
        field("pdf", "Optional PDF under 3 MB", "", "file", false) +
        "<p>Selected content and PDF will be sent to OpenAI. Review drafts before approval.</p>",
      async (d) => {
        check(cloud?.user, "Configure Firebase and sign in first.");
        if (!bank) check(+d.periods > 0, "Enter positive periods.");
        check(
          d.pdf.size < 3000000 &&
            (!d.pdf.size || d.pdf.type === "application/pdf"),
          "Use a PDF under 3 MB.",
        );
        const pdf = d.pdf.size
          ? await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result);
              reader.onerror = reject;
              reader.readAsDataURL(d.pdf);
            })
          : null;
        const res = await fetch("/api/draft", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + (await cloud.token()),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...d,
            pdf,
            bank,
            subject: c.subject,
            grade: c.grade,
            academicContext: profile(c),
            affiliation: [
              c.board,
              c.authority,
              c.stage,
              c.term ? term + " " + c.term : "",
            ]
              .filter(Boolean)
              .join(" · "),
            syllabus: ch.find((x) => x.name === d.chapter),
          }),
        });
        const result = await res.json().catch(() => ({}));
        check(
          res.ok && result.data,
          result.error || "AI unavailable. Check Vercel configuration.",
        );
        if (bank)
          addQuestions(
            result.data.questions.map((t) => ({ ...t, chapter: d.chapter })),
          );
        else {
          check(result.data.body?.trim(), "Empty response");
          c.lessons.push({
            chapter: d.chapter,
            date: day(),
            span: d.span,
            periods: d.periods,
            body: result.data.body,
            approved: false,
          });
          focus = "";
        }
      },
      "Generate draft",
    );
  if (a === "paper" || a === "sheet") designer(a === "paper", x.name);
  if (a === "open") {
    doc = (page === 5 ? c.papers : c.sheets)[i];
    keyView = false;
    render();
  }
  if (a === "release" && page === 5 && !validPaper(doc))
    return alert("Resolve the blueprint errors before approval.");
  if (a === "release") {
    doc.approved = true;
    save();
  }
  if (a === "key") {
    keyView = !keyView;
    render();
  }
  if (a === "print" && doc.approved) window.print();
  if (a === "word" && doc.approved) {
    const { Document, Packer, Paragraph } = await import("docx");
    download(
      await Packer.toBlob(
        new Document({
          sections: [
            {
              children: $(".print")
                .innerText.split("\n")
                .map((text) => new Paragraph(text)),
            },
          ],
        }),
      ),
      doc.title + ".docx",
    );
  }
});
function download(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

function designer(paper, selected) {
  const rows = c.chapters.flatMap((x) =>
    levels.map((level) => ({ chapter: x.name, level })),
  );
  const initial = selected || names()[0];
  const blueprint =
    '<div class="scroll"><table><tr><th>' +
    unit +
    "</th><th>Easy</th><th>Medium</th><th>Hard</th></tr>" +
    names()
      .map(
        (n, i) =>
          '<tr data-row="details" tabindex="0"><td>' +
          esc(n) +
          "</td>" +
          levels
            .map(
              (l, j) =>
                "<td>" +
                field(
                  "m" + (3 * i + j),
                  "",
                  n === initial && j === 0 ? 2 : 0,
                  "number",
                ) +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</table></div>";
  const common =
    field(
      "title",
      "Title",
      paper
        ? {
            "Early years": "Observation checklist",
            Postgraduate: "Programme assessment",
            Professional: "Professional assessment",
            Vocational: "Skills assessment",
          }[c.stage] || "Class test"
        : c.stage === "Early years"
          ? "Guided activity"
          : "Practice",
    ) +
    field(
      "minutes",
      "Minutes",
      c.stage === "Early years" ? 10 : paper ? 60 : 20,
      "number",
    );
  const yes = ["No", "Yes"];
  const options = paper
    ? blueprint +
      field("sets", "Sets", "1", ["1", "2", "3", "4"]) +
      field("repeat", "Allow reuse between sets", "No", yes) +
      field("choice", "Internal choice for every question", "No", yes)
    : field("purpose", "Purpose", "Revision", [
        "Revision",
        "Homework",
        "Holiday assignment",
        "Remedial",
        "Advanced",
      ]) +
      field("level", "Difficulty", "All", ["All", ...levels]) +
      field("topic", "Exact topic (optional)", "", "text", false) +
      field("completed", "Completed only", "No", yes) +
      names()
        .map(
          (n, i) =>
            '<label><span><input style="width:auto" type="checkbox" name="c' +
            i +
            '" ' +
            (selected && selected !== n ? "" : "checked") +
            "> " +
            esc(n) +
            "</span></label>",
        )
        .join("");
  form(
    paper ? "Blueprint" : "Worksheet",
    common + options,
    (d) => {
      check(+d.minutes > 0, "Enter a positive duration.");
      let sets, used;
      if (paper)
        sets = generate(
          available(c),
          rows.map((r, i) => ({ ...r, marks: +d["m" + i] })),
          +d.sets,
          d.repeat === "Yes",
          d.choice === "Yes",
        );
      else {
        const result = worksheet(available(c), c.chapters, {
          selected: names().filter((_, i) => d["c" + i]),
          completed: d.completed === "Yes",
          level:
            d.level === "All"
              ? { Remedial: "Easy", Advanced: "Hard" }[d.purpose]
              : d.level,
          minutes: +d.minutes,
          topic: d.topic,
        });
        sets = [result.questions];
        used = result.used;
      }
      doc = {
        title: d.title,
        date: day(),
        minutes: d.minutes,
        total: sum(sets[0], (q) => q.marks),
        sets,
        institution: c.institution || db.name,
        blueprint: paper
          ? rows.map((r, i) => ({ ...r, marks: +d["m" + i] }))
          : [],
        subject: c.subject,
        grade: c.grade,
        academicContext: profile(c),
        affiliation: [
          c.board,
          c.authority,
          c.stage,
          c.term ? term + " " + c.term : "",
        ]
          .filter(Boolean)
          .join(" · "),
        approved: false,
        purpose: d.purpose || "",
        used: used || 0,
      };
      (paper ? c.papers : c.sheets).unshift(doc);
      if(page===0&&!paper)doc=null;
      else page = paper ? 5 : 6;
      keyView = false;
    },
    "Generate",
  );
}
function preview() {
  const line = (q) =>
    esc(
      keyView
        ? [q.answer, q.solution, q.rubric].filter(Boolean).join("\n")
        : display(q),
    );
  return (
    row(
      btn("Back", "go:" + page),
      row(
        btn(keyView ? "Student copy" : "Answer key", "key"),
        doc.approved
          ? btn("Print / PDF", "print") + btn("Word", "word")
          : primary("Approve", "release", "Check"),
      ),
    ) +
    '<article class="card print">' +
    doc.sets
      .map(
        (set, i) =>
          '<div style="break-before:' +
          (i ? "page" : "auto") +
          '"><h2>' +
          esc(doc.institution) +
          "</h2>" +
          esc(
            [
              doc.title,
              doc.subject,
              doc.grade,
              doc.affiliation,
              doc.purpose,
              "Set " + "ABCD"[i],
              doc.minutes + " min",
              doc.total + " marks",
              keyView ? "Answer key" : "",
            ]
              .filter(Boolean)
              .join(" · "),
          ) +
          "\n\n" +
          set
            .map(
              (q, j) =>
                j +
                1 +
                ". " +
                line(q) +
                (q.alternative ? "\nOR\n" + line(q.alternative) : "") +
                " [" +
                esc(q.marks) +
                "]",
            )
            .join("\n\n") +
          "</div>",
      )
      .join("") +
    "</article>"
  );
}
start().catch((err) => {
  main.textContent = "Cannot open Firebase workspace. " + err.message;
  if (cloud?.user) {
    const b = document.createElement("button");
    b.textContent = "Sign out and use local workspace";
    b.onclick = async () => {
      localStorage.removeItem("team:" + cloud.user.uid);
      await cloud.toggle();
      location.reload();
    };
    main.append(b);
  }
});

function initial() {
  const d = sample();
  d.name = "Indian Servers Education Group";
  const base = d.courses[0];
  base.segment = "School";
  base.stage = "School";
  base.board = "CBSE";
  base.sheets = [
    {
      title: "Number practice",
      date: day(),
      minutes: 10,
      total: 2,
      sets: [[base.questions[0]]],
      institution: d.name,
      subject: base.subject,
      grade: base.grade,
      approved: false,
    },
  ];
  base.lessons.unshift({
    chapter: base.chapters[0].name,
    date: day(),
    periods: 1,
    body: "Find the highest common factor using prime factorisation.\n\n5 min · Recall prime numbers.\n15 min · Model factor trees for 12 and 18.\n15 min · Compare common factors in pairs.\n5 min · Exit ticket: find the HCF of 20 and 30.",
    approved: true,
  });
  for (const [segment, grade, subject, term, units] of [
    [
      "Higher Secondary",
      "12",
      "Mathematics IIB",
      "2",
      ["Probability", "Calculus", "Sequences"],
    ],
    [
      "Engineering",
      "B.Tech CSE",
      "Data Structures",
      "3",
      ["Arrays", "Linked Lists", "Trees", "Graphs"],
    ],
    [
      "Degree",
      "B.Sc",
      "Computer Science",
      "2",
      ["Programming", "Networks", "Databases"],
    ],
  ]) {
    const chapters = units.map((name, i) => ({
      name,
      topics:
        {
          Arrays: "Indexing,Insertion,Deletion",
          "Linked Lists": "Nodes,Traversal,Insertion",
          Trees: "Binary trees,Traversal,Search",
          Graphs: "Vertices,Edges,Paths",
        }[name] || name + " concepts,Examples,Applications",
      periods: 5,
      actual: 3,
      done: (i % 3) + 1,
      date: day(i * 7),
      outcome: "Explain and apply " + name.toLowerCase(),
    }));
    d.courses.push({
      ...base,
      segment,
      grade,
      subject,
      term,
      chapters,
      board:
        segment === "Higher Secondary" ? "Intermediate board" : "University",
      stage: segment === "Higher Secondary" ? "Intermediate" : "Undergraduate",
      lessons: [],
      questions: [],
      papers: [],
      sheets: [],
    });
  }
  d.activity = d.courses.map((x) => ({
    date: new Date().toISOString(),
    label: "Sample curriculum loaded",
    subject: x.subject,
  }));
  for (const [i, x] of d.courses.entries()) {
    const id = "example-" + i;
    x.chapters.forEach((u) => (u.source = id));
    x.sources = [
      {
        name: x.subject + " · Sample outline",
        id,
        approved: true,
        units: structuredClone(x.chapters),
      },
    ];
  }
  return d;
}
function switchCourse(n, p = page) {
  graphState = {};
  brainSession = {};
  index = n;
  page = p;
  src = pos = topic = 0;
  focus = query = "";
  doc = null;
  render();
}
function shell() {
  document.body.classList.toggle("teacherHome",page===0&&workspace.mode!=="admin");
  document.body.classList.toggle("dark", [10, 11].includes(page));
  document.body.classList.toggle("curriculumView",page===0)
  const nav = [

    [9, "Curricula & Syllabi", "FileText"],
    [14, "Academic Search", "Search"],
    [13, "Source Library", "Library"],
    [16, "Subject Master", "Library"],
    [17, "Topics Studio", "Network"],
    [1, "Subjects & Topics", "Layers"],
    [4, "Question Bank", "Library"],
    [6, "Worksheet Studio", "Copy"],
    [11, "Lesson Planning", "CalendarDays"],
    [5, "Question Paper Studio", "BookMarked"],
    [3, "Lesson Library", "Folder"],
    [7, "Academic Analytics", "ChartColumn"],
    [8, "Institutions & Settings", "Landmark"],
    [2, "Syllabus Tracker", "Activity"],
    [12, "Tools", "Network"],
  ];
  const homeClass = mode => page === 0 && workspace.mode === mode ? "active" : "";
  const teacher = page === 0 && workspace.mode === "teacher";
  $("aside").classList.toggle("teacherNav", teacher);
  const primaryIds = [9,14,4,11,5,2,8];
  const navigation = nav.filter(([id]) => !teacher || !primaryIds.includes(id));
  $("aside").innerHTML =
    '<button type="button" class="brand" aria-label="Academic Studio home" data-action="go:0">' +
    icon("GraduationCap") +
    "<span>Academic Studio™<small>by Indian Servers</small></span></button>" +
    (teacher
      ? btn("Home","home","House",workspace.allResources ? "active" : "") +
        btn("Teacher Workspace","mode:teacher","BookOpen",workspace.allResources ? "" : "active") +
        btn("Curricula & Syllabi","go:9","FileText") +
        btn("Academic Search","go:14","Search") +
        btn("Question Bank","go:4","Layers") +
        btn("Workbook Studio","workbook","BookMarked") +
        btn("Lesson Planning","go:11","CalendarDays") +
        btn("Question Paper Studio","go:5","BookMarked") +
        btn("Mind Maps","mindMaps","Network") +
        btn("Syllabus Tracker","go:2","Activity") +
        "<hr>" + btn("Settings","go:8","Settings") +
        '<details><summary>More tools</summary>'
      : btn("Teacher workspace","mode:teacher","BookOpen")) +
    (cloud.publisher?btn("Review & publish","mode:review","ShieldCheck",homeClass("review")):"") +
    (!cloud.user || cloud.role === "Owner" || cloud.publisher
      ? btn("Academic Command Center","mode:admin","House",homeClass("admin")) : "") +
    navigation
      .map(([id, name, s]) =>
        btn(name, "go:" + id, s, page === id ? "active" : ""),
      )
      .join("") +
    "<hr>" +
    '<a class="directoryLink" href="/subjects/">Browse all subjects</a>' +
    btn("Add course", "course", "Plus") +
    '<div class="bottom">' +
    btn(cloud.user ? "Sign out" : "Google sign-in", "auth", "ShieldCheck") +
    "<small>Powered by Indian Servers Pvt. Ltd.</small></div>" + (teacher ? "</details>" : "");
  $("header").innerHTML =
    '<div class="row">' +
    btn("", "menu", "PanelLeft", "toggle") +
    icon("Landmark") +
    info(
      page ? c.institution || db.name : db.name,
      db.courses.length + " courses · AY " + db.year,
    ) +
    '</div><div class="row">' +
    (page
      ? '<select id="course" aria-label="Course">' +
        db.courses
          .map(
            (x, i) =>
              '<option value="' +
              i +
              '" ' +
              (index === i ? "selected" : "") +
              ">" +
              esc(
                (x.institution ? x.institution + " · " : "") +
                  x.grade +
                  " · " +
                  x.subject +
                  " · " +
                  x.section +
                  " / " +
                  x.term,
              ) +
              "</option>",
          )
          .join("") +
        "</select>"
      : "") +
    '<button data-action="sharePage" aria-label="Copy page link" title="Copy page link">' + icon("Link") + "</button>" +
    btn("", "help", "CircleHelp", "link") +
    btn(cloud.user?.email || "Local workspace", "go:8", "School") +
    "</div>";
  if ([1,16,17].includes(page)) {
    const head=$("header");
    head.firstElementChild.innerHTML='<button class="studioBrand" data-action="go:0" title="Home"><i></i><span>Academic Studio™<small>by Indian Servers</small></span></button>'+icon("Landmark")+"<b>"+esc(db.name)+"</b>";
    head.firstElementChild.insertAdjacentHTML("afterbegin",btn("","menu","PanelLeft","studioMenu"));
    if(page!==1) head.querySelector("#course")?.remove();
    head.lastElementChild.insertAdjacentHTML("afterbegin",icon("CalendarDays")+" AY "+esc(db.year));
  }
  $("header [data-action=menu]")?.setAttribute("aria-label","Toggle navigation");
  if ($("#course"))
    $("#course").onchange = (e) => switchCourse(+e.target.value);
}
const panel = (name, s, content, action = "") =>
  card(row("<h2>" + icon(s) + esc(name) + "</h2>", action) + content);
const bar = (n, color = "#009d86") =>
  '<div class="track"><div style="width:' +
  n +
  "%;background:" +
  color +
  '"></div></div>';
const jump = (name, p) => btn(name, "go:" + p, "ArrowRight", "link");
const count = (x) => sum(x.chapters, (t) => topics(t).length);
const readiness = (x) => {
  const total =
    count(x) +
    sum(
      sources(x).filter((s) => !s.approved),
      (s) => sum(s.units, (t) => topics(t).length),
    );
  return total ? Math.round((count(x) * 100) / total) : 0;
};
function dashboard() {
  const courses = db.courses.filter(
    (x) =>
      (!segment || seg(x) === segments[segment]) &&
      (!scope || (x.institution || db.name) === scope),
  );
  const queue = courses.flatMap((x) => sources(x).map((s, i) => ({ x, s, i })));
  const metrics = [
    [
      "Curricula",
      "BookOpen",
      new Set(
        courses.map((x) =>
          [x.institution, seg(x), x.board, x.grade, x.term].join("/"),
        ),
      ).size,
    ],
    ["Subjects", "Layers", courses.length],
    ["Indexed topics", "Network", sum(courses, count)],
    [
      "Approved questions",
      "CircleHelp",
      sum(courses, (x) => x.questions.filter((q) => q.approved).length),
    ],
  ];
  const intro = row(
    "<div><h1>Academic Command Center</h1><p>Curriculum, knowledge and assessments across institutions</p></div>",
    '<div class="tabs">' +
      segments
        .map((s, i) =>
          btn(
            s,
            "segment:" + i,
            ["Layers", "School", "GraduationCap", "Settings", "FlaskConical"][
              i
            ],
            i === segment ? "primary" : "",
          ),
        )
        .join("") +
      "</div>",
  );
  const stats =
    '<div class="metrics">' +
    metrics
      .map(
        ([l, s, n], i) =>
          '<div class="tint t' +
          i +
          '">' +
          icon(s) +
          "<div>" +
          l +
          "<strong>" +
          n +
          "</strong></div></div>",
      )
      .join("") +
    "</div>";
  const work = panel(
    "Curriculum Workspaces",
    "BookOpen",
    '<div class="scroll"><table><thead><tr><th>Curriculum</th><th>Syllabus progress</th><th>Knowledge readiness</th><th>Action</th></tr></thead><tbody>' +
      courses
        .map(
          (x) => {
            const action = "workspace:" + db.courses.indexOf(x);
            return '<tr data-row="workspace"><td><div class="flex">' +
            tile(segments.indexOf(seg(x)), "BookOpen") +
            info(
              x.grade + " · " + x.subject,
              [seg(x), x.stage, x.board || db.board, x.institution]
                .filter(Boolean)
                .join(" · "),
            ) +
            "</div></td><td><b>" +
            coverage(x) +
            "%</b>" +
            bar(coverage(x)) +
            "<small>" +
            x.chapters.filter((t) => pct(t) === 100).length +
            " of " +
            x.chapters.length +
            " complete</small></td><td><b>" +
            readiness(x) +
            "%</b>" +
            bar(readiness(x)) +
            "<small>" +
            count(x) +
            " indexed topics</small></td><td>" +
            btn("Open", action) +
            "</td></tr>";
          },
        )
        .join("") +
      "</tbody></table></div>" +
      (courses.length ? "" : "<p>Add a course to start this segment.</p>"),
    btn("Add course", "course", "Plus", "link"),
  );
  const jobs = panel(
    "Knowledge Brain · Ingestion Queue",
    "BrainCircuit",
    list(queue, ({ x, s, i }) =>
      item(
        info(s.name, x.subject),
        btn(
          s.approved
            ? "Indexed"
            : s.status && s.status !== "completed"
              ? s.status
              : "Review",
          "source-" + db.courses.indexOf(x) + ":" + i,
        ),
      ),
    ),
    jump("Builder", 9),
  );
  const feed = panel(
    "Academic Activity",
    "Activity",
    list((db.activity || []).slice(0, 8), (a) =>
      item(
        info(a.label, a.subject),
        "<small>" + esc(new Date(a.date).toLocaleDateString()) + "</small>",
      ),
    ),
  );
  const chart = panel(
    "Curriculum Progress",
    "ChartColumn",
    list(
      courses,
      (x) =>
        '<div class="item" data-row="link">' +
        row(
          btn(x.subject, "workspace:" + db.courses.indexOf(x), "", "rowLink"),
          "<b>" + coverage(x) + "%</b>",
        ) +
        bar(coverage(x), "#4537bc") +
        "</div>",
    ),
  );
  const shortcuts = panel(
    "Quick Shortcuts",
    "Zap",
    '<div class="quick">' +
      [11, 6, 4, 5]
        .map((n, i) =>
          btn(
            ["Lesson Planning", "Worksheets", "Question Bank", "Paper Studio"][
              i
            ],
            "go:" + n,
            ["CalendarDays", "Copy", "CircleHelp", "Layers"][i],
            "t" + i,
          ),
        )
        .join("") +
      "</div>",
  );
  const institutions = [
    ...new Set(db.courses.map((x) => x.institution || db.name)),
  ];
  const choose =
    institutions.length < 2
      ? ""
      : '<select id="scope" aria-label="Institution"><option value="">All institutions</option>' +
        institutions
          .map(
            (n) =>
              "<option " +
              (scope === n ? "selected" : "") +
              ">" +
              esc(n) +
              "</option>",
          )
          .join("") +
        "</select>";
  return (
    intro +
    choose +
    stats +
    '<div class="dashboard"><section>' +
    work +
    '<div class="dashboard">' +
    chart +
    shortcuts +
    "</div></section><section>" +
    jobs +
    feed +
    "</section></div>"
  );
}
function account() {
  return panel(
    "Firebase workspace",
    "ShieldCheck",
    (cloud.user
      ? item(
          info("Your UID · " + cloud.role, cloud.user.uid),
          btn("Switch workspace", "join"),
        ) +
        item(
          info("Owner UID", cloud.owner),
          cloud.owner === cloud.user.uid ? btn("Manage access", "grant") : "",
        )
      : "<p>Sign in to use Firestore. Your browser data stays separate.</p>") +
      item(
        "Firebase Analytics",
        btn(
          localStorage.analytics === "yes" ? "Disable" : "Enable",
          "analytics",
        ),
      ),
  );
}
function builder() {
  const files = sources(c),
    s = files[src],
    units = s?.units || [],
    x = units[pos];
  if (
    s &&
    ((s.status && s.status !== "completed") ||
      (s.kind && s.kind !== "Syllabus"))
  )
    return (
      row(
        "<h1>Curriculum Builder</h1>",
      ) +
      card(
        info(s.name, s.status) + btn("Open Source Library", "inspect:" + src),
      ) +
      list(files, (t, i) => btn(t.name, "source:" + i))
    );
  const docs = panel(
    "Source Documents (" + files.length + ")",
    "FileText",
    list(files, (t, i) =>
      item(
        btn(t.name, "source:" + i, "FileText", i === src ? "active" : ""),
        badge(t.approved ? "Indexed" : "Review"),
      ),
    ),
    btn("Add", "upload", "Plus"),
  );
  const tree = panel(
    "Extracted Syllabus Outline",
    "Network",
    list(
      units,
      (t, i) =>
        '<div class="item">' +
        btn(
          i + 1 + ". " + t.name,
          "unit:" + i,
          "Layers",
          i === pos ? "active" : "",
        ) +
        topics(t)
          .map((a) => '<p class="branch">✓ &nbsp;' + esc(a) + "</p>")
          .join("") +
        "</div>",
    ),
    s && !s.approved ? btn("Add unit", "addunit", "Plus") : "",
  );
  const editor = panel(
    "Unit & Topic Editor",
    "BookMarked",
    x
      ? s.approved
        ? item(info(x.name, x.outcome), badge(x.periods + " periods")) +
          jump("Knowledge map", 10)
        : '<form id="editor">' +
          field("name", "Unit title", x.name) +
          field("topics", "Topics · comma separated", x.topics, "area") +
          field("periods", "Periods", x.periods, "number") +
          field("outcome", "Learning outcomes", x.outcome, "area", false) +
          field(
            "prerequisites",
            "Prerequisites",
            x.prerequisites,
            "text",
            false,
          ) +
          row(
            btn("Remove", "removeunit"),
            '<button class="primary">Save edits</button>',
          ) +
          "</form>"
      : "<p>Choose a subject and select a unit to review its topics.</p>",
  );
  return (
    row(
      "<h1>Curriculum Builder</h1>",
    ) +
    card(
      row(
        info(c.subject, profile(c)),
        row(
          btn("Inspect source", "inspect:" + src),
          btn("Edit course", "course:" + index),
          btn("New course", "course", "Plus"),
        ),
      ),
    ) +
    card(
      row(
        '<div class="steps">' +
          ["Upload", "Extract", "Review", "Approve", "Index"]
            .map(
              (v, i) =>
                '<span class="' +
                (s?.approved || (s && i < 2) ? "green" : "") +
                '">' +
                (s?.approved || (s && i < 2) ? "✓" : i + 1) +
                " &nbsp;" +
                v +
                "</span>",
            )
            .join("") +
          "</div>",
        s && !s.approved
          ? primary("Review & Approve", "publish", "Check")
          : jump("Knowledge Brain", 10),
      ),
    ) +
    '<div class="triple">' +
    docs +
    tree +
    editor +
    "</div>"
  );
}

function brain() {
  const x = c.chapters[pos],
    t = x && topics(x)[topic];
  const match = (s) => s.toLowerCase().includes(query.toLowerCase());
  const files = sources(c).filter((s) => s.approved);
  const library = panel(
    "Source Library",
    "BookOpen",
    list(files, (s) =>
      item(
        info(s.name, s.units.length + " units"),
        btn("Inspect", "inspect:" + sources(c).indexOf(s)),
      ),
    ),
    btn("Add", "upload", "Plus"),
  );
  const graph = panel(
    "Knowledge Map",
    "Network",
    '<div class="map"><b>' +
      esc(c.subject) +
      "</b><div>" +
      c.chapters
        .map((u, i) => {
          const leaves = topics(u)
            .map((n, j) =>
              match(u.name + " " + n + " " + u.outcome)
                ? btn(
                    n,
                    "node-" + i + ":" + j,
                    "Check",
                    i === pos && j === topic ? "active" : "",
                  )
                : "",
            )
            .join("");
          return leaves
            ? '<div class="node">' +
                btn(u.name, "node-" + i + ":0", "Layers") +
                "<div>" +
                leaves +
                "</div></div>"
            : "";
        })
        .join("") +
      "</div></div>",
  );
  const linked = c.questions.filter(
    (q) => q.approved && q.chapter === x?.name && (!q.topic || q.topic === t),
  );
  const details = panel(
    t || "Topic overview",
    "FileText",
    x
      ? item(info(x.name, x.outcome), badge("Indexed")) +
          item(
            info(
              "Source",
              files.find((s) => s.id === x.source)?.name || "Course curriculum",
            ),
            "",
          ) +
          item(info("Prerequisites", x.prerequisites || "None specified"), "") +
          files
            .filter((s) => s.linkedTopics?.includes(x.name + " / " + t))
            .map((s) =>
              item(
                esc(s.name),
                btn("Inspect", "inspect:" + sources(c).indexOf(s)),
              ),
            )
            .join("") +
          item("Related questions", badge(linked.length)) +
          linked.map((q) => item(esc(q.text), badge(q.level))).join("") +
          item(
            "Unit lesson plans",
            badge(c.lessons.filter((l) => l.chapter === x.name).length),
          ) +
          item(
            "Unit worksheets",
            badge(
              c.sheets.filter((s) =>
                s.sets.flat().some((q) => q.chapter === x.name),
              ).length,
            ),
          ) +
          jump("Plan lessons", 11)
      : jump("Add curriculum", 9),
  );
  return (
    row(
      "<h1>Academic Knowledge Brain</h1>",
      row(
        badge(count(c) + " indexed topics"),
        badge(files.length + " approved sources"),
      ),
    ) +
    card(
      row(
        info(c.subject, seg(c) + " · " + c.grade),
        '<form id="search" class="flex"><input aria-label="Search topics" placeholder="Search units and topics" value="' +
          esc(query) +
          '"><button>' +
          icon("Search") +
          "Search</button></form>",
      ),
    ) +
    '<div class="triple knowledge">' +
    library +
    graph +
    details +
    "</div>"
  );
}

function planner() {
  const x = c.chapters[pos];
  const lessons = c.lessons.filter((l) => l.chapter === x?.name);
  const doc = c.sheets.find((s) =>
    s.sets.flat().some((q) => q.chapter === x?.name),
  );
  const left = panel(
    "Sources & Topics",
    "Layers",
    list(
      c.chapters,
      (u, i) =>
        '<div class="item">' +
        btn(u.name, "unit:" + i, "BookOpen", i === pos ? "active" : "") +
        (pos === i
          ? topics(u)
              .map(
                (n, j) =>
                  '<p class="branch">' +
                  ((u.breakdown?.[j]?.complete ?? (j < u.done)) ? "✓ " : "○ ") +
                  esc(n) +
                  "</p>",
              )
              .join("")
          : "") +
        "</div>",
    ),
  );
  const mid = panel(
    "Lesson Plan",
    "CalendarDays",
    x
      ? item(
          info(x.name, x.outcome),
          badge(x.actual + " / " + x.periods + " periods"),
        ) +
          bar(pct(x)) +
          list(
            lessons,
            (l) =>
              '<div class="item">' +
              row(
                info(
                  l.date,
                  l.periods + (+l.periods === 1 ? " period" : " periods"),
                ),
                badge(l.done ? "Completed" : l.approved ? "Approved" : "Draft"),
              ) +
              "<article>" +
              esc(l.body) +
              "</article>" +
              row(
                l.done ? "" : btn("Edit", "lesson:" + c.lessons.indexOf(l)),
                l.done
                  ? ""
                  : btn(
                      l.approved ? "Complete" : "Approve",
                      (l.approved ? "complete:" : "approve:") +
                        c.lessons.indexOf(l),
                    ),
              ) +
              "</div>",
          ) +
          item(btn("Plan lesson", "lesson", "Plus"), jump("Library", 3))
      : jump("Add curriculum", 9),
    btn("Plan with AI", "ai", "Sparkles"),
  );
  const right = panel(
    "Worksheet Studio",
    "Copy",
    doc
      ? item(
          info(doc.title, doc.minutes + " minutes"),
          btn("Open", "practice:" + c.sheets.indexOf(doc)),
        ) +
          doc.sets[0]
            .map((q, i) => item(esc(i + 1 + ". " + q.text), badge(q.level)))
            .join("") +
          "<details><summary>Answer key</summary>" +
          doc.sets[0].map((q) => item(esc(q.answer), "")).join("") +
          "</details>"
      : "<p>Generate practice exercises from approved questions for this unit.</p>",
    jump("View all", 6),
  );
  return (
    row(
      "<h1>AI Lesson Planner & Worksheet Studio</h1>",
      primary("Generate worksheet", "sheet:" + pos, "Sparkles"),
    ) +
    '<div class="triple knowledge">' +
    left +
    mid +
    right +
    "</div>"
  );
}
function validPaper(d) {
  return (
    d.sets.length > 0 &&
    d.sets.every(
      (set) =>
        set.length &&
        sum(set, (q) => q.marks) === d.total &&
        set.every(
          (q) =>
            q.text &&
            q.answer &&
            (!q.alternative || +q.alternative.marks === +q.marks),
        ) &&
        (d.blueprint || []).every(
          (r) =>
            sum(
              set.filter((q) => q.chapter === r.chapter && q.level === r.level),
              (q) => q.marks,
            ) === r.marks,
        ),
    )
  );
}
function paperView() {
  const set = doc.sets[0],
    valid = validPaper(doc);
  const left = panel(
    "Paper Configuration",
    "Settings",
    item(info(doc.subject, doc.grade), badge(doc.minutes + " min")) +
      item("Sets", badge(doc.sets.length)) +
      item("Max marks", badge(doc.total)) +
      item("Questions per set", badge(set.length)) +
      item(primary("New blueprint", "paper"), ""),
  );
  const right = panel(
    "Blueprint & Live Validation",
    "ShieldCheck",
    item(
      info("Marks target", sum(set, (q) => q.marks) + " / " + doc.total),
      badge(valid ? "Valid" : "Review", valid ? "" : "late"),
    ) +
      levels
        .map((l) => {
          const n = sum(
            set.filter((q) => q.level === l),
            (q) => q.marks,
          );
          return (
            '<div class="item">' +
            row(l, n + " marks") +
            bar((100 * n) / doc.total) +
            "</div>"
          );
        })
        .join("") +
      "<h3>Unit weightage · Set A</h3>" +
      [...new Set(set.map((q) => q.chapter))]
        .map((n) =>
          item(
            esc(n),
            badge(
              sum(
                set.filter((q) => q.chapter === n),
                (q) => q.marks,
              ) + " marks",
            ),
          ),
        )
        .join(""),
  );
  const view = preview(),
    n = view.indexOf("<article");
  return (
    "<h1>Question Paper Studio</h1>" +
    view.slice(0, n) +
    '<div class="triple exam">' +
    left +
    view.slice(n) +
    right +
    "</div>"
  );
}
function capture() {
  const editor = $("#editor");
  if (editor)
    Object.assign(
      sources(c)[src].units[pos],
      Object.fromEntries(new FormData(editor)),
    );
}
function bindViews() {
  // Record lists use cards or divs instead of native table rows.
  for (const button of main.querySelectorAll(
    '.item button:is([data-action^="source:"],[data-action^="source-"],[data-action^="unit:"]), .card button[data-action^="open:"]',
  )) {
    const record = button.closest(".item, .card");
    if (!record || record.querySelectorAll("button").length !== 1) continue;
    record.dataset.row = "link";
    button.classList.add("rowLink");
  }
  if (cloud.role === "Viewer") {
    main
      .querySelectorAll("#editor input,#editor textarea,#editor button")
      .forEach((n) => (n.disabled = true));
  }
  if ($("#scope"))
    $("#scope").onchange = (e) => {
      scope = e.target.value;
      const n = db.courses.findIndex(
        (x) =>
          (!scope || (x.institution || db.name) === scope) &&
          (!segment || seg(x) === segments[segment]),
      );
      if (n >= 0) index = n;
      render();
    };
  const editor = $("#editor");
  if (editor)
    editor.onsubmit = (e) => {
      e.preventDefault();
      capture();
      save();
    };
  if ($("#search"))
    $("#search").onsubmit = (e) => {
      e.preventDefault();
      query = $("#search input").value;
      render();
    };
}
async function extract(file) {
  if (/\.pdf$/i.test(file.name))
    return (await import("./pdf.js")).extractPdf(file);
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./extract.worker.js", import.meta.url), {
      type: "module",
    });
    const stop = (error, data) => {
      worker.terminate();
      clearTimeout(timeout);
      error ? reject(Error(error)) : resolve(data);
    };
    const timeout = setTimeout(
      () => stop("Extraction timed out. Split the source into smaller files."),
      60000,
    );
    worker.onmessage = (e) => stop(e.data.error, e.data.pages);
    worker.onerror = (e) => stop(e.message || "Extraction failed");
    worker.postMessage(file);
  });
}
async function extra(a, i) {
  if (a === "inspect") {
    capture();
    src = i;
    page = 13;
    render();
  } else if (a === "help")
    form(
      "Academic Studio",
      "<p>Choose a course or add one. Choose a mapped subject, edit each unit, then approve it to make its topics available for lessons and assessments. Sample courses can be cleared in Settings.</p>",
    );
  else if (a === "segment") {
    segment = i;
    const n = db.courses.findIndex(
      (t) =>
        (!scope || (t.institution || db.name) === scope) &&
        (!i || seg(t) === segments[i]),
    );
    if (n >= 0) index = n;
    render();
  } else if (a === "workspace") switchCourse(i, 9);
  else if (a === "teaching") switchCourse(i, 1);
  else if (a === "practice") {
    doc = c.sheets[i];
    page = 6;
    keyView = false;
    render();
  } else if (a.startsWith("node-")) {
    pos = +a.split("-")[1];
    topic = i;
    render();
  } else if (a === "source" || a.startsWith("source-")) {
    if (a !== "source") index = +a.split("-")[1];
    src = i;
    pos = 0;
    const target = sources(db.courses[index])[i];
    page = page===22 && target?.status && target.status!=="completed"?23:
      (target?.kind && target.kind !== "Syllabus") ||
      (target?.status && target.status !== "completed")
        ? 13
        : 9;
    render();
  } else if (a === "unit") {
    const editing = $("#editor");
    capture();
    pos = i;
    focus = c.chapters[i]?.name || "";
    if (editing) save();
    else render();
  } else if (a === "addunit") {
    capture();
    const units = sources(c)[src].units;
    pos =
      units.push({
        name: "New unit",
        topics: "",
        outcome: "",
        periods: 1,
        actual: 0,
        done: 0,
      }) - 1;
    save();
  } else if (a === "removeunit") {
    sources(c)[src].units.splice(pos, 1);
    pos = 0;
    save();
  } else if (a === "publish") {
    capture();
    const s = sources(c)[src];
    try {
      const chapters = publish(s, c.chapters, day(30));
      if (
        confirm(
          "Approve and index " +
            chapters.length +
            " units in " +
            c.subject +
            "?",
        )
      ) {
        c.chapters.push(...chapters);
        s.approved = true;
        s.verifiedBy = cloud.user?.uid || "local";
        s.verifiedAt = new Date().toISOString();
        page = 10;
        pos = c.chapters.length - chapters.length;
        topic = 0;
        save();
      }
    } catch (err) {
      alert(err.message);
    }
  } else if (a === "upload") {
    uploadSource(true);
  } else if (a === "join")
    form(
      "Switch workspace",
      field("owner", "Workspace owner UID", cloud.owner),
      async (d) => {
        await queue;
        cloud.join(d.owner);
      },
    );
  else if (a === "grant")
    form(
      "Manage access",
      field("uid", "Firebase user UID") +
        field("role", "Workspace role", "Viewer", [
          "Viewer",
          "Editor",
          "Remove",
        ]),
      (d) => cloud.grant(d.uid, d.role),
    );
  else if (a === "analytics") {
    await queue;
    localStorage.analytics = localStorage.analytics === "yes" ? "no" : "yes";
    location.reload();
  } else return false;
  return true;
}

import {
  hierarchy,
  segments,
  typesOfInstitution,
  boards,
  stages,
  grades,
  profile,
} from "./hierarchy";

function uploadSource(syllabus) {
  const options = db.courses.map(
    (x, j) => j + 1 + ". " + x.grade + " · " + x.subject,
  );
  const enabled = !cloud.user || import.meta.env.VITE_BRAIN_JOBS === "true";
  if (!enabled)
    return form(
      "Cloud processing unavailable",
      "<p>Deploy the Academic Brain worker and Storage rules, then set VITE_BRAIN_JOBS=true. Sign out to test small documents locally.</p>",
    );
  const optional = (name, label) => field(name, label, "", "text", false);
  form(
    syllabus ? "Upload syllabus" : "Add source",
    field("target", "Destination course", options[index], options) +
      field(
        "kind",
        "Source type",
        syllabus ? "Syllabus" : "Faculty notes",
        kinds,
      ) +
      field(
        "file",
        "PDF, DOCX, Markdown or TXT · " +
          (cloud.user ? "15 MB" : "2 MB local preview"),
        "",
        "file",
      ) +
      "<p>" +
      (cloud.user
        ? "Originals go to Firebase Storage for background processing."
        : "Small files are processed and kept in this browser. Originals are not archived.") +
      "</p>" +
      optional("title", "Title (defaults to filename)") +
      field("language", "Language", "English") +
      '<details><summary>Publication details</summary><div class="grid">' +
      optional("author", "Author") +
      optional("publisher", "Publisher") +
      optional("edition", "Edition") +
      optional("year", "Publication year") +
      "</div></details>" +
      '<label class="authz"><input type="checkbox" name="authorization" value="Uploader confirmed usage rights" required>I am authorized to process this material.</label>',
    async (d) => {
      const target = options.indexOf(d.target),
        course = db.courses[target];
      const status = $("dialog [role=alert]");
      status.textContent = "Validating file…";
      if (!cloud.user)
        check(
          d.file.size <= 2097152,
          "Use a file under 2 MB locally or sign in for background processing.",
        );
      const hash = await fingerprint(d.file);
      const s = newSource(course, d, d.file, hash, cloud, profile(course));
      if (cloud.user) {
        status.textContent = "Archiving original and queuing extraction…";
        await cloud.store(s.id, d.file);
        await cloud.enqueue(jobFor(s));
      } else {
        status.textContent = "Extracting and chunking…";
        const pages = await extract(d.file);
        const data = await localEvidence(s, pages);
        s.units = reviewUnits(s, pages);
        Object.assign(s, {
          status: "completed",
          progress: 100,
          pageCount: pages.length,
          emptyPages: pages.filter((p) => !p.text.trim()).map((p) => p.page),
          chunkCount: data.chunks.length,
        });
        await cache(s.id, data);
      }
      course.sources ??= [];
      course.sources.unshift(s);
      switchCourse(target, !cloud.user && s.kind === "Syllabus" ? 9 : 13);
    },
    cloud.user
      ? "Queue document"
      : syllabus
        ? "Extract syllabus"
        : "Process source",
  );
}
async function refreshJob(i, action) {
  const course = c,
    s = sources(c)[i];
  if (!cloud.user || s.owner !== cloud.owner)
    throw Error("Switch to the original workspace.");
  if (action !== "refresh")
    await cloud.status(s.id, action === "retry" ? "queued" : "cancelled");
  const job = await cloud.job(s.id);
  if (!job || job.hash !== s.hash)
    throw Error("The processing job could not be matched to this file.");
  if (job.status === "completed") {
    const pages = await cloud.results(s.id, "pages");
    s.units = reviewUnits(s, pages);
  }
  for (const k of [
    "status",
    "progress",
    "logs",
    "error",
    "pageCount",
    "chunkCount",
    "emptyPages",
  ])
    if (job[k] != null) s[k] = job[k];
  if (course === c) src = i;
  if (job.status === "completed" && cloud.role !== "Viewer") save();
  else render();
}
function selectSource(i) {
  const s = sources(c)[i];
  if (!s.kind || s.kind === "Syllabus") {
    src = i;
    pos = 0;
    page = 9;
    return render();
  }
  const choices = c.chapters.flatMap((x) =>
    topics(x).map((t) => x.name + " / " + t),
  );
  if (!choices.length)
    return form(
      "No curriculum topics",
      "<p>Approve a syllabus or add a curriculum unit first.</p>",
    );
  form(
    "Review topic links",
    choices
      .map(
        (name, j) =>
          '<label class="authz"><input type="checkbox" name="t' +
          j +
          '" ' +
          (s.linkedTopics?.includes(name) ? "checked" : "") +
          ">" +
          esc(name) +
          "</label>",
      )
      .join(""),
    cloud.role === "Viewer"
      ? null
      : (d) => {
          const links = choices.filter((v, j) => d["t" + j]);
          check(links.length, "Select a topic to approve this source.");
          s.linkedTopics = links;
          s.approved = true;
          s.verifiedAt = new Date().toISOString();
          s.verifiedBy = cloud.user?.uid || "local";
        },
    "Approve links",
  );
}
