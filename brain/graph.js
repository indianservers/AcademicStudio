import { chapterTopics, normalize } from "./search.js";
import { profile } from "../hierarchy.js";
export const relations = [
  "REQUIRES",
  "RELATED_TO",
  "EQUIVALENT_TO",
  "CONTRASTS_WITH",
  "PRECEDES",
  "IS_VARIANT_OF",
];
export const classifications = [
  "Incorrect information",
  "Curriculum-specific variation",
  "Terminology variation",
  "Historical change",
  "Unresolved disagreement",
];
export function identity(cloud) {
  if (
    cloud.user &&
    (!cloud.owner || !["Owner", "Editor", "Viewer"].includes(cloud.role))
  )
    throw Error("Workspace access unavailable.");
  return cloud.owner || "local";
}
const groupKey = (a, b) => JSON.stringify([a, b].sort());
export function buildGraph(db, cloud) {
  const owner = identity(cloud),
    nodes = [],
    byId = new Map(),
    groups = new Map(),
    byCourse = [];
  for (const [ci, c] of db.courses.entries()) {
    const local = [];
    byCourse.push(local);
    const key = (c.graphKey ??= crypto.randomUUID());
    const context = profile(c);
    const records = new Map();
    for (const k of c.knowledge || []) {
      if (k.owner !== owner) continue;
      const id = JSON.stringify([k.chapter, k.topic]);
      if (!records.has(id)) records.set(id, []);
      records.get(id).push(k);
    }
    const sources = (c.sources || []).filter(
      (s) =>
        s.approved &&
        (!s.owner || s.owner === owner) &&
        (!s.status || s.status === "completed"),
    );
    for (const [xi, x] of c.chapters.entries()) {
      for (const [ti, title] of chapterTopics(x).entries()) {
        const id = JSON.stringify([key, x.name, title]);
        const versions = records.get(JSON.stringify([x.name, title])) || [];
        const approved = versions.find((k) => k.approved);
        const stale =
          !!approved &&
          approved.references.some(
            (r) =>
              !sources.some(
                (s) =>
                  s.id === r.sourceId &&
                  s.owner === owner &&
                  s.version === r.version,
              ),
          );
        const verified = stale ? null : approved;
        const evidence = sources.filter(
          (s) =>
            s.id === x.source ||
            s.linkedTopics?.includes(x.name + " / " + title) ||
            verified?.references.some((r) => r.sourceId === s.id),
        );
        const draft =
          versions[0] && !versions[0].approved && !versions[0].superseded
            ? versions[0]
            : null;
        const status = stale
          ? "Reassess"
          : draft
            ? "Needs review"
            : verified
              ? "Verified"
              : evidence.length
                ? "Source available"
                : "Missing";
        const node = {
          id,
          ci,
          xi,
          ti,
          owner,
          title,
          context,
          chapter: x.name,
          outcome: x.outcome,
          periods: x.periods,
          prerequisites: x.prerequisites,
          evidence,
          versions,
          verified,
          draft,
          status,
        };
        if (byId.has(id)) continue;
        nodes.push(node);
        byId.set(id, node);
        local.push(node);
        const label = normalize(title);
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push(node);
      }
    }
  }
  const latest = new Map();
  for (const e of db.relationships || []) {
    if (e.owner === owner && !latest.has(e.id)) latest.set(e.id, e);
  }
  const all = [...latest.values()];
  const valid = all.filter((e) => byId.has(e.from) && byId.has(e.to));
  const edges = valid.filter((e) => e.status === "approved");
  const pending = valid.filter((e) => e.status === "pending");
  const missing = all.filter(
    (e) => e.status === "approved" && (!byId.has(e.from) || !byId.has(e.to)),
  );
  const graph = {
    owner,
    nodes,
    byId,
    byCourse,
    edges,
    pending,
    missing,
    groups,
    all,
  };
  return graph;
}
function directed(edge) {
  if (edge.type === "REQUIRES") return [edge.from, edge.to];
  if (edge.type === "PRECEDES") return [edge.to, edge.from];
}
export function pathFor(graph, target) {
  if (!graph.byId.has(target)) throw Error("Target unavailable.");
  const required = new Map(),
    optional = new Set(),
    warnings = [];
  for (const edge of graph.edges) {
    const pair = directed(edge);
    if (pair) {
      const [a, b] = pair;
      if (!required.has(a)) required.set(a, []);
      required.get(a).push(b);
    } else if (
      edge.type === "RELATED_TO" &&
      (edge.from === target || edge.to === target)
    )
      optional.add(edge.from === target ? edge.to : edge.from);
  }
  const done = new Set(),
    stack = new Set(),
    order = [];
  function visit(id) {
    if (done.has(id)) return;
    if (stack.has(id))
      throw Error(
        "Circular prerequisite. Change the relationship direction or type.",
      );
    stack.add(id);
    for (const dependency of required.get(id) || []) visit(dependency);
    stack.delete(id);
    done.add(id);
    optional.delete(id);
    order.push(graph.byId.get(id));
  }
  visit(target);
  for (const e of graph.missing) {
    const p = directed(e);
    if (p && done.has(p[0]))
      warnings.push("Missing prerequisite for " + graph.byId.get(p[0]).title);
  }
  for (const e of graph.pending) {
    const p = directed(e);
    if (p && done.has(p[0]))
      warnings.push(
        "Unreviewed prerequisite for " + graph.byId.get(p[0]).title,
      );
  }
  for (const n of order)
    if (n.prerequisites && !required.has(n.id))
      warnings.push(n.title + " has unmapped requirements: " + n.prerequisites);
  return {
    order,
    warnings,
    optional: [...optional].map((id) => graph.byId.get(id)),
  };
}
export function recordEdge(db, cloud, proposal, status = "pending") {
  if (cloud.role === "Viewer") throw Error("Read-only workspace.");
  const g = buildGraph(db, cloud);
  const prior = proposal.id ? g.all.find((e) => e.id === proposal.id) : null;
  if (proposal.id && (!prior || prior.version !== proposal.version))
    throw Error("This review is out of date.");
  if (
    (!prior && status !== "pending") ||
    (prior &&
      !(
        prior.status === "pending"
          ? ["approved", "rejected", "pending"]
          : prior.status === "approved"
            ? ["retired"]
            : []
      ).includes(status))
  )
    throw Error("Invalid review transition.");
  const { from, to, type } = proposal;
  if (
    !g.byId.has(from) ||
    !g.byId.has(to) ||
    from === to ||
    !relations.includes(type)
  )
    throw Error("Choose two distinct topics in this workspace.");
  const evidence = String(proposal.evidence || "")
    .trim()
    .slice(0, 1000);
  if (status === "approved" && !evidence)
    throw Error("Add evidence or a rationale before approval.");
  if (
    status === "approved" &&
    type === "EQUIVALENT_TO" &&
    (!g.byId.get(from).evidence.length || !g.byId.get(to).evidence.length)
  )
    throw Error("Equivalence requires approved sources for both topics.");
  if (
    ["approved", "pending"].includes(status) &&
    g.all.some(
      (e) =>
        e.id !== prior?.id &&
        ["approved", "pending"].includes(e.status) &&
        e.type === type &&
        ((e.from === from && e.to === to) ||
          (["RELATED_TO", "EQUIVALENT_TO", "CONTRASTS_WITH"].includes(type) &&
            e.from === to &&
            e.to === from)),
    )
  )
    throw Error("Relationship already exists.");
  const edge = {
    id: prior?.id || crypto.randomUUID(),
    owner: g.owner,
    from,
    to,
    type,
    status,
    evidence,
    method: prior?.method || proposal.method || "Faculty",
    createdAt: new Date().toISOString(),
    actor: cloud.user?.uid || "local",
    version: (prior?.version || 0) + 1,
  };
  if (status === "approved" && directed(edge))
    pathFor({ ...g, edges: [...g.edges, edge] }, from);
  db.relationships ??= [];
  db.relationships.unshift(edge);
  return edge;
}
export function overlaps(graph, node) {
  return graph.groups
    .get(normalize(node.title))
    .filter((n) => n !== node)
    .map((n) => {
      const a = node.verified?.definition,
        b = n.verified?.definition;
      const conflict = !!(a && b && normalize(a) !== normalize(b));
      const key = groupKey(node.id, n.id);
      const reviewKey = groupKey(
        node.verified?.id || node.id,
        n.verified?.id || n.id,
      );
      return {
        n,
        conflict,
        key,
        reviewKey,
        equivalent: graph.edges.some(
          (e) => e.type === "EQUIVALENT_TO" && groupKey(e.from, e.to) === key,
        ),
      };
    });
}
export function candidates(graph, node) {
  const used = new Set(
    graph.all
      .filter((e) => e.from === node.id || e.to === node.id)
      .map((e) => (e.from === node.id ? e.to : e.from)),
  );
  const names = (node.prerequisites || "").split(/[,;\n]/).map(normalize);
  const suggestions = [];
  for (const other of graph.nodes) {
    if (other.id === node.id || used.has(other.id)) continue;
    const same = normalize(other.title) === normalize(node.title);
    const req = names.includes(normalize(other.title));
    const sibling = node.ci === other.ci && node.xi === other.xi;
    if (!req && !same && !sibling) continue;
    suggestions.push({
      from: node.id,
      to: other.id,
      type: req ? "REQUIRES" : "RELATED_TO",
      method: req
        ? "Prerequisite text"
        : same
          ? "Matching title"
          : "Shared unit",
      priority: req ? 0 : same ? 1 : 2,
    });
  }
  return suggestions.sort((a, b) => a.priority - b.priority).slice(0, 6);
}
export function readiness(nodes) {
  const count = (fn) => nodes.filter(fn).length;
  return {
    topics: nodes.length,
    verified: count((n) => n.verified),
    sources: count((n) => n.evidence.length),
    drafts: count((n) => n.draft),
    stale: count((n) => n.status === "Reassess"),
    gaps: count((n) => !n.verified),
  };
}
