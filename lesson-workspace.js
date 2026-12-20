import {
  editableSections,
  schoolTopics,
  schoolLabel,
  escapeText as h,
  makePages,
} from "./lesson-document.js";
import { routineFor } from "./lesson-engine.js";

const historyKey = (ctx) => ctx.key + ":history";
export function revisions(ctx) {
  const data = JSON.parse(localStorage.getItem(historyKey(ctx)) || "[]");
  return Array.isArray(data) ? data : [];
}
function snapshot(ctx, opts, kind, reviewer = "") {
  return {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    kind,
    reviewer,
    opts: structuredClone(opts),
    pages: makePages(ctx, opts),
    curriculum: ctx.curriculum,
    sources: ctx.sources,
    version: ctx.version,
  };
}
export function saveRevision(ctx, opts, kind = "Saved", reviewer = "") {
  if (kind === "Approved" && (!ctx.canApprove || !reviewer.trim()))
    throw Error("Enter a reviewer name to approve this copy.");
  const list = revisions(ctx);
  const next = snapshot(ctx, opts, kind, reviewer);
  localStorage.setItem(historyKey(ctx), JSON.stringify([next, ...list]));
  return next;
}
export function isApproved(rev, ctx, opts, pages) {
  return (
    !!rev &&
    rev.kind === "Approved" &&
    rev.curriculum === ctx.curriculum &&
    rev.version === ctx.version &&
    JSON.stringify(rev.sources) === JSON.stringify(ctx.sources) &&
    JSON.stringify(rev.opts) === JSON.stringify(opts) &&
    JSON.stringify(rev.pages) === JSON.stringify(pages)
  );
}

