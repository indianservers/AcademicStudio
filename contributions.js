import {types} from "./materials.js";
import {submitEdit, edits, currentResource, decideEdit} from "./publication.js";

const kinds = types.map(([name], i) => [i, i === 0 ? "Lesson plan" : name]);
kinds.splice(3, 0, [22, "Infographics"]);

function location(scope) {
  try {
    const path = JSON.parse(scope);
    if (Array.isArray(path)) return path.filter(Boolean).join(" / ");
  } catch {}
  return scope;
}

export function contributions({mode, uid, scope, records, body, h, render}) {
  const dialog = document.createElement("dialog");
  dialog.className = "teachPreview contributions";
  const review = mode === "queue";
  const writing = mode === "write";
  const title = writing ? "Suggest an edit" : review ? "Review submissions" : "My submissions";
  dialog.setAttribute("aria-label", title);
  dialog.innerHTML = `<div class="row"><strong>${title}</strong><button data-close>Close</button></div>
    <section></section><p role="status"></p>`;
  document.body.append(dialog);
  const section = dialog.querySelector("section");
  const msg = dialog.querySelector("p");
  let refresh = false;
  dialog.querySelector("[data-close]").onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.remove();
    if (refresh) render();
  };
  dialog.showModal();
  async function run(button, fn) {
    if (button) button.disabled = true;
    msg.textContent = "Working…";
    try {
      msg.textContent = (await fn()) || "";
    } catch (err) {
      msg.textContent = err.message + " Reopen to refresh the latest version.";
    } finally {
      if (button) button.disabled = false;
    }
  }
  if (writing) {
    section.innerHTML = `<small>${h(location(scope))}</small>
      <label>Resource<select>${kinds.map(([i,name])=>`<option value="${i}">${name}</option>`).join("")}</select></label>
      <p></p><textarea aria-label="Proposed text" maxlength="30000"></textarea>
      <small>Only an admin can publish your changes. Track feedback in My submissions.</small>
      <button class="primary">Submit for review</button>`;
    const select = section.querySelector("select");
    const area = section.querySelector("textarea");
    const submit = section.querySelector("button");
    const copies = new Map();
    let index;
    select.onchange = () => {
      if (index != null) copies.set(index, area.value);
      index = Number(select.value);
      area.value = copies.get(index) ?? body(index) ?? "";
      section.querySelector("p").textContent = index === 22
        ? "One tile per line. Separate the heading and explanation with |"
        : "Edit the resource text below.";
    };
    select.onchange();
    submit.onclick = () => run(submit, async () => {
      const value = area.value.trim();
      if (!value || value === body(index)?.trim()) return "Make a change before submitting.";
      if (index === 22 && value.split(/\n/).some(line => !/^[^|]*\S\s*\|\s*\S/.test(line)))
        return "Use Heading | Explanation on every line.";
      select.disabled = area.disabled = true;
      try {
        await submitEdit(uid, scope, index, value, records[index]?.version || 0);
        section.innerHTML = "<h3>Submitted for review</h3>Shared materials stay unchanged until approval.";
      } finally {
        select.disabled = area.disabled = false;
      }
    });
    return;
  }
  run(null, async () => {
    const rows = await edits(review ? null : uid);
    if (!rows.length) return review ? "No submissions awaiting review." : "You haven’t submitted any edits yet.";
    for (const row of rows) {
      const item = document.createElement("details");
      const name = kinds.find(([i])=>i===row.index)[1];
      item.innerHTML = `<summary>${name} · ${row.status}<small>${h(location(row.scope))}</small></summary>
        <small>${h(row.at.toDate().toLocaleString())} · Author ${h(row.uid)} · Base v${row.base}</small>
        <div></div><b>Proposed text</b><pre>${h(row.body)}</pre>
        <p>${h(row.feedback)}</p>`;
      section.append(item);
      if (!review) continue;
      if (row.uid === uid) {
        item.querySelector("p").textContent = "Another admin must review your submission.";
        continue;
      }
      item.ontoggle = async () => {
        if (!item.open) return;
        const comparison = item.querySelector("div");
        comparison.textContent = "Loading current version…";
        try {
          const live = await currentResource(row.scope, row.index);
          const stale = (live?.version || 0) !== row.base;
          comparison.innerHTML = live ? `<b>Published · v${live.version}</b><pre>${h(live.body)}</pre>` : "<small>No published revision yet.</small>";
          item.ontoggle = null;
          const actions = document.createElement("div");
          actions.innerHTML = `<input aria-label="Feedback" maxlength="1000" placeholder="Feedback for author">
            <div class="row"><button>Reject</button>${stale ? "Outdated version. Ask for a new submission." : '<button class="primary" data-approve>Approve & publish</button>'}</div>`;
          item.append(actions);
          actions.onclick = async e => {
            if (!e.target.matches("button")) return;
            const approve = e.target.hasAttribute("data-approve");
            actions.inert = true;
            const feedback = actions.querySelector("input").value.trim();
            try {
              await decideEdit(row.id, approve, feedback);
              refresh ||= approve;
              item.textContent = approve ? "Approved and published" : "Rejected";
              item.open = true;
            } catch (err) {
              item.querySelector("p").textContent = err.message + " Reopen the queue to refresh.";
              actions.inert = false;
            }
          };
        } catch (err) { comparison.textContent = err.message; }
      };
    }
  });
}
