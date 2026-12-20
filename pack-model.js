import { routineFor } from "./lesson-engine.js";
import { buildPack } from "./materials.js";
import { ncertPack } from "./ncert-library.js";

export const extended = [
  [
    "Prerequisite assessment",
    "Check prior knowledge before introducing the topic.",
  ],
  ["Teaching aids checklist", "List materials and preparation steps."],
  ["Learning outcomes", "Define observable goals and success criteria."],
  ["Common misconceptions", "Identify likely errors and corrective prompts."],
  [
    "Interactive quiz",
    "Write short questions for a classroom quiz with a separate key.",
  ],
  ["Exit assessment", "Check individual learning at the end of the lesson."],
  [
    "Teacher reference notes",
    "Explain key ideas and model examples for teachers.",
  ],
];
// Positions in the UI are stable across saved packs. Resource IDs refer to publications.
export const resourceIds = [
  0, 21, 2, 5, 3, 1, 11, 4, 15, 16, 17, 18, 7, 9, 19, 6, 14, 20, 8,
];
export const teacherOnly = new Set([0, 1, 9, 10, 11]);
export const presets = {
  Essentials: [0, 1, 2, 3, 4, 5, 6, 7],
  "Quick Class": [0, 2, 5],
  "Complete Chapter": resourceIds.map((_, i) => i),
  "Exam Preparation": [15, 7, 18, 17],
  "Remedial Class": [16, 12, 4, 5, 17],
  "Student Study Pack": [15, 3, 4, 6, 12],
  "Substitute Teacher Pack": [0, 1, 9, 10, 11, 13, 5, 17],
};
export function resources(c, ch, items, target, opts = {}, catalogue) {
  const built = buildPack(ch, items, target, opts);
  const ready = catalogue?.get(ch, target) ?? ncertPack(c, ch, target);
  const pack = ready ? [...ready] : built;
  const topic = target?.title || ch.name;
  const list = target
    ? [target]
    : items.length
      ? items
      : [{ title: topic, concepts: [] }];
  const points = list.flatMap((t) => t.concepts || []);
  const focus = points[0] || list[0].title;
  const ctx = {
    title: topic,
    subject: c.subject,
    grade: c.grade,
    segment: c.segment,
    topics: list.map((t) => t.title),
    points,
    chapter: ch.name,
    reference: list[0].sample || {},
  };
  const [, aids, recall, task, check, criteria] = routineFor(ctx);
  const [stems, answers] = pack[4].split(/\nTeacher guide\n/);
  const guide = answers?.split(/\n\n(?=\d+\. )/);
  const questions = stems
    .split(/\n\n(?=\d+\. )/)
    .map((pair, i) =>
      guide
        ? [pair, guide[i]?.replace(/^\d+\. /, "") || criteria]
        : pair.split("\n"),
    )
    .filter(([q]) => /^\d+\. /.test(q));
  const first = questions[0] || [recall, criteria];
  const last = questions.at(-1) || [check, criteria];
  const key = (q) =>
    q
      .slice(1)
      .join("\n")
      .split(/\n(?:Source|Reference)/)[0] || criteria;
  const objectives = list
    .map(
      (t) =>
        "• Explain " +
        t.title +
        " using " +
        (t.concepts?.slice(0, 2).join(" and ") || "an example") +
        " and justify one step.",
    )
    .join("\n");
  pack[15] = [
    "Before starting · " + topic,
    recall,
    first[0],
    "Teacher guide\n" +
      key(first) +
      "\nIf unsure, revisit " +
      focus +
      " with a worked example.",
  ].join("\n\n");
  pack[16] = [
    "Prepare for " + topic,
    "□ " + aids,
    "□ Prepare an example and a contrasting case for " + focus + ".",
    "□ Arrange materials for this task\n" + task,
    "□ Prepare an exit slip\n" + check,
  ].join("\n\n");
  pack[17] = [
    ch.outcome,
    objectives,
    "Evidence of learning\n" + check,
    criteria,
  ]
    .filter(Boolean)
    .join("\n\n");
  pack[18] = list
    .map((t) =>
      [
        t.title,
        "Check for a memorised definition without an example. Ask for a case that does not fit.",
        t.sample?.definition ||
          t.detail?.definition ||
          "Use the course text to identify the required conditions.",
        t.sample?.example ||
          "Ask the learner to compare two cases using " +
            (t.concepts?.[0] || t.title) +
            ".",
      ].join("\n"),
    )
    .join("\n\n");
  pack[19] = questions.length
    ? questions
        .slice(0, 6)
        .map((q) => q[0])
        .join("\n\n") +
      "\n\nTeacher guide\n" +
      questions
        .slice(0, 6)
        .map((q, i) => i + 1 + ". " + key(q))
        .join("\n")
    : check + "\n\nTeacher guide\n" + criteria;
  pack[20] = [
    topic + " · Exit slip",
    last[0].replace(/^\d+\. /, ""),
    "What would you check before submitting your answer?",
    "Teacher guide\n" + key(last) + "\n" + criteria,
  ].join("\n\n");
  if (!pack[7]) pack[7] = first.join("\n");
  pack[21] = [
    ch.outcome,
    pack[6],
    ...list.map((t) => t.sample?.example),
    ch.sourceUrl,
  ]
    .filter(Boolean)
    .join("\n\n");
  return { pack, ready, built };
}
export function levelTask(level, focus) {
  return (
    {
      Foundation:
        "Guided practice · " +
        focus +
        "\nUnderline the key words. Draw or label one example. Complete the sentence “My first step is … because …”.",
      Standard:
        "Independent practice · " +
        focus +
        "\nApply the idea to a fresh example and explain one step without using notes.",
      Advanced:
        "Extension · " +
        focus +
        "\nChange one condition. Predict what will change, justify your prediction and test it with a counterexample.",
    }[level] || ""
  );
}
export function scopedEntries(chapters, chapter, topic, week, all) {
  if (all) return chapters;
  const choose = (i, j, date) => {
    const entry = chapters[i],
      target = entry?.items[j];
    if (!entry || (j >= 0 && !target)) return null;
    return { ...entry, target, items: target ? [target] : entry.items, date };
  };
  if (week?.length)
    return week
      .map(({ chapter, topic, date }) => choose(chapter, topic, date))
      .filter(Boolean);
  return [choose(chapter, topic ?? -1)].filter(Boolean);
}
export const entryName = (entry) =>
  [entry.date, entry.ch.name, entry.target?.title].filter(Boolean).join(" · ");