export function openPlanTool({ host, kind, ctx, opts, page, cloud, apply }) {
  const pane = document.createElement("dialog");
  pane.className = "lpTool";
  const titles = {
    editPage: "Edit section",
    versions: "Saved versions",
    review: "Review plan",
  };
  pane.setAttribute("aria-label", titles[kind]);
  pane.innerHTML = `<div class="lpToolHead"><h2>${titles[kind]}</h2><button type="button" aria-label="Close panel">×</button></div>
 <div class="lpToolContext">${h(ctx.curriculum)}<br>${h(schoolLabel(ctx, opts) || ctx.chapter)} · ${h(opts.copyName)}</div>
 <form><div class="lpToolBody"></div><p role="alert"></p><div class="lpToolActions"></div></form>`;
  host.append(pane);
  const $ = (s) => pane.querySelector(s),
    form = $("form"),
    body = $(".lpToolBody"),
    buttons = $(".lpToolActions");
  const error = (e) => ($("[role=alert]").textContent = e.message);
  const close = () => pane.close();
  $("button").onclick = close;
  pane.onclose = () => pane.remove();
  const submit = (label) =>
    `<button class="primary" type="submit">${label}</button>`;
  const plain = (id, label) =>
    `<button type="button" data-op="${id}">${label}</button>`;
  const op = (name) => $('[data-op="' + name + '"]');
  const commit = (next) => {
    apply(next);
    close();
  };
  let perform;
  if (kind === "editPage") {
    const sections = editableSections(page);
    body.innerHTML = `<label>Section<select name="section">${sections.map((s, i) => `<option value="${i}">${h(s.name)}</option>`).join("")}</select></label>
   <label>Content<textarea name="content" rows="7" maxlength="1200" required></textarea></label>
   <small>Each line becomes a separate point.</small>
   <details><summary>Draft this section with AI</summary>
   <label>Instructions<textarea name="instructions" rows="2" maxlength="500" placeholder="Use an everyday example"></textarea></label>
   <small>Send this section, topic details and instructions to OpenAI. Check the draft before applying.</small>
   ${plain("ai", "Generate section")}</details>`;
    buttons.innerHTML =
      plain("reset", "Reset section") + submit("Apply section");
    const content = form.elements.content,
      selector = form.elements.section;
    const field = () => sections[+selector.value];
    const changes = new Map();
    const load = () => {
      const pending = changes.get(field().id);
      if (pending === null) return op("reset").onclick();
      content.value = pending ?? field().lines.join("\n");
    };
    selector.onchange = load;
    content.oninput = () => changes.set(field().id, content.value);
    load();
    op("reset").onclick = () => {
      const clean = makePages(ctx, { ...opts, edits: {} });
      const original = editableSections(clean.find((p) => p.id === page.id))[
        +selector.value
      ];
      changes.set(field().id, null);
      content.value = original.lines.join("\n");
    };
    op("ai").onclick = async () => {
      if (!cloud?.user)
        return error(
          Error("Sign in with an approved account to generate a draft."),
        );
      const button = op("ai");
      button.disabled =
        selector.disabled =
        content.disabled =
        $("[type=submit]").disabled =
          true;
      $("[role=alert]").textContent = "Generating…";
      try {
        const response = await fetch("/api/draft", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + (await cloud.token()),
          },
          body: JSON.stringify({
            bank: false,
            phase3: "resource",
            resource: "Teaching plan · " + field().name,
            academicContext: ctx.curriculum,
            chapter: ctx.chapter,
            topic: page.title,
            duration: opts.duration,
            method: opts.method,
            ability: opts.ability,
            evidence: [
              ...(ctx.suggested && schoolTopics(opts).length
                ? [schoolTopics(opts).join(", ")]
                : [
                    ctx.points.join(", "),
                    ctx.reference.definition,
                    ctx.reference.explanation,
                    ctx.reference.example,
                  ]),
              content.value,
            ]
              .filter(Boolean)
              .join("\n")
              .slice(0, 11000),
            instructions:
              "Return only this section, up to 600 characters, one point per line. " +
              form.elements.instructions.value,
          }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.data?.body?.trim())
          throw Error(result.error || "No draft returned. Your text was kept.");
        content.value = result.data.body.trim();
        content.oninput();
        $("[role=alert]").textContent = "AI draft ready for review.";
      } catch (e) {
        error(e);
      } finally {
        button.disabled =
          selector.disabled =
          content.disabled =
          $("[type=submit]").disabled =
            false;
      }
    };
    perform = () => {
      const edits = { ...opts.edits };
      for (const [id, value] of changes) {
        if (value === null) {
          delete edits[id];
          continue;
        }
        const lines = value
          .split("\n")
          .map((t) => t.trim())
          .filter(Boolean);
        if (!lines.length || value.length > 1200)
          throw Error("Each edited section needs 1–1,200 characters.");
        edits[id] = lines;
      }
      commit({ ...opts, edits });
    };
  } else if (kind === "versions") {
    const rows = revisions(ctx);
    body.innerHTML = `<label>Plan name<input name="copy" required maxlength="70" value="${h(opts.copyName)}"></label>
   <small>Versions and copies are stored in this browser for this curriculum selection. Restoring saves the current draft first.</small>
   <div class="lpToolActions">${submit("Save version")}${plain("copy", "Duplicate")}</div>
   <h3>Version history</h3>${rows.map((r, i) => `<div class="lpRevision"><div><b>${h(r.opts.copyName)} · v${rows.length - i}</b><small>${h(r.kind)} ${h(r.reviewer)} · ${h(r.opts.span)} · ${h(r.opts.duration)} min<br>${h(new Date(r.at).toLocaleString())}</small></div>${plain("restore" + i, "Restore")}</div>`).join("") || "<p>No saved versions yet.</p>"}`;
    perform = () => {
      const name = form.elements.copy.value.trim();
      if (!name) throw Error("Enter a plan name.");
      const next = { ...opts, copyName: name };
      saveRevision(ctx, next);
      commit(next);
    };
    op("copy").onclick = () => {
      try {
        saveRevision(ctx, opts);
        const next = {
          ...opts,
          copyName:
            (form.elements.copy.value.trim() || opts.copyName).slice(0, 60) +
            " (copy)",
        };
        saveRevision(ctx, next, "Duplicate");
        commit(next);
      } catch (e) {
        error(e);
      }
    };
    rows.forEach(
      (r, i) =>
        (op("restore" + i).onclick = () => {
          try {
            saveRevision(ctx, opts, "Before restore");
            const next = { ...r.opts };
            saveRevision(ctx, next, "Restored draft");
            commit(next);
          } catch (e) {
            error(e);
          }
        }),
    );
  } else {
    body.innerHTML = `<h3>${h(routineFor(ctx, opts)[0])}</h3>
   <div class="lpSources">${ctx.sources.map((s, i) => `<a target="_blank" rel="noopener noreferrer" href="${h(s)}">${h(new URL(s).hostname)} · Source ${i + 1} ↗</a>`).join("")}
   ${ctx.evidence.map((v) => `<div>${h(v)}</div>`).join("")}
   ${!ctx.sources.length && !ctx.evidence.length ? "<p>No source linked. Check your assigned syllabus before approving.</p>" : ""}</div>
   <small>Approval applies to your current copy on this device. Shared publication stays in Administration.</small>
   ${
     ctx.canApprove
       ? `<label>Reviewer<input name="reviewer" required maxlength="80" autocomplete="name"></label>
   ${["I checked the syllabus, level and learning outcomes.", "I checked the examples, assessments and solutions.", "I checked the timing and classroom suitability."].map((v) => `<label class="lpCheck"><input type="checkbox" required>${v}</label>`).join("")}`
       : "<p>Read-only access</p>"
   }`;
    if (ctx.canApprove) buttons.innerHTML = submit("Approve this version");
    perform = () => {
      saveRevision(ctx, opts, "Approved", form.elements.reviewer.value.trim());
      commit(opts);
    };
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      perform();
    } catch (e) {
      error(e);
    }
  };
  pane.showModal();
}
