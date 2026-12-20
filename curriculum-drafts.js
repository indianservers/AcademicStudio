import { workbench } from "./curriculum-home.js";
import { exampleFor } from "./curriculum-notes.js";
import { validateDraft } from "./curriculum.js";

export function openDraftDrawer({
  course,
  cloud,
  topics,
  concept,
  field,
  form,
  modal,
  esc,
  day,
  profile,
  addQuestions,
  isCurrent,
}) {
  const state = workbench(course);
  const chapter = course.chapters[state.chapter];
  const topic = topics(chapter)[state.topic];
  const concepts =
    chapter.topicDetails?.find((t) => t.title === topic)?.concepts ||
    exampleFor(course, chapter.name, topic)?.concepts ||
    [];
  const kinds = ["Explanation", "Lesson plan", "Questions", "Worksheet"];
  const initial = concept ? "Explanation" : kinds[state.tab] || "Explanation";
  const scopes = ["Subject", "Chapter", ...(topic ? ["Topic", "Concept"] : [])];
  const selected = concept ? "Concept" : topic ? "Topic" : "Chapter";
  form(
    "Generate with AI",
    "<strong>" +
      esc(course.subject) +
      "</strong>" +
      field("kind", "Material", initial, kinds) +
      field("scope", "Generate for", selected, scopes) +
      "<p data-target></p><div data-concept-field>" +
      field("concept", "Concept", concept || concepts[0] || "") +
      "</div>" +
      "<div data-plan>" +
      field("span", "Schedule", "Daily", ["Daily", "Weekly", "Chapter-wise"]) +
      field("periods", "Periods", 1, "number") +
      field("date", "Start date", day(), "date") +
      "</div>" +
      "<div data-count>" +
      field("count", "Questions per chapter", 5, "number") +
      "</div>" +
      field("prompt", "Teaching instructions", "", "area", false) +
      "<small>Selected syllabus details and instructions are sent to OpenAI. Review drafts before use.</small>",
    async (d) => {
      if (!cloud.user)
        throw Error("Sign in with an approved account to generate AI drafts.");
      const bank = ["Questions", "Worksheet"].includes(d.kind);
      const knowledge = d.kind === "Explanation";
      if (
        bank &&
        (!Number.isInteger(+d.count) || +d.count < 1 || +d.count > 20)
      )
        throw Error("Choose 1–20 questions.");
      if (d.span && +d.periods < 1) throw Error("Enter at least one period.");
      const targets = d.scope === "Subject" ? course.chapters : [chapter];
      const mapping = {
        scope: d.scope,
        topic: ["Topic", "Concept"].includes(d.scope) ? topic : "",
        concept: d.scope === "Concept" ? d.concept.trim() : "",
      };
      if (d.scope === "Concept" && !mapping.concept)
        throw Error("Enter a concept.");
      const drafts = [];
      const token = await cloud.token();
      for (const ch of targets) {
        if (!isCurrent()) throw Error("Course changed. Reopen the generator.");
        const res = await fetch("/api/draft", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: JSON.stringify({
            bank,
            knowledge,
            subject: course.subject,
            grade: course.grade,
            board: course.board || course.authority,
            academicContext: profile(course),
            chapter: ch.name,
            ...mapping,
            syllabus: {
              topics: mapping.topic ? [mapping.topic] : topics(ch),
              outcome: ch.outcome,
              details: ch.topicDetails?.filter(
                (t) => !mapping.topic || t.title === mapping.topic,
              ),
            },
            span: d.span,
            periods: d.periods,
            count: d.count,
            prompt: [
              d.kind,
              mapping.concept || mapping.topic || ch.name,
              bank
                ? "Generate " + d.count + " questions with worked answers."
                : "",
              d.prompt,
            ].join(" · "),
          }),
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok || !result.data)
          throw Error(
            result.error ||
              "AI service unavailable. Check the draft service configuration.",
          );
        const data = result.data;
        const link = { ...mapping, chapter: ch.name };
        if (knowledge) {
          if (
            ![data.definition, data.explanation, data.example].every(
              (v) => typeof v === "string" && v.trim(),
            )
          )
            throw Error("Incomplete explanation.");
          drafts.push({
            ...link,
            definition: data.definition,
            explanation: data.explanation,
            example: data.example,
          });
        } else {
          validateDraft(data, bank);
          if (bank)
            drafts.push(
              ...data.questions.map((q) => ({
                text: q.text,
                answer: q.answer,
                marks: +q.marks,
                level: q.level,
                type: q.type || "Short answer",
                bloom: q.bloom || "Apply",
                origin: "AI",
                approved: false,
                ...link,
              })),
            );
          else
            drafts.push({
              ...link,
              span: d.span,
              periods: +d.periods,
              date: d.date,
              body: data.body,
              approved: false,
            });
        }
      }
      if (!isCurrent()) throw Error("Course changed. Reopen the generator.");
      if (knowledge) (course.teachingNotes ??= []).unshift(...drafts);
      else if (d.kind === "Lesson plan") course.lessons.unshift(...drafts);
      else if (d.kind === "Questions") addQuestions(drafts);
      else
        course.sheets.unshift({
          title:
            (mapping.concept ||
              mapping.topic ||
              (d.scope === "Subject" ? course.subject : chapter.name)) +
            " practice",
          ...mapping,
          subject: course.subject,
          grade: course.grade,
          institution: course.institution,
          date: day(),
          minutes: 20,
          total: drafts.reduce((n, q) => n + q.marks, 0),
          sets: [drafts],
          approved: false,
        });
      state.tab = kinds.indexOf(d.kind);
    },
    "Generate draft",
  );
  const controls = modal.querySelector("form").elements;
  function update() {
    const kind = controls.kind.value,
      scope = controls.scope.value;
    const path = [
      chapter.name,
      ...(["Topic", "Concept"].includes(scope) ? [topic] : []),
    ];
    modal.querySelector("[data-target]").textContent =
      scope === "Subject"
        ? course.chapters.length + " chapters · one request per chapter"
        : path.join(" / ");
    for (const [name, visible] of [
      ["plan", kind === "Lesson plan"],
      ["count", ["Questions", "Worksheet"].includes(kind)],
      ["concept-field", scope === "Concept"],
    ]) {
      const group = modal.querySelector("[data-" + name + "]");
      group.hidden = !visible;
      group
        .querySelectorAll("input,select")
        .forEach((el) => (el.disabled = !visible));
    }
  }
  controls.scope.onchange = controls.kind.onchange = update;
  update();
}
