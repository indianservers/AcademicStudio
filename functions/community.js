import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { z } from "zod";

const hash = (text) => createHash("sha256").update(text).digest("hex");
const check = (
  condition,
  message = "Access denied",
  code = "permission-denied",
) => {
  if (!condition) throw new HttpsError(code, message);
};
const valid = (value, message) => check(value, message, "failed-precondition");
const text = (value, max = 1000) => {
  const part = z.string().trim().min(1).max(max).safeParse(value);
  check(
    part.success,
    "Enter text between 1 and " + max + " characters.",
    "invalid-argument",
  );
  return part.data;
};
function key(value) {
  check(
    typeof value === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(value),
    "Invalid identifier.",
    "invalid-argument",
  );
  return value;
}
let catalog;
function chapters() {
  if (!catalog) {
    catalog = new Map();
    for (const [prefix, rows] of JSON.parse(
      readFileSync(new URL("./chapter-tasks.json", import.meta.url), "utf8"),
    ))
      for (const [title, , gap, id] of rows)
        catalog.set(id, {
          scope: JSON.stringify([...prefix, title, null]),
          subject: prefix.at(-2),
          title,
          gap,
        });
  }
  return catalog;
}
const docs = (s) => s.docs.map((d) => ({ ...d.data(), id: d.id }));
const profileFields = z.object({
  name: z.string().trim().min(2).max(55),
  institution: z.string().trim().max(120),
  qualifications: z.string().trim().max(200),
  subjects: z.string().trim().min(1).max(250),
  languages: z.string().trim().min(1).max(150),
});
const params = z.object({
  id: z.string().regex(/^[a-f0-9]{20}$/),
  index: z.union([z.literal(0), z.literal(7), z.literal(21)]),
});
const fields = {
  7: ["Problem", "Solution steps", "Answer and check"],
  0: [
    "Learning goal",
    "Timed lesson sequence",
    "Independent task and assessment",
  ],
  21: [
    "Concept explanation",
    "Demonstration and prompts",
    "Misconception and correction",
    "Expected responses",
  ],
};
const norm = (b) =>
  b
    .normalize("NFKC")
    .toLowerCase()
    .split("\n\nsource\n")[0]
    .replace(/\p{N}+/gu, "#")
    .replace(/\s+/gu, " ")
    .trim();
