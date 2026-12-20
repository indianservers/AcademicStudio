import { actor, stamp, uid, canEdit } from "./model.js";
import { available, knowledge, create, job } from "./service.js";
import { normalize } from "../brain/search.js";
export const prompts = {
  questions: "questions-v1",
  solution: "solution-v1",
  resource: "resource-v1",
  translation: "translation-v1",
};
export function plan(c, t, type, amount, cloud, criteria = {}) {
  const k = knowledge(c, t, cloud);
  const reuse = available(c).filter(
    (q) =>
      q.chapter === t.chapter &&
      q.topic === t.topic &&
      q.type === type &&
      ["marks", "level", "language", "bloom"].every(
        (key) => !criteria[key] || String(q[key]) === String(criteria[key]),
      ),
  );
  if (!Number.isInteger(+amount) || amount < 1 || amount > 20)
    throw Error("Choose a target from 1 to 20.");
  const count = Math.max(0, amount - reuse.length);
  const input = k
    ? [k.definition, k.explanation, k.example].filter(Boolean).join("\n")
    : "";
  return {
    reuse: reuse.length,
    count,
    k,
    input,
    estimatedTokens: Math.ceil(input.length / 4) + count * 300,
  };
}
export async function generateAI(cloud, mode, input) {
  canEdit(cloud);
  if (!cloud.user)
    throw Error("AI requires Firebase sign-in and server configuration.");
  await cloud.checkAccess();
  const result = await fetch("/api/draft", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + (await cloud.token()),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ bank: false, phase3: mode, ...input }),
    signal: AbortSignal.timeout(60000),
  });
  const json = await result.json().catch(() => ({}));
  if (!result.ok || !json.data)
    throw Error(json.error || "AI endpoint unavailable.");
  return json;
}
export async function batch(c, t, config, cloud, request = generateAI) {
  canEdit(cloud);
  const { type, amount, level, bloom, language, marks, mode } = config;
  const { reuse, count, k, input } = plan(c, t, type, amount, cloud, config);
  if (!count)
    throw Error("Existing published items already meet the requested target.");
  if (!input)
    throw Error("Approve knowledge for this topic in Knowledge Studio first.");
  let items,
    usage = { requests: 0, tokens: 0 };
  if (mode === "AI-assisted") {
    const json = await request(cloud, "questions", {
      ...t,
      subject: c.subject,
      grade: c.grade,
      stage: c.stage,
      count,
      type,
      level,
      bloom,
      language,
      marks,
      evidence: input.slice(0, 6000),
    });
    items = json.data.questions;
    usage = { ...json.usage, requests: 1 };
  } else {
    if (type !== "Short answer")
      throw Error(
        "Use Short answer for extractive questions. Other types require AI or manual authoring.",
      );
    items = [
      [k.definition, "Define " + t.topic + "."],
      [k.explanation, "Explain " + t.topic + " in your own words."],
      [k.example, "Give an example of " + t.topic + "."],
    ]
      .filter(([answer]) => answer?.trim())
      .map(([answer, text]) => ({ answer, text, solution: answer }))
      .filter(
        (v) =>
          !c.questions.some((q) => normalize(q.text) === normalize(v.text)),
      )
      .slice(0, count);
  }
  const seen = new Set(c.questions.map((q) => normalize(q.text)));
  if (!Array.isArray(items) || items.length > count)
    throw Error("Invalid generation batch.");
  const drafts = [];
  for (const v of items) {
    if (
      typeof v.text !== "string" ||
      !v.text.trim() ||
      typeof v.answer !== "string" ||
      !v.answer.trim() ||
      typeof v.solution !== "string" ||
      (v.options && !Array.isArray(v.options))
    )
      throw Error("Invalid question response.");
    const key = normalize(v.text);
    if (seen.has(key)) continue;
    seen.add(key);
    drafts.push({
      ...t,
      text: v.text,
      answer: v.answer,
      solution: v.solution,
      options: (v.options || []).map(String),
      marks: +marks,
      level,
      bloom,
      type,
      language,
      origin: mode,
      minutes: Math.max(1, +marks * 2),
      references: k.references,
      knowledgeId: k.id,
      prompt: prompts.questions,
      model: usage.model || null,
    });
  }
  const created = drafts.map((d) => create(c, d, cloud));
  job(c, cloud, mode + " · " + t.topic, created.length, {
    usage,
    reuse,
    remaining: count - created.length,
    prompt: prompts.questions,
    ids: created.map((q) => q.id),
  });
  return created;
}
