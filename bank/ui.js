import { contentUI } from "./content.js";
import { instances, readFile, exportFile, sanitize } from "./exchange.js";
import { job } from "./service.js";
import { rankVectors } from "../brain/vector.js";
import { transition, verify, solve } from "./verify.js";
import { plan, batch, generateAI } from "./generation.js";
import {
  formats,
  levels,
  blooms,
  topics,
  display,
  uid,
  canEdit,
} from "./model.js";
import { create, filter, available, coverage, current } from "./service.js";
import "./ui.css";
export function mountBank(root, { c, cloud, esc, field, form, save, state }) {
  const $ = (s) => root.querySelector(s);
  const qid = (id) => c.questions.find((q) => q.id === id);
  const rows = topics(c),
    all = c.questions,
    options = rows.map((t) => t.chapter + " / " + t.topic);
  const btn = (name, cmd, style = "") =>
    '<button type="button" class="' +
    style +
    '" data-q="' +
    esc(cmd) +
    '">' +
    esc(name) +
    "</button>";
  const choices = (name, arr, value = "") =>
    field(name, name, value, ["All", ...new Set(arr)], false);
  const pill = (value, green = false) =>
    '<span class="pill ' + (green ? "ok" : "") + '">' + esc(value) + "</span>";
  const types = [
    ...new Set([...formats, ...all.map((q) => q.type).filter(Boolean)]),
  ];
  const opt = (k, l, v = "", type = "text") => field(k, l, v, type, false);
  const topicField = (q = {}) =>
    field(
      "mapping",
      "Unit / topic",
      q.topic
        ? q.chapter + " / " + q.topic
        : options.find((t) => t.startsWith(q.chapter + " / ")),
      options,
    );
  const mapping = (d) => rows[options.indexOf(d.mapping)];
  const table = (labels, body) =>
    '<div class="scroll"><table><thead><tr>' +
    labels.map((l) => "<th>" + esc(l) + "</th>").join("") +
    "</tr></thead><tbody>" +
    body +
    "</tbody></table></div>";
  const list = (arr, fn) => arr.map(fn).join("") || "<p>No records yet.</p>";
  const published = available(c);
  if (cloud.role === "Viewer") {
    root.innerHTML =
      "<h1>Question Bank</h1><p>Faculty access is required to view assessment materials.</p>";
    return;
  }
  const tabs = [
    "Explorer",
    "Moderation",
    "Coverage",
    "Collections",
    "Previous papers",
    "Content Studio",
    "History",
  ];
  const tab = state.tab || tabs[0];
  const intro =
    '<div class="row"><div><h1>Question Bank</h1><p>' +
    esc(c.subject + " · " + c.grade + " · " + c.section) +
    '</p></div><div class="tabs">' +
    btn("Import", "import") +
    btn("Templates", "template") +
    btn("Generate", "generate") +
    btn("Add question", "new", "primary") +
    "</div></div>";
  const stats =
    '<div class="metrics">' +
    [
      ["Total versions", all.length],
      ["Published", published.length],
      ["Awaiting review", all.filter((q) => q.status === "In review").length],
      ["Uncovered topics", coverage(c).filter((x) => !x.count).length],
    ]
      .map(
        ([name, n], i) =>
          '<div class="tint t' +
          i +
          '"><div>' +
          name +
          "<strong>" +
          n +
          "</strong></div></div>",
      )
      .join("") +
    "</div>";
  root.innerHTML =
    intro +
    stats +
    '<div class="tabs">' +
    tabs.map((t) => btn(t, "tab:" + t, t === tab ? "primary" : "")).join("") +
    '</div><section class="card" id="work"></section>';
  const work = $("#work");
  const go = (next = {}) => {
    Object.assign(state, next);
    mountBank(root, { c, cloud, esc, field, form, save, state });
  };
  const selection = (state.selection ??= new Set());
  function template() {
    form(
      "Parameterized questions",
      topicField() +
        field("kind", "Template", "Linear equation", [
          "Linear equation",
          "Percentage",
          "Mean",
          "Simple interest",
        ]) +
        field("seed", "Seed", 17, "number") +
        field("bound", "Maximum parameter", 10, "number") +
        field("count", "Count", 5, "number"),
      (d) => {
        const group = uid(),
          generated = instances(+d.seed, +d.count, +d.bound, d.kind);
        if (generated.some((t) => all.some((q) => q.text === t.text)))
          throw Error("A question already exists. Change the seed or bounds.");
        for (const t of generated)
          create(
            c,
            {
              ...t,
              ...mapping(d),
              templateId: group,
              origin: "Template",
              marks: 2,
              minutes: 3,
              level: "Medium",
              bloom: "Apply",
              language: "English",
              type: "Numerical",
            },
            cloud,
          );
        c.templates ??= [];
        c.templates.unshift({ ...d, id: group });
        job(c, cloud, d.kind + " · seed " + d.seed, generated.length);
        Object.assign(state, { tab: "Explorer", detail: null, page: 0 });
      },
      "Create instances",
    );
  }
  function importPaper() {
    form(
      "Import and map questions",
      topicField() +
        opt("exam", "Exam name and year") +
        opt(
          "file",
          "Numbered PDF, DOCX, TXT or CSV, JSON, XLSX under 2 MiB",
          "",
          "file",
        ) +
        opt(
          "lines",
          "Or paste rows · question | answer | marks | difficulty",
          "",
          "area",
        ) +
        '<label class="authz"><input type="checkbox" required>I am authorized to import this material.</label><p>Each record starts as a draft. Review individual topic mappings and answers before publication.</p>',
      async (d) => {
        const items = d.file.size
          ? await readFile(d.file)
          : sanitize(
              d.lines
                .trim()
                .split("\n")
                .map((line) => {
                  const [text, answer, marks, level] = line
                    .split("|")
                    .map((s) => s.trim());
                  return { text, answer, marks, level };
                }),
            );
        const ids = items.map(
          (r) =>
            create(
              c,
              {
                ...r,
                ...mapping(d),
                exam: d.exam || r.exam,
                origin: "Imported",
                filename: d.file.name,
              },
              cloud,
            ).id,
        );
        job(
          c,
          cloud,
          "Import · " + (d.exam || d.file.name || "Text"),
          ids.length,
          { ids },
        );
        Object.assign(state, { tab: "Explorer", detail: null, page: 0 });
      },
      "Import drafts",
    );
  }
  function collection() {
    const ids = published.filter((q) => selection.has(q.id)).map((q) => q.id);
    if (!ids.length) throw Error("Select published questions first.");
    form(
      "Save collection",
      field("name", "Collection name") +
        "<p>" +
        ids.length +
        " published versions selected</p>",
      (d) => {
        c.collections ??= [];
        c.collections.unshift({ id: uid(), name: d.name, ids });
        selection.clear();
        state.tab = "Collections";
      },
    );
  }
  function generator() {
    if (!rows.length) throw Error("Add curriculum topics first.");
    form(
      "Generate from Academic Brain",
      topicField() +
        '<div class="grid">' +
        field("mode", "Method", "Source extract", [
          "Source extract",
          "AI-assisted",
        ]) +
        field("type", "Format", "Short answer", types) +
        field("amount", "Target count", 3, "number") +
        field("marks", "Marks per question", 2, "number") +
        field("level", "Difficulty", "Easy", levels) +
        field("bloom", "Bloom’s taxonomy", "Understand", blooms) +
        field("language", "Language", "English") +
        '</div><div id="forecast"></div><p>Source extract uses up to three English prompts with verbatim approved material. AI-assisted sends the selected knowledge and settings to OpenAI. Costs depend on your configured model.</p>',
      async (d) => {
        if (+d.marks < 1 || +d.marks > 1000)
          throw Error("Use positive marks up to 1000.");
        const t = mapping(d);
        const created = await batch(c, t, d, cloud);
        Object.assign(state, { tab: "History", detail: null, page: 0 });
      },
      "Generate drafts",
    );
    const f = document.querySelector("dialog form");
    function update() {
      const d = Object.fromEntries(new FormData(f));
      try {
        const p = plan(c, mapping(d), d.type, d.amount, cloud, d);
        f.querySelector("#forecast").textContent =
          (p.k ? "Approved knowledge" : "Missing approved knowledge") +
          " · " +
          p.reuse +
          " reusable · " +
          p.count +
          " needed · " +
          (d.mode === "AI-assisted" && p.count
            ? "1 AI request · ~" + p.estimatedTokens + " tokens"
            : "No AI cost");
      } catch (e) {
        f.querySelector("#forecast").textContent = e.message;
      }
    }
    f.oninput = update;
    update();
  }
  function editor(q = {}, variation = false) {
    if (!rows.length) throw Error("Add a syllabus unit and topic first.");
    form(
      q.id
        ? variation
          ? "Create variation"
          : "New question revision"
        : "Question Editor",
      topicField(q) +
        '<div class="grid">' +
        field("type", "Type", q.type, types) +
        opt("custom", "Custom format") +
        field("language", "Language", q.language || "English") +
        field("level", "Difficulty", q.level || "Easy", levels) +
        field("bloom", "Bloom’s taxonomy", q.bloom || "Understand", blooms) +
        field("marks", "Marks", q.marks || 2, "number") +
        field("minutes", "Minutes", q.minutes || 3, "number") +
        "</div>" +
        field("text", "Question", q.text, "area") +
        opt(
          "options",
          "Options · one per line",
          (q.options || []).join("\n"),
          "area",
        ) +
        opt("answer", "Teacher answer · use option text for MCQs", q.answer) +
        opt("solution", "Worked solution", q.solution, "area") +
        opt("rubric", "Marking guidance", q.rubric) +
        opt("hint", "Hint", q.hint) +
        opt(
          "ledger",
          "Optional accounting entries · debit,credit per line",
          q.ledger,
          "area",
        ) +
        opt("exam", "Previous examination and year", q.exam) +
        opt("tags", "Tags", q.tags),
      (d) => {
        const { mapping: key, custom, ...data } = d;
        const t = mapping(d),
          keep = t.topic === q.topic && t.chapter === q.chapter;
        const item = create(
          c,
          {
            ...data,
            ...t,
            type: custom.trim() || d.type,
            options: d.options
              .split("\n")
              .map((x) => x.trim())
              .filter(Boolean),
            references: keep ? q.references : [],
            knowledgeId: keep ? q.knowledgeId : null,
            origin: variation ? "Variation" : "Manual",
          },
          cloud,
          q.id ? q : null,
          variation,
        );
        state.detail = item.id;
        state.tab = "Explorer";
      },
      "Save draft",
    );
  }
  function explorer() {
    work.innerHTML =
      '<div class="row">' +
      btn("Semantic search", "semantic") +
      btn("Save collection", "collection") +
      '</div><p id="semanticInfo"></p><div class="qfilters"><label>Question search<input name="Query" type="search" placeholder="Question, topic, exam…"></label>' +
      choices(
        "Unit",
        c.chapters.map((t) => t.name),
        state.chapter,
      ) +
      choices(
        "Type",
        all.map((q) => q.type),
      ) +
      choices("Difficulty", levels) +
      choices(
        "Status",
        all.map((q) => q.status),
      ) +
      '</div><section id="grid"></section>';
    function draw() {
      const value = (k) => {
        const v = $('[name="' + k + '"]').value;
        return v === "All" ? "" : v;
      };
      const found = filter(state.ranked || all, {
        query: state.ranked ? "" : value("Query"),
        chapter: value("Unit"),
        level: value("Difficulty"),
        type: value("Type"),
        status: value("Status"),
      });
      const page = state.page || 0;
      $("#grid").innerHTML =
        table(
          ["Question", "Topic", "Classification", "Status", ""],
          found
            .slice(page * 20, page * 20 + 20)
            .map(
              (q) =>
                '<tr data-row="inspect"><td>' +
                (current(c, q)
                  ? '<input type="checkbox" style="width:auto" aria-label="Select question" data-select="' +
                    esc(q.id) +
                    '" ' +
                    (selection.has(q.id) ? "checked" : "") +
                    "> "
                  : "") +
                "<b>" +
                esc(q.text.slice(0, 160)) +
                "</b><br><small>" +
                esc(q.type + " · " + q.marks + " marks · v" + q.version) +
                "</small></td><td>" +
                esc(q.topic || q.chapter) +
                "</td><td>" +
                esc(q.level) +
                "<br>" +
                esc(q.bloom) +
                "</td><td>" +
                pill(
                  q.approved && !current(c, q) ? "Reassess" : q.status,
                  current(c, q),
                ) +
                "</td><td>" +
                btn("Inspect", "view:" + q.id) +
                "</td></tr>",
            )
            .join(""),
        ) +
        '<div class="row"><small>' +
        found.length +
        " results · page " +
        (page + 1) +
        '</small><div class="tabs">' +
        (page ? btn("Previous", "prev") : "") +
        ((page + 1) * 20 < found.length ? btn("Next", "next") : "") +
        "</div></div>";
    }
    $(".qfilters").oninput = (e) => {
      if (e.target.name === "Unit") state.chapter = e.target.value;
      if (e.target.name === "Query") {
        state.ranked = null;
        $("#semanticInfo").textContent = "";
      }
      state.page = 0;
      draw();
    };
    state.draw = draw;
    draw();
  }
  function inspector(q) {
    work.innerHTML =
      '<div class="row">' +
      btn("Back to questions", "tab:Explorer") +
      pill(q.status, q.approved) +
      '</div><div class="qsplit"><section><h2>' +
      esc(q.chapter + " · " + (q.topic || "Unmapped")) +
      "</h2><p>" +
      esc(
        [
          q.type,
          q.level,
          q.bloom,
          q.language,
          q.marks + " marks",
          q.origin,
        ].join(" · "),
      ) +
      "</p><article>" +
      esc(display(q)) +
      "</article><h3>Teacher key</h3><article>" +
      esc(
        [q.answer, q.solution, q.rubric, q.hint].filter(Boolean).join("\n") ||
          "No answer supplied",
      ) +
      '</article><div class="tabs">' +
      btn("Edit revision", "edit:" + q.id) +
      btn("Create variation", "vary:" + q.id) +
      '</div><section id="actions"></section></section><section><h2>Version history</h2>' +
      list(
        all.filter((x) => x.family === q.family),
        (v) =>
          "<div>" +
          btn("v" + v.version + " · " + v.status, "view:" + v.id, "link") +
          list(
            v.events || [],
            (e) =>
              "<p>" +
              esc([e.status, e.actor, e.at, e.note].join(" · ")) +
              "</p>",
          ) +
          "</div>",
      ) +
      '<section id="report"></section></section></div>';
    const labels = {
      Validated: "Run validation",
      "In review": "Submit for review",
      Approved: "Approve question",
      Correction: "Request correction",
      Rejected: "Reject",
      Published: "Publish",
      Archived: "Archive",
    };
    const next = {
      Draft: ["Validated", "Archived"],
      Failed: ["Validated", "Archived"],
      Validated: ["In review", "Archived"],
      "In review": ["Approved", "Correction", "Rejected"],
      Approved: ["Published", "Correction"],
      Published: ["Archived"],
      Correction: ["Archived"],
    };
    const report = q.report || verify(c, q);
    $("#report").innerHTML =
      "<h2>Verification report</h2><small>" +
      esc(
        (q.report ? "Recorded" : "Preview") +
          " · " +
          report.at +
          " · v" +
          report.validator,
      ) +
      "</small>" +
      report.checks
        .map(
          (x) =>
            '<div class="check ' +
            (x.status === "Fail" ? "fail" : "") +
            '"><b>' +
            esc(x.method) +
            "</b> · " +
            esc(x.status) +
            "<small>" +
            esc(x.detail) +
            "</small></div>",
        )
        .join("") +
      report.matches
        .map((m) =>
          btn(
            "Compare · " + (qid(m.id)?.text || "Missing").slice(0, 55),
            "compare:" + m.id,
            "link",
          ),
        )
        .join("");
    $("#actions").innerHTML =
      "<h3>Source evidence</h3>" +
      list(
        q.references || [],
        (r) =>
          "<details><summary>" +
          esc(r.source + " · " + (r.page || r.section)) +
          "</summary>" +
          esc(r.excerpt) +
          "</details>",
      ) +
      '<div class="tabs">' +
      btn("Solve supported maths", "solve:" + q.id) +
      btn("AI solution", "solution:" + q.id) +
      "</div>" +
      opt("review", "Faculty comments") +
      '<div class="tabs">' +
      (next[q.status] || [])
        .map((v, i) =>
          btn(labels[v], "move:" + q.id + ":" + v, i === 0 ? "primary" : ""),
        )
        .join("") +
      "</div>";
  }
  if (tab === "Explorer") {
    if (qid(state.detail)) inspector(qid(state.detail));
    else explorer();
  }
  if (tab === "Moderation")
    work.innerHTML =
      "<h2>Faculty moderation</h2>" +
      list(
        all.filter((q) =>
          [
            "In review",
            "Validated",
            "Approved",
            "Failed",
            "Correction",
          ].includes(q.status),
        ),
        (q) =>
          '<div class="row item"><b>' +
          esc(q.text) +
          "</b>" +
          pill(q.status) +
          btn("Review", "view:" + q.id) +
          "</div>",
      );
  if (tab === "Coverage")
    work.innerHTML = table(
      ["Unit / topic", "Published", "Marks", "Levels", "Formats"],
      coverage(c)
        .map(
          (r, i) =>
            '<tr data-row="link"><td>' +
            btn(r.chapter + " / " + r.topic, "coverage:" + i, "rowLink") +
            "</td><td>" +
            r.count +
            "</td><td>" +
            r.marks +
            "</td><td>" +
            r.levels +
            "</td><td>" +
            esc(r.types.join(", ") || "Missing") +
            "</td></tr>",
        )
        .join(""),
    );
  if (tab === "Collections")
    work.innerHTML =
      "<h2>Published question collections</h2>" +
      list(
        c.collections || [],
        (v, i) =>
          '<div class="row item"><div><b>' +
          esc(v.name) +
          "</b><p>" +
          v.ids.length +
          " selected versions</p></div>" +
          btn("Export", "export:" + i) +
          "</div>",
      );
  if (tab === "Previous papers")
    work.innerHTML =
      "<h2>Examination history</h2>" +
      list(
        all.filter((q) => q.exam && !q.parent),
        (q) =>
          '<div class="item"><b>' +
          esc(q.exam) +
          "</b> · " +
          esc(q.topic) +
          " · " +
          esc(q.marks) +
          " marks " +
          (q.sourcePage ? " · page " + esc(q.sourcePage) : "") +
          btn(q.text, "view:" + q.id, "link") +
          "</div>",
      );
  const resourceAction =
    tab === "Content Studio"
      ? contentUI({
          c,
          cloud,
          work,
          btn,
          esc,
          form,
          field,
          topicField,
          mapping,
          pill,
          list,
          save,
        })
      : null;
  if (tab === "History")
    work.innerHTML = list(
      c.bankJobs || [],
      (j) =>
        '<div class="item"><b>' +
        esc(j.label) +
        "</b> · " +
        esc(j.count) +
        " records<p>" +
        esc(
          [
            j.createdAt,
            j.actor,
            j.usage?.model,
            j.usage?.tokens != null ? j.usage.tokens + " tokens" : "",
            j.remaining != null ? j.remaining + " still needed" : "",
          ]
            .filter(Boolean)
            .join(" · "),
        ) +
        "</p></div>",
    );
  root.onchange = (e) => {
    const id = e.target.dataset.select;
    if (id) {
      if (e.target.checked) selection.add(id);
      else selection.delete(id);
    }
  };
  root.onclick = async (e) => {
    const cmd = e.target.closest("[data-q]")?.dataset.q;
    if (!cmd) return;
    const [a, id, to] = cmd.split(":"),
      q = qid(id);
    try {
      canEdit(cloud);
      if (a === "coverage") {
        const r = rows[Number(id)];
        const items = published.filter(
          (item) => item.chapter === r.chapter && item.topic === r.topic,
        );
        return form(
          r.chapter + " / " + r.topic,
          items.length
            ? items
                .map(
                  (item) =>
                    "<article><b>" +
                    esc(display(item)) +
                    "</b><p>" +
                    esc(
                      [item.level, item.type, item.marks + " marks"].join(
                        " · ",
                      ),
                    ) +
                    "</p></article>",
                )
                .join("")
            : "<p>No published questions for this topic.</p>",
        );
      }
      if (a === "move") {
        transition(c, q, to, cloud, $("[name=review]").value);
        save();
      }
      if (a === "compare") {
        form(
          "Compare questions",
          [qid(state.detail), q]
            .filter(Boolean)
            .map(
              (x) =>
                "<article>" + esc(display(x)) + "</article>" + esc(x.answer),
            )
            .join("<hr>"),
        );
      }
      if (a === "solve" || a === "solution") {
        let answer, solution;
        if (a === "solve") {
          const m = solve(q.text);
          if (!m)
            throw Error("No supported deterministic solver for this question.");
          answer = m.result + (m.unit ? " " + m.unit : "");
          solution = m.solution;
        } else {
          if (
            !confirm(
              "Send this question and its options to OpenAI for a draft answer?",
            )
          )
            return;
          const result = await generateAI(cloud, "solution", {
            text: display(q),
            language: q.language,
          });
          answer = result.data.answer;
          solution = result.data.solution;
          job(c, cloud, "AI solution · " + q.topic, 1, {
            usage: result.usage,
            questionId: q.id,
          });
          save();
        }
        editor({ ...q, answer, solution });
      }
      if (resourceAction && a !== "tab") await resourceAction(a, id);
      if (a === "collection") collection();
      if (a === "template") template();
      if (a === "import") importPaper();
      if (a === "export") {
        const item = c.collections[+id],
          items = item.ids.map((v) => published.find((q) => q.id === v));
        if (items.some((x) => !x))
          throw Error(
            "A question was superseded, archived or needs reassessment. Create an updated collection.",
          );
        form(
          "Export collection",
          field("format", "Format", "DOCX", ["DOCX", "JSON", "XLSX", "CSV"]) +
            field("audience", "Audience", "Student", [
              "Student",
              "Teacher key",
            ]),
          async (d) => {
            const file = await exportFile(
              items,
              d.format,
              d.audience === "Teacher key",
            );
            const link = document.createElement("a");
            link.href = URL.createObjectURL(file);
            link.download = item.name + "." + d.format.toLowerCase();
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 5000);
            job(
              c,
              cloud,
              "Export · " + item.name + " · " + d.audience,
              items.length,
            );
          },
          "Download",
        );
      }
      if (a === "semantic") {
        const text = $("[name=Query]").value.trim(),
          status = $("#semanticInfo");
        if (!text) throw Error("Enter a query first.");
        if (cloud.user) await cloud.checkAccess();
        const selected = (k) => {
          const v = $('[name="' + k + '"]').value;
          return v === "All" ? "" : v;
        };
        const subset = filter(all, {
          chapter: selected("Unit"),
          level: selected("Difficulty"),
          type: selected("Type"),
          status: selected("Status"),
        });
        const found = await rankVectors(
          subset.map((v) => ({
            title: v.topic || v.chapter,
            text: v.text,
            q: v,
          })),
          text,
          cloud.owner || "local",
          (msg) => (status.textContent = msg),
          new AbortController().signal,
        );
        if (status.isConnected && $("[name=Query]").value === text) {
          state.ranked = found.map((d) => d.d.q);
          status.textContent =
            "Semantic matches · edit the query for keyword search";
          state.page = 0;
          state.draw();
        }
      }
      if (a === "generate") generator();
      if (a === "tab") go({ ranked: null, tab: id, detail: null, page: 0 });
      if (a === "view") go({ tab: "Explorer", detail: id });
      if (a === "next" || a === "prev") {
        state.page = (state.page || 0) + (a === "next" ? 1 : -1);
        state.draw();
      }
      if (["new", "edit", "vary"].includes(a)) editor(q, a === "vary");
    } catch (e) {
      alert(e.message);
    }
  };
}
