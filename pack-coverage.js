import { scopeFor, types } from "./materials.js";
import { resources, extended, resourceIds } from "./pack-model.js";
import { loadClass10 } from "./class10-library.js";

const name = (i) => types[i]?.[0] || extended[i - 15][0];
export async function coverageDashboard({
  c,
  path,
  entries,
  cloud,
  h,
  render,
}) {
  const dlg = document.createElement("dialog");
  dlg.className = "tpDialog packCoverage";
  dlg.innerHTML = `<div class="row"><h2>Academic content coverage</h2><button data-close>Close</button></div>
 <p>${h([...path.map((p) => p.value), c.subject].join(" · "))}</p>
 <div role="status"></div><div class="packMetrics"></div>
 <button data-prepare hidden>Prepare missing pack drafts</button>
 <div class="row"><input aria-label="Find chapter or topic" placeholder="Find chapter or topic"><select aria-label="Filter resource status"><option>All</option><option>Published</option><option>Awaiting review</option><option>Needs correction</option><option>Missing</option><option>NCERT-based</option><option>Syllabus practice</option><option>Template</option></select></div>
 <div class="coverageRows"></div>`;
  document.body.append(dlg);
  dlg.showModal();
  const $ = (s) => dlg.querySelector(s);
  let changed = false;
  $("[data-close]").onclick = () => dlg.close();
  dlg.onclose = () => {
    dlg.remove();
    if (changed) render();
  };
  if(import.meta.env.LOCAL_STUDIO){
    const link=document.createElement("a");
    link.href="/mysql-library/?q="+encodeURIComponent(c.subject);
    link.textContent="Review local MySQL drafts for "+c.subject;
    link.target="_blank";
    $("[data-prepare]").before(link);
  }
  const publisher = cloud.publisher && !import.meta.env.LOCAL_STUDIO;
  const catalogue = await loadClass10(c);
  const list = entries.length
    ? entries
    : [{ ch: { name: c.subject }, items: [] }];
  const rows = list.flatMap(({ ch, items }) =>
    [null, ...items].map((target) => ({
      ch,
      items,
      target,
      label: [ch.name, target?.title].filter(Boolean).join(" / "),
      scope: scopeFor(c, path, ch, target),
      ready: !!catalogue.get(ch, target),
      live: {},
      draft: {},
      issues: {},
    })),
  );
  const library = cloud.user && !import.meta.env.LOCAL_STUDIO ? await import("./publication.js") : null;
  const status = $("[role=status]");
  const source = (row, i) =>
    import.meta.env.LOCAL_STUDIO ? (row.live[i] ? "Published" : "Missing") :
    row.ready && i < 15 ? catalogue.label(row.ch).split(" · ")[0] : "Template";
  const stage = (row, i) =>
    row.issues[i]
      ? "Needs correction"
      : row.draft[i]
        ? "Awaiting review"
        : row.live[i]
          ? "Published"
          : publisher
            ? "Missing"
            : source(row, i);
  const paint = () => {
    const count = (fn) =>
      rows.reduce((n, r) => n + resourceIds.filter((i) => fn(r, i)).length, 0);
    const metrics = {
      Chapters: entries.length,
      Topics: rows.filter((r) => r.target).length,
      "Pack resources": rows.length * resourceIds.length,
      "Syllabus practice": count(
        (r, i) => source(r, i) === "Syllabus practice",
      ),
      "NCERT-based": count((r, i) => source(r, i) === "NCERT-based"),
    };
    if (library || import.meta.env.LOCAL_STUDIO) metrics["Approved & published"] = count((r, i) => r.live[i]);
    if (publisher)
      Object.assign(metrics, {
        "Generated or authored": count((r, i) => r.draft[i] || r.live[i]),
        "Awaiting review": count((r, i) => r.draft[i] && !r.issues[i]),
        Missing: count((r, i) => !r.live[i] && !r.draft[i]),
        "Needs correction": count((r, i) => r.issues[i]),
      });
    $(".packMetrics").innerHTML = Object.entries(metrics)
      .map(([k, v]) => `<span><b>${v}</b>${k}</span>`)
      .join("");
    const term = $("input").value.toLowerCase(),
      filter = $("select").value;
    $(".coverageRows").innerHTML =
      rows
        .map((r, j) => {
          if (!r.label.toLowerCase().includes(term)) return "";
          const ids = resourceIds.filter(
            (i) =>
              (!import.meta.env.LOCAL_STUDIO || r.live[i]) && (
              filter === "All" ||
              filter === stage(r, i) ||
              filter === source(r, i)),
          );
          if (!ids.length) return "";
          return `<details><summary>${h(r.label)} · ${ids.length} resources</summary>${ids.map((i) => `<div class="row packLog"><span>${name(i)} · ${stage(r, i)}${r.live[i] ? " · v" + r.live[i].version : ""}</span><button data-row="${j}" data-kind="${i}">${publisher ? "Review" : "Preview"}</button></div>`).join("")}</details>`;
        })
        .join("") || "<p>No matches.</p>";
  };
  $(".coverageRows").onclick = (e) => {
    const el = e.target.closest("[data-kind]");
    if (!el) return;
    const r = rows[+el.dataset.row],
      i = +el.dataset.kind;
    const material = resources(c, r.ch, r.items, r.target, {}, catalogue).pack[
      i
    ];
    const editor = document.createElement("dialog");
    editor.className = "tpDialog";
    editor.innerHTML = `<div class="row"><h2>${name(i)}</h2><button data-cancel>Close</button></div><p>${h(r.label)} · ${stage(r, i)}</p>
 <textarea class="packEdit" aria-label="Review resource" ${publisher ? "" : "readonly"}></textarea>
 ${
   publisher
     ? `<label>Correction note<input maxlength="1000" value="${h(r.issues[i] || "")}"></label>
 <label><input type="checkbox"> I verified the syllabus, accuracy, age suitability and answer key.</label>
 <div class="row"><button data-action-kind="flag">Flag correction</button><button data-action-kind="draft">Save draft</button><button class="primary" data-action-kind="publish">Approve & publish</button></div>`
     : ""
 }<p role="status"></p>`;
    document.body.append(editor);
    editor.querySelector("textarea").value =
      r.draft[i]?.body || r.live[i]?.body || material;
    editor.oninput = (ev) => {
      if (ev.target.tagName === "TEXTAREA" && publisher)
        editor.querySelector("[type=checkbox]").checked = false;
    };
    editor.onclose = () => editor.remove();
    editor.showModal();
    editor.querySelector("[data-cancel]").onclick = () => editor.close();
    editor.onclick = async (event) => {
      const a = event.target.dataset.actionKind;
      if (!a || !publisher) return;
      const text = editor.querySelector("textarea").value.trim();
      const msg = editor.querySelector("[role=status]");
      event.target.disabled = true;
      try {
        if (!text || text.length > 30000)
          throw Error("Enter 1–30,000 characters.");
        if (a === "flag") {
          const reason = editor.querySelector("input").value.trim();
          if (!reason) throw Error("Describe the correction first.");
          await library.flagCorrection(r.scope, i, reason);
          r.issues[i] = reason;
        } else if (a === "draft") {
          await library.saveDraft(r.scope, i, text);
          r.draft[i] = { body: text };
        } else {
          if (!editor.querySelector("[type=checkbox]").checked)
            throw Error("Complete verification before publishing.");
          const v = r.live[i]?.version || 0;
          await library.publish(r.scope, i, text, v);
          r.live[i] = { version: v + 1, body: text };
          delete r.draft[i];
          delete r.issues[i];
        }
        changed = true;
        editor.close();
        paint();
      } catch (err) {
        msg.textContent = err.message;
      } finally {
        event.target.disabled = false;
      }
    };
  };
  try {
    if(import.meta.env.LOCAL_STUDIO){
      const {localApproved}=await import("./local-library/client.js");
      const live=await localApproved(rows.map(r=>r.scope));
      rows.forEach((r,i)=>r.live=live[i]);
    }
    if (library)
      for (let j = 0; j < rows.length; j += 4) {
        if (!dlg.open) return;
        status.textContent =
          "Checking " + (j + 1) + " of " + rows.length + " selections…";
        await Promise.all(
          rows.slice(j, j + 4).map(async (r) => {
            const [live, draft, issues] = await Promise.all([
              library.published(r.scope),
              publisher ? library.published(r.scope, true) : {},
              publisher ? library.corrections(r.scope) : {},
            ]);
            Object.assign(r, { live, draft, issues });
          }),
        );
      }
    status.textContent = import.meta.env.LOCAL_STUDIO ? "Local MySQL approvals appear here. Open the review queue for pending content." : publisher
      ? "Missing means no central draft or release. A template may still be available. Publishing a revision clears its correction flag."
      : library
        ? "Published resources and local templates. Editorial counts require a publisher account."
        : "Local coverage only. Sign in as a publisher to see the editorial queue.";
    $("input").oninput = paint;
    $("select").onchange = paint;
    paint();
    if (publisher) {
      const prepare = $("[data-prepare]");
      prepare.hidden = false;
      prepare.onclick = async () => {
        const matching = rows.filter((row) =>
          row.label.toLowerCase().includes($("input").value.toLowerCase()),
        );
        const total = matching.reduce(
          (n, r) =>
            n + resourceIds.filter((i) => !r.live[i] && !r.draft[i]).length,
          0,
        );
        if (!total) {
          status.textContent = "No missing drafts for this selection.";
          return;
        }
        if (
          !confirm(
            "Prepare " +
              total +
              " missing drafts from the built-in materials for these chapters and topics? Drafts require review before publication. Close the dashboard to stop.",
          )
        )
          return;
        prepare.disabled = true;
        let n = 0;
        try {
          for (const row of matching) {
            const { pack } = resources(
              c,
              row.ch,
              row.items,
              row.target,
              {},
              catalogue,
            );
            for (const i of resourceIds) {
              if (!dlg.open) return;
              if (row.live[i] || row.draft[i]) continue;
              status.textContent =
                "Preparing " +
                name(i) +
                " · " +
                row.label +
                " (" +
                (n + 1) +
                " of " +
                total +
                ")";
              const body = await library.draftOnce(
                row.scope,
                i,
                async () => pack[i],
              );
              if (body) {
                row.draft[i] = { body };
                n++;
                changed = true;
              }
            }
          }
          status.textContent = n + " pack drafts prepared for review.";
        } catch (err) {
          status.textContent = err.message;
        } finally {
          paint();
          prepare.disabled = false;
        }
      };
    }
  } catch (err) {
    status.textContent = "Coverage unavailable. " + err.message;
  }
}
