import { canEdit, stamp, actor, uid } from "../bank/model.js";
import { validate, compare } from "./engine.js";
import { letter } from "./blueprint.js";
export function record(e, cloud, action, note = "") {
  canEdit(cloud);
  e.events.push({
    at: stamp(),
    actor: actor(cloud),
    action,
    note,
    version: e.version,
  });
}
export async function fingerprint(e) {
  const data = JSON.stringify([
    e.id,
    e.course,
    e.version,
    e.author,
    e.config,
    e.rows,
    e.sets,
  ]);
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(data),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export async function verifyLock(c, e, cloud) {
  canEdit(cloud);
  if (cloud.user) await cloud.checkAccess();
  if (
    e.course !== c.bankId ||
    e.status !== "Locked" ||
    !e.digest ||
    e.digest !== (await fingerprint(e))
  )
    throw Error("This version is not locked or its contents changed.");
  if (cloud.user) await cloud.checkSeal(e);
  const issues = validate(c, e);
  if (issues.length) throw Error(issues.join(" "));
}
export async function move(c, e, cloud, action, note = "") {
  canEdit(cloud);
  if (e.course !== c.bankId) throw Error("Course mismatch.");
  if (
    !{
      Draft: ["Submit"],
      Review: ["Return", "Approve"],
      Returned: ["Revise"],
      Approved: ["Lock"],
    }[e.status]?.includes(action)
  )
    throw Error("Invalid moderation action.");
  if (["Approve", "Return"].includes(action) && !note.trim())
    throw Error("Enter the review decision.");
  if (cloud.user && action === "Approve" && actor(cloud) === e.author)
    throw Error("A different faculty member must approve.");
  if (cloud.user && action === "Lock" && cloud.role !== "Owner")
    throw Error("Only the workspace owner can lock.");
  const hash = await fingerprint(e);
  if (["Submit", "Approve", "Lock"].includes(action)) {
    const issues = validate(c, e);
    if (issues.length) throw Error(issues.join(" "));
    if (action !== "Submit" && hash !== e.digest)
      throw Error("Contents changed during moderation.");
    e.digest = hash;
  }
  if (action === "Revise") {
    e.history ??= [];
    e.history.push(
      structuredClone({
        version: e.version,
        rows: e.rows,
        sets: e.sets,
        config: e.config,
        digest: e.digest,
      }),
    );
    e.version++;
    e.author = actor(cloud);
    delete e.digest;
  }
  e.status = {
    Submit: "Review",
    Return: "Returned",
    Revise: "Draft",
    Approve: "Approved",
    Lock: "Locked",
  }[action];
  record(e, cloud, action, note);
}
export function copy(e, cloud) {
  canEdit(cloud);
  return {
    id: uid(),
    course: e.course,
    author: actor(cloud),
    created: stamp(),
    version: 1,
    status: "Draft",
    events: [],
    sets: [],
    rows: structuredClone(e.rows),
    config: { ...e.config, code: "EX-" + uid().slice(0, 8).toUpperCase() },
  };
}
export function handoff(e) {
  return {
    schema: "academic-studio.exam.v1",
    id: e.id,
    course: e.course,
    code: e.config.code,
    subject: e.config.subject,
    date: e.config.date,
    total: e.config.total,
    version: e.version,
    digest: e.digest,
    sets: e.sets.map((set, i) => ({
      code: e.config.code + "-" + letter(i),
      questionIds: set.map((q) => q.id),
    })),
    comparison: compare(e),
  };
}
export function windowFor(e, cloud, recipient, index, from, to) {
  canEdit(cloud);
  if (
    e.status !== "Locked" ||
    (cloud.user && cloud.role !== "Owner") ||
    !recipient.trim() ||
    !e.sets[index] ||
    !Number.isFinite(from) ||
    !Number.isFinite(to) ||
    from >= to ||
    to <= Date.now()
  )
    throw Error(
      "Choose a locked set, authorized recipient and valid release window.",
    );
  return { recipient, index, from, to, version: e.version };
}
export function localAccess(e, user, now = Date.now()) {
  const r = e.release;
  return (
    !!r &&
    e.status === "Locked" &&
    r.version === e.version &&
    r.recipient === user &&
    r.from <= now &&
    now < r.to
  );
}
