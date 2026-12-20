import { identity, topics } from "../curriculum.js";
import { available } from "../bank/service.js";
import { approvedBank, worksheet } from "../paper.js";
import { diagrams } from "../diagram-studio/library.js";
export const presets = {
  "Chapter practice": {
    level: "All",
    time: 20,
    lines: 3,
    reflection: true,
    instructions:
      "Work through each chapter in order. Show your reasoning and check your answers.",
  },
  "Quick revision": {
    level: "All",
    time: 10,
    lines: 2,
    reflection: false,
    instructions:
      "Try each exercise without notes. Mark any topic you need to revisit.",
  },
  "Guided practice": {
    level: "Easy",
    time: 15,
    lines: 5,
    reflection: true,
    instructions:
      "Read the learning goal, identify the key ideas and work one step at a time.",
  },
  "Challenge set": {
    level: "Hard",
    time: 30,
    lines: 7,
    reflection: true,
    instructions:
      "Justify each step. Where possible, compare two ways of reaching your answer.",
  },
  "Holiday assignment": {
    level: "All",
    time: 40,
    lines: 5,
    reflection: true,
    instructions:
      "Complete one chapter per study session. Record your progress on the cover.",
  },
};
export const cost = (q) =>
  Number(
    q.minutes ||
      Math.ceil(q.marks * { Easy: 1, Medium: 1.5, Hard: 2 }[q.level]),
  );
export function totals(book) {
  const questions = book.sets.flat();
  const figures = book.sections.reduce((sum, s) => sum + s.figures.length, 0);
  return {
    questions: questions.length,
    figures,
    minutes:
      questions.reduce((n, q) => n + cost(q), 0) + figures * book.figureTime,
    total:
      questions.reduce((n, q) => n + Number(q.marks), 0) +
      figures * book.figureMarks,
  };
}
export function bankFor(c) {
  return approvedBank(
    available(c).filter((q) => c.chapters.some((ch) => ch.name === q.chapter)),
  );
}
export function fresh(c, school) {
  return {
    workbook: 1,
    id: crypto.randomUUID(),
    title: c.subject + " workbook",
    institution: c.institution || school,
    subject: c.subject,
    grade: c.grade,
    teacher: c.teacher || "",
    date: new Date().toISOString().slice(0, 10),
    due: "",
    purpose: "Chapter practice",
    cover: true,
    outcomes: true,
    tracker: true,
    figureMarks: 5,
    figureTime: 8,
    sets: [],
    sections: [],
    approved: false,
    ...presets["Chapter practice"],
  };
}
export function section(c, name) {
  const ch = c.chapters.find((ch) => ch.name === name);
  return {
    chapter: name,
    title: name,
    outcome: ch?.outcome || "",
    notes: "",
    figures: [],
  };
}
export function generateSections(
  c,
  { selected, level, time, type = "All", topic = "", completed = false },
  bank = bankFor(c),
) {
  if (!selected.length) throw Error("Select at least one chapter.");
  if (!Number.isInteger(time) || time < 1 || time > 600)
    throw Error("Choose 1–600 minutes per chapter.");
  const sections = [],
    sets = [],
    notices = [];
  const query = topic.trim().toLowerCase();
  const used = new Set();
  for (const ch of c.chapters.filter((ch) => selected.includes(ch.name))) {
    if (completed && ch.done < topics(ch).length) {
      notices.push(ch.name + " is incomplete.");
      continue;
    }
    const eligible = bank.filter(
      (q) =>
        q.chapter === ch.name &&
        !used.has(identity(q.text)) &&
        (type === "All" || q.type === type) &&
        (!query ||
          [q.topic, q.text].some((v) => v?.toLowerCase().includes(query))) &&
        (level === "All" || q.level === level),
    );
    sections.push(section(c, ch.name));
    if (!eligible.some((q) => cost(q) <= time)) {
      sets.push([]);
      notices.push(
        ch.name +
          " has no matching questions within the budget. Add an activity or remove this section.",
      );
      continue;
    }
    const result = worksheet(eligible, c.chapters, {
      selected: [ch.name],
      minutes: time,
    });
    result.questions.forEach((q) => used.add(identity(q.text)));
    sets.push(result.questions);
  }
  if (!sections.length)
    throw Error("No selected chapters meet the completion filter.");
  return { sets, sections, notices };
}
const signature = (q) =>
  JSON.stringify([
    q.chapter,
    q.topic,
    q.text,
    q.options || [],
    q.answer,
    q.solution,
    q.rubric,
    q.level,
    q.type,
    q.marks,
    q.minutes,
  ]);
export function importSheet(book, sheet, c) {
  if (!sheet.approved || sheet.workbook)
    throw Error("Select an approved worksheet.");
  const bank = bankFor(c),
    seen = new Set(book.sets.flat().map((q) => identity(q.text)));
  const candidates = sheet.sets
    .flat()
    .map((q) => bank.find((r) => signature(r) === signature(q)));
  if (candidates.some((q) => !q))
    throw Error(
      "This worksheet includes changed or unavailable questions. Select current questions from the bank.",
    );
  let added = 0;
  for (const q of candidates) {
    if (seen.has(identity(q.text))) continue;
    let i = book.sections.findIndex((s) => s.chapter === q.chapter);
    if (i < 0) {
      i = book.sections.push(section(c, q.chapter)) - 1;
      book.sets.push([]);
    }
    book.sets[i].push(structuredClone(q));
    seen.add(identity(q.text));
    added++;
  }
  return added;
}
export function problems(book, c) {
  const bank = bankFor(c),
    seen = new Set(),
    figures = new Set(),
    warnings = [];
  if (!book.title.trim()) warnings.push("Enter a workbook title.");
  if (!book.sections.length) warnings.push("Add at least one section.");
  if (book.due && book.due < book.date)
    warnings.push("Choose a due date on or after the issue date.");
  for (const [key, min, max] of [
    ["lines", 0, 12],
    ["figureTime", 1, 120],
    ["figureMarks", 0, 100],
  ]) {
    if (!Number.isInteger(book[key]) || book[key] < min || book[key] > max)
      warnings.push(
        "Use " +
          min +
          "–" +
          max +
          " for " +
          {
            lines: "answer lines",
            figureTime: "diagram minutes",
            figureMarks: "diagram marks",
          }[key] +
          ".",
      );
  }
  for (const [i, s] of book.sections.entries()) {
    if (!s.title.trim()) warnings.push("Name section " + (i + 1) + ".");
    if (!c.chapters.some((ch) => ch.name === s.chapter))
      warnings.push(s.title + " is no longer in this syllabus.");
    if (!s.figures.length && !book.sets[i].length)
      warnings.push(s.title + " is empty.");
    for (const q of book.sets[i]) {
      if (
        q.chapter !== s.chapter ||
        !bank.some((r) => r.id === q.id && signature(r) === signature(q))
      )
        warnings.push(
          "Replace a changed or unpublished question in " + s.title + ".",
        );
      if (seen.has(identity(q.text)))
        warnings.push("Repeated question in " + s.title + ".");
      seen.add(identity(q.text));
    }
    for (const id of s.figures) {
      if (!diagrams[id] || figures.has(id))
        warnings.push("Missing or repeated diagram in " + s.title + ".");
      figures.add(id);
    }
  }
  return [...new Set(warnings)];
}
export function move(arr, index, step) {
  if (index + step >= 0 && index + step < arr.length)
    arr.splice(index + step, 0, arr.splice(index, 1)[0]);
}
