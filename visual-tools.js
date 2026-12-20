import { canvas, diagram } from "./diagram.js";
import "./visual-tools.css";
const modes = [
  "Mind map",
  "Infographic",
  "Interactive visualization",
  "Flowchart",
  "Timeline",
  "Comparison chart",
];
const hints = [
  "Branch | related ideas",
  "Headline | explanation",
  "Label | numeric value | explanation",
  "Step | instructions",
  "Date or period | event",
  "Feature | first value | second value",
];
const platforms = {
  maths: "Maths",
  physics: "Physics",
  chemistry: "Chemistry",
  biology: "Biology",
  statistics: "Probability & Statistics",
  ml: "AI, Machine Learning, Deep Learning, NLP & Computer Vision",
  algorithms: "Data Structures & DAA",
  digital: "Digital Logic, VLSI & Computer Organization",
  "electronics-lab": "Electronics Labs",
  "iq-labs": "IQ Labs",
  analytics: "Business Intelligence",
  dbms: "Database Management",
  os: "Operating Systems",
  cryptography: "Cryptography",
};
export function mountTools(root, c, e, save) {
  const get = (id) => root.querySelector("#v" + id);
  const options = (items) =>
    items.map((x, i) => `<option value="${i}">${e(x)}</option>`).join("");
  const inputs = [];
  function group(label, units) {
    inputs.push({
      label,
      title: label,
      rows: units.map((u) => [u.name, u.topics]),
    });
    for (const u of units)
      inputs.push({
        label: label + " / " + u.name,
        title: u.name,
        rows: u.topics
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => [t, ""]),
      });
  }
  group(c.subject, c.chapters);
  for (const s of c.sources || [])
    group(s.name + (s.approved ? "" : " (draft)"), s.units);
  const library = c.visuals || [];
  root.innerHTML = `<div class="vhead"><div><small>TOOLS</small><h1>Visual Studio</h1></div><select id="vopen" aria-label="Saved visuals"><option value="">New visual</option>${options(library.map((v) => v.title + " · " + modes[v.mode]))}</select><button data-action="upload" ${save ? "" : "disabled"}>Upload syllabus</button></div>
 <div class="vmodes">${modes.map((m, i) => `<button data-mode="${i}">${m}</button>`).join("")}</div>
 <div class="vwork"><div class="vedit">
 <label>Course, chapter or upload<select id="vsource">${options(inputs.map((x) => x.label))}</select></label>
 <button id="vload">Reload from source</button>
 <label>Title<input id="vtitle"></label>
 <label id="vcolumns">Column names, separated by |<input id="vnames" value="First | Second"></label>
 <label>One entry per line<textarea rows="10" id="vlines"></textarea></label>
 <p id="vhint"></p>
 <label>Palette<select id="vtheme">${options(["Ocean", "Orchid", "Forest"])}</select></label>
 <button class="primary" id="vsave" ${save ? "" : "disabled"}>Save a copy</button>
 <button id="vprint">Print / PDF</button>
 <p id="vstatus" role="status"></p></div>
 <div class="vright"><div id="vpaper"></div><div id="vlabs"><h2>AIMERS simulations</h2><p>Open a subject in a new tab. Course data stays here.</p>
 ${Object.entries(platforms)
   .sort(
     (a, b) =>
       Number(b[1].toLowerCase().includes(c.subject.toLowerCase())) -
       Number(a[1].toLowerCase().includes(c.subject.toLowerCase())),
   )
   .map(
     ([host, name]) =>
       `<a target="_blank" rel="noreferrer" href="https://${host}.aimersociety.com/">${e(name)} ↗</a>`,
   )
   .join("")}
 <a target="_blank" rel="noreferrer" href="https://tools.aimersociety.com/">Full catalog ↗</a></div></div></div>`;
  let graphs = {},
    fit,
    mode = 0,
    source = "",
    drafts = {};
  const paper = get("paper");
  function seed() {
    const x = inputs[get("source").value];
    if (!x) return;
    source = x.label;
    get("title").value = x.title;
    const clean = (s) => s.replace(/[|\r\n]/g, " ");
    get("lines").value = x.rows
      .map(([a, b], i) => {
        const label = clean(a),
          detail = clean(b);
        if (mode === 3)
          return [
            label,
            ...detail
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean),
          ].join("\n");
        if (mode === 2)
          return [
            label,
            detail ? detail.split(",").filter((t) => t.trim()).length : 1,
            detail,
          ].join(" | ");
        if (mode === 4)
          return [i + 1, [label, detail].filter(Boolean).join(" — ")].join(
            " | ",
          );
        if (mode === 5) return [label, detail, ""].join(" | ");
        return [label, detail].join(" | ");
      })
      .join("\n");

    draw();
  }
  function draw() {
    root
      .querySelectorAll("[data-mode]")
      .forEach((b, i) => b.setAttribute("aria-pressed", mode === i));
    get("columns").hidden = mode !== 5;
    get("labs").hidden = mode !== 2;
    get("hint").textContent =
      hints[mode] +
      [
        ". Click a branch to expand.",
        "",
        ". Defaults count topics or one per entry. Edit values to plot other quantities.",
        ". Arrange in process order.",
        ". Replace sequence numbers with dates as needed.",
        ". Fill in both sides before presenting.",
      ][mode];
    paper.style.setProperty(
      "--ink",
      ["#1263ae", "#773faf", "#08765d"][get("theme").value],
    );
    const rows = get("lines")
      .value.split("\n")
      .filter((s) => s.trim())
      .map((s) => s.split("|").map((x) => x.trim()));
    const title = e(get("title").value);
    let html = "";
    const cards = (fn) => rows.map(fn).join("");
    if (mode === 1)
      html =
        '<div class="vgrid">' +
        cards(
          ([a, ...b], i) =>
            `<div><em>${String(i + 1).padStart(2, "0")}</em><h3>${e(a)}</h3>${e(b.join(" · "))}</div>`,
        ) +
        "</div>";
    if (mode === 2) {
      const values = rows.map((r) => Number(r[1]));
      const max = Math.max(1, ...values.filter(Number.isFinite));
      html = rows.some(
        (r, i) => !r[1] || !Number.isFinite(values[i]) || values[i] < 0,
      )
        ? "Enter a non-negative number after each label."
        : `<label class="vfilter">Minimum value <output>0</output><input type="range" min="0" max="${max}" step="any" value="0"></label>` +
          cards(
            ([a, n, ...b], i) =>
              `<details class="vbar"><summary>${e(a)} <b>${e(n)}</b><i style="width:${(values[i] / max) * 100}%"></i></summary>${e(b.join(" · ") || a)}</details>`,
          );
    }
    if (mode === 4)
      html = `<div class="${mode === 3 ? "vflow" : "vtime"}">${cards(([a, ...b]) => `<div><strong>${e(a)}</strong> ${e(b.join(" · "))}</div>`)}</div>`;
    if (mode === 5) {
      const [a, b] = get("names").value.split("|");
      html = `<table><thead><tr><th>Feature</th><th>${e(a)}</th><th>${e(b)}</th></tr></thead><tbody>${cards(([x, y, ...z]) => `<tr><th>${e(x)}</th><td>${e(y)}</td><td>${e(z.join(" · "))}</td></tr>`)}</tbody></table>`;
    }
    paper.innerHTML = `<small>${e(modes[mode])} · ${e(source)}</small>${mode ? "<h2>" + title + "</h2>" : ""}${rows.length ? html : "<p>Select a chapter, upload a syllabus or add entries in the editor.</p>"}`;
    const isDiagram = mode === 0 || mode === 3;
    root.classList.toggle("vdiagram", isDiagram);
    get("lines").parentElement.hidden = isDiagram;
    get("hint").hidden = isDiagram;
    get("theme").parentElement.hidden = isDiagram;
    fit = null;
    if (isDiagram) {
      const graph = (graphs[mode] ??= diagram(
        get("title").value,
        rows,
        mode === 3,
      ));
      paper.innerHTML =
        "<small>" + e(source) + '</small><div class="vboard"></div>';
      fit = canvas(paper.lastChild, graph, mode === 3, () => {
        get("title").value = graph.nodes[0].label;
        get("status").textContent = "Unsaved changes";
      });
    }
    const slider = paper.querySelector("input");
    if (slider)
      slider.oninput = () => {
        paper.querySelector("output").value = Number(slider.value).toFixed(2);
        paper
          .querySelectorAll("details")
          .forEach(
            (d, i) => (d.hidden = Number(rows[i][1]) < Number(slider.value)),
          );
      };
  }
  root.querySelectorAll("[data-mode]").forEach(
    (b, i) =>
      (b.onclick = () => {
        drafts[mode] = Object.fromEntries(fields.map((k) => [k, get(k).value]));
        mode = i;
        get("status").textContent = "";
        if (drafts[i]) {
          for (const k of fields) get(k).value = drafts[i][k];
          draw();
        } else if (get("source").selectedIndex < 0) draw();
        else seed();
      }),
  );
  get("source").onchange = get("load").onclick = () => {
    graphs = {};
    drafts = {};
    get("status").textContent = "";
    get("open").value = "";
    seed();
  };
  const fields = ["title", "lines", "theme", "names"];
  for (const k of fields)
    get(k).oninput = () => {
      get("status").textContent = "Unsaved changes";
      if (k === "title" && graphs[mode])
        graphs[mode].nodes[0].label = get("title").value;
      draw();
    };
  get("print").onclick = () => {
    fit?.();
    window.print();
  };
  get("save").onclick = () => {
    if (!save) return;
    if (
      !get("title").value.trim() ||
      (!graphs[mode] && !get("lines").value.trim())
    ) {
      get("status").textContent = "Enter a title and at least one entry.";
      return;
    }
    const v = { mode, source, graph: graphs[mode] };
    for (const k of fields) v[k] = get(k).value;
    c.visuals = [v, ...library];
    save();
    const opened = document.querySelector("#vopen");
    if (opened) {
      opened.value = "0";
      opened.onchange();
      document.querySelector("#vstatus").textContent = "Copy added to library";
    }
  };
  get("open").onchange = () => {
    graphs = {};
    drafts = {};
    get("status").textContent = "";
    const id = get("open").value;
    if (id === "") {
      get("source").value = "0";
      seed();
      return;
    }
    const v = library[id];
    mode = v.mode;
    if (v.graph) graphs[mode] = structuredClone(v.graph);
    source = v.source;

    get("source").selectedIndex = inputs.findIndex((x) => x.label === source);
    for (const k of fields) get(k).value = v[k];
    draw();
  };
  seed();
}
