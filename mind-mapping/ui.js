import {
  createIcons,
  BookOpen,
  MousePointer2,
  Hand,
  GitBranch,
  SquarePlus,
  StickyNote,
  ZoomIn,
  Maximize,
  Scan,
  Undo2,
  Redo2,
  Library,
  Pencil,
  Trash2,
  Sparkles,
  Upload,
  Save,
  Search,
  PanelRight,
  Presentation,
  Plus,
  Minus,
  ArrowLeft,
  ListTree,
  BoxSelect,
  FileText,
  Layers,
  Network,
  History,
  ChevronDown,
} from "lucide";
import { esc } from "./canvas.js";
const icons = {
  BookOpen,
  MousePointer2,
  Hand,
  GitBranch,
  SquarePlus,
  StickyNote,
  ZoomIn,
  Maximize,
  Scan,
  Undo2,
  Redo2,
  Library,
  Pencil,
  Trash2,
  Sparkles,
  Upload,
  Save,
  Search,
  PanelRight,
  Presentation,
  Plus,
  Minus,
  ArrowLeft,
  ListTree,
  BoxSelect,
  FileText,
  Layers,
  Network,
  History,
  ChevronDown,
};
export const paint = (root) => createIcons({ icons, root });
export const btn = (id, label, icon = "", hide = false) =>
  `<button type="button" data-do="${id}" aria-label="${esc(label)}" title="${esc(label)}">${icon ? `<i data-lucide="${icon}"></i>` : ""}${hide ? "" : esc(label)}</button>`;
export const options = (items, selected) =>
  items
    .map(
      (x) => `<option ${x === selected ? "selected" : ""}>${esc(x)}</option>`,
    )
    .join("");
export const field = (key, name, value = "", items) =>
  `<label>${esc(name)}${Array.isArray(items) ? `<select name="${key}">${options(items, value)}</select>` : items === "area" ? `<textarea name="${key}">${esc(value)}</textarea>` : `<input type="${items || "text"}" name="${key}" value="${esc(value)}">`}</label>`;
export function modal(title, html, apply = "Apply", setup) {
  const el = document.createElement("dialog");
  el.className = "mm-dialog";
  el.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2><div class="mm-fields">${html}</div><div class="mm-row"><button value="cancel" formnovalidate>Close</button>${apply ? `<button class="mm-primary" value="ok">${esc(apply)}</button>` : ""}</div></form>`;
  document.querySelector(".mm").append(el);
  return new Promise((resolve) => {
    el.onclose = () => {
      const data = new FormData(el.querySelector("form"));
      el.remove();
      resolve(el.returnValue === "ok" ? Object.fromEntries(data) : null);
    };
    setup?.(el);
    el.showModal();
  });
}
export function frame(host, c, layouts) {
  const b = (id, text, icon) => btn(id, text, icon, true);
  host.innerHTML = `<div class="mm-head">
 ${b("exit", "Back to Tools", "ArrowLeft")}<div class="mm-brand"><i data-lucide="BookOpen"></i>ACADEMIC<br>STUDIO</div>
 <div class="mm-title"><input aria-label="Map title" maxlength="300"><small>${esc([c.grade, c.subject, c.term].filter(Boolean).join(" · "))}</small></div>
 <output aria-live="polite"></output>${b("save", "Save map", "Save")}${btn("export", "Export", "Upload")}${btn("ai", "Generate with AI", "Sparkles")}${b("panel", "Toggle inspector", "PanelRight")}</div>
 <div class="mm-source">
 <i data-lucide="BookOpen"></i><select aria-label="Academic source" class="mm-input"></select>
 ${btn("pdf", "PDF source", "FileText") + btn("new", "New", "SquarePlus") + btn("brain", "Academic Brain", "Network")}
 <i data-lucide="Layers"></i><select aria-label="Map layout" class="mm-layout">${options(layouts)}</select>
 ${b("arrange", "Auto arrange", "Scan") + b("undo", "Undo", "Undo2") + b("redo", "Redo", "Redo2") + b("search", "Find concept", "Search") + b("outline", "Outline", "ListTree") + b("history", "History", "History") + b("present", "Present", "Presentation")}
 </div>
 <div class="mm-body"><div class="mm-view" tabindex="0" aria-label="Mind mapping canvas">
 <div class="mm-world"></div><div class="mm-box" hidden></div>
 <div class="mm-tools mm-float">${b("select", "Select", "MousePointer2") + b("pan", "Pan", "Hand") + b("box", "Rectangle select", "BoxSelect") + b("connect", "Connect concepts", "GitBranch") + b("add", "Add child", "SquarePlus") + b("note", "Add note", "StickyNote")}</div>
 <div class="mm-quick mm-float" hidden>${btn("rename", "Rename", "Pencil") + btn("add", "Add branch", "GitBranch") + b("delete", "Remove", "Trash2") + btn("menu", "⋯")}</div>
 <div class="mm-bottom mm-float">${btn("fit", "Fit", "Scan") + b("out", "Zoom out", "Minus")}<span class="mm-percent"></span>${b("in", "Zoom in", "Plus") + b("focus", "Fit branch", "ZoomIn") + b("full", "Fullscreen", "Maximize")}</div>
 <div class="mm-show mm-float" hidden>${btn("prev", "Previous") + btn("next", "Next") + btn("recall", "Recall") + btn("answer", "Reveal") + btn("explain", "Details") + btn("end", "Exit presentation")}</div>
 <div class="mm-message" role="status" hidden></div></div>
 <div class="mm-side"><div class="mm-tabs">${btn("inspect", "Inspector", "Pencil") + btn("library", "Library", "Library")}</div><div class="mm-panel"></div><div class="mm-nav"><b>Minimap</b><canvas class="mm-mini" width="460" height="164"></canvas></div></div></div>`;
  paint(host);
}
