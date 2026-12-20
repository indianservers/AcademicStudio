import cytoscape from "cytoscape";
export function draw(container, g, node, mode, layout, select) {
  const elements = [],
    ids = new Set(),
    seen = new Set();
  const include = (id, label, kind, index) => {
    if (ids.has(id)) return;
    ids.add(id);
    elements.push({ data: { id, label, kind, index } });
  };
  const link = (source, target, label, draft = false) => {
    if (!ids.has(source) || !ids.has(target)) return;
    const k = JSON.stringify([source, target, label]);
    if (seen.has(k)) return;
    seen.add(k);
    elements.push({
      data: { source, target, label },
      classes: draft ? "suggestion" : "",
    });
  };
  function topic(n) {
    include(
      n.id,
      n.title,
      n === node
        ? "chosen"
        : n.verified
          ? "verified"
          : n.draft
            ? "draft"
            : "topic",
      g.nodes.indexOf(n),
    );
  }
  topic(node);
  const course = g.byCourse[node.ci];
  const edges = [...g.edges, ...g.pending].filter(
    (e) => e.from === node.id || e.to === node.id,
  );
  if (["Curriculum", "Gaps"].includes(mode)) {
    include("root", node.context.split(" · ").slice(-1)[0], "root");
    const nearby = [
      node,
      ...course.filter(
        (n) => n !== node && (mode === "Curriculum" || !n.verified),
      ),
    ].slice(0, 15);
    for (const n of nearby) {
      topic(n);
      const key = "unit" + n.xi;
      include(key, n.chapter, "unit");
      link("root", key, "Contains");
      link(key, n.id, "Topic");
    }
  } else if (mode === "Sources" || mode === "Outcomes") {
    if (mode === "Sources")
      node.evidence.slice(0, 12).forEach((s, i) => {
        include("s" + i, s.name, "unit");
        link(node.id, "s" + i, "Supported by");
      });
    else if (node.outcome) {
      include("outcome", node.outcome.slice(0, 95), "unit");
      link(node.id, "outcome", "Maps to");
    }
  } else {
    for (const e of edges
      .filter(
        (e) =>
          mode !== "Prerequisites" || ["PRECEDES", "REQUIRES"].includes(e.type),
      )
      .slice(0, 18)) {
      topic(g.byId.get(e.from));
      topic(g.byId.get(e.to));
      link(e.from, e.to, e.type.replaceAll("_", " "), e.status === "pending");
    }
  }
  let positions;
  if (layout === "tree") {
    const at = new Map(),
      ns = elements.filter((e) => e.data.id).map((e) => e.data.id);
    const children = ns
      .filter((n) => !n.startsWith("unit") && n !== "root")
      .sort((a, b) => (g.byId.get(a)?.xi ?? 0) - (g.byId.get(b)?.xi ?? 0));
    children.forEach((key, i) => at.set(key, { x: 570, y: i * 65 }));
    const units = ns.filter((n) => n.startsWith("unit"));
    if (units.length) {
      units.forEach((key, i) => {
        const yy = elements
          .filter((e) => e.data.source === key)
          .map((e) => at.get(e.data.target).y);
        at.set(key, { x: 285, y: yy.reduce((a, b) => a + b, 0) / yy.length });
      });
      at.set("root", { x: 0, y: (children.length - 1) * 32.5 });
    } else {
      const neighbors = ns.filter((i) => i !== node.id);
      at.set(node.id, { x: 0, y: (neighbors.length - 1) * 42 });
      neighbors.forEach((key, i) => at.set(key, { x: 340, y: i * 84 }));
    }
    positions = (ele) => at.get(ele.id());
  }
  const cy = cytoscape({
    container,
    elements,
    style: [
      {
        selector: "node",
        style: {
          shape: "roundrectangle",
          width: 134,
          height: 54,
          label: "data(label)",
          "font-size": 14,
          "text-valign": "center",
          "text-wrap": "ellipsis",
          "text-max-width": 124,
          "background-color": "#eef1fe",
          color: "#242652",
          "border-color": "#c7cdea",
          "border-width": 1,
        },
      },
      ...Object.entries({
        chosen: "#4338b2",
        root: "#20215d",
        verified: "#048678",
        draft: "#aa6017",
        unit: "#5263a6",
      }).map(([kind, color]) => ({
        selector: 'node[kind="' + kind + '"]',
        style: { "background-color": color, color: "#fff" },
      })),
      {
        selector: "edge",
        style: {
          width: 1.6,
          "line-color": "#909bca",
          "target-arrow-shape": "triangle",
          "target-arrow-color": "#909bca",
          "curve-style": "bezier",
          label: "data(label)",
          "font-size": 9,
          color: "#4c5685",
          "text-background-color": "#fff",
          "text-background-opacity": 1,
          "text-background-padding": 2,
        },
      },
      {
        selector: ".suggestion",
        style: { "line-style": "dashed", "line-color": "#d98124" },
      },
    ],
    layout: {
      name: positions ? "preset" : layout,
      positions,
      animate: false,
      padding: 22,
      spacingFactor: 1.15,
      directed: true,
      avoidOverlap: true,
    },
    wheelSensitivity: 0.22,
    minZoom: 0.12,
    maxZoom: 2.5,
  });
  cy.on("tap", "node", (e) => {
    const i = e.target.data("index");
    if (Number.isInteger(i)) select(i);
  });
  return cy;
}
