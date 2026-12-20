import {
  collect,
  keywordIndex,
  fuse,
  chapterTopics,
  propose,
  saveVersion,
} from "./search.js";
import { profile } from "../hierarchy.js";
import { model, rankVectors } from "./vector.js";
import "./studio.css";

const action = (label, id, cls = "") =>
  '<button type="button" class="' +
  cls +
  '" data-brain="' +
  id +
  '">' +
  label +
  "</button>";
export function mountBrain(
  root,
  { db, cloud, index, esc, save, navigate, initial },
) {
  const find = (s) => root.querySelector(s);
  const courses = db.courses;
  const option = (text, i, active = false) =>
    '<option value="' +
    esc(i) +
    '" ' +
    (active ? "selected" : "") +
    ">" +
    esc(text) +
    "</option>";

  const owner = cloud.owner || "local";
  const storage =
    "studio-search:" + JSON.stringify([owner, cloud.user?.uid || "local"]);
  const read = (key) => JSON.parse(localStorage.getItem(storage + key) || "[]");
  const remember = (key, entry) =>
    localStorage.setItem(
      storage + key,
      JSON.stringify(
        [
          entry,
          ...read(key).filter(
            (e) => JSON.stringify(e) !== JSON.stringify(entry),
          ),
        ].slice(0, 15),
      ),
    );
  let abort,
    results = [],
    limit = 12,
    view = initial.view || "search";
  let pending, selected, info;
  const writable = cloud.role !== "Viewer";
  const tabs = () =>
    '<div class="row"><div><h1>Academic Search</h1><p>Explore your curriculum, approved documents and reviewed knowledge.</p></div><div class="tabs">' +
    action("Search", "search", view === "search" ? "primary" : "") +
    action("Knowledge Studio", "studio", view === "studio" ? "primary" : "") +
    "</div></div>";
  function search() {
    view = "search";
    root.innerHTML =
      tabs() +
      '<form class="card finder"><div class="query"><input type="search" aria-label="Academic query" placeholder="Search topics, examples, formulas or source text…  Ctrl + K" maxlength="250"><button class="primary">Find</button>' +
      action("Save search", "bookmark") +
      '</div><div class="filters"><label>Course<select id="academicScope"><option value="-1" selected>All courses</option>' +
      courses.map((c, i) => option(profile(c), i)).join("") +
      '</select></label><label>Result category<select id="academicType">' +
      [
        "All categories",
        "Topic",
        "Knowledge unit",
        "Source",
        "Definition",
        "Example",
        "Formula",
        "Document",
        "Lesson",
        "Outcome",
      ]
        .map((t) => option(t, t))
        .join("") +
      '</select></label><label>Ranking<select id="ranking"><option>Keyword</option><option>Hybrid</option><option>Semantic</option></select></label></div><small id="modelInfo"></small></form><div class="research"><section><div class="row"><h2 id="total">Searching…</h2>' +
      action("Stop", "stop", "link") +
      '</div><p role="status"></p><section id="matches"></section></section><section class="card" id="history"></section></div>';
    find(".finder").onsubmit = (e) => {
      e.preventDefault();
      run(true);
    };
    find("#ranking").onchange = () => {
      find("#modelInfo").textContent =
        find("#ranking").value === "Keyword"
          ? ""
          : "Find downloads " +
            model.id +
            " on first use. Text stays on this device. MiniLM works best in English.";
    };
    find("input").focus();
    history();
    run(false);
  }
  function params() {
    return {
      query: find("input").value.trim(),
      course: +find("#academicScope").value,
      type: find("#academicType").value,
      ranking: find("#ranking").value,
    };
  }
  function history() {
    find("#history").innerHTML =
      ["Saved", "Recent"]
        .map(
          (key) =>
            "<h2>" +
            key +
            " searches</h2>" +
            (read(key)
              .map((e, i) => action(esc(e.query), key + "-" + i, "link"))
              .join("") || "<p>No searches yet.</p>"),
        )
        .join("") + action("Clear history", "clear");
  }
  async function run(submitted) {
    abort?.abort();
    const signal = (abort = new AbortController()).signal;
    const { query, course, type, ranking } = params();
    const status = find("[role=status]");
    find("#matches").innerHTML = "";
    find("#total").textContent = "Searching…";
    find("[data-brain=stop]").hidden = false;
    try {
      if (cloud.user) await cloud.checkAccess();
      const { rows, warnings } = await collect(courses, cloud, course, signal);
      signal.throwIfAborted();
      const filtered = rows.filter(
        (d) =>
          type === "All categories" ||
          (type === "Source" ? d.chunk : d.type === type),
      );
      const lists = [];
      if (ranking !== "Semantic" || !query)
        lists.push(keywordIndex(filtered)(query));
      if (query && ranking !== "Keyword") {
        const semantic = await rankVectors(
          filtered,
          query,
          owner,
          (msg) => {
            if (!signal.aborted) status.textContent = msg;
          },
          signal,
        );
        lists.push(semantic);
      }
      signal.throwIfAborted();
      results = fuse(lists);
      limit = 12;
      if (submitted && query) {
        remember("Recent", params());
        history();
      }
      status.textContent = warnings.length
        ? "Evidence unavailable for " + warnings.join(", ")
        : query
          ? ranking + " ranking · " + filtered.length + " eligible records"
          : "Use filters or enter a query.";
      showResults();
    } catch (e) {
      if (signal.aborted) return;
      find("#total").textContent = "Search unavailable";
      status.textContent =
        e.message +
        (ranking === "Keyword"
          ? ""
          : " Try Keyword mode or check the model download.");
    } finally {
      if (!signal.aborted) find("[data-brain=stop]").hidden = true;
    }
  }
  function showResults() {
    find("#total").textContent = results.length + " results";
    find("#matches").innerHTML =
      results
        .slice(0, limit)
        .map(
          (d, i) =>
            '<div class="card"><div class="row"><h2>' +
            esc(d.title) +
            '</h2><span class="badge">' +
            esc(d.type) +
            "</span></div><small>" +
            esc(d.context) +
            "</small><article>" +
            esc(d.text.slice(0, 450)) +
            (d.text.length > 450 ? "…" : "") +
            '</article><div class="row"><small>' +
            esc(d.reference) +
            " · " +
            (d.si != null
              ? "Approved source"
              : d.kid
                ? "Faculty approved"
                : d.type === "Lesson"
                  ? "Approved lesson"
                  : "Curriculum") +
            "</small>" +
            action(
              d.si != null
                ? "Inspect evidence"
                : d.type === "Topic" || d.kid
                  ? "Open knowledge"
                  : "Open course",
              "result-" + i,
              "link",
            ) +
            "</div></div>",
        )
        .join("") + (results.length > limit ? action("Show more", "more") : "");
  }
  function studio(ci = index, xi = 0, ti = 0) {
    abort?.abort();
    view = "studio";
    const course = courses[ci],
      chapter = course.chapters[xi];
    const topics = chapter ? chapterTopics(chapter) : [],
      topic = topics[ti];
    selected = { ci, xi, ti, course, chapter, topic };
    const versions = (course.knowledge || []).filter(
      (k) =>
        k.owner === owner && k.topic === topic && k.chapter === chapter?.name,
    );
    const current = versions[0];
    const record = current || {
      topic,
      chapter: chapter?.name,
      definition: "",
      explanation: "",
      example: "",
      references: [],
    };
    pending = record;
    const select = (title, id, options) =>
      "<label>" +
      title +
      '<select id="' +
      id +
      '">' +
      options +
      "</select></label>";
    root.innerHTML =
      tabs() +
      '<div class="card filters">' +
      select(
        "Course",
        "knowledgeCourse",
        courses
          .map((c, i) =>
            option(c.grade + " · " + c.subject + " · " + c.term, i, ci === i),
          )
          .join(""),
      ) +
      select(
        "Unit",
        "knowledgeChapter",
        course.chapters.map((x, i) => option(x.name, i, xi === i)).join(""),
      ) +
      select(
        "Topic",
        "knowledgeTopic",
        topics.map((t, i) => option(t, i, ti === i)).join(""),
      ) +
      '</div><section id="unitView"></section>';
    find("#knowledgeCourse").onchange = (e) => studio(+e.target.value);
    find("#knowledgeChapter").onchange = (e) => studio(ci, +e.target.value);
    find("#knowledgeTopic").onchange = (e) => studio(ci, xi, +e.target.value);
    if (!topic) {
      find("#unitView").textContent = "Approve a syllabus or add topics first.";
      return;
    }
    find("#unitView").innerHTML =
      '<div class="row"><div><h2>' +
      esc(topic) +
      "</h2><p>" +
      esc(profile(course)) +
      '</p></div><div class="tabs">' +
      (writable
        ? action("Extract from sources", "extract") +
          action("Bulk review", "batch") +
          action("AI-assisted draft", "ai")
        : "") +
      '</div></div><p role="status"></p><div class="research"><section class="card"><div class="row"><h2>Knowledge unit</h2><span class="badge" id="state">' +
      (current
        ? "v" +
          current.version +
          " · " +
          (current.approved ? "Approved" : "Needs review")
        : "New") +
      "</span></div>" +
      ["definition", "explanation", "example"]
        .map(
          (k) =>
            "<label>" +
            k[0].toUpperCase() +
            k.slice(1) +
            '<textarea maxlength="3000" id="' +
            k +
            '" ' +
            (!writable ? "disabled" : "") +
            ">" +
            esc(record[k]) +
            "</textarea></label>",
        )
        .join("") +
      '<div class="row">' +
      (writable
        ? action("Save draft", "draft", "primary") +
          (current && !current.approved
            ? action("Approve saved draft", "approve")
            : "")
        : "Read-only") +
      '</div></section><section><div class="card"><h2>Source evidence</h2><div id="citations"></div></div><div class="card"><h2>Version history</h2>' +
      (versions
        .map(
          (k) =>
            "<details><summary>v" +
            k.version +
            " · " +
            esc(k.mode) +
            "</summary><small>" +
            esc(k.createdAt) +
            " · " +
            esc(k.createdBy) +
            "</small><article>" +
            esc([k.definition, k.explanation, k.example].join("\n")) +
            "</article></details>",
        )
        .join("") || "<p>No saved versions.</p>") +
      "</div></section></div>";
    info = find("[role=status]");
    citations();
    for (const t of root.querySelectorAll("textarea"))
      t.oninput = () => {
        find("#state").textContent = "Unsaved edits";
        if (find("[data-brain=approve]"))
          find("[data-brain=approve]").disabled = true;
      };
  }
  function citations() {
    find("#citations").innerHTML =
      pending.references
        .map(
          (r) =>
            "<details open><summary>" +
            esc(r.source) +
            (r.page ? " · p. " + esc(r.page) : "") +
            "</summary><small>" +
            esc(r.section) +
            "</small><article>" +
            esc(r.excerpt) +
            "</article></details>",
        )
        .join("") || "<p>No source evidence attached.</p>";
  }
  async function enrich(cmd) {
    const { ci, course, chapter, topic } = selected;
    if (!writable) return;
    const state = selected;
    const session = { view: "studio", ci, xi: state.xi, ti: state.ti };
    if (cmd === "draft" || cmd === "approve") {
      const data = { ...pending };
      let changed = false;
      for (const k of ["definition", "explanation", "example"]) {
        data[k] = find("#" + k).value;
        if (data[k] !== pending[k]) changed = true;
      }
      if (cmd === "approve" && (changed || !pending.id))
        throw Error("Save your edits before approval.");
      saveVersion(
        course,
        data,
        cloud,
        changed
          ? pending.mode
            ? pending.mode + " + manual"
            : "Manual"
          : pending.mode || "Manual",
        cmd === "approve",
      );
      save(session);
      return;
    }
    if (cmd === "ai" && !cloud.user)
      throw Error(
        "AI assistance requires Firebase sign-in and a configured AI endpoint.",
      );
    if (cloud.user) await cloud.checkAccess();
    const { rows, warnings } = await collect(courses, cloud, ci);
    if (state !== selected || view !== "studio" || !root.isConnected) return;
    if (warnings.length)
      throw Error("Unavailable source material: " + warnings.join(", "));
    const proposeOne = (t) =>
      propose(rows, { index: ci, data: course }, chapter.name, t);
    if (cmd === "batch") {
      const all = chapterTopics(chapter);
      const missing = all.filter(
        (t) =>
          !course.knowledge?.some(
            (k) =>
              k.topic === t && k.chapter === chapter.name && k.owner === owner,
          ),
      );
      const proposals = missing
        .map(proposeOne)
        .filter((k) => k.references.length);
      const summary =
        all.length +
        " topics · " +
        (all.length - missing.length) +
        " existing · " +
        proposals.length +
        " new drafts · " +
        (missing.length - proposals.length) +
        " evidence gaps · 0 AI requests";
      info.textContent = summary;
      if (
        proposals.length &&
        confirm(summary + "\nSave source extracts for faculty review?")
      ) {
        for (const k of proposals)
          saveVersion(course, k, cloud, "Source extract");
        save(session);
      }
      return;
    }
    let candidate = { ...proposeOne(topic), mode: "Source extract" };
    if (cmd === "extract" && !candidate.references.length)
      throw Error(
        "Evidence gap. Link an approved source containing relevant definitions, examples or explanatory material.",
      );
    if (cmd === "ai") {
      if (
        !confirm(
          "Send the selected topic, academic context and up to three extracts to OpenAI? Generated material requires independent review.",
        )
      )
        return;
      const res = await fetch("/api/draft", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + (await cloud.token()),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bank: false,
          knowledge: true,
          topic,
          chapter: chapter.name,
          academicContext: profile(course),
          excerpts: candidate.references.map((r) => r.excerpt),
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result.data)
        throw Error(result.error || "AI assistance unavailable.");
      candidate = { ...candidate, ...result.data, mode: "AI-assisted" };
    }
    if (state !== selected || view !== "studio" || !root.isConnected) return;
    pending = candidate;
    for (const k of ["definition", "explanation", "example"])
      find("#" + k).value = candidate[k];
    find("#state").textContent = "Unsaved draft";
    if (find("[data-brain=approve]"))
      find("[data-brain=approve]").disabled = true;
    info.textContent =
      cmd === "ai"
        ? "AI-assisted · all generated fields are unverified. References show context only."
        : "Verbatim source extracts. Missing components are left blank.";
    citations();
  }
  root.onclick = async (e) => {
    const button = e.target.closest("[data-brain]");
    if (!button) return;
    const [cmd, n] = button.dataset.brain.split("-");
    if (cmd === "search") return search();
    if (cmd === "studio") return studio();
    if (cmd === "stop") {
      abort.abort();
      find("#total").textContent = "Search stopped";
      find("[role=status]").textContent = "";
      button.hidden = true;
      return;
    }
    if (cmd === "more") {
      limit += 12;
      showResults();
      return;
    }
    if (cmd === "clear") {
      for (const k of ["Saved", "Recent"]) localStorage.removeItem(storage + k);
      history();
      return;
    }
    if (cmd === "bookmark") {
      if (params().query) remember("Saved", params());
      history();
      return;
    }
    if (["Recent", "Saved"].includes(cmd)) {
      const p = read(cmd)[+n];
      find("input").value = p.query;
      find("#academicScope").value = p.course;
      find("#academicType").value = p.type;
      find("#ranking").value = p.ranking;
      find("#ranking").onchange();
      return run(false);
    }
    if (cmd === "result") {
      const d = results[+n];
      if (d.type === "Topic" || d.kid) {
        const c = courses[d.ci],
          xi = c.chapters.findIndex((x) => x.name === d.chapter);
        if (xi >= 0)
          return studio(
            d.ci,
            xi,
            Math.max(0, chapterTopics(c.chapters[xi]).indexOf(d.title)),
          );
      }
      return navigate(d);
    }
    button.disabled = true;
    try {
      await enrich(cmd);
    } catch (err) {
      info.textContent = err.message;
    } finally {
      button.disabled = false;
    }
  };
  if (view === "studio") studio(initial.ci, initial.xi, initial.ti);
  else search();
  return () => abort?.abort();
}
