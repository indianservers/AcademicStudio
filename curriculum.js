export const identity = (text) =>
  text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
export const topics = (x) =>
  x.topics
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
export const levels = ["Easy", "Medium", "Hard"];
export function validateQuestion(q) {
  if (
    ![q.chapter, q.text, q.answer].every(
      (t) => typeof t === "string" && t.trim(),
    ) ||
    !levels.includes(q.level) ||
    !Number.isInteger(Number(q.marks)) ||
    +q.marks < 1 ||
    +q.marks > 1000
  )
    throw Error("Invalid question, solution, chapter, difficulty or marks.");
}
export function validateDraft(data, bank) {
  if (bank) {
    if (
      !Array.isArray(data?.questions) ||
      !data.questions.length ||
      data.questions.length > 50
    )
      throw Error("Invalid question draft.");
    data.questions.forEach((q) =>
      validateQuestion({ ...q, chapter: "selected" }),
    );
  } else if (typeof data?.body !== "string" || !data.body.trim())
    throw Error("Invalid lesson draft.");
  return data;
}
export function progress(course, today, weeklyPeriods = 0) {
  let done = 0,
    total = 0,
    planned = 0,
    actual = 0,
    remaining = 0;
  const delayed = [],
    targets = {};
  for (const x of course.chapters) {
    const n = topics(x).length;
    if (
      !n ||
      !Number.isInteger(+x.done) ||
      x.done < 0 ||
      x.done > n ||
      ![x.periods, x.actual].every((p) => Number.isInteger(+p) && p >= 0)
    )
      throw Error("Invalid progress for " + x.name);
    done += +x.done;
    total += n;
    planned += +x.periods;
    actual += +x.actual;
    const month = x.date.slice(0, 7);
    targets[month] = (targets[month] || 0) + Number(x.periods);
    if (x.done < n) {
      remaining += Math.max(1, Math.ceil((x.periods * (n - x.done)) / n));
      if (x.date < today) delayed.push(x.name);
    }
  }
  const forecast =
    weeklyPeriods > 0 && remaining
      ? new Date(
          Date.parse(today) +
            Math.ceil((remaining * 7) / weeklyPeriods) * 86400000,
        )
          .toISOString()
          .slice(0, 10)
      : null;
  return {
    done,
    total,
    planned,
    actual,
    targets,
    remaining,
    forecast,
    delayed,
    percent: total ? Math.round((done * 100) / total) : 0,
  };
}
export function completeLesson(course, index) {
  const lesson = course.lessons[index];
  if (
    !lesson?.approved ||
    lesson.done ||
    !Number.isInteger(+lesson.periods) ||
    +lesson.periods < 1
  )
    throw Error(
      "Expected an approved, unfinished lesson with positive periods.",
    );
  const chapter = course.chapters.find((x) => x.name === lesson.chapter);
  if (!chapter) throw Error("Missing syllabus entry.");
  chapter.actual = Number(chapter.actual) + Number(lesson.periods);
  lesson.done = true;
}
