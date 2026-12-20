import { profiles, moderation } from "./analytics.js";
import { actor, canEdit, levels, blooms, formats } from "../bank/model.js";
import {
  eligible,
  letter,
  sum,
  marks,
  check,
  pattern,
  patterns,
  row,
  slots,
  start,
} from "./blueprint.js";
import { inventory, replace, validate, compare, duration } from "./engine.js";
import { allocateJob } from "./jobs.js";
import {
  escape as h,
  views,
  html,
  word,
  printHTML,
  font,
  blocks,
} from "./documents.js";
import {
  record,
  move,
  verifyLock,
  copy,
  handoff,
  windowFor,
  localAccess,
} from "./workflow.js";
import "./studio.css";

const b = (name, cmd, style = "") =>
  '<button type="button" class="' +
  style +
  '" data-exam="' +
  h(cmd) +
  '">' +
  h(name) +
  "</button>";
const bar = (...parts) => '<div class="ebar">' + parts.join("") + "</div>";
const tile = (title, body) =>
  '<div class="etile"><h3>' + h(title) + "</h3>" + body + "</div>";
const table = (heads, rows, action = "details") =>
  '<div class="escroll"><table><thead><tr>' +
  heads.map((t) => "<th>" + h(t) + "</th>").join("") +
  "</tr></thead><tbody>" +
  rows
    .map(
      (r) =>
        '<tr data-row="' +
        action +
        '"' +
        (action === "details" ? ' tabindex="0"' : "") +
        ">" +
        r.map((t) => "<td>" + t + "</td>").join("") +
        "</tr>",
    )
    .join("") +
  "</tbody></table></div>";
