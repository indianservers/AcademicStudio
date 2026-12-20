export function canvas(host, graph, flow, change) {
  host.innerHTML =
    '<div class="vcontrols"><button data-add>+ ' +
    (flow ? "Step" : "Branch") +
    "</button>" +
    (flow
      ? "<button data-decision>+ Decision</button><button data-link>Connect</button>"
      : "") +
    '<button data-edit>Rename</button><button data-delete>Remove</button><button data-out aria-label="Zoom out">−</button><button data-fit>Fit</button><button data-in aria-label="Zoom in">+</button></div><p class="vnote"></p><div class="vcanvas"><div class="vworld"><svg width="1" height="1" style="overflow:visible"></svg></div></div>';
  const q = (s) => host.querySelector(s),
    view = q(".vcanvas"),
    world = q(".vworld"),
    svg = q("svg"),
    nodes = graph.nodes,
    edges = graph.edges;
  let selected = nodes[0],
    link = false,
    scale = 1,
    x = 0,
    y = 0;
  const elements = new Map();
  const transform = () =>
    (world.style.transform =
      "translate(" + x + "px," + y + "px) scale(" + scale + ")");
  function position() {
    let paths =
      '<defs><marker id="varrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#55688a"/></marker></defs>';
    for (const [n, b] of elements) {
      b.style.left = n.x + "px";
      b.style.top = n.y + "px";
      b.classList.toggle("vselected", selected === n);
    }
    const byId = new Map(nodes.map((n) => [n.id, n]));
    for (const edge of edges) {
      const a = byId.get(edge.from),
        b = byId.get(edge.to);
      if (!a || !b) continue;
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const horizontal = Math.abs(dx) > Math.abs(dy) * 1.5;
      const sx = horizontal ? Math.sign(dx) * 78 : 0,
        sy = horizontal ? 0 : Math.sign(dy) * 29;
      const X = (a.x + b.x) / 2,
        Y = (a.y + b.y) / 2;
      paths +=
        '<path d="M' +
        [a.x + sx, a.y + sy] +
        " C" +
        (horizontal ? [X, a.y, X, b.y] : [a.x, Y, b.x, Y]) +
        " " +
        [b.x - sx, b.y - sy] +
        '" fill="none" stroke="' +
        (flow ? "#55688a" : color(b)) +
        '" stroke-width="2.5" ' +
        (flow ? 'marker-end="url(#varrow)"' : "") +
        "/>";
    }
    svg.innerHTML = paths;
    for (const edge of edges) {
      const a = byId.get(edge.from),
        b = byId.get(edge.to);
      if (!flow || !a || !b) continue;
      const t = document.createElementNS(svg.namespaceURI, "text");
      t.setAttribute("x", (a.x + b.x) / 2);
      t.setAttribute("y", (a.y + b.y) / 2);
      t.textContent = edge.label || "＋";
      t.onclick = () => {
        const v = prompt(
          "Connection label (enter - to disconnect)",
          edge.label || "",
        );
        if (v === null) return;
        if (v === "-") edges.splice(edges.indexOf(edge), 1);
        else edge.label = v;
        change();
        position();
      };
      svg.append(t);
    }
    q(".vnote").textContent = link
      ? "Select the destination step."
      : "Drag nodes or pan the grid. Double-click to rename." +
        (flow ? " Click a connector label to edit it." : "");
  }
  function color(n) {
    return ["#117c79", "#6550cc", "#bd591f", "#2269af"][n.group % 4];
  }
  function fit() {
    const xs = nodes.map((n) => n.x),
      ys = nodes.map((n) => n.y);
    const l = Math.min(...xs),
      r = Math.max(...xs),
      t = Math.min(...ys),
      b = Math.max(...ys);
    scale = Math.min(
      1,
      (view.clientWidth - 24) / (r - l + 180),
      (view.clientHeight - 24) / (b - t + 85),
    );
    x = (view.clientWidth - (l + r) * scale) / 2;
    y = (view.clientHeight - (t + b) * scale) / 2;
    transform();
  }
  function rename() {
    const el = elements.get(selected),
      n = selected;
    if (!el || el.isContentEditable) return;
    el.contentEditable = "true";
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(range);
    el.onkeydown = (ev) => {
      if (ev.key === "Escape") el.textContent = n.label;
      if (["Escape", "Enter"].includes(ev.key)) {
        ev.preventDefault();
        el.blur();
      }
    };
    el.onblur = () => {
      el.contentEditable = "false";
      n.label = el.textContent.trim() || n.label;
      el.textContent = el.title = n.label;
      change();
    };
  }
  function mount(n) {
    const el = document.createElement("div");
    el.className =
      "vnode" + (n.decision ? " vdecision" : "") + (n.id === 0 ? " vroot" : "");
    el.style.setProperty("--branch", color(n));
    el.textContent = el.title = n.label;
    el.ondblclick = rename;
    el.onpointerdown = (ev) => {
      ev.stopPropagation();
      if (el.isContentEditable) return;
      if (link) {
        if (
          n !== selected &&
          !edges.some((e) => e.from === selected.id && e.to === n.id)
        ) {
          edges.push({
            from: selected.id,
            to: n.id,
            label: prompt("Connection label", "") || "",
          });
          change();
        }
        link = false;
        position();
        return;
      }
      selected = n;
      position();
      drag(ev, n);
    };
    elements.set(n, el);
    world.append(el);
  }
  function drag(ev, n) {
    const el = ev.currentTarget;
    el.setPointerCapture(ev.pointerId);
    const X = n ? n.x : x,
      Y = n ? n.y : y;
    el.onpointermove = (p) => {
      const dx = p.clientX - ev.clientX,
        dy = p.clientY - ev.clientY;
      if (n) {
        n.x = X + dx / scale;
        n.y = Y + dy / scale;
        position();
        change();
      } else {
        x = X + dx;
        y = Y + dy;
        transform();
      }
    };
    el.onlostpointercapture = () => (el.onpointermove = null);
  }
  view.onpointerdown = (ev) => {
    if (ev.target.tagName !== "text") drag(ev);
  };
  function add(decision) {
    const id = Math.max(...nodes.map((n) => n.id)) + 1;
    const n = {
      id,
      label: decision ? "Decision?" : flow ? "New step" : "New idea",
      group: selected.id ? selected.group : id,
      x: selected.x + (flow ? 0 : selected.x < 0 ? -220 : 220),
      y: selected.y + (flow ? 130 : 0),
      decision,
    };
    while (
      nodes.some((a) => Math.abs(a.x - n.x) < 165 && Math.abs(a.y - n.y) < 72)
    ) {
      if (flow) n.x += 205;
      else n.y += 85;
    }
    nodes.push(n);
    edges.push({
      from: selected.id,
      to: id,
      label: selected.decision ? "Yes" : "",
    });
    selected = n;
    mount(n);
    position();
    fit();
    change();
    rename();
  }
  q("[data-add]").onclick = () => add(false);
  if (flow) {
    q("[data-decision]").onclick = () => add(true);
    q("[data-link]").onclick = () => {
      link = !link;
      position();
    };
  }
  q("[data-edit]").onclick = rename;
  q("[data-delete]").onclick = () => {
    if (!selected.id) return;
    const ids = new Set([selected.id]);
    if (!flow)
      for (const edge of edges) if (ids.has(edge.from)) ids.add(edge.to);
    if (ids.size > 1 && !confirm("Remove this branch and its descendants?"))
      return;
    for (let i = edges.length - 1; i >= 0; i--)
      if (ids.has(edges[i].from) || ids.has(edges[i].to)) edges.splice(i, 1);
    for (const n of [...nodes])
      if (ids.has(n.id)) {
        elements.get(n).remove();
        elements.delete(n);
        nodes.splice(nodes.indexOf(n), 1);
      }
    selected = nodes[0];
    position();
    change();
  };
  function zoom(f) {
    x = view.clientWidth / 2 + (x - view.clientWidth / 2) * f;
    y = view.clientHeight / 2 + (y - view.clientHeight / 2) * f;
    scale *= f;
    transform();
  }
  q("[data-in]").onclick = () => zoom(1.25);
  q("[data-out]").onclick = () => zoom(0.8);
  q("[data-fit]").onclick = fit;
  nodes.forEach(mount);
  position();
  fit();
  return fit;
}
export function diagram(title, rows, flow) {
  const nodes = [{ id: 0, label: title || "Main idea", x: 0, y: 0, group: 0 }],
    edges = [];
  function add(label, x, y, group, from) {
    const id = nodes.length;
    nodes.push({ id, label, x, y, group });
    edges.push({ from, to: id });
    return id;
  }
  const offsets = [0, 0];
  rows.forEach(([a, ...b], i) => {
    if (flow) {
      add([a, ...b].filter(Boolean).join(" — "), 0, 130 * (i + 1), i, i);
      return;
    }
    const side = i % 2,
      dir = side ? -1 : 1;
    const leaves = b
      .join(",")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const h = Math.max(1, leaves.length) * 82;
    const parent = add(a, dir * 220, offsets[side] + h / 2, i, 0);
    leaves.forEach((s, j) =>
      add(s, dir * 440, offsets[side] + 41 + j * 82, i, parent),
    );
    offsets[side] += h + 18;
  });
  if (!flow) for (const n of nodes.slice(1)) n.y -= offsets[n.group % 2] / 2;
  return { nodes, edges };
}
