import "./style.css";
import {
  fresh,
  bankFor,
  presets,
  generateSections,
  importSheet,
  problems,
  totals,
  section,
  move,
  cost,
} from "./model.js";
import { preview, word } from "./export.js";
import { diagrams, esc, drawing } from "../diagram-studio/library.js";
import { canEdit } from "../bank/model.js";
import { identity } from "../curriculum.js";

const button = (name, label, index = "", attr = "") =>
  `<button data-wb="${name}" data-index="${index}" type="button" ${attr}>${esc(label)}</button>`;
const opts = (list, value) =>
  list
    .map((x) => `<option ${value === x ? "selected" : ""}>${esc(x)}</option>`)
    .join("");
const choose = (id, label, list, selected) =>
  `<label>${label}<select data-field="${id}">${opts(list, selected)}</select></label>`;
const field = (id, label, v = "", type = "text") =>
  `<label>${label}${type === "area" ? `<textarea data-field="${id}">${esc(v)}</textarea>` : `<input type="${type}" data-field="${id}" value="${esc(v)}">`}</label>`;
const toggle = (id, label, v) =>
  `<label class="wb-check"><input data-field="${id}" type="checkbox" ${v ? "checked" : ""}>${label}</label>`;
const row = (...html) => '<div class="wb-row">' + html.join("") + "</div>";