const download = (blob, name) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
function printPage(markup) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  frame.onload = () => {
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 60000);
  };
  frame.srcdoc = markup;
  document.body.append(frame);
}
export function mountExams(
  root,
  { c, db, cloud, field, form, save, render, state, flush },
) {
  const exams = c.exams || [],
    e = exams.find((t) => t.id === state.id),
    x = e?.config,
    s = state.s || 0,
    v = state.v || 0,
    bank = eligible(c),
    draft = e?.status === "Draft",
    set = e?.sets[s];
  const show = (data) => {
    Object.assign(state, data);
    render();
  };
  const open = (t) => {
    Object.assign(state, { id: t.id, s: 0, v: 0, tab: "Paper", message: "" });
  };
  const note = (action, text = "") => {
    record(e, cloud, action, text);
    state.message = "";
    save();
  };
  const owner = !cloud.user || cloud.role === "Owner";
  const access = cloud.user ? b("Open release", "read") : "";
  const title = "<h1>Question Paper Studio</h1>";
  const history = exams.filter((t) => t.status === "Locked");
  function screen() {
    if (cloud.role === "Viewer")
      return title + tile("Assigned examination", access);
    if (!e)
      return (
        bar(title, b("New blueprint", "new", "primary"), access) +
        "<p>" +
        h(c.institution || db.name) +
        " · " +
        h(c.subject) +
        " · " +
        h(db.year) +
        "</p>" +
        '<div class="emetrics">' +
        [
          ["Published candidates", bank.length],
          ["Examinations", exams.length],
          ["In moderation", exams.filter((t) => t.status === "Review").length],
          ["Locked sets", sum(history, (t) => t.sets.length)],
        ]
          .map(([l, n]) => tile(l, "<strong>" + n + "</strong>"))
          .join("") +
        "</div>" +
        tile(
          "Examination workspace",
          exams.length
            ? table(
                [
                  "Examination",
                  "Code",
                  "Date",
                  "Marks",
                  "Sets",
                  "Status",
                  "Actions",
                ],
                exams.map((t, i) => [
                  h(t.config.title),
                  h(t.config.code),
                  h(t.config.date),
                  t.config.total,
                  t.sets.length,
                  h(t.status),
                  bar(
                    b("Edit / view", "open:" + i),
                    b("Reuse blueprint", "copy:" + i),
                  ),
                ]),
                "exam",
              )
            : "<p>Create a blueprint from published questions. Set a target, add sections and check supply before generating.</p>",
        ) +
        "<h3>Classic papers</h3>"
      );
    const issues = set ? validate(c, e) : check(e);
    const stock = inventory(c, e);
    const groups = (key) =>
      [...new Set(e.rows.map((r) => r[key]))]
        .map((k) => {
          const n = sum(
            e.rows.filter((r) => r[key] === k),
            marks,
          );
          return (
            '<div class="escore"><span>' +
            h(k) +
            "</span><b>" +
            n +
            ' marks</b></div><progress max="' +
            x.total +
            '" value="' +
            n +
            '"></progress>'
          );
        })
        .join("");
    const stats = moderation(exams);
    const controls = {
      Draft: ["Submit"],
      Review: ["Return", "Approve"],
      Returned: ["Revise"],
      Approved: ["Lock"],
      Locked: [],
    }[e.status];
    const header =
      bar(
        b("‹ Exams", "back"),
        title,
        '<span class="pill">' + h(e.status) + " · v" + e.version + "</span>",
        ...controls.map((a) => b(a, "move:" + a, "primary")),
      ) +
      bar(
        ...["Paper", "Blueprint", "Compare", "Moderation"].map((t) =>
          b(t, "tab:" + t, state.tab === t ? "primary" : ""),
        ),
        draft ? b("Configure", "config") : "",
        draft ? b("Check feasibility", "check") : "",
        draft ? b("Generate sets", "generate", "primary") : "",
        draft && set ? b("Regenerate unlocked", "refresh") : "",
      ) +
      (state.message
        ? '<p class="estatus" role="status">' + h(state.message) + "</p>"
        : "") +
      (issues.length
        ? '<p class="ealert">' + h(issues.join(" ")) + "</p>"
        : "");
    const side =
      tile(
        "Examination",
        "<b>" +
          h(x.title) +
          "</b><p>" +
          h(x.institution) +
          " · " +
          h(x.subject) +
          " · " +
          h(x.grade) +
          "</p><p>" +
          h(x.date) +
          " · " +
          x.duration +
          " min · " +
          h(x.language) +
          "</p>" +
          h(x.code) +
          " · " +
          x.copies +
          " planned sets",
      ) +
      tile("Chapter weightage", groups("chapter")) +
      tile("Difficulty distribution", groups("level"));
    const live = tile(
      "Blueprint validation",
      "<strong>" +
        sum(e.rows, marks) +
        " / " +
        x.total +
        "</strong> marks<p>" +
        (issues.length
          ? "Needs correction"
          : set
            ? "Checks passed · " + duration(e, set) + " min estimated"
            : "Structure valid · check supply") +
        "</p>" +
        table(
          ["Section", "Stock", "Minimum"],
          stock.map(({ pool, required }, i) => [
            b(e.rows[i].section, "stock:" + i, "rowLink"),
            pool.length,
            required,
          ]),
          "link",
        ) +
        "<small>Stock can be shared across rows. Check feasibility for a joint allocation.</small>",
    );
    if (state.tab === "Blueprint" || (!set && state.tab === "Paper"))
      return (
        header +
        tile(
          "Blueprint matrix",
          bar(
            draft ? b("Add row", "add") : "",
            draft ? b("Load pattern", "pattern") : "",
            "<small>Rows define exact chapter, difficulty and format targets.</small>",
          ) +
            table(
              [
                "Section",
                "Chapter",
                "Format",
                "Level",
                "Bloom",
                "Offered",
                "Attempt",
                "Each",
                "Total",
                "",
              ],
              e.rows.map((r, i) => [
                h(r.section),
                h(r.chapter + (r.topic ? " / " + r.topic : "")),
                h(r.type),
                h(r.level),
                h(r.bloom),
                r.count + (r.or ? " × 2" : " "),
                r.take,
                r.marks,
                marks(r),
                draft
                  ? bar(
                      b("Edit", "row:" + i),
                      b("Remove", "remove:" + i),
                      i ? b("↑", "up:" + i) : "",
                    )
                  : "",
              ]),
              draft ? "edit" : "details",
            ),
        ) +
        '<div class="egrid"><div>' +
        side +
        "</div>" +
        live +
        tile(
          "Assembly rules",
          "<p>Maximum pair overlap " +
            x.overlap +
            "% · duration difference ≤ " +
            x.tolerance +
            " min</p><p>Use equal-mark OR pairs or choose a required count within one row. Attempted marks determine the total.</p><p>" +
            h(x.instructions) +
            "</p>",
        ) +
        "</div>"
      );
    if (state.tab === "Compare")
      return (
        header +
        tile(
          "Estimated coverage · all offered items",
          table(
            [
              "Set",
              "Topics",
              "Bloom",
              "Formats",
              "Referenced",
              "Worked solutions",
              "Custom rubrics",
            ],
            profiles(e).map((p, i) => [
              b("Set " + p.set, "paperSet:" + i, "rowLink"),
              h(p.topic),
              h(p.bloom),
              h(p.type),
              p.referenced,
              p.solutions,
              p.steps,
            ]),
            "link",
          ) +
            "<small>These are structural measures. No learner performance data has been used.</small>",
        ) +
        tile(
          "Set equivalence",
          set
            ? table(
                [
                  "Set",
                  "Offered",
                  "Attempted marks",
                  "Estimated time",
                  "Locked questions",
                ],
                e.sets.map((a, i) => [
                  b("Set " + letter(i), "paperSet:" + i, "rowLink"),
                  a.length,
                  sum(e.rows, marks),
                  duration(e, a) + " min",
                  a.filter((q) => q.locked).length,
                ]),
                "link",
              ) +
                table(
                  ["Sets", "Shared", "Overlap", "Time difference"],
                  compare(e).map((p) => [
                    p.pair,
                    p.common,
                    p.percent.toFixed(1) + "%",
                    p.delta + " min",
                  ]),
                ) +
                "<p>Limits · " +
                x.overlap +
                "% overlap and " +
                x.tolerance +
                " minutes. All sets use the same blueprint.</p>"
            : "Generate sets to compare.",
        ) +
        tile(
          "Question usage across locked sets",
          table(
            ["Question", "Appearances"],
            [
              ...history
                .flatMap((t) => t.sets.flat())
                .reduce(
                  (m, q) => m.set(q.text, (m.get(q.text) || 0) + 1),
                  new Map(),
                ),
            ].map(([text, count]) => [h(text), count]),
          ),
        )
      );
    if (state.tab === "Moderation")
      return (
        header +
        tile(
          "Review and release",
          (!cloud.user
            ? "<p>Local practice workspace · single-user review. No remote release.</p>"
            : "") +
            "<p>" +
            h(e.status) +
            " · " +
            h(e.id) +
            "</p>" +
            (e.digest ? "<small>" + h(e.digest) + "</small>" : "") +
            (e.status === "Locked"
              ? bar(
                  owner ? b("Schedule release", "schedule") : "",
                  e.release && owner ? b("Withdraw", "withdraw") : "",
                  b("ERP manifest", "erp"),
                  access,
                ) +
                (e.release
                  ? "<p>Set " +
                    letter(e.release.index) +
                    " · " +
                    h(e.release.recipient) +
                    " · " +
                    new Date(e.release.from).toLocaleString() +
                    " – " +
                    new Date(e.release.to).toLocaleString() +
                    "</p>"
                  : "") +
                (!cloud.user && localAccess(e, "local")
                  ? b("Open local release", "local")
                  : "")
              : "") +
            bar(
              ...(e.history || []).map((r, i) =>
                b("Review v" + r.version, "past:" + i),
              ),
            ),
        ) +
        tile(
          "Course moderation",
          stats.decisions +
            " decisions · " +
            stats.returned +
            " returns · mean review time " +
            (stats.meanMinutes == null
              ? "unavailable"
              : stats.meanMinutes.toFixed(1) + " min"),
        ) +
        tile(
          "Audit trail",
          table(
            ["Date", "Version", "Actor", "Action", "Notes"],
            e.events
              .slice()
              .reverse()
              .map((t) => [
                h(new Date(t.at).toLocaleString()),
                t.version,
                h(t.actor),
                h(t.action),
                h(t.note),
              ]),
          ),
        )
      );
    const tools = bar(
      ...e.sets.map((a, i) =>
        b("Set " + letter(i), "set:" + i, s === i ? "primary" : ""),
      ),
      ...views.map((name, i) => b(name, "view:" + i, v === i ? "primary" : "")),
    );
    const files =
      e.status === "Locked"
        ? bar(
            b("Print / PDF", "print"),
            b("Print all sets", "allprint"),
            b("Word document", "word"),
            b("All Word files", "bundle"),
          )
        : "<small>Lock the approved version to export.</small>";
    const editor = draft
      ? tile(
          "Question controls",
          set
            .map(
              (q, k) =>
                '<div class="econtrol"><b>' +
                h(q.text) +
                "</b>" +
                bar(
                  b(q.locked ? "Unlock" : "Pin", "pin:" + k),
                  q.locked ? "" : b("Replace", "replace:" + k),
                  b("Rubric", "rubric:" + k),
                ) +
                "</div>",
            )
            .join(""),
        )
      : "";
    return (
      header +
      tools +
      '<div class="egrid"><div>' +
      side +
      "</div><div>" +
      files +
      '<div class="epage" style="font-family:' +
      font(x) +
      ";font-size:" +
      Number(x.size) +
      'pt">' +
      html(e, s, views[v]) +
      "</div></div><div>" +
      live +
      editor +
      "</div></div>"
    );
  }
  root.innerHTML = screen();

  function resetRows(rows) {
    if (e.sets.flat().some((q) => q.locked))
      throw Error("Unlock pinned questions before restructuring.");
    e.rows = rows;
    e.sets = [];
    state.s = 0;
    state.tab = "Blueprint";
    state.message = "";
    record(e, cloud, "Blueprint changed");
  }
  function configure() {
    const fields = [
      ["institution", "Institution"],
      ["title", "Exam title"],
      ["year", "Academic year"],
      ["grade", "Class / programme"],
      ["code", "Exam code"],
      ["date", "Exam date", "date"],
      ["duration", "Minutes", "number"],
      ["total", "Marks", "number"],
      ["copies", "Sets (1–8)", "number"],
      ["overlap", "Overlap limit %", "number"],
      ["tolerance", "Time difference (min)", "number"],
      ["language", "Language"],
      ["seed", "Selection seed", "number"],
      ["paper", "Page", ["A4", "Letter"]],
      ["font", "Typeface", ["Georgia", "Arial", "Times New Roman"]],
      ["size", "Text size", "number"],
      ["numbering", "Numbering", ["Continuous", "Per section"]],
      ["instructions", "Instructions", "area"],
    ];
    form(
      "Configure examination",
      '<div class="grid">' +
        fields.map(([k, l, t]) => field(k, l, x[k], t)).join("") +
        field("grounded", "Require references", x.grounded ? "Yes" : "No", [
          "No",
          "Yes",
        ]) +
        "</div>",
      (d) => {
        for (const [k, , t] of fields) if (t === "number") d[k] = +d[k];
        d.grounded = d.grounded === "Yes";
        if (
          d.copies < e.sets.length &&
          e.sets
            .slice(d.copies)
            .flat()
            .some((q) => q.locked)
        )
          throw Error("Unlock the removed sets first.");
        Object.assign(x, d);
        state.message = "";
        record(e, cloud, "Configuration updated");
      },
    );
  }
  function editRow(i) {
    const r = e.rows[i] || {
      ...row(
        bank[0] || {
          chapter: c.chapters[0].name,
          type: "Short answer",
          level: "Easy",
          marks: 1,
        },
      ),
      section: letter(e.rows.length % 26),
    };
    form(
      "Section rules",
      '<div class="grid">' +
        field("section", "Section", r.section) +
        field(
          "chapter",
          "Chapter",
          r.chapter,
          c.chapters.map((t) => t.name),
        ) +
        field("topic", "Topic (optional)", r.topic || "", "text", false) +
        field("type", "Question format", r.type, [
          ...new Set([...formats, ...bank.map((q) => q.type)]),
        ]) +
        field("level", "Difficulty", r.level, levels) +
        field("bloom", "Bloom", r.bloom, ["Any", ...blooms]) +
        field("marks", "Marks each", r.marks, "number") +
        field("count", "Offered slots", r.count, "number") +
        field("take", "Required slots", r.take, "number") +
        field("or", "OR pairs", r.or ? "Yes" : "No", ["No", "Yes"]) +
        field(
          "instructions",
          "Section instructions",
          r.instructions,
          "area",
          false,
        ) +
        "</div>",
      (d) => {
        const rows = structuredClone(e.rows);
        rows[i] = {
          ...d,
          count: +d.count,
          take: +d.take,
          marks: +d.marks,
          or: d.or === "Yes",
        };
        resetRows(rows);
      },
    );
  }
  root.onclick = async (ev) => {
    const button = ev.target.closest("[data-exam]");
    if (!button || button.disabled) return;
    const [a, k] = button.dataset.exam.split(":"),
      i = +k;
    button.disabled = true;
    try {
      if (a === "read") {
        const id = prompt("Release ID");
        if (id) {
          const result = await cloud.readExam(id);
          printPage(
            printHTML(
              result.layout,
              result.lines.map((t) => "<p>" + h(t) + "</p>").join(""),
            ),
          );
        }
        return;
      }
      canEdit(cloud);
      if (a === "new" || a === "copy") {
        const t = a === "new" ? start(c, db, cloud) : copy(exams[i], cloud);
        c.exams ??= [];
        c.exams.unshift(t);
        open(t);
        state.tab = "Blueprint";
        record(t, cloud, "Created");
        save();
        return;
      }
      if (a === "open") {
        open(exams[i]);
        render();
        return;
      }
      if (a === "back") return show({ id: null });
      if (a === "paperSet") return show({ tab: "Paper", s: i, v: 0 });
      if (a === "stock") {
        const { pool, required } = inventory(c, e)[i];
        const row = e.rows[i];
        return form(
          row.section + " · " + row.chapter,
          "<p>" +
            h(
              [row.topic, row.type, row.level, row.bloom]
                .filter(Boolean)
                .join(" · "),
            ) +
            "</p><p>" +
            pool.length +
            " available · " +
            required +
            " required</p>" +
            pool.map((q) => "<article>" + h(q.text) + "</article>").join(""),
        );
      }
      if (a === "set") return show({ s: i });
      if (a === "view") return show({ v: i });
      if (a === "tab") return show({ tab: k });
      if (a === "past")
        return form(
          "Previous version",
          '<div class="epage">' + html(e.history[i], 0, views[0]) + "</div>",
        );
      if (a === "move") {
        await flush();
        if (cloud.user) await cloud.checkAccess();
        const advance = async (note) => {
          await move(c, e, cloud, k, note);
          state.tab = "Moderation";
          state.message = "";
        };
        if (["Return", "Approve"].includes(k))
          return form(
            k + " examination",
            field("decision", "Review notes", "", "area"),
            (d) => advance(d.decision),
            "Record decision",
          );
        await advance("");
        save();
        return;
      }
      if (
        [
          "print",
          "allprint",
          "word",
          "bundle",
          "erp",
          "schedule",
          "withdraw",
          "local",
        ].includes(a)
      ) {
        await flush();
        await verifyLock(c, e, cloud);
        const name =
          x.code + "-" + letter(s) + "-v" + e.version + "-" + views[v];
        if (a === "allprint")
          printPage(
            printHTML(
              x,
              e.sets
                .map((_, j) => html(e, j, views[v]))
                .join('<div style="break-before:page"></div>'),
            ),
          );
        if (a === "print") printPage(printHTML(x, html(e, s, views[v])));
        if (a === "word") download(await word(e, s, views[v]), name + ".docx");
        if (a === "bundle") {
          const Zip = (await import("jszip")).default,
            zip = new Zip();
          for (let j = 0; j < e.sets.length; j++)
            for (const view of views)
              zip.file(
                letter(j) + "-" + view + ".docx",
                await (await word(e, j, view)).arrayBuffer(),
              );
          download(
            await zip.generateAsync({ type: "blob" }),
            x.code + "-confidential.zip",
          );
        }
        if (a === "erp")
          download(
            new Blob([JSON.stringify(handoff(e), null, 2)], {
              type: "application/json",
            }),
            x.code + ".json",
          );
        if (a === "schedule") {
          const date = (n) =>
            new Date(Date.now() + n - new Date().getTimezoneOffset() * 60000)
              .toISOString()
              .slice(0, 16);
          return form(
            "Schedule student paper",
            field("recipient", "Recipient UID", cloud.user ? "" : "local") +
              field(
                "set",
                "Set",
                letter(s),
                e.sets.map((_, j) => letter(j)),
              ) +
              field("from", "From (local time)", date(0), "datetime-local") +
              field(
                "to",
                "Until (local time)",
                date(3600000),
                "datetime-local",
              ),
            async (d) => {
              const j = d.set.charCodeAt(0) - 65,
                r = windowFor(
                  e,
                  cloud,
                  d.recipient,
                  j,
                  +new Date(d.from),
                  +new Date(d.to),
                );
              if (cloud.user)
                await cloud.scheduleExam(e.id, r, {
                  layout: { size: x.size, font: x.font, paper: x.paper },
                  lines: blocks(e, j, views[0]).map((t) => t.text),
                });
              e.release = r;
              record(e, cloud, "Scheduled", d.recipient + " · " + d.set);
            },
          );
        }
        if (a === "withdraw") {
          if (!owner) throw Error("Owner required.");
          if (cloud.user) await cloud.scheduleExam(e.id, null);
          delete e.release;
        }
        if (a === "local") {
          if (cloud.user || !localAccess(e, "local"))
            throw Error("Release window closed.");
          printPage(printHTML(x, html(e, e.release.index, views[0])));
        }
        note(a, name);
        return;
      }
      if (!draft) throw Error("Create a revision to edit.");
      if (a === "config") return configure();
      if (a === "pattern")
        return form(
          "Synthetic patterns",
          field("name", "Practice template", "Primary", Object.keys(patterns)),
          (d) => {
            const rows = pattern(d.name, c);
            resetRows(rows);
            x.total = sum(rows, marks);
          },
        );
      if (a === "add" || a === "row")
        return editRow(a === "add" ? e.rows.length : i);
      if (["up", "remove"].includes(a)) {
        const rows = e.rows.slice();
        if (a === "up") [rows[i], rows[i - 1]] = [rows[i - 1], rows[i]];
        else rows.splice(i, 1);
        resetRows(rows);
        save();
        return;
      }
      if (["generate", "check", "refresh"].includes(a)) {
        const job = allocateJob(c, e, a === "refresh" ? s : -1);
        const cancel = document.createElement("button");
        cancel.textContent = "Cancel generation";
        cancel.onclick = job.cancel;
        root.prepend(cancel);
        root
          .querySelectorAll("[data-exam]")
          .forEach((n) => (n.disabled = true));
        let sets;
        try {
          sets = await job.result;
        } finally {
          cancel.remove();
          root
            .querySelectorAll("[data-exam]")
            .forEach((n) => (n.disabled = false));
        }
        if (!root.isConnected) return;
        const errors = validate(c, { ...e, sets });
        if (errors.length) throw Error(errors.join(" "));
        if (a === "check")
          return show({
            message:
              "Feasible · " +
              sets.length +
              " complete sets within the configured limits.",
          });
        e.sets = sets;
        state.s = Math.min(s, sets.length - 1);
        state.tab = "Paper";
        note(a);
        return;
      }
      if (a === "pin") {
        set[i].locked = !set[i].locked;
        note(set[i].locked ? "Pinned" : "Unpinned", set[i].id);
      }
      if (a === "replace") {
        const alternatives = inventory(c, e)[slots(e)[i].i].pool.filter(
          (q) =>
            q.id !== set[i].id &&
            !set.some((t) => t.id === q.id) &&
            (x.overlap || !e.sets.some((a) => a.some((t) => t.id === q.id))),
        );
        if (!alternatives.length) throw Error("No compatible alternatives.");
        return form(
          "Replace question",
          field(
            "pick",
            "Matching publications · all constraints checked on save",
            "",
            alternatives.map((q, j) => j + 1 + " · " + q.text),
          ),
          (d) => {
            const q = alternatives[parseInt(d.pick) - 1];
            const old = set[i].id;
            e.sets = replace(c, e, s, i, q);
            record(e, cloud, "Replaced", old + " → " + q.id);
          },
        );
      }
      if (a === "rubric") {
        const q = set[i];
        return form(
          "Marking scheme · " + q.marks + " marks",
          field(
            "steps",
            "One line per step · points | criterion",
            q.rubric?.map((t) => t.points + " | " + t.label).join("\n") ||
              q.marks + " | Correct response: " + q.answer,
            "area",
          ),
          (d) => {
            const steps = d.steps
              .trim()
              .split("\n")
              .map((t) => ({
                points: +t.split("|")[0],
                label: t.split("|").slice(1).join("|").trim(),
              }));
            if (
              steps.some(
                (t) => !Number.isInteger(t.points) || t.points < 1 || !t.label,
              ) ||
              sum(steps, (t) => t.points) !== +q.marks
            )
              throw Error("Enter whole marks adding to " + q.marks + ".");
            q.rubric = steps;
            record(e, cloud, "Marking scheme", q.id);
          },
        );
      }
    } catch (error) {
      alert(error.message);
    } finally {
      button.disabled = false;
    }
  };
}
