import "./style.css";
import { frame, btn, field, modal, options } from "./ui.js";
import { drawing, esc } from "./canvas.js";
import {
  make,
  blank,
  index,
  arrange,
  history,
  fromBrain,
  palette,
  uid,
  descendants,
  subset,
  paste,
  remove,
  intelligence,
  root,
} from "./graph.js";
import {
  types,
  layouts,
  relations,
  graphSchema,
} from "../functions/map-schema.js";
import { repository } from "./repository.js";
import { buildGraph, candidates } from "../brain/graph.js";
import { keywordIndex } from "../brain/search.js";
import { batch } from "../bank/generation.js";
import { create } from "../bank/service.js";
import { duplicates } from "../bank/verify.js";
import { topics, blooms, formats, levels } from "../bank/model.js";
import { documents, generate, illustrate, templates } from "./sources.js";
import { exportMap } from "./exports.js";

export async function openMind({ db, c, cloud, save, ensureCourse, selection, initialGraph }) {
  for (const course of db.courses) course.graphKey ??= course.bankId;
  let prepared = false;
  async function write(...args) {
    if (!prepared) {
      await ensureCourse();
      prepared = true;
    }
    return repo.save(...args);
  }
  const ci = db.courses.indexOf(c),
    brain = buildGraph(db, cloud),
    concepts = brain.byCourse[ci],
    repo = await repository(cloud, c);
  const role = await repo.role();
  const host = document.createElement("div");
  host.className = "mm" + (innerWidth < 1000 ? " shut" : "");
  document.body.append(host);
  frame(host, c, layouts);
  const q = (s) => host.querySelector(s),
    panel = q(".mm-panel"),
    status = q("output"),
    title = q(".mm-title input"),
    input = q(".mm-input"),
    layout = q(".mm-layout");
  const sources = [
    { name: c.subject + " · Full syllabus" },
    ...c.chapters.map((ch) => ({ name: ch.name, ch })),
    ...concepts.map((n) => ({ name: n.chapter + " / " + n.title, n })),
  ];
  input.innerHTML = options(sources.map((s) => s.name));
  if (selection) {
    const topic = selection.whole ? -1 : sources.findIndex(s => s.n?.xi === selection.chapter && s.n.ti === selection.topic);
    input.selectedIndex = topic >= 0 ? topic : c.chapters[selection.chapter] ? selection.chapter + 1 : 0;
  }
  const initial = sources[input.selectedIndex];
  const state = {
    g: initialGraph ?? fromBrain(brain, ci, c, initial.ch, initial.n),
    tool: "select",
    selected: new Set(),
    readonly: role === "Viewer",
  };
  const active = document.createElement("small");
  status.before(active);
  let id = uid(),
    version = 0,
    stack = history(),
    dirty = false,
    seq = 0,
    timer,
    writing,
    unsubscribe,
    clipboard,
    toastTimer,
    rows = [],
    currentStatus = "draft",
    checkpoint = "",
    conflict = false;
  const abort = new AbortController(),
    listen = (name, fn) =>
      window.addEventListener(name, fn, { signal: abort.signal });
  const focus = () =>
    state.g.nodes.find((n) => state.selected.has(n.id)) || root(state.g);
  const message = (t) => {
    const m = q(".mm-message");
    m.textContent = t;
    m.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (m.hidden = true), 5200);
  };
  const fail = (e) => message(e?.message || String(e));
  const guard =
    (fn) =>
    (...args) =>
      Promise.resolve()
        .then(() => fn(...args))
        .catch(fail);
  const engine = drawing(host, state, {
    record: () => stack.record(state.g),
    changed,
    inspect,
    action: guard(action),
    connect: guard(connect),
    edge: guard(edge),
    fold: guard(fold),
    image: (img) =>
      repo
        .asset(img.dataset.asset)
        .then((url) => (img.src = url))
        .catch(() => (img.alt = "Image unavailable")),
  });
  function changed() {
    if (state.readonly) return;
    dirty = true;
    seq++;
    status.textContent = "Unsaved changes";
    clearTimeout(timer);
    timer = setTimeout(guard(persist), 950);
  }
  function edit(fn, reason = "", refit = false) {
    if (state.readonly || state.present) throw Error("Read-only view.");
    const next = structuredClone(state.g);
    fn(next);
    if (!next.nodes.length) throw Error("Map requires a central concept.");
    graphSchema.parse(next);
    stack.record(state.g);
    state.g = next;
    if (currentStatus === "approved") currentStatus = "draft";
    if (reason) checkpoint = reason;
    changed();
    render(refit);
  }
  function render(fit = false) {
    title.value = root(state.g).title;
    title.readOnly = state.readonly;
    layout.value = state.g.layout;
    if (fit) engine.fit();
    else engine.render();
    inspect();
  }
  function watch() {
    unsubscribe?.();
    const target = id;
    const presence = repo.presence(
      id,
      (count) => (active.textContent = count ? count + " others viewing" : ""),
    );
    const stop = repo.watch(
      id,
      (row) => {
        if (target !== id || writing) return;
        if (row.deleted || row.version > version) {
          if (dirty || row.deleted || state.present) {
            conflict = true;
            status.textContent = "Conflict · save a copy";
            return;
          }
          guard(async () => {
            const result = await repo.read(id);
            if (!dirty && target === id && result.version > version)
              load(result);
          })();
        }
      },
      fail,
    );
    unsubscribe = () => {
      stop();
      presence();
    };
  }
  async function persist() {
    clearTimeout(timer);
    while (writing) await writing;
    if (!dirty || state.readonly) return;
    if (conflict)
      throw Error(
        "Another version exists. Save a copy or reopen from the library.",
      );
    const saved = seq,
      body = { ...state.g, view: engine.view() };
    status.textContent = "Saving…";
    writing = write(id, version, body, checkpoint, currentStatus)
      .then((row) => {
        version = row.version;
        if (seq === saved) checkpoint = "";
        dirty = seq !== saved;
        status.textContent = dirty
          ? "Unsaved changes"
          : (repo.local ? "Saved locally" : "Saved to cloud") +
            " · v" +
            version;
        rows = [row, ...rows.filter((r) => r.id !== id)];
        if (!unsubscribe) watch();
      })
      .catch((e) => {
        conflict =
          e.code === "functions/aborted" ||
          e.message?.startsWith("Map changed");
        status.textContent = conflict
          ? "Conflict · save a copy"
          : navigator.onLine
            ? "Save failed · retry"
            : "Offline · pending";
        throw e;
      })
      .finally(() => (writing = null));
    await writing;
  }
  async function flush() {
    if (state.readonly) return;
    while (writing || dirty) await persist();
  }
  function load(row) {
    if (row.id)
      localStorage.setItem("opened:" + repo.actor + row.id, String(Date.now()));
    unsubscribe?.();
    unsubscribe = null;
    clearTimeout(timer);
    dirty = false;
    conflict = false;
    stack = history();
    id = row.id || uid();
    version = row.version || 0;
    currentStatus = row.status || "draft";
    checkpoint = "";
    state.g = graphSchema.parse(row.graph);
    state.selected = new Set([state.g.nodes[0].id]);
    state.readonly =
      role === "Viewer" || (currentStatus === "approved" && role === "Editor");
    status.textContent = version ? "Saved · v" + version : "New map";
    if (version) watch();
    if (state.g.view) engine.render(state.g.view);
    else engine.fit();
    render();
  }
  async function start(graph, saveNow = false) {
    await flush();
    load({ graph });
    if (saveNow) {
      changed();
      await flush();
    }
  }
  function update(patch) {
    const target = focus().id;
    edit((g) => {
      const n = g.nodes.find((n) => n.id === target);
      Object.assign(n, patch);
      if (["title", "description", "concept", "asset"].some((k) => k in patch))
        n.verified = false;
    });
  }
  function fold(target) {
    if (state.readonly || state.present) {
      const n = index(state.g).by.get(target);
      n.collapsed = !n.collapsed;
      engine.render();
      return;
    }
    edit((g) => {
      const n = index(g).by.get(target);
      n.collapsed = !n.collapsed;
    });
  }
  function thumb(r) {
    const p = r.preview || [],
      mx = Math.max(1, ...p.map((a) => Math.abs(a.x))),
      my = Math.max(1, ...p.map((a) => Math.abs(a.y)));
    return `<svg width="54" height="40" viewBox="-28 -21 56 42">${p.map(({ x, y, color }) => `<path d="M0 0L${(x / mx) * 22} ${(y / my) * 16}" stroke="${esc(color)}"/><circle cx="${(x / mx) * 22}" cy="${(y / my) * 16}" r="3" fill="${esc(color)}"/>`).join("")}</svg>`;
  }
  function entries(list) {
    return (
      list
        .map(
          (r) =>
            `<button class="mm-entry" data-open="${esc(r.id)}">${thumb(r)}<span>${esc(r.title)}<small>${r.count} nodes · v${r.version} · ${esc(r.status)}</small></span></button>`,
        )
        .join("") || "<small>No matching maps</small>"
    );
  }
  function inspect() {
    panel.oninput = null;
    const n = focus(),
      g = state.g,
      info = intelligence(g, concepts);
    const actions = (...pairs) =>
      '<div class="mm-row">' +
      pairs.map(([k, t]) => btn(k, t)).join("") +
      "</div>";
    const missing = info.missing.map((n) => n.title);
    const linked = new Set(g.nodes.map((n) => n.concept));
    const gaps = brain.edges
      .filter(
        (e) => e.type === "REQUIRES" && linked.has(e.from) && !linked.has(e.to),
      )
      .map((e) => brain.byId.get(e.to)?.title);
    const links = g.edges.filter((e) => [e.from, e.to].includes(n.id));
    const people = g.comments?.filter((x) => x.node === n.id) || [];
    const style =
      field("type", "Node type", n.type, types) +
      field("subtitle", "Subtitle", n.subtitle) +
      field(
        "description",
        "Description, LaTeX or answer",
        n.description,
        "area",
      ) +
      field("tags", "Tags", n.tags) +
      field("icon", "Icon", n.icon) +
      field("shape", "Shape", n.shape, ["Auto", "Card", "Circle", "Pill"]) +
      field("border", "Border", n.border, [
        "solid",
        "dashed",
        "dotted",
        "none",
      ]) +
      field("size", "Title size", n.size || 19, "number") +
      field("width", "Width", n.width || 244, "number") +
      field("height", "Height", n.height || 128, "number") +
      field("background", "Background", n.background || "#ffffff", "color") +
      field("source", "Reference", n.source) +
      field("outcome", "Learning outcome", n.outcome) +
      field("alt", "Image description", n.alt);
    const open = new Set(
      [...panel.querySelectorAll("details[open]")].map(
        (d) => d.querySelector("summary").textContent,
      ),
    );
    const scroll = panel.scrollTop;
    q("[data-do=inspect]").classList.add("active");
    q("[data-do=library]").classList.remove("active");
    panel.innerHTML = `<h3>Selected node</h3><small>${esc(n.origin)} · ${n.verified ? "Verified" : "Needs review"}${n.imageReview ? " · Review image" : ""}</small>
 ${field("title", "Node name", n.title)}
 <div class="mm-row">${palette.map((color) => `<button aria-label="Accent ${color}" data-color="${color}" style="background:${color}">${color === (n.color || palette[0]) ? "✓" : ""}</button>`).join("")}</div>
 ${actions(["add", "＋ Add child"], ["delete", "Delete"], ["nodeAI", "AI actions"])}
 <details><summary>Content & appearance</summary>${style}${actions(["image", "Upload image"], ["illustrate", "AI illustration"], ["clearImage", "Remove image"], ["plot", "Toggle math plot"], ["verify", "Verify node"], ["lock", n.locked ? "Unlock" : "Lock"])}</details>
 <details><summary>Connections & editing</summary>${actions(["connect", "Connect"], ["parent", "Reparent"], ["copy", "Copy"], ["paste", "Paste"], ["duplicate", "Duplicate"], ["front", "Front"], ["back", "Back"], ["collapse", "Fold / unfold"], ["branch", state.branch ? "Drag node" : "Drag branch"], ["snap", state.snap ? "Disable snap" : "Snap to grid"])}
 ${links.map((e) => `<button data-rel="${e.id}">${esc(e.label || e.relation)} ↗</button>`).join("")}</details>
 <details><summary>Academic Brain & questions</summary><p>${esc(n.source)}</p>${actions(["brain", "Link concept"], ["related", "Suggestions"], ["question", "Question Bank"], ["batch", "Generate drafts"], ["translate", "Translations"])}</details>
 <details><summary>Map intelligence · ${info.coverage ?? "—"}% covered</summary>
 <p>${g.nodes.length} concepts · ${g.nodes.length - 1 + g.edges.length} relationships · Depth ${info.depth}</p>
 <p>${info.unverified} unverified · ${info.unlinked} without references · ${info.outcomes} outcomes</p>
 <p>Missing (${missing.length}) · ${esc(missing.join(", ") || "None")}</p><p>Missing prerequisites · ${esc(gaps.join(", ") || "None")}</p><p>Repeated labels · ${esc(info.duplicates.join(", ") || "None")}</p>
 ${actions(["related", "Check prerequisites"])}</details>
 <details><summary>Discussion (${people.length})</summary>${people.map((p) => `<p>${p.reply ? "↳ " : ""}${esc(p.body)}<small>${esc(p.author)} ${p.resolved ? "✓" : ""}</small><button data-reply="${p.id}">Reply</button><button data-resolve="${p.id}">Resolve</button></p>`).join("")}${btn("comment", "Comment")}</details>
 <details open><summary>Saved maps (${rows.length})</summary>${entries(rows.filter((r) => !r.archived).slice(0, 3))}</details>
 ${actions(["copyMap", "Save as copy"], ["import", "Import JSON"], ["contrast", "Contrast"])}`;
    for (const d of panel.querySelectorAll("details"))
      if (open.has(d.querySelector("summary").textContent)) d.open = true;
    panel.scrollTop = scroll;
    panel.onchange = guard((e) => {
      const el = e.target;
      if (!el.name) return;
      const value = el.type === "number" ? Number(el.value) : el.value.trim();
      update({ [el.name]: value });
    });
  }
  function showLibrary() {
    q("[data-do=library]").classList.add("active");
    q("[data-do=inspect]").classList.remove("active");
    const g = state.g,
      canAdmin = repo.local || cloud.role === "Owner";
    panel.innerHTML = `<h3>My mind maps</h3><small>${esc(c.grade + " · " + c.subject)}</small>
 ${field("filter", "Search maps") + field("group", "Show", "All", ["All", "Mine", "Favorites", "Templates", "Approved", "Archived", "Shared"]) + field("order", "Sort", "Modified", ["Modified", "Title", "Created", "Recently opened"])}
 <div class="mm-row">${btn("grid", "Grid / list") + btn("new", "New map") + btn("import", "Import")}</div>
 <div class="mm-list"></div><h3>Current map</h3>
 <div class="mm-row">${[["copyMap", "Duplicate"], ["favorite", "★ Favorite"], ["folder", g.folder || "Move to folder"], ["template", g.template ? "Unmark template" : "Make template"], ["archive", g.archived ? "Restore" : "Archive"], ["history", "Versions"], ["checkpoint", "Name version"], ["review", "Request review"], ["export", "Export"], ...(canAdmin ? [["approve", "Approve"], ["deleteMap", "Delete map"], ...(!repo.local ? [["grant", "Course access"]] : [])] : [])].map(([k, t]) => btn(k, t)).join("")}</div>`;
    const filter = () => {
      const query = q("[name=filter]").value.toLowerCase(),
        group = q("[name=group]").value,
        order = q("[name=order]").value;
      const list = rows.filter(
        (r) =>
          [r.title, r.search, r.folder]
            .join(" ")
            .toLowerCase()
            .includes(query) &&
          (group === "Archived" ? r.archived : !r.archived) &&
          ({
            Mine: r.by === repo.actor,
            Favorites: localStorage.getItem("fav:" + repo.actor + r.id),
            Templates: r.template,
            Approved: r.status === "approved",
            Shared: r.by !== repo.actor,
          }[group] ??
            group === "All"),
      );
      const opened = (r) =>
        Number(localStorage.getItem("opened:" + repo.actor + r.id));
      list.sort((a, b) =>
        order === "Title"
          ? a.title.localeCompare(b.title)
          : order === "Recently opened"
            ? opened(b) - opened(a)
            : order === "Created"
              ? b.created - a.created
              : b.updated - a.updated,
      );
      q(".mm-list").innerHTML = entries(list);
    };
    panel.oninput = filter;
    panel.onchange = filter;
    filter();
  }
  async function connect(to) {
    const n = focus();
    if (n.id === to) throw Error("Select a different destination.");
    const d = await modal(
      "Connect concepts",
      field("relation", "Relationship", "related", relations) +
        field("label", "Label"),
    );
    if (d) edit((g) => g.edges.push({ id: uid(), from: n.id, to, ...d }));
    tool("select");
  }
  async function edge(id) {
    const e = state.g.edges.find((e) => e.id === id);
    const d = await modal(
      "Edit relationship",
      field("relation", "Relationship", e.relation, relations) +
        field("label", "Label", e.label) +
        field("style", "Style", e.style, ["curved", "straight", "orthogonal"]) +
        field("color", "Color", e.color || "#335fe9", "color") +
        field("operation", "Action", "Update", [
          "Update",
          "Reverse",
          "Disconnect",
        ]),
    );
    if (!d) return;
    const { operation, ...props } = d;
    edit((g) => {
      const v = g.edges.find((e) => e.id === id);
      if (operation === "Disconnect")
        g.edges = g.edges.filter((e) => e.id !== id);
      else {
        Object.assign(v, props);
        if (operation === "Reverse") [v.from, v.to] = [v.to, v.from];
      }
    });
  }
  function tool(t) {
    state.tool = t;
    for (const el of host.querySelectorAll(".mm-tools button"))
      el.setAttribute("aria-pressed", el.dataset.do === t);
    if (t === "connect") message("Select the destination node.");
  }
  async function discussion(reply) {
    const body = prompt("Comment");
    if (body)
      edit((g) =>
        (g.comments ??= []).push({
          id: uid(),
          body,
          author: repo.actor,
          node: focus().id,
          resolved: false,
          ...(reply ? { reply } : {}),
        }),
      );
  }
  function center(target) {
    const { by } = index(state.g);
    for (let n = by.get(target); n?.parent; n = by.get(n.parent))
      by.get(n.parent).collapsed = false;
    engine.choose([target]);
    engine.fit(new Set([target]));
  }
  async function pick(items, title, caption = (n) => n.title) {
    let chosen;
    await modal(
      title,
      '<input type="search" aria-label="Search" placeholder="Search…"><div class="matches"></div>',
      "",
      (el) => {
        const search = el.querySelector("input"),
          list = el.querySelector(".matches");
        search.oninput = () => {
          list.innerHTML =
            items
              .map((n, i) => ({ s: caption(n), i }))
              .filter((x) =>
                x.s.toLowerCase().includes(search.value.toLowerCase()),
              )
              .slice(0, 200)
              .map(
                (x) =>
                  `<button type="button" class="mm-entry" data-i="${x.i}">${esc(x.s)}</button>`,
              )
              .join("") || "No matches";
        };
        list.onclick = (e) => {
          if (e.target.dataset.i) {
            chosen = items[+e.target.dataset.i];
            el.close();
          }
        };
        search.oninput();
      },
    );
    return chosen;
  }

  async function related(n) {
    const src =
      brain.byId.get(n.concept) || concepts.find((v) => v.title === n.title);
    if (!src) throw Error("Link this node to an Academic Brain concept first.");
    const edges = [
      ...brain.edges.filter((e) => e.from === src.id || e.to === src.id),
      ...candidates(brain, src),
    ];
    const items = edges.map((e) => ({
      node: brain.byId.get(e.from === src.id ? e.to : e.from),
      e,
    }));
    const pickOne = await pick(items, "Review relationships", ({ node, e }) =>
      [
        e.method || "Approved",
        e.type,
        node.title,
        node.chapter,
        db.courses[node.ci].subject,
      ].join(" · "),
    );
    if (!pickOne) return;
    edit(
      (g) => {
        const { node, e } = pickOne;
        let target = g.nodes.find((v) => v.concept === node.id);
        if (!target) {
          target = make(node.title, n.id, {
            concept: node.id,
            source: node.chapter,
            origin: "Academic Brain",
            description: node.verified?.definition || "",
          });
          g.nodes.push(target);
        }
        const [from, to] =
          e.from === src.id ? [n.id, target.id] : [target.id, n.id];
        g.edges.push({
          id: uid(),
          from,
          to,
          relation: e.type === "REQUIRES" ? "prerequisite" : "related",
          label: e.type,
          dashed: true,
        });
        arrange(g, g.layout, true);
      },
      "Before relationship",
      true,
    );
  }
  async function batchQuestions(n) {
    const targets = new Set(
      subset(state.g, [n.id]).nodes.map((v) => v.concept),
    );
    const item = await pick(
      concepts.filter((k) => targets.has(k.id) && k.verified),
      "Choose an approved branch concept",
      (v) => v.chapter + " · " + v.title,
    );
    if (!item) return;
    const config = await modal(
      "Generate from approved knowledge",
      field("type", "Format", "Short answer", formats) +
        field("mode", "Method", "Extractive", ["Extractive", "AI-assisted"]) +
        field("amount", "Target including published items", 3, "number") +
        field("level", "Difficulty", "Medium", levels) +
        field("bloom", "Bloom level", "Understand", blooms) +
        field("language", "Language", state.g.language || "English") +
        field("marks", "Marks", 2, "number") +
        "<p>Extractive generation uses definitions and examples for short answers. AI sends the approved topic content to your configured provider.</p>",
      "Preview",
    );
    if (!config) return;
    const drafts = await batch(
      structuredClone(c),
      { chapter: item.chapter, topic: item.title },
      config,
      cloud,
    );
    if (!drafts.length) throw Error("No additional unique questions found.");
    const review = await modal(
      "Review drafts",
      drafts
        .map(
          (d, i) =>
            `<label><input type="checkbox" name="q${i}" checked>${esc(d.text)}</label><p>${esc(d.answer)}</p><small>${duplicates(c, d).length ? "Check for duplicates" : ""}</small>`,
        )
        .join(""),
      "Add selected drafts",
    );
    if (!review) return;
    await flush();
    let count = 0;
    for (const [i, draft] of drafts.entries())
      if (review["q" + i] && !duplicates(c, draft).some((m) => m.exact)) {
        create(
          c,
          {
            ...draft,
            mapId: id,
            conceptId: item.id,
            outcome: item.outcome || "",
          },
          cloud,
        );
        count++;
      }
    if (count) save();
    message(count + " drafts added for faculty review.");
  }
  async function question(n) {
    const list = topics(c),
      linked = brain.byId.get(n.concept);
    if (!list.length) throw Error("Add a syllabus topic first.");
    const labels = list.map(
      (v, i) => i + 1 + ". " + v.chapter + " · " + v.topic,
    );
    const d = await modal(
      "Question Bank draft",
      field(
        "topic",
        "Topic",
        labels[
          list.findIndex(
            (t) => t.topic === linked?.title && t.chapter === linked.chapter,
          )
        ],
        labels,
      ) +
        field("type", "Format", "Short answer", formats) +
        field("text", "Question", n.title, "area") +
        field("answer", "Answer", n.description, "area") +
        field("options", "Choices · one per line", "", "area") +
        field("level", "Difficulty", "Medium", levels) +
        field("bloom", "Bloom level", "Understand", blooms) +
        field("marks", "Marks", 2, "number"),
      "Add draft",
    );
    if (!d) return;
    const topic = list[labels.indexOf(d.topic)];
    const matches = duplicates(c, d);
    if (matches.some((t) => t.exact))
      throw Error("Exact duplicate already in the Question Bank.");
    if (matches.length && !confirm("Possible duplicate. Continue to draft?"))
      return;
    await flush();
    create(
      c,
      {
        ...d,
        ...topic,
        options: d.options.split("\n").filter(Boolean),
        marks: Number(d.marks),
        minutes: 3,
        language: state.g.language || "English",
        origin: "Mind map",
        conceptId: n.concept || "",
        outcome: n.outcome || "",
        mapId: id,
      },
      cloud,
    );
    save();
    message("Draft added for Question Bank review.");
  }
  async function revisions() {
    await flush();
    const list = version ? await repo.list(id) : [];
    const row = await pick(
      list,
      "Version history",
      (r) =>
        "v" +
        r.version +
        " · " +
        r.checkpoint +
        " · " +
        r.by +
        " · " +
        new Date(r.updated).toLocaleString(),
    );
    if (!row) return;
    const old = (await repo.read(id, row.version)).graph,
      current = index(state.g).by,
      prior = index(old).by;
    const diff = old.nodes.map((n) => [
      current.has(n.id)
        ? JSON.stringify(current.get(n.id)) === JSON.stringify(n)
          ? ""
          : "Changed"
        : "Removed",
      n.title,
    ]);
    for (const n of state.g.nodes)
      if (!prior.has(n.id)) diff.push(["Added", n.title]);
    const d = await modal(
      "Preview v" + row.version,
      diff.map(([k, t]) => "<p>" + esc(k + " · " + t) + "</p>").join("") +
        field("mode", "Restore as", "Copy", ["Copy", "Current map"]),
    );
    if (d?.mode === "Copy") await start(old, true);
    else if (d)
      edit(
        (g) => {
          for (const k in g) delete g[k];
          Object.assign(g, old);
        },
        "Before restore",
        true,
      );
  }
  async function open(target) {
    if (conflict) {
      if (!confirm("Discard the local conflict and reopen?")) return;
      await repo.forget(id);
    } else await flush();
    load(await repo.read(target));
  }
  let slides = [],
    slide = 0,
    before;
  function present(delta) {
    if (!state.present) {
      before = { view: engine.view(), g: state.g };
      state.g = structuredClone(state.g);
      for (const n of state.g.nodes) n.collapsed = false;
      slides = [...descendants(state.g, [root(state.g).id])];
      slide = 0;
      host.classList.add("teach");
      q(".mm-show").hidden = false;
      state.present = true;
    }
    slide = Math.min(slides.length - 1, Math.max(0, slide + delta));
    state.reveal = new Set(slides.slice(0, slide + 1));
    state.selected = new Set([slides[slide]]);
    engine.fit(state.reveal);
  }
  async function reflow(name, reset) {
    const current = state.g,
      revision = seq;
    if (current.nodes.length < 500)
      return edit((g) => arrange(g, name, reset), "Before layout change", true);
    const worker = new Worker(new URL("./layout.worker.js", import.meta.url), {
      type: "module",
    });
    message("Arranging " + current.nodes.length + " concepts…");
    try {
      const result = await new Promise((resolve, reject) => {
        worker.onmessage = (e) =>
          e.data.error ? reject(Error(e.data.error)) : resolve(e.data.graph);
        worker.onerror = () => reject(Error("Layout worker failed."));
        worker.postMessage({ graph: current, layout: name, reset });
      });
      if (revision !== seq || current !== state.g || !host.isConnected)
        throw Error("Map changed. Please arrange again.");
      edit((g) => Object.assign(g, result), "Before layout change", true);
      message("Layout ready");
    } finally {
      worker.terminate();
    }
  }
  async function action(k) {
    const g = state.g,
      n = focus(),
      ids = state.selected.size ? state.selected : new Set([n.id]);
    if (
      state.present &&
      ![
        "end",
        "next",
        "prev",
        "recall",
        "enlarge",
        "explain",
        "answer",
        "full",
        "in",
        "out",
        "fit",
        "focus",
      ].includes(k)
    )
      return;
    switch (k) {
      case "exit":
        if ((dirty || writing) && !conflict)
          try {
            await flush();
          } catch (e) {
            if (!confirm(e.message + " Close with unsaved edits?")) return;
          }
        if (conflict && !confirm("Close without saving this conflict?")) return;
        clearTimeout(timer);
        abort.abort();
        unsubscribe?.();
        repo.close();
        engine.dispose();
        host.remove();
        return;
      case "full":
        return document.fullscreenElement
          ? document.exitFullscreen()
          : host.requestFullscreen();
      case "select":
      case "pan":
      case "box":
      case "connect":
        return tool(k);
      case "in":
      case "out":
        return engine.zoom(k === "in" ? 1.25 : 0.8);
      case "fit":
        return engine.fit();
      case "focus":
        return engine.fit(descendants(g, ids, true));
      case "arrange":
        return reflow(g.layout, true);
      case "panel":
        host.classList.toggle("shut");
        engine.fit();
        return;
      case "library":
        rows = await repo.list();
        showLibrary();
        return;
      case "inspect":
        return inspect();
      case "grid":
        q(".mm-list").classList.toggle("mm-grid");
        return;
      case "save":
        if (state.readonly) throw Error("Read-only map.");
        if (!dirty) changed();
        await flush();
        inspect();
        return;
      case "copyMap": {
        const copy = structuredClone(g);
        copy.nodes[0].title = copy.nodes[0].title.slice(0, 290) + " · Copy";
        delete copy.comments;
        if (writing) await writing.catch(() => {});
        if (role === "Viewer")
          throw Error(
            "Use Export → JSON for a personal backup. Course editing requires permission.",
          );
        const old = id;
        dirty = false;
        conflict = false;
        await start(copy, true);
        await repo.forget(old);
        return;
      }
      case "undo":
      case "redo":
        if (!state.readonly) {
          currentStatus = "draft";
          state.g = stack.step(g, k === "redo");
          state.selected.clear();
          changed();
          render();
        }
        return;
      case "new": {
        const d = await modal(
          "Create a mind map",
          field("title", "Central concept", c.subject) +
            field("template", "Template", "Blank", [
              "Blank",
              ...Object.keys(templates),
            ]) +
            field(
              "text",
              "Notes · one branch per line, indent children",
              "",
              "area",
            ),
          "Create",
        );
        if (!d) return;
        const graph = blank(d.title),
          parents = [graph.nodes[0]];
        const lines = d.text.trim()
          ? d.text.split("\n")
          : templates[d.template] || [];
        for (const line of lines.filter((s) => s.trim())) {
          const depth = Math.min(parents.length - 1, line.search(/\S/)),
            v = make(line, parents[depth].id, {
              color: palette[(graph.nodes.length - 1) % palette.length],
            });
          graph.nodes.push(v);
          parents.length = depth + 1;
          parents.push(v);
        }
        arrange(graph, "Radial", true);
        return start(graph);
      }
      case "sibling":
      case "add":
      case "note": {
        const parent =
          k === "sibling" && n.parent ? index(g).by.get(n.parent) : n;
        const child = make(k === "note" ? "New note" : "New idea", parent.id, {
          type: k === "note" ? "Note" : parent.parent ? "Subtopic" : "Topic",
          x: parent.x + (parent.x < 0 ? -310 : 310),
          y: parent.y,
          color: parent.color || palette[g.nodes.length % 6],
        });
        while (
          g.nodes.some(
            (v) =>
              Math.abs(v.x - child.x) < 245 && Math.abs(v.y - child.y) < 140,
          )
        )
          child.y += 160;
        edit((v) => {
          index(v).by.get(parent.id).collapsed = false;
          v.nodes.push(child);
        });
        center(child.id);
        return action("rename");
      }
      case "rename":
        host.classList.remove("shut");
        inspect();
        q("[name=title]").select();
        return;
      case "delete": {
        const count = descendants(g, ids).size;
        if (count > 1 && !confirm("Delete " + count + " concepts?")) return;
        edit((v) => remove(v, ids), "Before deletion");
        engine.choose([]);
        return;
      }
      case "duplicate":
      case "copy":
      case "cut":
        clipboard = structuredClone(subset(g, ids));
        if (k === "cut") return action("delete");
        if (k === "copy") {
          message("Copied branch");
          return;
        }
        return edit((v) => paste(v, clipboard, n.parent || n.id));
      case "paste":
        if (clipboard) edit((v) => paste(v, clipboard, n.id));
        return;
      case "front":
      case "back":
        if (n.parent)
          edit((v) => {
            const i = v.nodes.findIndex((a) => a.id === n.id),
              [item] = v.nodes.splice(i, 1);
            v.nodes.splice(k === "front" ? v.nodes.length : 1, 0, item);
          });
        return;
      case "collapse":
        return fold(n.id);
      case "lock":
        return update({ locked: !n.locked });
      case "verify":
        return update({ verified: !n.verified, imageReview: false });
      case "snap":
      case "branch":
        state[k] = !state[k];
        inspect();
        return;
      case "menu": {
        const cmds = [
          "rename",
          "add",
          "note",
          "duplicate",
          "copy",
          "cut",
          "paste",
          "collapse",
          "lock",
          "connect",
          "parent",
          "delete",
          "nodeAI",
          "question",
        ];
        const choice = await pick(cmds, "Node actions", (x) => x);
        if (choice) return action(choice);
        return;
      }
      case "parent": {
        if (!n.parent) return;
        const avoid = descendants(g, [n.id]),
          p = await pick(
            g.nodes.filter((v) => !avoid.has(v.id)),
            "Move under",
          );
        if (p) update({ parent: p.id });
        return;
      }
      case "search":
      case "outline": {
        const { by } = index(g);
        const v = await pick(
          [...descendants(g, [root(g).id])].map((i) => by.get(i)),
          "Concept outline",
          (v) => (v.parent ? by.get(v.parent).title + " → " : "") + v.title,
        );
        if (v) center(v.id);
        return;
      }
      case "brain": {
        const d = await modal(
          "Find academic concepts",
          field("query", "Concept", n.title) +
            field("method", "Search", "Keyword", ["Keyword", "Semantic"]),
          "Search",
        );
        if (!d) return;
        const docs = brain.nodes.map((v, i) => ({
          id: i,
          title: v.title,
          text: [v.chapter, v.verified?.definition, v.outcome].join(" "),
          context: v.context,
          node: v,
        }));
        const matches =
          d.method === "Semantic"
            ? await (
                await import("../brain/vector.js")
              ).rankVectors(docs, d.query, brain.owner, message, abort.signal)
            : keywordIndex(docs)(d.query);
        const v = await pick(
          matches.map((r) => r.d.node),
          "Link selected node",
          (v) => [v.title, v.chapter, db.courses[v.ci].subject].join(" · "),
        );
        if (v)
          update({
            concept: v.id,
            outcome: v.outcome || "",
            source: v.chapter,
            description: v.verified?.definition || n.description || "",
          });
        return;
      }
      case "related":
        return related(n);
      case "question":
        if (role === "Viewer") throw Error("Editor access required.");
        return question(n);
      case "batch":
        return batchQuestions(n);
      case "checkpoint": {
        const name = prompt("Name this version");
        if (name) {
          await action("save");
          checkpoint = name;
          changed();
          await flush();
          message("Version saved");
        }
        return;
      }
      case "history":
        return revisions();
      case "comment":
        return discussion();
      case "contrast":
        host.classList.toggle("contrast");
        return;
      case "favorite": {
        const key = "fav:" + repo.actor + id;
        if (localStorage.getItem(key)) localStorage.removeItem(key);
        else localStorage.setItem(key, "1");
        message(
          localStorage.getItem(key)
            ? "Added to favorites"
            : "Removed from favorites",
        );
        return;
      }
      case "folder": {
        const folder = prompt("Folder name", g.folder || "");
        if (folder !== null) edit((v) => (v.folder = folder));
        return;
      }
      case "archive":
      case "template":
        return edit((v) => {
          const prop = k === "archive" ? "archived" : "template";
          v[prop] = !v[prop];
        });
      case "approve":
      case "review":
        if (state.readonly) return;
        if (
          k === "approve" &&
          (g.nodes.some((n) => !n.verified || n.imageReview) ||
            (!repo.local && cloud.role !== "Owner"))
        )
          throw Error("Only the owner may approve a fully reviewed map.");
        currentStatus = k === "approve" ? "approved" : "review";
        checkpoint = "Before " + currentStatus;
        changed();
        await flush();
        return;
      case "deleteMap":
        if (version && confirm("Delete the saved map?")) {
          await flush();
          unsubscribe?.();
          await repo.delete(id, version);
          rows = await repo.list();
          load({ graph: blank(c.subject) });
        }
        return;
      case "grant": {
        const d = await modal(
          "Access for this course",
          field("member", "Existing workspace member UID") +
            field("role", "Access", "Viewer", ["Viewer", "Editor", "Remove"]),
        );
        if (d) {
          await repo.call("mapAccess", d);
          message("Access updated");
        }
        return;
      }
      case "enlarge":
      case "explain": {
        const url = n.asset ? await repo.asset(n.asset) : "";
        return modal(
          n.title,
          (url
            ? '<img style="width:100%" alt="' +
              esc(n.alt) +
              '" src="' +
              esc(url) +
              '">'
            : "") +
            "<p>" +
            esc(n.description) +
            "</p><small>" +
            esc(n.source) +
            "</small>",
          "",
        );
      }
      case "present":
        await flush();
        return present(0);
      case "next":
      case "prev":
        return present(k === "next" ? 1 : -1);
      case "recall":
        state.recall = new Set([...state.reveal].slice(1));
        engine.render();
        return;
      case "answer":
        state.recall = null;
        engine.render();
        return;
      case "end":
        if (state.present) {
          state.present = false;
          state.g = before.g;
          state.reveal = state.recall = null;
          host.classList.remove("teach");
          q(".mm-show").hidden = true;
          engine.render(before.view);
          inspect();
        }
        return;
      case "export":
        return exportMap(g, n, repo, engine.view(), q(".mm-view"));
      case "import": {
        const d = await modal(
          "Import editable map",
          '<input type="file" name="file" accept=".json" required>',
          "Import",
        );
        if (!d) return;
        if (d.file.size > 10000000) throw Error("Maximum JSON size is 10 MB.");
        const next = graphSchema.parse(JSON.parse(await d.file.text()));
        for (const v of next.nodes) {
          v.verified = false;
          delete v.asset;
          delete v.concept;
        }
        delete next.comments;
        return start(next);
      }
      case "pdf": {
        const graph = await documents(c, repo, cloud, message);
        if (graph) return start(graph);
        return;
      }
      case "image":
      case "illustrate": {
        const data = await illustrate(n, repo, k === "illustrate", message);
        if (data) update(data);
        return;
      }
      case "plot":
        return update({ hidePlot: !n.hidePlot });
      case "clearImage":
        return update({ asset: undefined, imageReview: false, hidePlot: true });
      case "translate": {
        const t = await pick(
          n.translations || [],
          "Available translations",
          (v) => v.language + " · " + v.title,
        );
        if (t) {
          const d = await modal(
            "Display labels",
            field("mode", "Labels", "Bilingual", [
              "Bilingual",
              "Translated only",
            ]) + field("scope", "Apply to", "Branch", ["Branch", "This node"]),
          );
          if (!d) return;
          edit((graph) => {
            for (const v of subset(graph, [n.id]).nodes) {
              if (d.scope === "This node" && v.id !== n.id) continue;
              const entry = v.translations?.find(
                (item) => item.language === t.language,
              );
              if (!entry) continue;
              v.subtitle =
                d.mode === "Bilingual" ? v.translations[0].title : "";
              v.title = entry.title;
              v.description = entry.description;
              v.verified = false;
            }
          }, "Before switching language");
        }
        return;
      }
      case "ai":
      case "nodeAI": {
        const result = await generate({
          g,
          n,
          c,
          ci,
          db,
          cloud,
          repo,
          message,
          selected: k === "nodeAI",
        });
        if (!result) return;
        if (result.translations) {
          edit((v) => {
            const { by } = index(v);
            for (const { id, ...item } of result.translations) {
              const node = by.get(id);
              node.translations ??= [
                {
                  title: node.title,
                  description: node.description || "",
                  language: "Original",
                },
              ];
              node.translations = node.translations.filter(
                (t) => t.language !== item.language,
              );
              node.translations.push(item);
              node.subtitle = item.title;
              node.verified = false;
            }
          }, "Before translation");
          return;
        }
        const { graph, mode } = result;
        if (mode === "Separate map") return start(graph, true);
        if (mode === "New version") {
          await action("save");
          edit(
            (v) => {
              for (const key in v) delete v[key];
              Object.assign(v, graph);
            },
            "Before AI generation",
            true,
          );
          return;
        }
        edit(
          (v) => {
            const target = index(v).by.get(n.id);
            if (mode === "Update selected") {
              const first = graph.nodes[0];
              target.translations = [
                ...(target.translations || []),
                {
                  language: v.language || "Original",
                  title: target.title,
                  description: target.description || "",
                },
                {
                  language: graph.language,
                  title: first.title,
                  description: first.description || "",
                },
              ];
              Object.assign(target, {
                title: first.title,
                description: first.description,
                verified: false,
                origin: "AI",
              });
            } else {
              paste(v, graph, n.id);
              target.collapsed = false;
              arrange(v, v.layout, true);
            }
          },
          "Before AI changes",
          true,
        );
        return;
      }
    }
  }

  host.onclick = guard(async (e) => {
    const b = e.target.closest("button");
    if (!b || b.closest("dialog")) return;
    const d = b.dataset;
    if (d.do) await action(d.do);
    if (d.open) await open(d.open);
    if (d.color) update({ color: d.color });
    if (d.rel) await edge(d.rel);
    if (d.reply) await discussion(d.reply);
    if (d.resolve)
      edit((g) => (g.comments.find((v) => v.id === d.resolve).resolved = true));
  });
  title.onchange = guard(() => {
    const v = title.value.trim();
    if (v)
      edit((g) => {
        root(g).title = v;
        root(g).verified = false;
      });
  });
  input.onchange = guard(() => {
    const { ch, n } = sources[input.selectedIndex];
    return start(fromBrain(brain, ci, c, ch, n));
  });
  layout.onchange = guard(() => reflow(layout.value, false));
  listen("keydown", (e) => {
    if (host.querySelector("dialog[open]")) return;
    if (e.target.closest("input,textarea,select,[contenteditable]")) {
      if (e.key === "Enter" && e.target.tagName === "INPUT") e.target.blur();
      if (e.key === "Escape") {
        if (e.target.name === "title") e.target.value = focus().title;
        e.target.blur();
      }
      return;
    }
    const ctrl = e.ctrlKey || e.metaKey;
    if (e.code === "Space") {
      e.preventDefault();
      engine.space(true);
      return;
    }
    if (e.key === "Escape") {
      if (state.present) action("end");
      else {
        tool("select");
        engine.choose([]);
      }
      return;
    }
    const name = ctrl
      ? {
          z: e.shiftKey ? "redo" : "undo",
          y: "redo",
          d: "duplicate",
          f: "search",
          s: "save",
          c: "copy",
          x: "cut",
          v: "paste",
          a: "all",
        }[e.key.toLowerCase()]
      : {
          Tab: "add",
          Enter: "sibling",
          F2: "rename",
          Delete: "delete",
          ArrowRight: "next",
          ArrowLeft: "prev",
        }[e.key];
    if (!name || (!state.present && ["next", "prev"].includes(name))) return;
    if (e.target.closest("button") && ["Enter", "Tab"].includes(e.key)) return;
    e.preventDefault();
    if (name === "all") engine.choose(state.g.nodes.map((v) => v.id));
    else guard(action)(name);
  });
  listen("keyup", (e) => {
    if (e.code === "Space") engine.space(false);
  });
  listen("beforeunload", (e) => {
    if (dirty || writing) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  listen("online", guard(persist));
  listen("offline", () => {
    if (!repo.local) status.textContent = "Offline";
  });
  listen("resize", () => engine.render());
  tool("select");
  load({ graph: state.g });
  try {
    rows = await repo.list();
    inspect();
    const queued = await repo.pending();
    if (
      !state.readonly &&
      queued.length &&
      confirm("Recover an unsynchronized map?")
    ) {
      const r = queued[0];
      load({ ...r, graph: JSON.parse(r.body) });
      changed();
    }
  } catch (e) {
    message("Map library unavailable. " + e.message);
  }
}
