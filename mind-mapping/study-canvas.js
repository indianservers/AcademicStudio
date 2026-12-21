import "./style.css";
import "./study-canvas.css";
import { drawing } from "./canvas.js";
import { arrange, descendants, root } from "./graph.js";
import { curriculumGraph } from "./curriculum.js";

export function mountStudyCanvas(host, course, state, scope, edit) {
  const graph = curriculumGraph(course, state, scope);
  const snapshot = structuredClone(graph);
  // Keep the compact preview readable. The full editor retains its illustrations.
  for (const node of graph.nodes) node.hidePlot = true;
  const model = {
    g: graph,
    readonly: true,
    tool: "select",
    selected: new Set(),
  };
  const center = root(graph);
  if (graph.nodes.length > 14) {
    for (const node of graph.nodes)
      if (node.parent === center.id) node.collapsed = true;
  }
  host.innerHTML = `<div class="mapControls">
    <button data-zoom="0.8" aria-label="Zoom out">−</button><span class="mm-percent"></span>
    <button data-zoom="1.25" aria-label="Zoom in">+</button>
    <button data-fit>Fit</button><select aria-label="Focus branch"><option value="">All branches</option></select>
    ${edit ? `<button data-edit-map>${course.catalogue ? "Add subject & edit map" : "Edit in canvas"}</button>` : ""}
    </div>
    <div class="mm-view" tabindex="0" aria-label="Mind mapping canvas">
    <div class="mm-world"></div><div class="mm-box" hidden></div><div class="mm-quick" hidden></div></div>
    <canvas class="mm-mini" hidden></canvas><div class="mapDetail" aria-live="polite"></div>`;
  const detail = host.querySelector(".mapDetail");
  const focus = host.querySelector("select");
  for (const node of graph.nodes) {
    if (node.parent === center.id) focus.add(new Option(node.title, node.id));
  }
  const hint =
    scope === "subject" && !state.library.entries.length
      ? "No chapters are mapped yet. Showing subject details."
      : "Select a node for details. Drag the background to pan.";
  function fit() {
    const visible = descendants(graph, [center.id], true);
    arrange(
      { ...graph, nodes: graph.nodes.filter((n) => visible.has(n.id)) },
      "Radial",
      true,
    );
    engine.fit(
      focus.value ? descendants(graph, [focus.value], true) : undefined,
    );
  }
  function inspect() {
    const node = graph.nodes.find((n) => model.selected.has(n.id));
    detail.textContent = node
      ? [node.title, node.description].filter(Boolean).join(" · ")
      : hint;
  }
  const engine = drawing(host, model, {
    inspect,
    action: inspect,
    fold(id) {
      focus.value = "";
      const node = graph.nodes.find((n) => n.id === id);
      node.collapsed = !node.collapsed;
      fit();
    },
  });
  host
    .querySelectorAll("[data-zoom]")
    .forEach(
      (button) =>
        (button.onclick = () => engine.zoom(Number(button.dataset.zoom))),
    );
  focus.onchange = () => {
    if (focus.value) {
      center.collapsed = false;
      graph.nodes.find((n) => n.id === focus.value).collapsed = false;
      engine.choose([focus.value]);
    } else engine.choose([]);
    fit();
  };
  host.querySelector("[data-fit]").onclick = () => {
    focus.value = "";
    fit();
  };
  const button = host.querySelector("[data-edit-map]");
  if (button) button.onclick = () => edit(button, snapshot);
  inspect();
  fit();
  const observer = new ResizeObserver(() => {
    if (host.isConnected) fit();
    else {
      observer.disconnect();
      engine.dispose();
    }
  });
  observer.observe(host.querySelector(".mm-view"));
}
