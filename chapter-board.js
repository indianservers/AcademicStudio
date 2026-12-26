import taskURL from "./functions/chapter-tasks.json?url";
import { edits, chapterProgress } from "./publication.js";
import { community, callEditor } from "./community.js";

const formats = {
  7: ["Worked example", ["Problem", "Solution steps", "Answer and check"]],
  0: [
    "Teaching plan",
    [
      "Learning goal",
      "Timed lesson sequence",
      "Independent task and assessment",
    ],
  ],
  21: [
    "Teaching guide",
    [
      "Concept explanation",
      "Demonstration and prompts",
      "Misconception and correction",
      "Expected responses",
    ],
  ],
};

let library;
export async function tasks() {
  if (library) return library;
  const response = await fetch(taskURL);
  if (!response.ok) throw Error("Chapter list unavailable.");
  const groups = await response.json();
  library = groups.flatMap(([prefix, chapters]) =>
    chapters.map(([title, topics, gap, id]) => {
      const scope = JSON.stringify([...prefix, title, null]);
      const path = prefix.slice(0, -2).join(" / ");
      const name = prefix.at(-2) + " · " + title;
      return {
        scope,
        title,
        name,
        subject: prefix.at(-2),
        topics,
        gap,
        id,
        segment: prefix[0],
        path,
        search: [...prefix, title, topics].join(" ").toLowerCase(),
      };
    }),
  );
  return library;
}

export async function chapterBoard({ uid, scope, h, render }) {
  const dialog = document.createElement("dialog");
  dialog.className = "teachPreview contributions chapterBoard";
  dialog.setAttribute("aria-label", "Contribute by chapter");
  dialog.innerHTML = `<div class="row"><strong>Contribute by chapter</strong><button data-close>Close</button></div>
 <p role="status">Loading chapters and your submissions…</p>
 <div data-board hidden>
 <div class="taskFilters">
 <input type="search" aria-label="Search chapters" placeholder="Subject, class, board or topic">
 <select aria-label="Programme"><option value="">All programmes</option></select>
 <select aria-label="Contribution type">${[7, 0, 21].map((k) => '<option value="' + k + '">' + formats[k][0] + "</option>").join("")}</select>
 </div>
 <div class="row"><label><input type="checkbox" checked> <span data-label></span></label><button data-current>Current chapter</button></div>
 <output></output><div data-results></div>
 <div class="row"><button data-prev>Previous</button><button data-next>Next</button></div></div>
 <div data-work hidden></div>`;
  document.body.append(dialog);
  const $ = (s) => dialog.querySelector(s);
  const status = $("[role=status]"),
    board = $("[data-board]"),
    work = $("[data-work]");
  $("[data-close]").onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
  let list,
    progress,
    mine,
    reserved = new Set(),
    claimed = new Set();
  try {
    const account = await callEditor("account");
    if (account.profile && !account.profile.suspended) {
      const info = await callEditor("availability");
      reserved = new Set(info.busy);
      claimed = new Set(info.claimed);
    }
    [list, progress, mine] = await Promise.all([
      tasks(),
      chapterProgress(),
      edits(uid),
    ]);
  } catch (e) {
    status.textContent = "Unable to load the contribution board. " + e.message;
    return;
  }
  if (!dialog.open) return;
  const current = list.find((t) => t.scope === scope);
  const segment = $("[aria-label=Programme]"),
    kind = $('[aria-label="Contribution type"]'),
    search = $("input[type=search]"),
    gaps = $("input[type=checkbox]");
  for (const value of new Set(list.map((t) => t.segment)))
    segment.add(new Option(value, value));
  const pending = new Set(
    mine.filter((r) => r.status === "pending").map((r) => r.index + r.scope),
  );
  const draftKey = (t, k) =>
    "academic-contribution:" + uid + ":" + t.id + ":" + k;
  const drafts = new Set();
  try {
    const prefix = "academic-contribution:" + uid + ":";
    for (const key of Object.keys(localStorage))
      if (key.startsWith(prefix)) drafts.add(key);
  } catch {}
  const size = 15;
  let page = 0,
    filtered = [];
  function show() {
    board.hidden = false;
    work.hidden = true;
    status.textContent = "";
    const k = Number(kind.value),
      start = page * size;
    $("output").textContent =
      filtered.length.toLocaleString() +
      " chapters" +
      (filtered.length
        ? " · " + (start + 1) + "–" + Math.min(start + size, filtered.length)
        : " · Try another filter");
    const results = $("[data-results]");
    results.replaceChildren();
    for (const t of filtered.slice(start, start + size)) {
      const b = document.createElement("button");
      const label = pending.has(k + t.scope)
        ? "Your submission is pending"
        : reserved.has(t.id + "-" + k)
          ? "Awaiting peer review"
          : claimed.has(t.id + "-" + k)
            ? "Reserved by another editor"
            : drafts.has(draftKey(t, k))
              ? "Draft on this device"
              : progress[k].has(t.id)
                ? "Community update published"
                : k === 7 && t.gap
                  ? "Example requested"
                  : k === 7
                    ? "Improve example"
                    : "Rewrite requested";
      b.innerHTML = `<b>${h(t.name)}</b><small>${h(t.path)}</small><span>${label}</span>`;
      b.onclick = () => write(t, k);
      results.append(b);
    }
    $("[data-prev]").disabled = page === 0;
    $("[data-next]").disabled = start + size >= filtered.length;
    dialog.scrollTop = 0;
  }
  function filter() {
    const k = Number(kind.value);
    const words = search.value.trim().toLowerCase().split(/\s+/);
    $("[data-label]").textContent =
      k === 7 ? "Open example requests" : "Awaiting community rewrite";
    filtered = list.filter(
      (t) =>
        (!segment.value || t.segment === segment.value) &&
        (!gaps.checked ||
          ((k !== 7 || t.gap) &&
            !progress[k].has(t.id) &&
            !reserved.has(t.id + "-" + k) &&
            !claimed.has(t.id + "-" + k) &&
            !pending.has(k + t.scope))) &&
        words.every((w) =>
          /^\d+$/.test(w)
            ? t.path.split(/\s+/).includes(w)
            : t.search.includes(w),
        ),
    );
    filtered.sort(
      (a, b) =>
        Number(drafts.has(draftKey(b, k))) - Number(drafts.has(draftKey(a, k))),
    );
    page = 0;
    show();
  }
  $("[data-current]").hidden = !current;
  $("[data-current]").onclick = () => write(current, Number(kind.value));
  $("[data-prev]").onclick = () => {
    page--;
    show();
  };
  $("[data-next]").onclick = () => {
    page++;
    show();
  };
  for (const input of [search, kind, segment, gaps]) input.oninput = filter;
  filter();

  async function write(t, k) {
    return community({
      uid,
      scope: t.scope,
      h,
      render,
      start: "edit",
      index: k,
      after: async () => {
        if (dialog.open) {
          const [updated, account] = await Promise.all([
            edits(uid),
            callEditor("account"),
          ]);
          pending.clear();
          updated
            .filter((r) => r.status === "pending")
            .forEach((r) => pending.add(r.index + r.scope));
          if (account.profile && !account.profile.suspended) {
            const r = await callEditor("availability");
            reserved = new Set(r.busy);
            claimed = new Set(r.claimed);
          }
          progress = await chapterProgress();
          if (localStorage.getItem(draftKey(t, k))) drafts.add(draftKey(t, k));
          else drafts.delete(draftKey(t, k));
          filter();
        }
      },
    });
  }
}
