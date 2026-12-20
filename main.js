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
  Check,
} from "lucide";
import { generate, worksheet } from "./paper.js";
import {
  progress,
  completeLesson,
  identity,
  validateQuestion,
} from "./curriculum.js";

const icons = {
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
  Check,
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
const key = "academic-studio-v1",
  env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
async function start() {
  if (Object.values(config).every(Boolean))
    cloud = await (await import("./cloud")).connect(config);
  const raw = cloud?.user ? await cloud.read() : localStorage.getItem(key);
  db = raw ? JSON.parse(raw) : sample();
  render();
}
let queue = Promise.resolve();
function save() {
  const data = JSON.stringify(db);
  queue = queue
    .then(() =>
      cloud?.user ? cloud.write(data) : localStorage.setItem(key, data),
    )
    .catch(() =>
      alert("Save failed. Check your storage or connection before leaving."),
    );
  render();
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
function render() {
  c = db.courses[index];
  [unit, staff, subject, grade, term, section, outcome] =
    db.kind === "School"
      ? [
          "Chapter",
          "Teacher",
          "Subject",
          "Class",
          "Term",
          "Section",
          "Learning outcomes",
        ]
      : [
          "Unit",
          "Faculty",
          "Course",
          "Programme",
          "Semester",
          "Batch",
          "COs / POs",
        ];
  $("aside").innerHTML =
    '<div class="brand"><span class="icon">' +
    icon("GraduationCap") +
    "</span>Academic Studio</div>" +
    pages
      .map(
        (p, i) =>
          (i === 1
            ? "<small>CURRICULUM</small>"
            : i === 4
              ? "<small>ASSESSMENT</small>"
              : i === 7
                ? "<small>INSIGHTS</small>"
                : i === 8
                  ? '<div class="bottom"></div>'
                  : "") +
          btn(p, "go:" + i, symbols[i], page === i ? "active" : ""),
      )
      .join("") +
    "<small>" +
    (cloud?.user ? "FIREBASE" : "BROWSER STORAGE") +
    "</small>";
  $("header").innerHTML =
    '<button id="menu" data-action="menu">' +
    icon("Menu") +
    "</button><strong>" +
    esc(db.name) +
    " &nbsp; · &nbsp; " +
    esc(db.year) +
    '</strong><select aria-label="Current course" id="course">' +
    db.courses
      .map(
        (x, i) =>
          `<option value="${i}" ${i === index ? "selected" : ""}>${esc(grade + " " + x.grade + " " + x.section + " · " + x.subject + " · " + term + " " + x.term)}</option>`,
      )
      .join("") +
    "</select>" +
    btn(
      c.teacher
        .split(" ")
        .map((t) => t[0])
        .join("")
        .slice(0, 2),
      "go:8",
      "",
      "icon",
    );
  $("#course").onchange = (e) => {
    index = +e.target.value;
    focus = "";
    doc = null;
    render();
  };
  const ch = c.chapters,
    qs = c.questions,
    ready = qs.filter((q) => q.approved),
    late = ch.filter((x) => x.date < day() && pct(x) < 100);
  const bars = list(
    ch,
    (x, i) =>
      '<div class="item">' +
      row("<b>" + esc(x.name) + "</b>", pct(x) + "%") +
      `<div class="track"><div style="width:${pct(x)}%;background:${colors[i % 5]}"></div></div></div>`,
  );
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
  if (!page)
    html =
      `<div class="hero"><h1>Welcome, ${esc(c.teacher.split(" ")[0])}!</h1><p>Plan. Teach. Practice. Assess.</p>${primary("Create new", "new")}</div>` +
      stats +
      '<div class="grid split">' +
      card(
        title("Syllabus progress", btn("View tracker", "go:2", "", "link")) +
          bars,
      ) +
      card(
        title("Upcoming lessons", btn("View all", "go:3", "", "link")) +
          list(
            c.lessons
              .filter((l) => !l.done && l.date >= day())
              .sort((a, b) => a.date.localeCompare(b.date))
              .slice(0, 5),
            (l) =>
              item(info(l.chapter, l.periods + " period(s)"), badge(l.date)),
          ) +
          item(btn("Plan a lesson", "lesson", "Plus", "link"), ""),
      ) +
      "</div>";
  if (page === 1 || page === 2)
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
                .map((t, j) => badge((j < x.done ? "✓ " : "") + t))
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
  if (page === 3 || page === 4) {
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
        ) +
        list(page === 5 ? c.papers : c.sheets, (x, i) =>
          card(
            row(
              info(x.title, x.date + " · " + x.total + " marks"),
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
            return item(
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
              badge(coverage(x) + "%"),
            );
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
  main.innerHTML = "<section>" + html + "</section>";
  paint();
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
  modal.innerHTML =
    "<form>" +
    title(label, btn("", "close", "X", "link")) +
    body +
    '<p role="alert"></p>' +
    (callback ? '<button class="primary">' + submit + "</button>" : "") +
    "</form>";
  modal.showModal();
  paint();
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const button = e.submitter;
    button.disabled = true;
    try {
      const data = Object.fromEntries(new FormData(e.target));
      await callback(data);
      modal.close();
      save();
    } catch (err) {
      $("[role=alert]").textContent = err.message;
    } finally {
      button.disabled = false;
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
  const [a, b] = action.split(":"),
    i = Number(b),
    ch = c.chapters,
    x = ch[i] || {},
    bank = page === 4,
    arr = bank ? c.questions : c.lessons,
    q = arr[i] || {};
  $("aside").classList.toggle("open", a === "menu");
  modal.close();
  if (a === "go") {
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
      alert(err.message);
    }
  }
  if (a === "institution")
    form(
      "Institution",
      field("name", "Institution", db.name) +
        field("kind", "Type", db.kind, ["School", "College", "Independent"]) +
        field("board", "Board / University", db.board) +
        field("year", "Academic year", db.year),
      (d) => Object.assign(db, d),
    );
  if (a === "course") {
    const t = db.courses[i] || {};
    form(
      subject,
      field("subject", subject, t.subject) +
        field("grade", grade, t.grade) +
        field("section", section, t.section) +
        field("term", term, t.term) +
        field("teacher", staff, t.teacher) +
        field("weekly", "Periods per week", t.weekly || 0, "number"),
      (d) => {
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
  }
  if (
    a === "reset" &&
    confirm(
      "Clear all courses and documents in this workspace and keep one empty course?",
    )
  ) {
    Object.assign(c, {
      chapters: [],
      lessons: [],
      questions: [],
      sheets: [],
      papers: [],
    });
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
        for (const t of [...c.lessons, ...c.questions])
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
      (d) => Object.assign(x, { actual: +d.actual, done: +d.done }),
    );
  if (
    ["lesson", "question", "paper", "sheet", "ai", "bulk"].includes(a) &&
    !ch.length
  )
    return alert("Add a syllabus " + unit.toLowerCase() + " first.");
  const chapter = field("chapter", unit, q.chapter || focus, names());
  const periods = field("periods", "Periods", q.periods || 1, "number");
  if (a === "lesson")
    form(
      "Lesson plan",
      chapter +
        field("date", "Start date", q.date || day(), "date") +
        field("span", "Schedule", q.span, ["Daily", "Weekly", "Monthly"]) +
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
        c.lessons[i >= 0 ? i : c.lessons.length] = { ...d, approved: false };
        page = 3;
        focus = "";
      },
    );
  if (a === "question")
    form(
      "Question",
      chapter +
        field("text", "Question and options", q.text, "area") +
        field("answer", "Solution and marking scheme", q.answer, "area") +
        '<div class="grid">' +
        field("type", "Type", q.type, types) +
        field("level", "Difficulty", q.level, levels) +
        field("marks", "Marks", q.marks || 2, "number") +
        field("bloom", "Bloom’s taxonomy", q.bloom, bloom) +
        "</div>" +
        field("topic", "Topic", q.topic, "text", false) +
        field("exam", "Previous exam", q.exam, "text", false),
      (d) => {
        valid(
          d,
          c.questions.filter((t) => t !== q),
        );
        c.questions[i >= 0 ? i : c.questions.length] = {
          ...d,
          approved: false,
        };
        page = 4;
        focus = "";
      },
    );
  if (a === "approve") {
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
          "<tr><td>" +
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
    field("title", "Title", paper ? "Class test" : "Practice") +
    field("minutes", "Minutes", paper ? 60 : 20, "number");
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
          c.questions,
          rows.map((r, i) => ({ ...r, marks: +d["m" + i] })),
          +d.sets,
          d.repeat === "Yes",
          d.choice === "Yes",
        );
      else {
        const result = worksheet(c.questions, c.chapters, {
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
        institution: db.name,
        subject: c.subject,
        grade: c.grade,
        approved: false,
        purpose: d.purpose || "",
        used: used || 0,
      };
      (paper ? c.papers : c.sheets).unshift(doc);
      page = paper ? 5 : 6;
      keyView = false;
    },
    "Generate",
  );
}
function preview() {
  const line = (q) => esc(keyView ? q.answer : q.text);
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
  main.textContent = "Could not open workspace. " + err.message;
});
