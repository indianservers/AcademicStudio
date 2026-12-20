import { stratify, tree } from "d3-hierarchy";
import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCollide,
  forceX,
  forceY,
} from "d3-force";
import { normalize } from "../brain/search.js";
import { graphSchema } from "../functions/map-schema.js";
export const uid = () => crypto.randomUUID();
export const palette = [
  "#275bec",
  "#ed9425",
  "#078265",
  "#08a8a0",
  "#8854c5",
  "#cf5072",
];
export const make = (title, parent = null, props = {}) => ({
  id: uid(),
  parent,
  title: title.trim().slice(0, 300) || "New idea",
  x: 0,
  y: 0,
  type: parent ? "Topic" : "Central concept",
  origin: "Manual",
  ...props,
});
export const blank = (title, source = "Manual") => ({
  schema: 1,
  source,
  nodes: [make(title)],
  edges: [],
  layout: "Radial",
});
export const root = (g) => g.nodes.find((n) => !n.parent);
export function index(g) {
  const by = new Map(),
    children = new Map();
  for (const n of g.nodes) {
    by.set(n.id, n);
    if (!children.has(n.parent)) children.set(n.parent, []);
    children.get(n.parent).push(n);
  }
  return { by, children };
}
export function descendants(g, ids, visible = false) {
  const { children, by } = index(g),
    out = new Set(ids);
  for (const id of out)
    if (!visible || !by.get(id)?.collapsed)
      for (const n of children.get(id) || []) out.add(n.id);
  return out;
}
export function subset(g, ids) {
  const set = descendants(g, ids);
  return {
    nodes: g.nodes.filter((n) => set.has(n.id)),
    edges: g.edges.filter((e) => set.has(e.from) && set.has(e.to)),
  };
}
export function remove(g, ids) {
  const gone = descendants(g, ids);
  if (gone.has(root(g).id))
    throw Error("The central concept cannot be removed.");
  g.nodes = g.nodes.filter((n) => !gone.has(n.id));
  g.edges = g.edges.filter((e) => !gone.has(e.from) && !gone.has(e.to));
  g.comments = g.comments?.filter((c) => !gone.has(c.node));
}
export function paste(g, part, parent) {
  if (g.nodes.length + part.nodes.length > 5000)
    throw Error("Map limit is 5,000 nodes.");
  const ids = new Map(part.nodes.map((n) => [n.id, uid()]));
  const copies = part.nodes.map((n) => ({
    ...structuredClone(n),
    id: ids.get(n.id),
    parent: ids.get(n.parent) || parent,
    x: n.x + 60,
    y: n.y + 90,
    positions: {},
  }));
  g.nodes.push(...copies);
  g.edges.push(
    ...part.edges.map((e) => ({
      ...e,
      id: uid(),
      from: ids.get(e.from),
      to: ids.get(e.to),
    })),
  );
  return copies;
}
export function dimensions(n) {
  const round =
    n.shape === "Circle" || (!n.parent && (!n.shape || n.shape === "Auto"));
  const w = n.width || (round ? 224 : n.type === "Subtopic" ? 192 : 244);
  return [
    w,
    round ? w : n.height || (n.asset ? 146 : n.description ? 128 : 84),
  ];
}
export function arrange(g, layout = g.layout, reset = false) {
  const prior = g.layout;
  for (const n of g.nodes) (n.positions ??= {})[prior] = { x: n.x, y: n.y };
  g.layout = layout;
  const r = stratify()
    .id((n) => n.id)
    .parentId((n) => n.parent)(g.nodes);
  const width = Math.max(...g.nodes.map((n) => dimensions(n)[0])) + 58,
    height =
      Math.max(
        130,
        ...g.nodes.filter((n) => n.parent).map((n) => dimensions(n)[1]),
      ) + 36;
  tree().nodeSize([height, width])(r);
  const all = r.descendants(),
    side = new Map(),
    rank = new Map();
  let lo = Infinity,
    hi = -Infinity;
  for (const n of all) {
    lo = Math.min(lo, n.x);
    hi = Math.max(hi, n.x);
  }
  const groups = r.children || [];
  groups.forEach((n, i) =>
    n.each((k) => {
      side.set(k, i % 2 ? -1 : 1);
      rank.set(k, i);
    }),
  );
  const spans = [0, 0],
    row = new Map();
  for (const [i, group] of groups.entries()) {
    const j = i % 2;
    const gap = Math.max(
      98,
      ...group.descendants().map((k) => dimensions(k.data)[1] + 18),
    );
    const factor = gap / height;
    const children = group.descendants(),
      min = Math.min(...children.map((k) => k.x));
    for (const k of children) row.set(k, spans[j] + (k.x - min) * factor);
    spans[j] +=
      gap + (Math.max(...children.map((k) => k.x)) - min) * factor + 12;
  }
  all.forEach((n, i) => {
    const v = n.data,
      d = n.depth,
      s = side.get(n) || 1,
      a = rank.get(n) || 0;
    if (v.locked) return;
    if (!reset && v.positions[layout]) {
      Object.assign(v, v.positions[layout]);
      return;
    }
    let x = n.y,
      y = n.x;
    if (layout === "Radial" || layout === "Logic tree") {
      x = s * d * width;
      y = (row.get(n) || 0) - (spans[a % 2] - 110) / 2;
      if (layout === "Logic tree") {
        x = d * width;
        y = n.x * 1.4;
      }
    } else if (layout === "Vertical hierarchy") {
      x = (n.x * width) / height;
      y = d * (height + 80);
    } else if (layout === "Fishbone") {
      x = (Math.floor(a / 2) + 1) * width + (d - 1) * width * 0.33;
      y = s * d * height;
    } else if (layout === "Timeline") {
      x = i * width;
      y = i % 2 ? height : 0;
    } else if (layout === "Process flow") {
      x = (Math.floor(i / 4) % 2 ? 3 - (i % 4) : i % 4) * width;
      y = Math.floor(i / 4) * (height + 100);
    } else if (
      ["Spider map", "Knowledge graph", "Concept map"].includes(layout)
    ) {
      const angle =
        (2 * Math.PI * (n.x - lo + height / 2)) / (hi - lo + height);
      const radius = width * d + Math.max(0, (hi - lo) / 4);
      x = radius * Math.cos(angle);
      y = radius * Math.sin(angle);
      if (layout === "Concept map") {
        x = n.x * 1.6;
        y = d * (height + 100) + Math.abs(n.x) * 0.13;
      }
      if (layout === "Knowledge graph") {
        x *= 1.35;
        y *= 1.2;
      }
    } else if (layout === "Freeform") return;
    v.x = d ? Math.round(x) : 0;
    v.y = d ? Math.round(y) : 0;
  });
  if (
    layout === "Knowledge graph" &&
    (reset || g.nodes.some((n) => !n.positions[layout]))
  ) {
    const points = g.nodes.map((n) => ({
      id: n.id,
      x: n.x,
      y: n.y,
      ...(n.locked || !n.parent ? { fx: n.x, fy: n.y } : {}),
    }));
    const links = [
      ...g.nodes.slice(1).map((n) => ({ source: n.parent, target: n.id })),
      ...g.edges.map((e) => ({ source: e.from, target: e.to })),
    ];
    const simulation = forceSimulation(points)
      .stop()
      .force(
        "relationships",
        forceLink(links)
          .id((n) => n.id)
          .distance(width)
          .strength(0.55),
      )
      .force("charge", forceManyBody().strength(-900))
      .force("collision", forceCollide(width * 0.48))
      .force("x", forceX().strength(0.02))
      .force("y", forceY().strength(0.02));
    simulation.tick(g.nodes.length > 500 ? 45 : 100);
    points.forEach((p, i) => {
      g.nodes[i].x = p.x;
      g.nodes[i].y = p.y;
    });
  }
}
export function intelligence(g, concepts) {
  const labels = new Map(),
    ids = new Set(g.nodes.map((n) => n.concept));
  for (const n of g.nodes) {
    const t = normalize(n.title);
    labels.set(t, (labels.get(t) || 0) + 1);
  }
  const manual = new Set(
    g.nodes.filter((n) => !n.concept).map((n) => normalize(n.title)),
  );
  const missing = concepts.filter(
    (n) => !ids.has(n.id) && !manual.has(normalize(n.title)),
  );
  const depth = stratify()
    .id((n) => n.id)
    .parentId((n) => n.parent)(g.nodes).height;
  return {
    depth,
    missing,
    duplicates: [...labels].filter(([, n]) => n > 1).map(([name]) => name),
    coverage: concepts.length
      ? Math.round((1 - missing.length / concepts.length) * 100)
      : null,
    unverified: g.nodes.filter((n) => !n.verified).length,
    unlinked: g.nodes.filter((n) => !n.source && !n.concept).length,
    outcomes: new Set(g.nodes.map((n) => n.outcome).filter(Boolean)).size,
  };
}
export function fromBrain(brain, ci, course, chapter, only) {
  const g = blank(
    only?.title || chapter?.name || course.subject,
    chapter?.name || course.subject,
  );
  Object.assign(g.nodes[0], {
    origin: "Source",
    source: [course.subject, chapter?.name].filter(Boolean).join(" · "),
  });
  const links = new Map(),
    chapters = new Map();
  for (const n of brain.byCourse[ci]) {
    if (only ? n !== only : chapter && course.chapters[n.xi] !== chapter)
      continue;
    const color = palette[(chapter ? n.ti : n.xi) % palette.length];
    if (!chapter && !only && !chapters.has(n.xi)) {
      const ch = make(n.chapter, g.nodes[0].id, {
        color,
        source: course.subject,
        origin: "Source",
      });
      chapters.set(n.xi, ch);
      g.nodes.push(ch);
    }
    const node = only
      ? g.nodes[0]
      : make(n.title, chapters.get(n.xi)?.id || g.nodes[0].id);
    Object.assign(node, {
      color,
      concept: n.id,
      outcome: n.outcome || "",
      source: [
        course.subject,
        n.chapter,
        ...(n.verified?.references || []).map((r) => r.reference || r.sourceId),
      ].join(" · "),
      description: (
        n.verified?.definition ||
        n.verified?.explanation ||
        ""
      ).slice(0, 6000),
      origin: n.verified ? "Academic Brain" : "Source",
      verified: !!n.verified,
    });
    if (!only) {
      if (!chapter) node.type = "Subtopic";
      g.nodes.push(node);
    }
    links.set(n.id, node.id);
  }
  for (const e of brain.edges)
    if (links.has(e.from) && links.has(e.to))
      g.edges.push({
        id: uid(),
        from: links.get(e.from),
        to: links.get(e.to),
        relation: e.type === "REQUIRES" ? "prerequisite" : "related",
        label: e.type,
        dashed: true,
      });
  arrange(g, "Radial", true);
  return graphSchema.parse(g);
}
export function history() {
  const past = [],
    future = [];
  return {
    record(g) {
      past.push(JSON.stringify(g));
      if (past.length > 40) past.shift();
      future.length = 0;
    },
    step(g, redo = false) {
      const [from, to] = redo ? [future, past] : [past, future];
      if (!from.length) return g;
      to.push(JSON.stringify(g));
      return JSON.parse(from.pop());
    },
  };
}
