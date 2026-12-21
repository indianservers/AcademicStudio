import { blank, make, palette, arrange } from "./graph.js";
import { graphSchema } from "../functions/map-schema.js";

// Use the same entries as the navigator, including catalogue previews and suggested topics.
export function curriculumGraph(course, state, scope) {
  const { entries, ch, current, items, path } = state.library;
  const title =
    scope === "subject"
      ? course.subject
      : scope === "chapter"
        ? ch.name
        : current.title;
  const source = [course.subject, scope !== "subject" && ch.name]
    .filter(Boolean)
    .join(" · ");
  const graph = blank(title, source);
  const root = graph.nodes[0];
  Object.assign(root, { origin: "Source", source });
  function add(parent, name, color, description = "", type = "Topic") {
    const node = make(name, parent.id, {
      origin: "Source",
      source,
      color,
      type,
      description: description.slice(0, 6000),
    });
    graph.nodes.push(node);
    return node;
  }
  const colorAt = (i) => palette[i % palette.length];
  function concepts(item) {
    return [
      ...new Set([...(item.concepts || []), ...(item.detail?.subtopics || [])]),
    ].filter((x) => x && x !== item.title);
  }
  if (scope === "subject") {
    entries.forEach(({ ch, items }, i) => {
      const chapter = add(root, ch.name, colorAt(i));
      for (const item of items)
        add(chapter, item.title, chapter.color, "", "Subtopic");
    });
    if (!entries.length) {
      for (const { label, value } of path || [])
        if (value && value !== "Not specified")
          add(root, label, colorAt(graph.nodes.length - 1), value);
    }
  } else if (scope === "chapter") {
    items.forEach((item, i) => {
      const topic = add(root, item.title, colorAt(i), item.sample?.definition);
      for (const term of concepts(item))
        add(topic, term, topic.color, "", "Subtopic");
    });
    if (!items.length && ch.outcome)
      add(root, "Learning outcome", colorAt(0), ch.outcome);
  } else {
    const lesson = current.sample;
    if (lesson?.definition)
      add(root, "Key idea", colorAt(0), lesson.definition, "Definition");
    if (lesson?.explanation)
      add(root, "How it works", colorAt(1), lesson.explanation);
    if (lesson?.example)
      add(root, "Example", colorAt(2), lesson.example, "Example");
    concepts(current).forEach((term, i) => add(root, term, colorAt(i + 3)));
    if (graph.nodes.length === 1)
      add(root, ch.name, colorAt(0), course.subject, "Reference");
  }
  arrange(graph, "Radial", true);
  return graphSchema.parse(graph);
}