export function openWorkbook({
  initialChapter,
  c,
  cloud,
  school,
  existing,
  save,
  render,
  download,
}) {
  canEdit(cloud);
  const bank = bankFor(c),
    names = c.chapters.map((ch) => ch.name);
  const prior = c.sheets.filter((s) => s.approved && !s.workbook);
  let book = existing ? structuredClone(existing) : fresh(c, school);
  const settings = book.filters
    ? structuredClone(book.filters)
    : { selected: initialChapter ? [initialChapter] : names.slice(), type: "All", topic: "", completed: false };
  let scale = 1;
  let dirty = false,
    key = false,
    active = 0,
    tab = existing ? "Sections" : "Setup",
    locked = !!book.approved;
  const host = document.createElement("div");
  const outside = [
    ...document.querySelectorAll("body > aside,body > header,body > main"),
  ].filter((el) => !el.inert);
  outside.forEach((el) => (el.inert = true));
  host.className = "wb";
  host.setAttribute("role", "dialog");
  host.setAttribute("aria-modal", "true");
  host.setAttribute("aria-label", "Workbook Generator");
  document.body.append(host);
  const q = (s) => host.querySelector(s);
  const message = (t, error = false) => {
    const out = q(".wb-status");
    out.textContent = t;
    out.classList.toggle("wb-error", error);
  };
  const warn = (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  };
  function close() {
    if (host.inert) return;
    if (dirty && !confirm("Discard unsaved workbook changes?")) return;
    host.remove();
    outside.forEach((v) => (v.inert = false));
    window.removeEventListener("beforeunload", warn);
    document.removeEventListener("keydown", keys, true);
  }
  const checkRelease = () => {
    if (!locked) throw Error("Approve this workbook before exporting.");
    const warnings = problems(book, c);
    if (warnings.length)
      throw Error(warnings[0] + " Create an editable copy first.");
  };
  function keys(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
    if (e.ctrlKey || e.metaKey) {
      if (["p", "s", "k"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (e.key.toLowerCase() === "s" && !locked) q("[data-wb=draft]").click();
      if (e.key.toLowerCase() === "p") q("[data-wb=print]")?.click();
    }
  }
  document.addEventListener("keydown", keys, true);
  window.addEventListener("beforeunload", warn);
  function generate() {
    const next = generateSections(
      c,
      { ...settings, level: book.level, time: book.time },
      bank,
    );
    book.sections = next.sections;
    book.sets = next.sets;
    active = 0;
    return next.notices;
  }
  let notice = "";
  if (!existing && names.length)
    try {
      notice = generate().notices.join(" ");
    } catch (err) {
      notice = err.message;
    }
  function refresh() {
    const stats = totals(book);
    q(".wb-stats").innerHTML =
      `<strong>${esc(book.title)}</strong> <span>${esc(book.grade)} · ${esc(book.subject)}</span>` +
      [
        ["Sections", book.sections.length],
        ["Questions", stats.questions],
        ["Diagrams", stats.figures],
        ["Marks", stats.total],
        ["Minutes", stats.minutes],
      ]
        .map(
          ([k, v]) =>
            `<span><b>${v}</b> ${v === 1 ? k.slice(0, -1) : k}</span>`,
        )
        .join("");
    q(".wb-preview").innerHTML =
      preview(book, key) || "<p>Add a chapter to begin.</p>";
    for (const article of q(".wb-preview").querySelectorAll("article")) {
      const sub = article.querySelector(".wb-sub");
      if (!sub || !article.querySelector(".wb-figure")) continue;
      const head = article.querySelector(".wb-meta");
      const banner = document.createElement("span");
      banner.className = "wb-banner";
      banner.textContent = [
        sub.textContent,
        book.grade,
        book.subject,
        key ? "Teacher key" : "",
      ]
        .filter(Boolean)
        .join("　 ·　 ");
      head.insertAdjacentElement("afterend", banner);
      article.classList.add("illustrated");
    }
    const thumbs = q(".wb-thumbs");
    thumbs.replaceChildren();
    Array.from(q(".wb-preview").querySelectorAll("article")).forEach(
      (article, i) => {
        const jump = document.createElement("button");
        jump.dataset.wb = "jump";
        jump.dataset.index = i;
        jump.setAttribute("aria-pressed", i === active + Number(book.cover));
        const title = article.querySelector(".wb-title").textContent;
        const paper = document.createElement("span");
        paper.textContent = title;
        const figure = article.querySelector("svg");
        if (figure) paper.append(figure.cloneNode(true));
        jump.append(paper, i === 0 && book.cover ? "Cover" : title);
        thumbs.append(jump);
      },
    );
    zoom(scale);
    q(".wb-state").textContent = locked
      ? "Approved"
      : dirty
        ? "Unsaved changes"
        : "Draft";
    q(".wb-issues").textContent = problems(book, c).join(" ");
  }
  function changed() {
    dirty = true;
    message("");
    refresh();
  }
  function zoom(value) {
    scale = Math.min(2, Math.max(0.25, value));
    q(".wb-preview").style.zoom = scale;
    q(".wb-tools output").textContent = Math.round(scale * 100) + "%";
  }
  function shell() {
    host.innerHTML = `<div class="wb-brand"><i></i><b>Academic Studio</b>　 ${esc(school)}<div class="wb-fill"></div>${button("exit", "← Back")}</div><div class="wb-header"><strong>Workbook Studio</strong><div class="wb-state"></div><div class="wb-fill"></div>${button("switch", key ? "Student copy" : "Teacher key")}${locked ? button("copy", "Edit a copy") + button("word", "Word") + button("print", "Print / PDF") : button("draft", "Save draft") + button("approve", "Approve workbook")}</div>
 <div class="wb-stats"></div><div class="wb-status" role="status"></div>
 <div class="wb-work">${locked ? "" : `<div class="wb-control"><div class="wb-tabs">${["Setup", "Sections", "Layout"].map((t) => button("tab", t, t, 'aria-pressed="' + (t === tab) + '"')).join("")}</div><div class="wb-panel"></div></div>`}
 <div class="wb-stage"><div class="wb-tools"><b>◉　Live preview</b><div class="wb-fill"></div>${button("minus", "−")}<output></output>${button("plus", "＋")}${button("fit", "Fit page")}</div><div class="wb-stage-body"><div class="wb-thumbs"></div><div class="wb-pages"><div class="wb-issues" role="alert"></div><div class="wb-preview"></div></div></div></div></div>`;
    if (!locked) panel();
    refresh();
    if (tab === "Sections" && book.cover && !locked)
      q(".wb-preview").children[active + 1]?.scrollIntoView({ block: "start" });
    if (notice) {
      message(notice);
      notice = "";
    }
  }
  function panel() {
    const el = q(".wb-panel");
    q("[data-wb=populate]")?.remove();
    if (tab === "Setup") {
      el.innerHTML =
        field("title", "Workbook title", book.title) +
        choose("purpose", "Template", Object.keys(presets), book.purpose) +
        row(
          field("date", "Issue date", book.date, "date"),
          field("due", "Due date", book.due, "date"),
        ) +
        field(
          "instructions",
          "Student instructions",
          book.instructions,
          "area",
        ) +
        `<h3>Build from question bank</h3><small>${bank.length} current published questions. Apply filters with Rebuild sections.</small>` +
        row(
          choose(
            "level",
            "Difficulty",
            ["All", "Easy", "Medium", "Hard"],
            book.level,
          ),
          field("time", "Minutes per chapter", book.time, "number"),
        ) +
        choose(
          "type",
          "Question type",
          ["All", ...new Set(bank.map((v) => v.type).filter(Boolean))],
          settings.type,
        ) +
        field("topic", "Topic or question contains", settings.topic) +
        toggle("completed", "Only completed chapters", settings.completed) +
        row(button("all", "All chapters"), button("none", "Clear")) +
        '<div class="wb-chapters">' +
        names
          .map((name, i) =>
            toggle(
              "chapter" + i,
              esc(name) + " · " + bank.filter((q) => q.chapter === name).length,
              settings.selected.includes(name),
            ),
          )
          .join("") +
        "</div>" +
        button("generate", "Rebuild sections") +
        (prior.length
          ? "<h3>Combine approved worksheets</h3>" +
            choose(
              "sheet",
              "Saved worksheet",
              prior.map((s, i) => i + 1 + ". " + s.title + " · " + s.date),
            ) +
            button("append", "Add worksheet questions")
          : "");
    } else if (tab === "Layout") {
      el.innerHTML =
        field("institution", "Institution", book.institution) +
        field("teacher", "Teacher", book.teacher) +
        toggle("cover", "Cover and contents", book.cover) +
        toggle("tracker", "Completion tracker on cover", book.tracker) +
        toggle("outcomes", "Learning goals", book.outcomes) +
        toggle("reflection", "Self-check after each section", book.reflection) +
        field(
          "lines",
          "Answer lines per exercise · 0–12",
          book.lines,
          "number",
        ) +
        row(
          field("figureMarks", "Marks per diagram", book.figureMarks, "number"),
          field("figureTime", "Minutes per diagram", book.figureTime, "number"),
        ) +
        "<p>Each chapter starts on a new printed page. The teacher key includes available answers, solutions and marking guidance.</p>";
    } else {
      const s = book.sections[active],
        set = book.sets[active];
      el.innerHTML =
        `<h3>Sections (${book.sections.length})</h3>${book.sections.map((v, i) => row(button("select", i + 1 + ". " + v.title, i, 'aria-pressed="' + (active === i) + '"'), button("up", "↑", i, 'aria-label="Move section up"'), button("down", "↓", i, 'aria-label="Move section down"'), button("remove", "×", i, 'aria-label="Remove section"'))).join("")}` +
        (names.length
          ? row(
              choose("newChapter", "Chapter", names),
              button("add", "Add section"),
            )
          : "<p>Add chapters in Syllabus Manager first.</p>");
      if (!s) return;
      const used = new Set(book.sets.flat().map((q) => identity(q.text)));
      const choices = bank
        .map((v, i) => ({ v, i }))
        .filter(
          ({ v }) => v.chapter === s.chapter && !used.has(identity(v.text)),
        );
      const figures = diagrams.filter(
        (d) => !book.sections.some((v) => v.figures.includes(d.id)),
      );
      el.innerHTML +=
        `<hr><h3>Section details</h3>${field("sectionTitle", "Section title", s.title)}<h3>Practice questions</h3>` +
        set
          .map(
            (v, i) =>
              `<div class="wb-item">${esc(v.text)}<small>${esc(v.level)} · ${v.marks} marks · ${cost(v)} min</small>${row(button("qup", "↑", i), button("qdown", "↓", i), button("drop", "Remove", i))}</div>`,
          )
          .join("") +
        (choices.length
          ? `<label>Available published questions<select class="wb-pick">${choices.map(({ v, i }) => `<option value="${i}">${esc(v.text)}</option>`).join("")}</select></label>` +
            button("pick", "Add question")
          : "<small>No unused questions for this chapter.</small>") +
        "<h3>Diagram Studio</h3>" +
        s.figures
          .map((id, i) =>
            row(
              '<div class="chosenDiagram">' +
                drawing(diagrams[id], "Study", true) +
                esc(diagrams[id].title) +
                "</div>",
              button("unfigure", "Remove", i),
            ),
          )
          .join("") +
        (figures.length
          ? `<label>Labeling exercise<select class="wb-diagram">${figures.map((d) => `<option value="${d.id}">${esc(d.subject + " · " + d.title)}</option>`).join("")}</select></label><div class="wb-sample"></div>` +
            button("figure", "Add diagram")
          : "") +
        field("notes", "Student-facing notes", s.notes, "area");
      el.insertAdjacentHTML("afterend",button("populate", "Generate questions from bank"));
      if (figures.length) {
        const show = () =>
          (q(".wb-sample").innerHTML = drawing(
            diagrams[+q(".wb-diagram").value],
            "Worksheet",
          ));
        q(".wb-diagram").onchange = show;
        show();
      }
    }
  }
  async function saveBook(approve) {
    canEdit(cloud);
    if (!book.title.trim()) throw Error("Enter a workbook title.");
    const issues = problems(book, c);
    if (approve && issues.length) throw Error(issues[0]);
    if (!book.date) throw Error("Enter the issue date.");
    const stats = totals(book);
    const copy = structuredClone({
      ...book,
      ...stats,
      approved: approve,
      used: stats.minutes,
      filters: settings,
    });
    if (new TextEncoder().encode(JSON.stringify(copy)).length > 700000)
      throw Error(
        "This workbook is too large to save. Split it into smaller volumes.",
      );
    const index = c.sheets.findIndex((v) => v.id === book.id);
    if (index >= 0 && c.sheets[index].approved)
      throw Error("This workbook is approved. Edit a copy instead.");
    const previous = c.sheets[index];
    if (index < 0) c.sheets.unshift(copy);
    else c.sheets[index] = copy;
    host.inert = true;
    message("Saving workbook…");
    try {
      await save();
    } catch (error) {
      if (index < 0) c.sheets.shift();
      else c.sheets[index] = previous;
      render();
      dirty = true;
      throw error;
    } finally {
      host.inert = false;
    }
    book = structuredClone(copy);
    dirty = false;
    locked = approve;
    shell();
    message(
      approve
        ? "Approved. Choose Student copy or Teacher key before export."
        : "Draft saved in Worksheet Studio.",
    );
  }
  function handleField(e) {
    const id = e.target.dataset.field;
    if (!id || locked || ["sheet", "newChapter"].includes(id)) return;
    const v =
      e.target.type === "checkbox"
        ? e.target.checked
        : e.target.type === "number"
          ? Number(e.target.value)
          : e.target.value;
    if (id.startsWith("chapter"))
      settings.selected = names.filter(
        (_, i) => q("[data-field=chapter" + i + "]").checked,
      );
    else if (id in settings) settings[id] = v;
    else if (id === "sectionTitle") book.sections[active].title = v;
    else if (id === "notes") book.sections[active].notes = v;
    else book[id] = v;
    if (id === "purpose") {
      Object.assign(book, presets[v]);
      panel();
    }
    changed();
    if (
      ["level", "purpose", "type", "topic", "time", "completed"].includes(id) ||
      id.startsWith("chapter")
    )
      message(
        "Rebuild sections to apply selection filters. Existing questions are unchanged.",
      );
  }
  const typing = (target) => target.matches("textarea,input[type=text]");
  host.oninput = (e) => {
    if (typing(e.target)) handleField(e);
  };
  host.onchange = (e) => {
    if (!typing(e.target)) handleField(e);
  };
  host.onclick = async (e) => {
    const el = e.target.closest("[data-wb]");
    if (!el) return;
    const k = el.dataset.wb,
      i = Number(el.dataset.index);
    try {
      if (k === "plus" || k === "minus")
        return zoom(scale + (k === "plus" ? 0.1 : -0.1));
      if (k === "fit") {
        const page = q(".wb-preview article");
        if (page)
          zoom(
            Math.min(
              1,
              (q(".wb-pages").clientHeight - 30) / page.offsetHeight,
              (q(".wb-pages").clientWidth - 30) / page.offsetWidth,
            ),
          );
        return;
      }
      if (k === "jump") {
        if (!locked && i >= Number(book.cover)) {
          tab = "Sections";
          active = i - Number(book.cover);
          shell();
        }
        q(".wb-preview").children[i]?.scrollIntoView({ block: "start" });
        return;
      }
      if (k === "exit") return close();
      if (k === "switch") {
        key = !key;
        el.textContent = key ? "Student copy" : "Teacher key";
        return refresh();
      }
      if (k === "tab") {
        tab = el.dataset.index;
        return shell();
      }
      if (k === "copy") {
        book.id = crypto.randomUUID();
        book.approved = locked = false;
        book.title += " · Copy";
        dirty = true;
        return shell();
      }
      if (k === "word" || k === "print") {
        checkRelease();
        if (k === "print") {
          document.body.classList.add("wb-printing");
          try {
            window.print();
          } finally {
            document.body.classList.remove("wb-printing");
          }
        } else {
          el.disabled = true;
          const mode = key;
          download(
            await word(book, mode),
            book.title + (mode ? " - teacher key" : " - student") + ".docx",
          );
        }
        return;
      }
      if (locked) return;
      if (k === "draft" || k === "approve")
        return await saveBook(k === "approve");
      if (k === "none" || k === "all") {
        settings.selected = k === "all" ? names.slice() : [];
        panel();
        message("Rebuild sections to apply your selection.");
        return;
      }
      if (k === "populate") {
        const other = new Set(
          book.sets.flatMap((set, i) =>
            i === active ? [] : set.map((q) => identity(q.text)),
          ),
        );
        const next = generateSections(
          c,
          {
            ...settings,
            selected: [book.sections[active].chapter],
            time: book.time,
            level: book.level,
          },
          bank.filter((q) => !other.has(identity(q.text))),
        );
        if (!next.sets[0]?.length) return message(next.notices.join(" "), true);
        if (
          book.sets[active].length &&
          !confirm("Replace questions in this section using the Setup filters?")
        )
          return;
        book.sets[active] = next.sets[0];
        changed();
        panel();
        return;
      }
      if (k === "generate") {
        if (
          book.sections.some(
            (s, i) =>
              s.notes ||
              s.figures.length ||
              s.title !== s.chapter ||
              (book.sets[i].length && dirty),
          ) &&
          !confirm(
            "Replace current sections and any manual edits with the filtered question selection?",
          )
        )
          return;
        const warnings = generate();
        dirty = true;
        tab = "Sections";
        shell();
        message(
          warnings.join(" ") ||
            "Sections rebuilt. Review the student copy before approval.",
        );
        return;
      }
      if (k === "append") {
        const n = importSheet(
          book,
          prior[q("[data-field=sheet]").selectedIndex],
          c,
        );
        if (n) changed();
        message(n + " new questions added. Duplicates skipped.");
        return;
      }
      if (k === "select") {
        active = i;
        panel();
        refresh();
        q(".wb-preview").children[i + Number(book.cover)]?.scrollIntoView({
          block: "start",
        });
        return;
      }
      if (k === "add") {
        const name = q("[data-field=newChapter]").value;
        active = book.sections.push(section(c, name)) - 1;
        book.sets.push([]);
      }
      if (k === "remove") {
        if (!confirm("Remove this section and its exercises?")) return;
        book.sections.splice(i, 1);
        book.sets.splice(i, 1);
        active = Math.max(0, Math.min(active, book.sections.length - 1));
      }
      if (k === "up" || k === "down") {
        const step = k === "up" ? -1 : 1;
        move(book.sections, i, step);
        move(book.sets, i, step);
        active = Math.max(0, Math.min(i + step, book.sections.length - 1));
      }
      if (k === "drop") book.sets[active].splice(i, 1);
      if (k === "qup" || k === "qdown")
        move(book.sets[active], i, k === "qup" ? -1 : 1);
      if (k === "pick")
        book.sets[active].push(structuredClone(bank[+q(".wb-pick").value]));
      if (k === "figure")
        book.sections[active].figures.push(+q(".wb-diagram").value);
      if (k === "unfigure") book.sections[active].figures.splice(i, 1);
      changed();
      panel();
      q(".wb-preview").children[active + Number(book.cover)]?.scrollIntoView({
        block: "start",
      });
    } catch (err) {
      message(err.message, true);
    } finally {
      el.disabled = false;
    }
  };
  shell();
}