// Compare five-word passages within the approved library. Never send drafts to a search provider.
export function fingerprints(body) {
  const words = norm(body).match(/[\p{L}\p{M}#]+/gu) || [];
  const parts = new Set();
  for (let i = 4; i < words.length; i++)
    parts.add(hash(words.slice(i - 4, i + 1).join(" ")).slice(0, 16));
  return [...parts].sort().slice(0, 80);
}
async function similar(db, body, scope) {
  const sig = fingerprints(body);
  if (sig.length < 6) return [];
  const hits = docs(
    await db
      .collection("editorPassages")
      .where("tokens", "array-contains-any", sig.slice(0, 20))
      .limit(60)
      .get(),
  );
  return hits
    .filter((x) => x.scope !== scope)
    .map((x) => ({
      scope: x.scope,
      percent: Math.round(
        (100 * x.tokens.filter((t) => sig.includes(t)).length) /
          Math.max(x.tokens.length, sig.length),
      ),
    }))
    .filter((x) => x.percent >= 35)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 4);
}
const day = 86400000;
const publicCard = (p) => ({
  name: p.name,
  institution: p.institution,
  qualifications: p.qualifications,
  subjects: p.subjects,
  languages: p.languages,
  verified: p.verified,
  accepted: p.accepted,
  reviews: p.reviews,
  points: p.points,
});
export const editorCommunity = onCall(
  { maxInstances: 5, timeoutSeconds: 60 },
  async (req) => {
    check(
      req.auth && req.auth.token.firebase?.sign_in_provider !== "anonymous",
      "Sign in with your account to register.",
    );
    const db = getFirestore(),
      uid = key(req.auth.uid),
      publisher = req.auth.token.academicPublisher === true;
    const d = req.data || {},
      action = d.action,
      now = Date.now(),
      profiles = db.collection("editorProfiles"),
      me = profiles.doc(uid);
    const events = db.collection("editorEvents"),
      reports = db.collection("editorReports"),
      pending = db.collection("authorSubmissions"),
      claims = db.collection("editorClaims");
    const profile = (await me.get()).data();
    const admin = () =>
      check(
        publisher && !profile?.suspended,
        "A publisher must perform this action.",
      );
    if (action === "account")
      return { uid, publisher, profile: profile || null };
    check(
      !profile?.suspended,
      "Editing privileges suspended. Contact a publisher for review.",
    );
    if (action === "register") {
      const input = profileFields.safeParse(d.profile);
      valid(
        input.success,
        "Enter a display name, subjects and languages within the limits.",
      );
      const card = input.data;
      await db.runTransaction(async (tx) => {
        const before = (await tx.get(me)).data();
        check(!before?.suspended);
        const handle = (name) =>
          db.doc("editorNames/" + hash(name.normalize("NFKC").toLowerCase()));
        const previous = (await tx.get(handle(card.name))).data();
        valid(!previous || previous.uid === uid, "That public name is taken.");
        if (before && handle(before.name).id !== handle(card.name).id)
          tx.delete(handle(before.name));
        tx.set(handle(card.name), { uid });
        tx.set(me, {
          ...(before || {
            verified: [],
            accepted: 0,
            reviews: 0,
            points: 0,
            suspended: false,
            joined: now,
            seen: 0,
          }),
          ...card,
        });
      });
      return { ok: true };
    }
    check(profile, "Register as an editor first.");
    const watches = me.collection("watchlist");
    if (action === "availability") {
      const [locks, review] = await Promise.all([
        claims
          .where("until", ">", now)
          .select("uid", "until")
          .limit(10000)
          .get(),
        db.collection("editorQueue").select().limit(10000).get(),
      ]);
      return {
        busy: review.docs.map((r) => r.id),
        claimed: locks.docs
          .filter((r) => r.get("uid") !== uid)
          .map((r) => r.id),
      };
    }
    if (action === "home") {
      const [watch, recent, leaders, review, mine, alerts, counts, ownClaims] =
        await Promise.all([
          watches.limit(80).get(),
          events.orderBy("time", "desc").limit(75).get(),
          profiles.orderBy("points", "desc").limit(100).get(),
          db.collection("editorQueue").orderBy("time", "asc").limit(200).get(),
          me.collection("updates").orderBy("time", "desc").limit(40).get(),
          db.collection("editorTotals").doc("global").get(),
          profiles.count().get(),
          claims.where("uid", "==", uid).get(),
        ]);
      const watching = docs(watch);
      const feed = docs(recent);
      const watched = [];
      for (let i = 0; i < watching.length; i += 30) {
        const filter = watching.slice(i, i + 30).map((x) => x.id);
        watched.push(
          ...docs(
            await events
              .where("tags", "array-contains-any", filter)
              .orderBy("time", "desc")
              .limit(50)
              .get(),
          ),
        );
      }
      const notifications = [
        ...new Map(
          [...docs(mine), ...watched.filter((e) => e.uid !== uid)].map((e) => [
            e.id,
            e,
          ]),
        ).values(),
      ].sort((a, b) => b.time - a.time);
      return {
        watching,
        feed,
        notifications,
        queue: docs(review),
        claims: docs(ownClaims).filter((x) => x.until > now),
        totals: alerts.data() || {},
        members: counts.data().count,
        leaders: docs(leaders)
          .filter((x) => !x.suspended)
          .map(publicCard),
      };
    }
    if (action === "seen") {
      await me.update({ seen: Math.min(now, Number(d.through) || 0) });
      return { ok: true };
    }
    if (action === "moderation") {
      admin();
      const query = d.search
        ? profiles
            .orderBy("name")
            .startAt(text(d.search, 55))
            .endAt(text(d.search, 55) + "\uf8ff")
        : profiles.orderBy("joined", "desc");
      return {
        people: docs(await query.limit(60).get()),
        reports: docs(await reports.orderBy("time", "desc").limit(100).get()),
      };
    }
    if (action === "access") {
      admin();
      const ref = profiles.doc(key(d.uid));
      check(ref.id !== uid, "Another publisher must handle your account.");
      const reason = text(d.reason);
      await db.runTransaction(async (tx) => {
        const target = (await tx.get(ref)).data();
        valid(target, "Editor not found.");
        const change = {};
        if (d.operation === "verify" || d.operation === "revoke") {
          const subject = text(d.subject, 300);
          valid(
            [...chapters().values()].some((c) => c.subject === subject),
            "Select a catalogue subject.",
          );
          change.verified =
            d.operation === "verify"
              ? FieldValue.arrayUnion(subject)
              : FieldValue.arrayRemove(subject);
        } else {
          valid(
            ["suspend", "restore"].includes(d.operation),
            "Invalid access change.",
          );
          change.suspended = d.operation === "suspend";
          if (change.suspended) {
            const held = await tx.get(claims.where("uid", "==", ref.id));
            for (const doc of held.docs) tx.delete(doc.ref);
          }
        }
        tx.update(ref, change);
        tx.create(db.collection("editorAudit").doc(), {
          actor: uid,
          target: ref.id,
          reason,
          time: now,
          operation: d.operation,
          subject: d.subject || "",
        });
        tx.create(ref.collection("updates").doc(), {
          time: now,
          message: d.operation + " · " + (d.subject || "") + " · " + reason,
        });
      });
      return { ok: true };
    }
    if (action === "resolve") {
      admin();
      const ref = reports.doc(key(d.report)),
        answer = text(d.answer);
      await db.runTransaction(async (tx) => {
        const item = (await tx.get(ref)).data();
        valid(item?.status === "open", "Report already decided.");
        if (d.hide === true && item.comment) {
          const comment = db.doc(
            "editorTalk/" + item.chapter + "/posts/" + item.comment,
          );
          const post = (await tx.get(comment)).data();
          valid(post, "Post missing.");
          tx.update(comment, { hidden: true });
        }
        tx.update(ref, {
          status: "closed",
          answer,
          resolver: uid,
          closed: now,
        });
        tx.create(profiles.doc(item.uid).collection("updates").doc(), {
          chapter: item.chapter,
          index: item.index,
          time: now,
          message: "Report resolved · " + answer,
        });
      });
      return { ok: true };
    }
    const parsed = params.safeParse(d);
    valid(parsed.success, "Select a chapter and resource.");
    const { id, index } = parsed.data,
      chapter = chapters().get(id);
    valid(chapter, "Unknown chapter.");
    const { scope, subject, title } = chapter;
    const full = hash(scope),
      tag = "s" + hash(subject),
      task = id + "-" + index;
    const resource = db.doc("academicLibrary/" + full + "/resources/" + index);
    const queue = db.doc("editorQueue/" + task),
      claim = claims.doc(task),
      talk = db.collection("editorTalk/" + id + "/posts");
    const context = { chapter: id, index, title, subject, scope };
    const event = (tx, message) =>
      tx.create(events.doc(), {
        ...context,
        time: now,
        uid,
        name: profile.name,
        message,
        tags: [id, tag],
      });
    const notify = (tx, who, message) =>
      tx.create(profiles.doc(who).collection("updates").doc(), {
        ...context,
        time: now,
        message,
      });
    if (action === "watch") {
      const ref = watches.doc(d.subjectOnly ? tag : id);
      if (d.enable) {
        valid(
          (await watches.count().get()).data().count < 80,
          "Watchlist full. Remove an entry first.",
        );
        await ref.set({ ...context, subjectOnly: !!d.subjectOnly });
      } else await ref.delete();
      return { ok: true };
    }
    if (action === "chapter") {
      const [live, lock, open, posts, history, watch, subwatch, returned] =
        await Promise.all([
          resource.get(),
          claim.get(),
          queue.get(),
          talk.orderBy("time", "desc").limit(80).get(),
          resource
            .collection("versions")
            .orderBy("version", "desc")
            .limit(50)
            .get(),
          watches.doc(id).get(),
          watches.doc(tag).get(),
          me.collection("returned").doc(task).get(),
        ]);
      const row = open.exists
        ? (await pending.doc(open.get("proposal")).get()).data()
        : null;
      const reviewer = profile.verified.includes(subject);
      const proposal =
        row && (publisher || reviewer || row.uid === uid)
          ? { ...row, at: row.at.toMillis(), id: open.get("proposal") }
          : null;
      return {
        returned: returned.data() || null,
        live: live.get("body") || "",
        version: live.get("version") || 0,
        watch: watch.exists,
        subjectWatch: subwatch.exists,
        claim: lock.get("until") > now ? lock.data() : null,
        proposal,
        busy: open.exists,
        reviewer,
        posts: docs(posts).map((p) =>
          p.hidden ? { id: p.id, hidden: true } : p,
        ),
        history: docs(history).map((v) => ({
          version: v.version,
          body: v.body,
          by: v.by || v.author || "Publisher",
          time: v.at?.toMillis() || 0,
          summary: v.summary || "",
          restored: v.restored || 0,
        })),
      };
    }
    if (action === "report") {
      const comment = d.comment ? key(d.comment) : "";
      const post = comment ? (await talk.doc(comment).get()).data() : null;
      valid(!comment || post, "Comment not found.");
      const version = (await resource.get()).data();
      await reports.add({
        ...context,
        time: now,
        status: "open",
        uid,
        name: profile.name,
        reason: text(d.reason, 2000),
        comment,
        evidence: post?.body || version?.body || "",
        target: post?.uid || version?.author || "",
        version: version?.version || 0,
      });
      return { ok: true };
    }
    if (action === "post") {
      const reply = d.reply ? key(d.reply) : "",
        body = text(d.body, 3000);
      await db.runTransaction(async (tx) => {
        const parent = reply ? (await tx.get(talk.doc(reply))).data() : null;
        valid(
          !reply || (parent && !parent.hidden),
          "Reply target is unavailable.",
        );
        tx.create(talk.doc(), {
          uid,
          time: now,
          name: profile.name,
          body,
          reply,
        });
        if (parent && parent.uid !== uid)
          notify(tx, parent.uid, profile.name + " replied to your comment");
        event(tx, "Discussion updated");
      });
      return { ok: true };
    }
    if (action === "claim" || action === "release") {
      await db.runTransaction(async (tx) => {
        const [held, q, editor] = await Promise.all([
          tx.get(claim),
          tx.get(queue),
          tx.get(me),
        ]);
        check(!editor.get("suspended"));
        if (action === "release") {
          check(held.get("uid") === uid || publisher);
          tx.delete(claim);
          return;
        }
        valid(!q.exists, "This resource is awaiting review.");
        valid(
          !held.exists || held.get("until") <= now || held.get("uid") === uid,
          "Another editor holds this task.",
        );
        const owned = await tx.get(claims.where("uid", "==", uid));
        valid(
          owned.docs.filter((s) => s.id !== task && s.get("until") > now)
            .length < 5,
          "Release a task first. Five active claims are allowed.",
        );
        for (const x of owned.docs)
          if (x.get("until") <= now && x.id !== task) tx.delete(x.ref);
        tx.set(claim, {
          ...context,
          uid,
          name: profile.name,
          until: now + day,
        });
      });
      return { ok: true };
    }
    if (action === "submit") {
      const pieces = fields[index].map(
        (label, i) => label + "\n" + text(d.values?.[i], 25000),
      );
      const source = text(d.source, 500),
        summary = text(d.summary, 300);
      const body = text(pieces.join("\n\n") + "\n\nSource\n" + source, 30000);
      const matches = await similar(db, body, scope);
      const proposal = pending.doc();
      await db.runTransaction(async (tx) => {
        const [editor, held, q, live, original] = await Promise.all([
          tx.get(me),
          tx.get(claim),
          tx.get(queue),
          tx.get(resource),
          tx.get(db.doc("chapterOriginals/" + hash(norm(body)))),
        ]);
        check(!editor.get("suspended"));
        valid(
          held.get("uid") === uid && held.get("until") > now && !q.exists,
          "Claim this task before submitting.",
        );
        valid(
          (live.get("version") || 0) === d.base,
          "This chapter has changed. Review the latest version.",
        );
        valid(
          !original.exists || original.get("scope") === scope,
          "The same content already belongs to a different chapter.",
        );
        valid(body !== live.get("body"), "This text is already published.");
        tx.delete(me.collection("returned").doc(task));
        tx.create(proposal, {
          ...context,
          uid,
          community: true,
          name: profile.name,
          source,
          summary,
          body,
          base: d.base,
          status: "pending",
          at: Timestamp.now(),
          matches,
          votes: [],
        });
        tx.create(queue, {
          ...context,
          time: now,
          proposal: proposal.id,
          count: 0,
          author: profile.name,
        });
        tx.delete(claim);
        event(tx, "Submitted for peer review");
      });
      return { ok: true };
    }
    if (
      ["review", "reject", "approve", "rollback", "withdraw"].includes(action)
    ) {
      if (["reject", "approve", "rollback"].includes(action)) admin();
      const comment =
        action === "withdraw" ? "Withdrawn by author" : text(d.comment, 1000);
      await db.runTransaction(async (tx) => {
        const [active, live, editor] = await Promise.all([
          tx.get(queue),
          tx.get(resource),
          tx.get(me),
        ]);
        check(!editor.get("suspended"));
        const previous = live.get("version") || 0;
        let body,
          by,
          author,
          summary,
          restored = 0;
        if (action === "rollback") {
          valid(
            !active.exists,
            "Decide the pending proposal before reverting.",
          );
          valid(
            previous === d.base &&
              Number.isInteger(d.version) &&
              d.version > 0 &&
              d.version < previous,
            "Select an earlier revision and refresh the current version.",
          );
          const old = (
            await tx.get(resource.collection("versions").doc(String(d.version)))
          ).data();
          valid(old, "Revision unavailable.");
          body = old.body;
          by = old.by || "Publisher";
          author = old.author || "";
          restored = d.version;
          summary = comment;
        } else {
          valid(
            active.exists && active.get("proposal") === d.proposal,
            "The review has already changed.",
          );
          const ref = pending.doc(key(d.proposal)),
            row = (await tx.get(ref)).data();
          valid(
            row?.community &&
              row.status === "pending" &&
              row.scope === scope &&
              row.index === index,
            "Proposal unavailable.",
          );
          if (action === "withdraw") check(row.uid === uid);
          else check(row.uid !== uid, "Authors cannot review their own work.");
          if (action === "review") {
            check(
              editor.get("verified").includes(subject),
              "Subject verification required.",
            );
            valid(
              !row.votes.some((v) => v.uid === uid),
              "You already reviewed this proposal.",
            );
            valid(
              row.base === previous,
              "The publisher must reject this outdated revision.",
            );
            const vote = {
              uid,
              name: profile.name,
              comment,
              time: now,
              accept: d.accept === true,
            };
            tx.update(ref, { votes: [...row.votes, vote] });
            tx.update(queue, { count: row.votes.length + 1 });
            valid(
              row.votes.length < 20,
              "This review is full. Ask a publisher to decide it.",
            );
            notify(
              tx,
              row.uid,
              profile.name + " reviewed your submission · " + comment,
            );
            return;
          }
          if (action === "reject" || action === "withdraw") {
            tx.set(profiles.doc(row.uid).collection("returned").doc(task), {
              body: row.body,
              base: row.base,
              summary: row.summary,
              feedback: comment,
            });
            tx.update(ref, {
              status: "rejected",
              feedback: comment,
              reviewed: Timestamp.now(),
            });
            tx.delete(queue);
            notify(tx, row.uid, "Closed · " + comment);
            event(tx, "Proposal closed");
            return;
          }
          valid(
            row.base === previous,
            "Outdated version. Request a new submission.",
          );
          const eligible = row.votes.filter((v) => v.uid !== uid && v.accept);
          valid(
            eligible.length >= 2 && row.votes.every((v) => v.accept),
            "Two independent approvals and no unresolved objections are required.",
          );
          const [writer, ...judges] = await Promise.all(
            [row.uid, ...eligible.map((v) => v.uid)].map((u) =>
              tx.get(profiles.doc(u)),
            ),
          );
          check(!writer.get("suspended"), "This editor is suspended.");
          const qualified = judges.filter(
            (j) =>
              j.exists &&
              !j.get("suspended") &&
              j.get("verified").includes(subject),
          );
          valid(
            qualified.length >= 2,
            "Two active verified reviewers are required.",
          );
          ({ body, uid: author, name: by, summary } = row);
          const original = db.doc("chapterOriginals/" + hash(norm(body)));
          const same = await tx.get(original);
          valid(
            !same.exists || same.get("scope") === scope,
            "Duplicated chapter content.",
          );
          tx.set(original, { scope });
          tx.update(writer.ref, {
            points: FieldValue.increment(10),
            accepted: FieldValue.increment(1),
          });
          for (const j of qualified) {
            tx.update(j.ref, {
              points: FieldValue.increment(2),
              reviews: FieldValue.increment(1),
            });
            notify(tx, j.id, "Your review helped publish this revision.");
          }
          tx.update(ref, {
            status: "approved",
            feedback: comment,
            reviewed: Timestamp.now(),
          });
          tx.delete(queue);
          notify(tx, author, "Published · " + comment);
          tx.set(
            db.doc("chapterProgress/" + index + "-" + id.slice(0, 2)),
            { ids: FieldValue.arrayUnion(id) },
            { merge: true },
          );
          tx.set(
            db.doc("editorTotals/global"),
            {
              accepted: FieldValue.increment(1),
              reviews: FieldValue.increment(qualified.length),
            },
            { merge: true },
          );
        }
        const version = previous + 1,
          revision = resource.collection("versions").doc(String(version));
        const release = {
          version,
          body,
          at: Timestamp.now(),
          archive: revision.path,
          author,
        };
        tx.create(revision, {
          ...release,
          scope,
          by,
          summary,
          restored,
          publisher: uid,
          reason: comment,
          submission: restored ? "" : d.proposal,
        });
        tx.set(resource, release);
        tx.set(db.doc("editorPassages/" + task), {
          scope,
          tokens: fingerprints(body),
        });
        tx.delete(db.doc("academicLibrary/" + full + "/corrections/" + index));
        event(
          tx,
          restored
            ? "Restored v" + restored + " as v" + version
            : "Published v" + version + " by " + by,
        );
      });
      return { ok: true };
    }
    throw new HttpsError("invalid-argument", "Unknown community action.");
  },
);
