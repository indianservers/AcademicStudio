import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  Pencil,
  Minus,
  Plus,
  Fullscreen,
  CircleCheck,
  BookOpen,
  X,
  List,
  Settings2,
  History,
  FilePenLine,
  ClipboardCheck,
} from "lucide";
import {
  symbol,
  escapeText as h,
  makePages,
  loadOptions,
  pageHTML,
  sizePaper,
  editableSections,
  schoolLabel,
  schoolTopics,
} from "./lesson-document.js";
import { openPlanTool, revisions, isApproved } from "./lesson-workspace.js";
import { periodCount, routineFor } from "./lesson-engine.js";
import { aimerPanel } from "./catalog/aimer-ui.js";
import "./lesson-viewer.css";

const action = (id, shape, text = "", label = text) =>
  `<button type="button" data-lp="${id}" aria-label="${label}">${symbol(shape)}${text}</button>`;
const choice = (key, name) =>
  `<label><input type="checkbox" name="${key}">${name}</label>`;
const field = (key, name, options) =>
  `<label>${name}<select name="${key}">${options.map((o) => `<option>${o}</option>`).join("")}</select></label>`;

export function openLesson(
  root,
  ctx,
  { format = "pdf", advanced, afterClose, plans = [ctx], cloud } = {},
) {
  const dialog = document.createElement("dialog");
  dialog.className = "lpViewer";
  dialog.setAttribute("aria-label", "Teaching plan");
  let opts = ctx.packOptions || loadOptions(ctx);
  const $ = (s) => dialog.querySelector(s),
    all = (s) => [...dialog.querySelectorAll(s)];
  let pages,
    index = 0,
    zoom = 100,
    fit = false;
  const current = document.activeElement;
  dialog.innerHTML = `
 <div class="lpHeader"><div class="lpLogo">${symbol(BookOpen)}<div>Academic Studio<small>by Indian Servers</small></div></div><div class="lpSelectors"></div></div>
 <div class="lpBar"><div>${action("back", ArrowLeft, "Back to resources")}</div>
 <div class="lpName"><h1></h1><div>${h([...new Set([ctx.chapter, ctx.title])].join(" · "))}</div></div>
 <span class="lpSaved">${symbol(CircleCheck)}<span>Saved</span></span>${action("download", Download, "Download")}</div>
 <div class="lpWorkspace">
 <nav class="lpOutline" aria-label="Document outline"><h2>Document outline</h2>${plans.length > 1 ? `<select aria-label="Plan chapter">${plans.map((plan, i) => `<option value="${i}">${h(plan.chapter)}</option>`).join("")}</select>` : ""}<div></div></nav>
 <div class="lpStage">
 <div class="lpControls">
 ${action("outline", List, "", "Document outline")}
 <div>${action("prev", ChevronLeft, "", "Previous page")}<output></output>${action("next", ChevronRight, "", "Next page")}</div>
 <div class="lpZoom">${action("minus", Minus, "", "Zoom out")}<select aria-label="Zoom">${[40, 50, 60, 70, 75, 80, 90, 100, 110, 120, 125, 130, 140, 150, 175, 200].map((n) => `<option value="${n}">${n}%</option>`).join("")}</select>${action("plus", Plus, "", "Zoom in")}</div>
 ${action("fit", Fullscreen, "Fit to page")}${action("settings", Settings2, "", "Download settings")}</div>
 <div class="lpViewport" tabindex="0" aria-label="Document page"><div class="lpSheet"></div></div>
 </div>
 <div class="lpSide">
 ${action("hideSettings", X, "", "Close download settings")}<h2>Download teaching plan</h2>
 <button type="button" class="lpTopicButton" data-lp="custom" hidden></button>
 <fieldset><legend>Format</legend>
 <label class="lpFormat"><b>PDF</b><span><strong>PDF</strong> (print-ready)</span><input type="radio" name="format" value="pdf"></label>
 <label class="lpFormat"><b>W</b><span><strong>Word</strong> (editable)</span><input type="radio" name="format" value="docx"></label></fieldset>
 <div class="lpPair">${action("custom", Pencil, "Customize")}${action("editPage", FilePenLine, "Edit section")}</div>
 <div class="lpPair">${action("versions", History, "Versions")}${action("review", ClipboardCheck, "Review")}</div>
 <fieldset class="lpExtras"><legend>Additional options</legend>${choice("keys", "Include answer key")}${choice("header", "Add school name header")}<input type="text" name="school" maxlength="100" placeholder="Enter school name" aria-label="School name"></fieldset>
 ${action("save", Download, "Download PDF")}${action("print", Printer, "Print")}
 <p role="status"></p>
 <div class="lpAimer"></div>
 <div class="lpReview">${symbol(CircleCheck)}<div><strong>${ctx.reviewed ? "Reviewed" : "Syllabus linked"}</strong><small>${ctx.reviewed ? "Based on selected syllabus" : "Review before teaching"}</small></div></div>
 </div></div>
 <form class="lpEdit" hidden>
 <div><h2>Customize plan</h2>${action("cancel", X, "", "Close settings")}</div>
 ${field("span", "Plan type", ["Daily", "Weekly", "Chapter"])}
 <div class="lpSyllabus" hidden><label>My syllabus topics<textarea name="syllabusTopics" rows="4" maxlength="2000" placeholder="One topic per line"></textarea></label>
 <small>Enter topics from your syllabus, one per line. Daily uses the first topic. Leave blank to use suggestions.</small>
 <label>Add a suggested topic<select class="lpPick"></select></label><small class="lpScope"></small></div>
 <label data-week hidden>Teaching days<input name="weekly" type="number" min="1" max="7" required></label>
 <label data-chapter-days hidden>Teaching periods<input name="periods" type="number" min="1" max="60" required></label>
 <label>Start date (optional)<input name="date" type="date"></label>
 ${field(
   "duration",
   "Minutes per period",
   Array.from({ length: 33 }, (_, i) => 20 + i * 5),
 )}
 <small class="lpEstimate"></small>
 ${field("method", "Teaching method", ["Activity based", "Direct instruction", "Inquiry based"])}
 ${field("ability", "Student ability", ["Mixed ability", "Foundation", "Extension"])}
 ${choice("life", "Real-life examples")}${choice("homework", "Homework activities")}${choice("assessment", "Classroom assessment")}
 ${choice("references", "Include curriculum references")}
 <label>Teacher notes<textarea name="notes" maxlength="700" rows="4"></textarea></label>
 <button class="lpApply">Apply changes</button>
 ${action("slides", Download, "Download PowerPoint")}
 ${advanced ? action("advanced", Pencil, "Edit text or translate") : ""}
 </form>`;
  const selectors = root.querySelector(".cxSteps");
  if (selectors) {
    const copy = selectors.cloneNode(true);
    $(".lpSelectors").append(copy);
    const actual = [...selectors.querySelectorAll("select")];
    all(".lpSelectors select").forEach((el, i) => {
      el.selectedIndex = actual[i].selectedIndex;
      el.onchange = () => {
        dialog.close();
        actual[i].selectedIndex = el.selectedIndex;
        actual[i].dispatchEvent(new Event("change", { bubbles: true }));
      };
    });
  }
  document.body.append(dialog);
  const edit = $(".lpEdit"),
    viewport = $(".lpViewport"),
    sheet = $(".lpSheet");
  let approved = false;
  function updateSchedule() {
    const settings = Object.fromEntries(new FormData(edit));
    for (const [selector, name, visible] of [
      ["[data-week]", "weekly", settings.span === "Weekly"],
      ["[data-chapter-days]", "periods", settings.span === "Chapter"],
    ]) {
      $(selector).hidden = !visible;
      edit.elements[name].disabled = !visible;
      settings[name] = edit.elements[name].value;
    }
    const topics = schoolTopics(settings);
    edit.elements.syllabusTopics.setCustomValidity(
      (settings.syllabusTopics || "").length > 2000 ||
        topics.length > 60 ||
        topics.some((t) => t.length > 140)
        ? "Use up to 60 topics, 140 characters each and 2,000 characters total."
        : "",
    );
    const n = periodCount(ctx, settings);
    $(".lpScope").textContent = topics.length
      ? settings.span === "Daily"
        ? "Using the first topic"
        : topics.length + " selected topics across " + n + " periods"
      : "Using the first " +
        Math.min(n, ctx.topics.length) +
        " of " +
        ctx.topics.length +
        " suggestions.";
    $(".lpEstimate").textContent =
      n +
      " × " +
      settings.duration +
      " min = " +
      n * settings.duration +
      " min · " +
      routineFor(ctx, settings)[0] +
      (settings.span === "Weekly" ? " · Consecutive days" : "");
  }
  $(".lpPick").onchange = () => {
    const el = edit.elements.syllabusTopics;
    const value = $(".lpPick").value;
    if (value)
      el.value = [
        ...new Set([...schoolTopics({ syllabusTopics: el.value }), value]),
      ].join("\n");
    $(".lpPick").value = "";
    updateSchedule();
  };
  edit.oninput = updateSchedule;
  edit.onchange = updateSchedule;
  function persist() {
    ctx.onPackChange?.(opts)
    try {
      localStorage.setItem(ctx.key, JSON.stringify(opts));
      $(".lpSaved span").textContent = "Saved";
    } catch {
      $(".lpSaved span").textContent = "Session only";
    }
  }
  function resize() {
    const base = Math.min(1, Math.max(0.15, (viewport.clientWidth - 30) / 856));
    const scale = fit
      ? Math.min(base, (viewport.clientHeight - 24) / 698)
      : (base * zoom) / 100;
    sheet.style.zoom = Math.max(0.1, scale);
    const percent = fit ? Math.round((scale / base) * 100) : zoom;
    const menu = $(".lpZoom select");
    menu.querySelector("[data-fit]")?.remove();
    if (![...menu.options].some((o) => +o.value === percent)) {
      const opt = new Option(percent + "%", percent);
      opt.dataset.fit = "";
      menu.add(opt);
    }
    menu.value = percent;
    $('[data-lp="fit"]').setAttribute("aria-pressed", fit);
    $('[data-lp="minus"]').disabled = percent <= 40;
    $('[data-lp="plus"]').disabled = percent >= 200;
    all(".lpThumb").forEach((el) => {
      el.firstElementChild.style.transform =
        "scale(" +
        (el.clientWidth - 8) / 856 +
        "," +
        (el.clientHeight * 0.88) / 698 +
        ")";
    });
  }
  function show(n) {
    index = Math.max(0, Math.min(pages.length - 1, n));
    const reviewed = ctx.reviewed && pages[index]?.original;
    $(".lpReview strong").textContent = reviewed
      ? "Published · Reviewed"
      : approved
        ? "Teacher approved"
        : "Draft · " + routineFor(ctx, opts)[0];
    $(".lpReview small").textContent = reviewed
      ? "Based on selected syllabus"
      : approved
        ? "Approved on this device"
        : ctx.sources.length
          ? "Review against the linked syllabus"
          : "Check against your syllabus";
    $(".lpReview").classList.toggle("lpPending", !approved && !reviewed);
    $('[data-lp="editPage"]').disabled = !editableSections(pages[index]).length;
    sheet.innerHTML = pageHTML(pages[index], ctx, opts);
    sizePaper(sheet.firstElementChild);
    $("output").textContent = index + 1 + " / " + pages.length;
    $('[data-lp="prev"]').disabled = index === 0;
    $('[data-lp="next"]').disabled = index === pages.length - 1;
    all("[data-page]").forEach((el, i) =>
      el.setAttribute("aria-current", i === index),
    );
    $('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
    viewport.scrollTo(0, 0);
    resize();
  }
  function draw() {
    $(".lpTopicButton").hidden = !ctx.suggested;
    $(".lpTopicButton").textContent = schoolLabel(ctx, opts) + " · Edit";
    $(".lpSyllabus").hidden = !ctx.suggested;
    edit.elements.syllabusTopics.disabled = !ctx.suggested;
    $(".lpPick").replaceChildren(
      new Option("Choose a topic…", ""),
      ...ctx.topics.map((t) => new Option(t, t)),
    );
    pages = makePages(ctx, opts);
    const custom=ctx.suggested?schoolTopics(opts):[];
    const topics=(custom.length?custom:opts.span==="Chapter"?ctx.topicDetails.map(t=>t.title):ctx.topics).map(title=>({title}));
    const selected=opts.span==="Daily"&&(ctx.suggested||topics.length===1)?topics[0]:null;
    $(".lpAimer").innerHTML=aimerPanel(ctx,{name:ctx.chapter},topics,selected,h);
    try {
      approved = isApproved(revisions(ctx)[0], ctx, opts, pages);
    } catch {
      approved = false;
    }
    $(".lpName>div").textContent = [
      ...new Set([
        ctx.suggested ? ctx.subject : ctx.chapter,
        ctx.suggested
          ? opts.span === "Daily"
            ? pages[0].title
            : schoolLabel(ctx, opts)
          : ctx.title,
        opts.copyName === "Original" ? "" : opts.copyName,
      ]),
    ]
      .filter(Boolean)
      .join(" · ");
    $("h1").textContent =
      opts.span === "Daily"
        ? opts.duration + "-Minute Teaching Plan"
        : opts.span +
          " plan · " +
          periodCount(ctx, opts) +
          " × " +
          opts.duration +
          " min";
    $(".lpOutline>div").innerHTML = pages
      .map(
        (page, i) =>
          `<button data-page="${i}"><span aria-hidden="true" class="lpThumb">${pageHTML(page, ctx, opts)}</span><span>${i + 1}.</span><span>${h(page.label || page.title)}</span></button>`,
      )
      .join("");
    all(".lpThumb .lpPaper").forEach(sizePaper);
    show(index);
    persist();
  }
  function sync() {
    const type = $("[name=format]:checked").value;
    const button = $('[data-lp="save"]');
    const label = "Download " + (type === "pdf" ? "PDF" : "Word");
    button.innerHTML = symbol(Download) + label;
    button.setAttribute("aria-label", label);
    $("[name=school]").hidden = !opts.header;
  }
  $("[name=format][value=" + format + "]").checked = true;
  for (const name of ["keys", "header", "school"]) {
    const el = $("[name=" + name + "]");
    if (name === "school") el.value = opts.school;
    else el.checked = opts[name];
    el.oninput = () => {
      opts[name] = name === "school" ? el.value : el.checked;
      sync();
      draw();
    };
  }
  all("[name=format]").forEach((el) => (el.onchange = sync));
  if (plans.length > 1)
    $(".lpOutline select").onchange = (e) => {
      ctx = plans[+e.target.value];
      opts = ctx.packOptions || loadOptions(ctx);
      index = 0;
      $("[name=school]").value = opts.school;
      for (const name of ["keys", "header"])
        $("[name=" + name + "]").checked = opts[name];
      sync();
      draw();
    };
  $(".lpZoom select").onchange = (e) => {
    zoom = +e.target.value;
    fit = false;
    resize();
  };
  edit.onsubmit = (e) => {
    e.preventDefault();
    if (
      ctx.suggested &&
      edit.elements.syllabusTopics.value !== opts.syllabusTopics
    )
      index = 0;
    for (const el of edit.elements)
      if (el.name && !el.disabled)
        opts[el.name] = el.type === "checkbox" ? el.checked : el.value;
    edit.hidden = true;
    dialog.classList.remove("lpShowSettings");
    draw();
  };
  async function download(type) {
    const buttons = all(
      "[data-lp=save],[data-lp=print],[data-lp=download],[data-lp=slides]",
    );
    buttons.forEach((b) => (b.disabled = true));
    const status = $("[role=status]");
    status.textContent = "Preparing document…";
    try {
      const plan = { ctx, opts: { ...opts }, pages };
      await (await import("./lesson-export.js")).exportPlan(plan, type);
      status.textContent = "";
    } catch (err) {
      status.textContent = err.message;
      edit.hidden = true;
    } finally {
      buttons.forEach((b) => (b.disabled = false));
    }
  }
  dialog.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const { lp, page } = b.dataset;
    if (["editPage", "versions", "review"].includes(lp)) {
      openPlanTool({
        host: dialog,
        kind: lp,
        ctx,
        opts,
        page: pages[index],
        cloud,
        apply(next) {
          opts = next;
          $("[name=school]").value = opts.school;
          for (const name of ["keys", "header"])
            $("[name=" + name + "]").checked = opts[name];
          dialog.classList.remove("lpShowSettings");
          sync();
          draw();
        },
      });
      return;
    }
    if (page != null) {
      show(+page);
      dialog.classList.remove("lpShowOutline");
      return;
    }
    if (lp === "back") dialog.close();
    if (lp === "next" || lp === "prev") show(index + (lp === "next" ? 1 : -1));
    if (lp === "plus" || lp === "minus") {
      const level = +$(".lpZoom select").value;
      zoom = Math.max(40, Math.min(200, level + (lp === "plus" ? 10 : -10)));
      fit = false;
      resize();
    }
    if (lp === "fit") {
      fit = !fit;
      resize();
    }
    if (lp === "outline") {
      dialog.classList.remove("lpShowSettings");
      dialog.classList.toggle("lpShowOutline");
      resize();
    }
    if (lp === "settings") {
      dialog.classList.remove("lpShowOutline");
      dialog.classList.toggle("lpShowSettings");
    }
    if (lp === "hideSettings") dialog.classList.remove("lpShowSettings");
    if (lp === "custom") {
      for (const el of edit.elements)
        if (el.name) {
          if (el.type === "checkbox") el.checked = opts[el.name];
          else el.value = opts[el.name] ?? "";
        }
      edit.hidden = false;
      updateSchedule();
      edit.querySelector("select").focus();
    }
    if (lp === "cancel") edit.hidden = true;
    if (lp === "advanced") {
      dialog.close();
      advanced();
    }
    if (lp === "slides") {
      if (!edit.reportValidity()) return;
      edit.requestSubmit();
      download("pptx");
    }
    if (lp === "save" || lp === "download")
      download($("[name=format]:checked").value);
    if (lp === "print") download("print");
  };
  dialog.oncancel = (e) => {
    if (!edit.hidden) {
      e.preventDefault();
      edit.hidden = true;
    }
  };
  dialog.onkeydown = (e) => {
    if (!edit.hidden || e.target.closest(".lpTool,input,textarea,select"))
      return;
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      show(index + (e.key === "ArrowRight" ? 1 : -1));
    }
  };
  const observer = new ResizeObserver(resize);
  dialog.onclose = () => {
    observer.disconnect();
    dialog.remove();
    current?.focus({ preventScroll: true });
    afterClose?.();
  };
  dialog.showModal();
  dialog.focus({ preventScroll: true });
  sync();
  draw();
  observer.observe(viewport);
}
