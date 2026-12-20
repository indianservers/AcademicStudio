import { rankVectors } from "./vector.js";
import {
  buildGraph,
  readiness,
  pathFor,
  candidates,
  overlaps,
  relations,
  recordEdge,
  classifications,
} from "./graph.js";
import { retrieve, modes, synthesize } from "./assistant.js";
import { saveVersion } from "./search.js";
import "./explorer.css";
const tabs = [
  "Graph",
  "Relationships",
  "Learning path",
  "Review",
  "Compare",
  "Assistant",
];
export function explorer(
  root,
  { db, cloud, index, state, esc, setCourse, save, open },
) {
  let semantic = [],
    controller;
  const g = buildGraph(db, cloud);
  const writable = cloud.role !== "Viewer";
  const find = (q) => root.querySelector(q);
  let node = g.byId.get(state.id) || g.byCourse[index][0];
  let tab = state.tab || tabs[0],
    mode = state.mode || "Curriculum",
    layout = state.layout || "tree",
    cy,
    proposal,
    answer,
    history = [],
    epoch = 0;
  const name = (n) =>
    n.title + " · " + db.courses[n.ci].subject + " / " + n.chapter;
  const id = (n) => g.nodes.indexOf(n);
  const btn = (label, cmd, style = "") =>
    '<button type="button" data-ex="' +
    cmd +
    '" class="' +
    style +
    '">' +
    esc(label) +
    "</button>";
  const list = (arr, fn, msg = "No records yet.") =>
    arr.length ? arr.map(fn).join("") : "<p>" + esc(msg) + "</p>";
  const tag = (t) => '<span class="badge">' + esc(t) + "</span>";
  const options = (items, value) =>
    items
      .map(
        (x) =>
          "<option " +
          (x === value ? "selected" : "") +
          ">" +
          esc(x) +
          "</option>",
      )
      .join("");
  const pick = (n, label = n.title) => btn(label, "pick:" + id(n), "link");
  const commit = () => save({ id: node.id, tab, mode, layout }, node.ci);
  const select = (i) => {
    node = g.nodes[i];
    setCourse(node.ci);
    semantic = [];
    proposal = null;
    answer = null;
    history = [];
    render();
  };
  function summary(n) {
    return (
      '<div class="g-block"><b>' +
      esc(n.context) +
      "</b><p>" +
      esc(n.chapter) +
      " · " +
      esc(n.periods) +
      " periods per unit</p>" +
      tag(n.status) +
      "<p>" +
      esc(n.outcome || "No learning outcome") +
      "</p><p>Prerequisites · " +
      esc(n.prerequisites || "None recorded") +
      "</p><article>" +
      esc(n.verified?.definition || "No approved definition") +
      "</article>" +
      n.evidence
        .map(
          (s) =>
            "<small>" + esc(s.name) + " · v" + esc(s.version || 1) + "</small>",
        )
        .join("<br>") +
      "</div>"
    );
  }
  function details() {
    const k = node.verified;
    return (
      '<section class="card inspector"><div class="row"><h2>' +
      esc(node.title) +
      "</h2>" +
      tag(node.status) +
      "</div><p>" +
      esc(node.chapter) +
      "</p><p>" +
      esc(node.outcome) +
      "</p>" +
      (k
        ? "<article>" +
          esc(
            [k.definition, k.explanation, k.example].filter(Boolean).join("\n"),
          ) +
          "</article>"
        : "<p>No approved knowledge unit.</p>") +
      "<h3>Evidence</h3>" +
      list(
        node.evidence,
        (s, i) => btn(s.name, "source:" + i, "link"),
        "No approved sources linked.",
      ) +
      "<h3>Reviewed links</h3>" +
      list(
        g.edges.filter((e) => e.from === node.id || e.to === node.id),
        (e) => {
          const out = e.from === node.id;
          const n = g.byId.get(out ? e.to : e.from);
          return pick(n, (out ? "→ " : "← ") + e.type + " · " + n.title);
        },
      ) +
      btn("Open Knowledge Studio", "edit", "primary") +
      "</section>"
    );
  }
  function graph() {
    return (
      '<div class="g-columns"><section class="card"><div class="row"><select aria-label="Graph mode" id="mode">' +
      options(
        [
          "Curriculum",
          "Concept network",
          "Prerequisites",
          "Sources",
          "Outcomes",
          "Gaps",
        ],
        mode,
      ) +
      '</select><select aria-label="Layout" id="layout">' +
      options(["tree", "breadthfirst", "circle", "grid"], layout) +
      '</select><div class="tabs">' +
      btn("−", "out") +
      btn("+", "in") +
      btn("Fit", "fit") +
      btn("Fullscreen", "full") +
      '</div></div><div class="network"></div><small>Indigo · selected &nbsp; Green · verified &nbsp; Amber · draft &nbsp; Dashed · proposed. Select a topic to refocus.</small></section>' +
      details() +
      "</div>"
    );
  }
  function edgeRow(e) {
    return (
      '<div class="g-block">' +
      pick(g.byId.get(e.from)) +
      " " +
      tag(e.type) +
      " " +
      pick(g.byId.get(e.to)) +
      "<p>" +
      esc(e.evidence || e.method) +
      "</p><small>" +
      esc(e.status) +
      " · v" +
      esc(e.version) +
      " · " +
      esc(e.actor) +
      "</small>" +
      (writable
        ? e.status === "pending"
          ? btn("Review link", "review:" + g.all.indexOf(e))
          : btn("Retire link", "retire:" + g.all.indexOf(e), "link")
        : "") +
      "</div>"
    );
  }
  function relationships() {
    const suggestions = [...candidates(g, node), ...semantic];
    const p = proposal || { from: node.id, type: "REQUIRES" };
    const menu = (label, k) =>
      "<label>" +
      label +
      '<select id="' +
      k +
      '">' +
      g.nodes
        .map(
          (n, i) =>
            '<option value="' +
            i +
            '" ' +
            (n.id === p[k] ? "selected" : "") +
            ">" +
            esc(name(n) + " · " + db.courses[n.ci].grade) +
            "</option>",
        )
        .join("") +
      "</select></label>";
    const fields = writable
      ? '<section class="card"><h2>' +
        (p.id ? "Review relationship" : "Propose relationship") +
        "</h2>" +
        menu("From topic", "from") +
        '<label>Relationship<select id="kind">' +
        options(relations, p.type) +
        "</select></label>" +
        menu("To topic", "to") +
        btn("Reverse direction", "reverse") +
        '<label>Evidence or rationale<textarea maxlength="1000" id="reason">' +
        esc(p.evidence || "") +
        '</textarea></label><p>A requires B means B must be taught first.</p><div class="tabs">' +
        (p.id
          ? btn("Approve link", "approve", "primary") +
            btn("Reject link", "reject") +
            btn("Cancel", "clear")
          : btn("Submit for review", "propose", "primary")) +
        "</div></section>"
      : "";
    return (
      '<div class="g-columns"><section class="card"><h2>Pending relationships · ' +
      g.pending.length +
      "</h2>" +
      list(g.pending, edgeRow) +
      "<h2>Suggestions for " +
      esc(node.title) +
      "</h2>" +
      (writable ? btn("Find semantic links", "semantic") : "") +
      list(
        suggestions,
        (s, i) =>
          '<div class="g-block"><b>' +
          esc(name(g.byId.get(s.to))) +
          "</b><p>" +
          esc(s.method) +
          "</p>" +
          (writable ? btn("Use suggestion", "suggest:" + i) : "") +
          "</div>",
      ) +
      "<h2>Approved links</h2>" +
      list(
        g.edges.filter((e) => [e.from, e.to].includes(node.id)),
        edgeRow,
      ) +
      "<details><summary>Review history</summary>" +
      list(
        (db.relationships || []).filter(
          (e) => e.owner === g.owner && [e.from, e.to].includes(node.id),
        ),
        (e) =>
          "<p>" +
          esc(
            [e.createdAt, e.actor, e.type, e.status, e.evidence].join(" · "),
          ) +
          "</p>",
      ) +
      "</details></section>" +
      fields +
      "</div>"
    );
  }
  function path() {
    try {
      const { order, optional, warnings } = pathFor(g, node.id);
      return (
        '<div class="g-columns"><section class="card"><h2>Recommended order</h2><p>Only approved prerequisite and precedence links affect this sequence.</p>' +
        warnings.map((v) => '<p class="late">' + esc(v) + "</p>").join("") +
        order
          .map(
            (n, i) =>
              '<div class="row g-block">' +
              pick(n, i + 1 + ". " + name(n)) +
              tag(n.status) +
              "</div>",
          )
          .join("") +
        "<h3>Optional related topics</h3>" +
        list(optional, (n) => pick(n)) +
        "</section>" +
        details() +
        "</div>"
      );
    } catch (e) {
      return '<p role="alert">' + esc(e.message) + "</p>";
    }
  }
  function review() {
    const rows = g.byCourse[node.ci];
    const changed = node.versions.slice(0, 2);
    return (
      '<div class="g-columns"><section class="card"><h2>Knowledge gaps and pending reviews</h2><p>' +
      g.missing.length +
      " approved links have missing endpoints.</p>" +
      list(
        rows.filter((n) => !n.verified || n.draft).slice(0, 60),
        (n) => '<div class="row g-block">' + pick(n) + tag(n.status) + "</div>",
        "All topics have approved units.",
      ) +
      "<h2>Latest versions · " +
      esc(node.title) +
      '</h2><div class="g-pair">' +
      list(
        changed,
        (k) =>
          '<div class="g-block"><b>v' +
          esc(k.version) +
          " · " +
          esc(k.mode) +
          "</b><p>" +
          esc(k.createdBy + " · " + k.createdAt) +
          "</p><article>" +
          esc([k.definition, k.explanation, k.example].join("\n")) +
          "</article>" +
          k.references
            .map(
              (r) =>
                "<details><summary>" +
                esc(r.source) +
                "</summary>" +
                esc(r.excerpt) +
                "</details>",
            )
            .join("") +
          "</div>",
      ) +
      "</div>" +
      btn("Review in Knowledge Studio", "edit") +
      "</section>" +
      details() +
      "</div>"
    );
  }
  function compare() {
    return (
      '<section class="card"><h2>Possible overlaps · ' +
      esc(node.title) +
      "</h2><p>Matching names suggest a review. Differences in depth or terminology can be intentional.</p>" +
      list(
        overlaps(g, node),
        ({ n, equivalent, conflict, reviewKey }, i) => {
          const record = db.conflicts?.find(
            (r) => r.owner === g.owner && r.key === reviewKey,
          );
          return (
            '<div class="g-block">' +
            tag(equivalent ? "Verified equivalence" : "Matching title") +
            (conflict ? tag("Definitions differ") : "") +
            '<div class="g-pair">' +
            summary(node) +
            summary(n) +
            '</div><div class="tabs">' +
            pick(n, "Inspect other topic") +
            (writable && !equivalent
              ? btn("Propose equivalence", "equiv:" + i)
              : "") +
            "</div>" +
            (record
              ? "<p>" + esc(record.label + " · " + record.actor) + "</p>"
              : "") +
            (writable && conflict
              ? '<div class="flex"><select id="conflict' +
                i +
                '">' +
                options(classifications, record?.label) +
                "</select>" +
                btn("Record finding", "classify:" + i) +
                "</div>"
              : "") +
            "</div>"
          );
        },
        "No other topic with this normalized title.",
      ) +
      "</section>"
    );
  }
  function chat() {
    return (
      '<div class="g-columns"><section class="card"><h2>Academic Brain Assistant</h2><p>Ask about ' +
      esc(node.title) +
      " in " +
      esc(node.chapter) +
      ". Source-grounded mode quotes available evidence without an AI call.</p>" +
      history
        .map(
          (a, i) =>
            '<div class="g-block"><b>' +
            esc(a.question) +
            "</b>" +
            a.facts
              .map(
                (f) =>
                  "<p>" +
                  esc(f.label) +
                  "</p><article>" +
                  esc(f.text) +
                  "</article>",
              )
              .join("") +
            (a.ai
              ? "<article>" +
                esc(a.ai.answer) +
                "</article><small>AI draft · Check references " +
                esc(a.ai.citations.join(", ")) +
                " · " +
                esc(a.ai.usage?.model) +
                " · " +
                esc(a.ai.usage?.tokens) +
                " tokens</small>"
              : "") +
            a.passages
              .map(
                (r, j) =>
                  (a.facts.some((f) => f.text.includes(r.excerpt))
                    ? ""
                    : "<article>" + esc(r.excerpt) + "</article>") +
                  btn(
                    "[" +
                      (j + 1) +
                      "] " +
                      r.source +
                      (r.page ? " · page " + r.page : "") +
                      " · " +
                      r.section,
                    "cite:" + i + ":" + j,
                    "link",
                  ),
              )
              .join("") +
            (!a.passages.length && !a.facts.length
              ? "<p>Insufficient evidence for this topic. Link an approved reference or review a knowledge unit.</p>"
              : "") +
            (a.warnings.length ? "<p>Some sources are unavailable.</p>" : "") +
            (writable && a.ai && i === history.length - 1
              ? btn("Save as draft", "draft")
              : "") +
            "</div>",
        )
        .join("") +
      '<form id="ask"><label>Response mode<select id="response">' +
      options(modes, modes[0]) +
      '</select></label><label>Question<input required maxlength="500" id="question" placeholder="What is ' +
      esc(node.title) +
      '?"></label><button class="primary">Ask Brain</button></form></section>' +
      details() +
      "</div>"
    );
  }
  function render() {
    controller?.abort();
    epoch++;
    cy?.destroy();
    cy = null;
    if (!node) {
      root.innerHTML =
        '<section class="card"><h1>Knowledge Graph</h1><p>Add or approve a syllabus in this course first.</p></section>';
      return;
    }
    const r = readiness(g.byCourse[node.ci]);
    root.innerHTML =
      '<div class="row"><div><h1>Academic Knowledge Graph</h1><p>' +
      esc(node.context) +
      '</p></div><div class="tabs">' +
      tag(r.verified + " / " + r.topics + " verified") +
      tag(r.gaps + " gaps") +
      tag(r.drafts + " drafts") +
      tag(r.sources + " sourced") +
      '</div></div><div class="tabs">' +
      tabs
        .map((t) =>
          btn(t, "tab:" + tabs.indexOf(t), t === tab ? "primary" : ""),
        )
        .join("") +
      '</div><div class="row card"><input type="search" id="topicFilter" aria-label="Filter topics" placeholder="Find a topic across courses"><select id="target" aria-label="Target topic"></select></div><p role="status"></p>' +
      [graph, relationships, path, review, compare, chat][tabs.indexOf(tab)]();
    const target = find("#target");
    const filter = () => {
      const q = find("#topicFilter").value.toLowerCase();
      target.innerHTML =
        '<option value="">Select a topic</option>' +
        g.nodes
          .map((n, i) =>
            name(n).toLowerCase().includes(q)
              ? '<option value="' +
                i +
                '" ' +
                (n === node ? "selected" : "") +
                ">" +
                esc(name(n) + " · " + db.courses[n.ci].grade) +
                "</option>"
              : "",
          )
          .join("");
    };
    find("#topicFilter").oninput = filter;
    filter();
    target.onchange = () => {
      if (target.value !== "") select(+target.value);
    };
    if (tab === "Graph") {
      find("#mode").onchange = (e) => {
        mode = e.target.value;
        render();
      };
      find("#layout").onchange = (e) => {
        layout = e.target.value;
        render();
      };
      const request = epoch;
      import("./map.js")
        .then(({ draw }) => {
          if (epoch === request && root.isConnected)
            cy = draw(find(".network"), g, node, mode, layout, select);
        })
        .catch(report);
    }
    if (tab === "Relationships" && !proposal && writable)
      find("#to").value = String(g.nodes.findIndex((n) => n !== node));
    if (tab === "Assistant") find("#ask").onsubmit = ask;
  }
  function report(err) {
    const el = find("[role=status]");
    if (el) el.textContent = err.message;
  }
  async function ask(e) {
    e.preventDefault();
    const token = epoch,
      input = find("#question").value.trim(),
      mode = find("#response").value;
    if (!input) return;
    const b = find("#ask button");
    b.disabled = true;
    try {
      const a = await retrieve(db, cloud, g, node, input);
      if (token !== epoch) return;
      if (
        mode !== modes[0] &&
        a.passages.length &&
        confirm(
          "Send the question and selected excerpts to OpenAI for an unverified response?",
        )
      ) {
        try {
          a.ai = await synthesize(cloud, node, a, mode);
        } catch (err) {
          a.facts.push({
            label: "AI unavailable · Showing source excerpts",
            text: err.message,
          });
        }
      }
      if (token !== epoch) return;
      answer = a;
      history = [...history.slice(-4), a];
      render();
    } catch (err) {
      report(err);
    } finally {
      b.disabled = false;
    }
  }
  root.onclick = async (e) => {
    const cmd = e.target.closest("[data-ex]")?.dataset.ex;
    if (!cmd) return;
    const [a, i, j] = cmd.split(":");
    try {
      if (a === "pick") return select(+i);
      if (a === "tab") {
        tab = tabs[i];
        proposal = null;
        return render();
      }
      if (a === "source")
        return open(
          node,
          db.courses[node.ci].sources.indexOf(node.evidence[i]),
        );
      if (a === "cite") {
        const r = history[i].passages[j];
        return open(node, r.si, r.ordinal);
      }
      if (a === "edit") return open(node);
      if (a === "fit") return cy?.fit(undefined, 22);
      if (a === "full")
        return document.fullscreenElement
          ? await document.exitFullscreen()
          : await root.requestFullscreen();
      if (a === "in" || a === "out")
        return cy?.zoom(cy.zoom() * (a === "in" ? 1.25 : 0.8));
      if (!writable) return;
      if (a === "reverse") {
        const x = find("#from"),
          y = find("#to");
        [x.value, y.value] = [y.value, x.value];
        return;
      }
      if (a === "semantic") {
        if (
          !confirm(
            "Download the configured embedding model if needed and compare up to 500 workspace topics on this device?",
          )
        )
          return;
        const current = epoch;
        controller?.abort();
        controller = new AbortController();
        const signal = controller.signal;
        if (cloud.user) await cloud.checkAccess();
        const used = new Set([
          node.id,
          ...candidates(g, node).map((x) => x.to),
          ...g.all
            .filter((e) => [e.from, e.to].includes(node.id))
            .flatMap((e) => [e.from, e.to]),
        ]);
        const docs = g.nodes
          .filter((n) => !used.has(n.id))
          .slice(0, 500)
          .map((n) => ({
            id: n.id,
            title: n.title,
            text: [n.chapter, n.verified?.definition, n.outcome]
              .filter(Boolean)
              .join(" "),
          }));
        if (!docs.length)
          throw Error("All available topics are already linked or proposed.");
        const matches = await rankVectors(
          docs,
          node.title + " " + (node.verified?.definition || node.outcome || ""),
          g.owner,
          (msg) => {
            if (!signal.aborted) find("[role=status]").textContent = msg;
          },
          signal,
        );
        if (current !== epoch) return;
        semantic = matches
          .slice(0, 5)
          .map(({ d }) => ({
            from: node.id,
            to: d.id,
            type: "RELATED_TO",
            method: "Semantic similarity · unverified",
          }));
        render();
        find("[role=status]").textContent =
          semantic.length +
          " semantic candidates from " +
          docs.length +
          " topics.";
        return;
      }
      if (a === "clear") {
        proposal = null;
        return render();
      }
      if (a === "review" || a === "suggest" || a === "equiv") {
        proposal =
          a === "review"
            ? g.all[i]
            : a === "suggest"
              ? [...candidates(g, node), ...semantic][i]
              : {
                  from: node.id,
                  to: overlaps(g, node)[i].n.id,
                  type: "EQUIVALENT_TO",
                  method: "Matching title",
                };
        tab = "Relationships";
        return render();
      }
      if (a === "classify") {
        const key = overlaps(g, node)[i].reviewKey;
        db.conflicts ??= [];
        db.conflicts.unshift({
          key,
          owner: g.owner,
          actor: cloud.user?.uid || "local",
          label: find("#conflict" + i).value,
          at: new Date().toISOString(),
        });
      } else if (a === "draft") {
        const references = answer.ai.citations.map(
          (n) => answer.passages[n - 1],
        );
        saveVersion(
          db.courses[node.ci],
          {
            chapter: node.chapter,
            topic: node.title,
            definition: "",
            explanation: answer.ai.answer,
            example: "",
            references,
          },
          cloud,
          "Assistant draft",
        );
        tab = "Review";
      } else if (a === "retire") recordEdge(db, cloud, g.all[i], "retired");
      else if (["approve", "reject", "propose"].includes(a)) {
        recordEdge(
          db,
          cloud,
          {
            ...proposal,
            from: g.nodes[+find("#from").value]?.id,
            to: g.nodes[+find("#to").value]?.id,
            type: find("#kind").value,
            evidence: find("#reason").value,
          },
          { approve: "approved", reject: "rejected", propose: "pending" }[a],
        );
      } else return;
      commit();
    } catch (err) {
      report(err);
    }
  };
  render();
  return () => {
    controller?.abort();
    epoch++;
    cy?.destroy();
  };
}
