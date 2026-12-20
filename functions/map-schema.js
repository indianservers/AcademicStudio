import { z } from "zod";
export const types = [
  "Central concept",
  "Topic",
  "Subtopic",
  "Definition",
  "Formula",
  "Illustration",
  "Example",
  "Question",
  "Note",
  "Process",
  "Timeline",
  "Comparison",
  "Code",
  "Table",
  "Video",
  "Reference",
];
export const layouts = [
  "Radial",
  "Horizontal tree",
  "Vertical hierarchy",
  "Logic tree",
  "Fishbone",
  "Concept map",
  "Timeline",
  "Process flow",
  "Spider map",
  "Knowledge graph",
  "Freeform",
];
export const relations = [
  "related",
  "prerequisite",
  "causes",
  "partOf",
  "exampleOf",
  "custom",
];
export const key = z.string().regex(/^[\w-]{1,100}$/);
const label = z.string().trim().min(1).max(300),
  text = z.string().max(6000),
  color = z.string().regex(/^#[a-fA-F\d]{6}$/),
  coord = z.number().min(-1e8).max(1e8);
const point = z.strictObject({ x: coord, y: coord });
const node = z.strictObject({
  id: key,
  parent: key.nullable(),
  title: label,
  type: z.enum(types),
  x: coord,
  y: coord,
  subtitle: text.optional(),
  description: text.optional(),
  source: text.optional(),
  concept: text.optional(),
  outcome: text.optional(),
  tags: text.optional(),
  icon: z.string().max(24).optional(),
  alt: text.optional(),
  asset: key.optional(),
  hidePlot: z.boolean().optional(),
  imageReview: z.boolean().optional(),
  color: color.optional(),
  background: color.optional(),
  shape: z.enum(["Auto", "Card", "Pill", "Circle"]).optional(),
  border: z.enum(["solid", "dashed", "dotted", "none"]).optional(),
  size: z.number().min(10).max(48).optional(),
  width: z.number().min(120).max(680).optional(),
  height: z.number().min(50).max(640).optional(),
  collapsed: z.boolean().optional(),
  locked: z.boolean().optional(),
  verified: z.boolean().optional(),
  origin: z.enum(["Manual", "AI", "Academic Brain", "Source"]).optional(),
  positions: z.partialRecord(z.enum(layouts), point).optional(),
  translations: z
    .array(z.strictObject({ language: label, title: label, description: text }))
    .max(16)
    .optional(),
});
const edge = z.strictObject({
  id: key,
  from: key,
  to: key,
  relation: z.enum(relations),
  label: text.optional(),
  style: z.enum(["curved", "straight", "orthogonal"]).optional(),
  color: color.optional(),
  dashed: z.boolean().optional(),
});
export const graphSchema = z
  .strictObject({
    schema: z.literal(1),
    layout: z.enum(layouts),
    nodes: z.array(node).min(1).max(5000),
    edges: z.array(edge).max(15000),
    source: text,
    folder: z.string().max(120).optional(),
    template: z.boolean().optional(),
    archived: z.boolean().optional(),
    language: label.optional(),
    view: z
      .strictObject({ x: coord, y: coord, k: z.number().positive().max(10) })
      .optional(),
    comments: z
      .array(
        z.strictObject({
          id: key,
          node: key,
          author: label,
          body: text,
          resolved: z.boolean(),
          reply: key.optional(),
        }),
      )
      .max(500)
      .optional(),
  })
  .refine(validTree, "Invalid root, parent, cycle or relationship");
export function validTree({ nodes, edges }) {
  const ids = new Set(nodes.map((n) => n.id)),
    children = new Map(),
    seen = new Set();
  if (ids.size !== nodes.length || nodes[0]?.parent !== null) return false;
  for (const n of nodes.slice(1)) {
    if (!ids.has(n.parent)) return false;
    if (!children.has(n.parent)) children.set(n.parent, []);
    children.get(n.parent).push(n.id);
  }
  const queue = [nodes[0].id];
  for (const id of queue) {
    if (seen.has(id)) return false;
    seen.add(id);
    queue.push(...(children.get(id) || []));
  }
  return (
    seen.size === ids.size &&
    new Set(edges.map((e) => e.id)).size === edges.length &&
    edges.every((e) => ids.has(e.from) && ids.has(e.to) && e.from !== e.to)
  );
}
export const aiSchema = z.strictObject({
  nodes: z
    .array(
      z.strictObject({
        title: label,
        parent: z.int(),
        type: z.enum(types),
        description: text,
        citation: z.int(),
        illustration: z.string().max(500),
      }),
    )
    .min(1)
    .max(150),
  edges: z
    .array(
      z.strictObject({
        from: z.int(),
        to: z.int(),
        relation: z.enum(relations),
      }),
    )
    .max(300),
});
export function validateAI(raw, count, depth = 8, branches = 20) {
  const g = aiSchema.parse(raw),
    levels = [];
  g.nodes.forEach((n, i) => {
    if (
      (i === 0 ? n.parent !== -1 : n.parent < 0 || n.parent >= i) ||
      n.citation < -1 ||
      n.citation >= count
    )
      throw Error("Invalid AI parent or citation");
    levels.push(i ? levels[n.parent] + 1 : 0);
    if (levels[i] > depth) throw Error("Hierarchy too deep");
  });
  if (
    g.nodes.filter((n) => n.parent === 0).length > branches ||
    g.edges.some((e) => !g.nodes[e.from] || !g.nodes[e.to] || e.from === e.to)
  )
    throw Error("Invalid AI relationship or branch count");
  return g;
}
