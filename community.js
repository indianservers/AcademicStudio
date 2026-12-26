import { getFunctions, httpsCallable } from "firebase/functions";
import { chapterProgress } from "./publication.js";
import "./community.css";

export async function callEditor(action, data = {}) {
  return (
    await httpsCallable(getFunctions(), "editorCommunity")({ ...data, action })
  ).data;
}
const formats = {
  7: ["Worked example", "Problem", "Solution steps", "Answer and check"],
  0: [
    "Teaching plan",
    "Learning goal",
    "Timed lesson sequence",
    "Independent task and assessment",
  ],
  21: [
    "Teaching guide",
    "Concept explanation",
    "Demonstration and prompts",
    "Misconception and correction",
    "Expected responses",
  ],
};
const when = (ms) => new Date(ms).toLocaleString();
const controls = [
  "Dashboard",
  "Edit",
  "Discussion",
  "History",
  "Review",
  "Watchlist",
  "Profile",
];
const escapeText = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function lineDiff(oldText, newText) {
  const a = oldText.split("\n"),
    b = newText.split("\n");
  const counts = new Map();
  for (const line of a) counts.set(line, (counts.get(line) || 0) + 1);
  const add = b.map((line) => {
    if (!counts.get(line)) return true;
    counts.set(line, counts.get(line) - 1);
    return false;
  });
  const removed = a.filter((line) => {
    if (!counts.get(line)) return false;
    counts.set(line, counts.get(line) - 1);
    return true;
  });
  return removed
    .filter(Boolean)
    .map((s) => "<del>− " + escapeText(s) + "</del>")
    .concat(
      b.map((s, i) =>
        add[i] ? "<ins>+ " + escapeText(s) + "</ins>" : escapeText(s),
      ),
    )
    .join("\n");
}
export async function community({
  uid,
  scope,
  render,
  after,
  start = "dashboard",
  index = 7,
}) {
  const h = escapeText;
  const dialog = document.createElement("dialog");
  dialog.className = "editorHub";
  dialog.setAttribute("aria-label", "Editor community");
  dialog.innerHTML =
    '<header><div><small>ACADEMIC STUDIO</small><h2>Editor community</h2></div><button data-close>Close</button></header><nav></nav><p role="status" aria-live="polite">Opening editor workspace…</p><section></section>';
  document.body.append(dialog);
  const $ = (s) => dialog.querySelector(s),
    main = $("section"),
    status = $("[role=status]"),
    nav = $("nav");
  let page = start,
    account,
    list,
    selected,
    refresh = false,
    busy = false,
    actions = [],
    originalStart = start;
  const button = (label, fn, primary = false) =>
    '<button type="button" data-handler="' +
    (actions.push(fn) - 1) +
    '" class="' +
    (primary ? "primary" : "") +
    '">' +
    h(label) +
    "</button>";
  const field = (
    label,
    name,
    value = "",
    max = 200,
    required = true,
    area = false,
  ) =>
    "<label>" +
    h(label) +
    (area ? "<textarea" : '<input value="' + h(value) + '"') +
    ' aria-label="' +
    h(label) +
    '" name="' +
    name +
    '" maxlength="' +
    max +
    '" ' +
    (required ? "required" : "") +
    (area ? ">" + h(value) + "</textarea>" : ">") +
    "</label>";
  const submit = (label) =>
    '<button class="primary" type="submit">' + h(label) + "</button>";
  const form = (body, fn) =>
    '<form data-handler="' + (actions.push(fn) - 1) + '">' + body + "</form>";
  const call = (action, data = {}) =>
    callEditor(action, { id: selected?.id, index, ...data });
  const msg = (s) => {
    status.textContent = s;
  };
  const group = (heading, body) => "<h3>" + h(heading) + "</h3>" + body;
  const card = (heading, body) =>
    "<article><b>" + h(heading) + "</b>" + body + "</article>";
  const empty = (rows, fn, label = "Nothing here yet.") =>
    rows.length ? rows.map(fn).join("") : "<p>" + h(label) + "</p>";
  const count = (n) => Number(n).toLocaleString();
  const jump = (row, target = "review", title = "Open") =>
    button(title, async () => {
      selected = list.find((t) => t.id === row.chapter);
      index = row.index;
      await show(target);
    });
  const eventRow = (r) =>
    card(
      r.message || r.title,
      "<small>" +
        h(
          [r.subject, r.title, formats[r.index]?.[0], when(r.time)]
            .filter(Boolean)
            .join(" · "),
        ) +
        "</small>" +
        (r.chapter
          ? jump(
              r,
              r.message?.includes("Discussion") ||
                r.message?.includes("replied")
                ? "discussion"
                : r.message?.includes("ublished") ||
                    r.message?.includes("Restored")
                  ? "history"
                  : "review",
            )
          : ""),
    );
  async function run(fn) {
    if (busy) return;
    busy = true;
    msg("Working…");
    main.inert = nav.inert = true;
    try {
      await fn();
      if (status.textContent === "Working…") msg("");
    } catch (e) {
      msg(e.message || "Unable to complete this action.");
      dialog.scrollTop = 0;
    } finally {
      main.inert = nav.inert = false;
      busy = false;
    }
  }
  dialog.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-handler]");
    if (b) run(actions[b.dataset.handler]);
  });
  dialog.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    run(() =>
      actions[f.dataset.handler](Object.fromEntries(new FormData(f)), f),
    );
  });
  $("[data-close]").onclick = () => dialog.close();
  dialog.onclose = async () => {
    dialog.remove();
    if (after) {
      try {
        await after();
      } catch (e) {
        console.warn("Reload chapter list", e.message);
      }
    } else if (refresh) render?.();
  };
  dialog.showModal();
  function profilePage() {
    const p = account.profile || {};
    main.innerHTML = group(
      account.profile ? "Editor profile" : "Register as an editor",
      "<p>Use a public name or pseudonym. Other signed-in members can see these details. Leave private contact information out. Registration gives you community editing access only.</p>" +
        form(
          field("Public name", "name", p.name, 55) +
            field("Subjects of interest", "subjects", p.subjects, 250) +
            field("Languages", "languages", p.languages, 150) +
            field(
              "Institution (optional)",
              "institution",
              p.institution,
              120,
              false,
            ) +
            field(
              "Qualifications (optional)",
              "qualifications",
              p.qualifications,
              200,
              false,
            ) +
            (p.verified?.length
              ? "<p>Verified reviewer · " + h(p.verified.join(", ")) + "</p>"
              : "<small>Publishers verify subject reviewers separately.</small>") +
            submit(account.profile ? "Save profile" : "Register as editor"),
          async (profile) => {
            await call("register", { profile });
            const destination = account.profile ? "profile" : originalStart;
            account = await call("account");
            await show(destination);
            msg("Editor profile saved.");
          },
        ),
    );
  }
  async function dashboard() {
    const [home, progress, fresh] = await Promise.all([
      call("home"),
      chapterProgress(),
      call("account"),
    ]);
    account = fresh;
    const bySubject = new Map();
    for (const t of list) {
      const subject = t.subject;
      if (!bySubject.has(subject))
        bySubject.set(subject, { total: 0, open: 0, plans: 0, guides: 0 });
      const a = bySubject.get(subject);
      a.total++;
      if (t.gap && !progress[7].has(t.id)) a.open++;
      if (progress[0].has(t.id)) a.plans++;
      if (progress[21].has(t.id)) a.guides++;
    }
    const remaining = [...bySubject.values()].reduce(
      (sum, a) => sum + a.open,
      0,
    );
    const unread = home.notifications.filter(
      (n) => n.time > account.profile.seen,
    ).length;
    main.innerHTML =
      '<div class="ehMetrics">' +
      [
        [remaining, "Example gaps"],
        [home.totals.accepted || 0, "Edits published"],
        [home.members, "Editors"],
        [account.profile.points, "Your points"],
      ]
        .map(
          ([v, label]) =>
            "<div><strong>" + count(v) + "</strong>" + label + "</div>",
        )
        .join("") +
      "</div>" +
      '<div class="ehActions">' +
      button(
        "Find a chapter",
        async () => {
          dialog.close();
          if (after) return;
          const { chapterBoard } = await import("./chapter-board.js");
          await chapterBoard({
            uid,
            scope: selected?.scope || scope,
            h,
            render,
          });
        },
        true,
      ) +
      button("Notifications · " + unread, () => show("watchlist")) +
      button("Refresh", () => show("dashboard")) +
      "</div>" +
      group(
        "Your claims",
        empty(
          home.claims,
          (r) =>
            card(
              r.title,
              "<small>" +
                h(
                  r.subject +
                    " · " +
                    formats[r.index][0] +
                    " · Until " +
                    when(r.until),
                ) +
                "</small>" +
                jump(r, "edit", "Continue"),
            ),
          "Claim an open chapter resource to start writing.",
        ),
      ) +
      group(
        "Peer review queue",
        '<input type="search" aria-label="Filter review queue" placeholder="Search by subject or chapter" data-queue><div data-proposals></div>',
      ) +
      group(
        "Subject coverage",
        '<small>Example gaps use the original chapter inventory. The plan and guide columns count community updates.</small><input aria-label="Find subject" data-coverage placeholder="Search subjects"><div class="ehTable"><table><thead><tr><th>Subject</th><th>Chapters</th><th>Gaps</th><th>Plans</th><th>Guides</th></tr></thead><tbody></tbody></table></div>',
      ) +
      group("Recent changes", empty(home.feed.slice(0, 12), eventRow)) +
      group(
        "Community editors",
        "<small>10 points for an accepted edit and 2 for a review that leads to publication. Points do not grant permissions.</small>" +
          empty(
            home.leaders,
            (p) =>
              "<details><summary>" +
              h(p.name) +
              " · " +
              p.points +
              " points · " +
              p.accepted +
              " accepted · " +
              p.reviews +
              " reviews</summary><p>" +
              h(
                [p.subjects, p.languages, p.institution, p.qualifications]
                  .filter(Boolean)
                  .join(" · "),
              ) +
              "</p><small>Verified subjects · " +
              h(p.verified.join(", ") || "None") +
              "</small></details>",
          ),
      );
    const queue = $("[data-queue]"),
      search = $("[data-coverage]");
    const entries = home.queue.map((r) => ({
      search: r.scope.toLowerCase(),
      body: card(
        r.subject + " · " + r.title,
        "<small>" +
          h(
            formats[r.index][0] +
              " · " +
              r.author +
              " · " +
              r.count +
              " reviews",
          ) +
          "</small>" +
          jump(r),
      ),
    }));
    queue.oninput = () =>
      ($("[data-proposals]").innerHTML = empty(
        entries.filter((e) => e.search.includes(queue.value.toLowerCase())),
        (e) => e.body,
        "No matching proposals.",
      ));
    search.oninput = () =>
      ($("tbody").innerHTML = [...bySubject.entries()]
        .filter(([s]) => s.toLowerCase().includes(search.value.toLowerCase()))
        .sort((a, b) => b[1].open - a[1].open)
        .map(
          ([s, r]) =>
            "<tr><td>" +
            h(s) +
            "</td><td>" +
            r.total +
            "</td><td>" +
            r.open +
            "</td><td>" +
            r.plans +
            "</td><td>" +
            r.guides +
            "</td></tr>",
        )
        .join(""));
    search.oninput();
    queue.oninput();
  }
  async function watchlist() {
    const home = await call("home");
    account = await call("account");
    main.innerHTML =
      group(
        "Notifications",
        button("Mark as read", async () => {
          await call("seen", {
            through: Math.max(0, ...home.notifications.map((r) => r.time)),
          });
          await show("watchlist");
        }) +
          empty(
            home.notifications,
            (r) =>
              (r.time > account.profile.seen ? "<b>New</b>" : "") + eventRow(r),
          ),
      ) +
      group(
        "Following",
        empty(home.watching, (r) =>
          card(
            r.subjectOnly ? r.subject : r.subject + " · " + r.title,
            jump(r, "discussion") +
              button("Unfollow", async () => {
                await call("watch", {
                  id: r.chapter,
                  index: r.index,
                  subjectOnly: r.subjectOnly,
                  enable: false,
                });
                await show("watchlist");
              }),
          ),
        ),
      );
  }
  function chapterHeader(info) {
    const watch = (subjectOnly, on) =>
      button(
        (on ? "Unfollow " : "Follow ") + (subjectOnly ? "subject" : "chapter"),
        async () => {
          await call("watch", { subjectOnly, enable: !on });
          await show(page);
        },
      );
    return (
      "<small>" +
      h(selected.path) +
      "</small><h3>" +
      h(selected.name) +
      "</h3><p>" +
      h(selected.topics) +
      '</p><div class="ehActions"><select aria-label="Chapter resource">' +
      [7, 0, 21]
        .map(
          (k) =>
            '<option value="' +
            k +
            '" ' +
            (k === index ? "selected" : "") +
            ">" +
            formats[k][0] +
            "</option>",
        )
        .join("") +
      "</select>" +
      watch(false, info.watch) +
      watch(true, info.subjectWatch) +
      "</div>"
    );
  }
  function report(comment = "") {
    return (
      "<details><summary>" +
      (comment ? "Report comment" : "Report an error or dispute") +
      "</summary>" +
      form(
        field(
          "Reason and supporting evidence",
          "reason",
          "",
          2000,
          true,
          true,
        ) + submit("Send report"),
        async (data) => {
          await call("report", { ...data, comment });
          await show(page);
          msg("Report sent to the moderation team.");
        },
      ) +
      "</details>"
    );
  }
  function edit(info) {
    const held = info.claim;
    const mine = held?.uid === uid;
    if (info.busy)
      return card(
        "Awaiting review",
        button("View review", () => show("review")),
      );
    const base = info.version;
    const change = async (action) => {
      await call(action);
      await show("edit");
    };
    const returned = info.returned;
    const feedback = returned
      ? card("Revision requested", "<p>" + h(returned.feedback) + "</p>")
      : "";
    const view = info.live
      ? "<details><summary>Published revision " +
        base +
        "</summary><pre>" +
        h(info.live) +
        "</pre></details>"
      : "";
    if (!mine)
      return (
        feedback +
        view +
        card(
          held
            ? "Claimed by " + held.name + " until " + when(held.until)
            : "Available to edit",
          held
            ? account.publisher
              ? button("Release claim", () => change("release"))
              : ""
            : "<p>A claim reserves this resource for 24 hours. Work is saved on this device until submission.</p>" +
                button("Claim task", () => change("claim"), true),
        )
      );
    const labels = formats[index].slice(1);
    const key =
      "academic-contribution:" + uid + ":" + selected.id + ":" + index;
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(key));
    } catch {}
    const parts = (returned?.body || info.live).split("\n\nSource\n"),
      existing = parts[0].split("\n\n");
    const values = saved?.values || [
      ...labels.map((label, i) =>
        existing[i]?.startsWith(label + "\n")
          ? existing[i].slice(label.length + 1)
          : "",
      ),
      parts[1] || "",
      returned?.summary || "",
    ];
    const source = values[labels.length],
      summary = values[labels.length + 1];
    return (
      feedback +
      view +
      card(
        "Reserved until " + when(held.until),
        button("Release claim", () => change("release")),
      ) +
      "<p>Submit a complete chapter resource. Use an original explanation and cite your sources. For original work, describe how you checked it.</p>" +
      form(
        labels
          .map((s, i) => field(s, "part" + i, values[i], 25000, true, true))
          .join("") +
          field(
            "Citation or original-work verification",
            "source",
            source,
            500,
          ) +
          field("Edit summary", "summary", summary, 300) +
          "<small data-save>" +
          (saved
            ? saved.base === base
              ? "Restored draft on this device."
              : "Published text changed. Compare your draft with the latest version."
            : "") +
          "</small>" +
          submit("Submit for peer review") +
          button("Clear draft", async () => {
            if (confirm("Discard this saved draft?")) {
              localStorage.removeItem(key);
              await show("edit");
            }
          }),
        async (data) => {
          await call("submit", {
            values: labels.map((_, i) => data["part" + i]),
            source: data.source,
            summary: data.summary,
            base,
          });
          try {
            localStorage.removeItem(key);
          } catch {}
          await show("review");
          msg("Submitted for peer review.");
        },
      )
    );
  }
  function discussion(info) {
    const post = (reply = "") =>
      form(
        field(reply ? "Reply" : "Comment", "body", "", 3000, true, true) +
          submit(reply ? "Post reply" : "Post comment"),
        async (data) => {
          await call("post", { ...data, reply });
          await show("discussion");
        },
      );
    return group(
      "Chapter discussion",
      post() +
        empty(info.posts, (p) => {
          if (p.hidden) return "<small>Comment hidden by moderation</small>";
          const parent = info.posts.find((r) => r.id === p.reply);
          return card(
            p.name + " · " + when(p.time),
            (p.reply
              ? "<blockquote>" +
                h(parent?.body?.slice(0, 240) || "Earlier comment") +
                "</blockquote>"
              : "") +
              "<p>" +
              h(p.body) +
              "</p><details><summary>Reply</summary>" +
              post(p.id) +
              "</details>" +
              report(p.id),
          );
        }),
    );
  }
  function history(info) {
    return group(
      "Revision history",
      empty(
        info.history,
        (r, i) => {
          const prev = info.history[i + 1];
          const compare = prev
            ? "<details><summary>Compare with v" +
              prev.version +
              "</summary><pre>" +
              lineDiff(prev.body, r.body) +
              "</pre></details>"
            : "";
          const restore =
            account.publisher && r.version < info.version
              ? form(
                  field(
                    "Reason for restoring v" + r.version,
                    "comment",
                    "",
                    1000,
                  ) + submit("Restore v" + r.version),
                  async (data) => {
                    if (
                      !confirm(
                        "Publish revision " + r.version + " as a new revision?",
                      )
                    )
                      return;
                    await call("rollback", {
                      ...data,
                      version: r.version,
                      base: info.version,
                    });
                    refresh = true;
                    await show("history");
                    msg("Revision restored.");
                  },
                )
              : "";
          return card(
            "v" + r.version + " · " + r.by + " · " + when(r.time),
            "<p>" +
              h(r.summary) +
              "</p><details><summary>Read v" +
              r.version +
              "</summary><pre>" +
              h(r.body) +
              "</pre></details>" +
              compare +
              restore,
          );
        },
        "No published revisions yet.",
      ),
    );
  }
  function review(info) {
    const r = info.proposal;
    if (!r)
      return card(
        info.busy
          ? "Review is restricted to the author, verified subject reviewers and publishers."
          : "No proposal awaiting review",
        button("View revision history", () => show("history")),
      );
    const approve = r.votes.filter((v) => v.accept && v.uid !== uid).length;
    const decision = async (action, data) => {
      await call(action, { ...data, proposal: r.id });
      if (action === "approve") refresh = true;
      await show(action === "approve" ? "history" : "review");
      msg(
        {
          withdraw: "Proposal withdrawn.",
          approve: "Approved and published.",
          reject: "Revision requested.",
          review: "Review recorded.",
        }[action],
      );
    };
    const mine = r.uid === uid;
    return group(
      "Proposed revision · " + r.name,
      "<p>" +
        h(r.summary) +
        "</p><pre>" +
        h(r.body) +
        "</pre>" +
        (info.live
          ? "<details><summary>Compare with published text</summary><pre>" +
            lineDiff(info.live, r.body) +
            "</pre></details>"
          : "") +
        "<small>Internal similarity check · This compares sampled passages with published community work. Check citations independently.</small>" +
        empty(
          r.matches,
          (m) =>
            "<p>" +
            m.percent +
            "% overlap · " +
            h(JSON.parse(m.scope).filter(Boolean).join(" / ")) +
            "</p>",
          "No close passage match flagged.",
        ) +
        group(
          "Independent reviews",
          empty(r.votes, (v) =>
            card(
              (v.accept ? "Endorsed" : "Changes requested") + " · " + v.name,
              "<p>" + h(v.comment) + "</p>",
            ),
          ),
        ) +
        (mine
          ? button("Withdraw proposal", () => decision("withdraw", {}))
          : info.reviewer && !r.votes.some((v) => v.uid === uid)
            ? form(
                '<label>Review outcome<select name="outcome"><option value="accept">Endorse</option><option value="revise">Request changes</option></select></label>' +
                  field("Review notes", "comment", "", 1000, true, true) +
                  submit("Record review"),
                (data) =>
                  decision("review", {
                    comment: data.comment,
                    accept: data.outcome === "accept",
                  }),
              )
            : "") +
        (account.publisher && !mine
          ? group(
              "Publisher decision",
              form(
                field("Publisher feedback", "comment", "", 1000) +
                  '<label>Decision<select name="decision"><option value="reject">Request changes</option>' +
                  (approve >= 2 &&
                  r.votes.every((v) => v.accept) &&
                  r.base === info.version
                    ? '<option value="approve">Approve and publish</option>'
                    : "") +
                  "</select></label><small>Publication requires two independent endorsements, no objections and a current base revision.</small>" +
                  submit("Confirm decision"),
                (data) => decision(data.decision, { comment: data.comment }),
              ),
            )
          : ""),
    );
  }
  async function moderation(search = "") {
    const data = await call("moderation", { search });
    main.innerHTML =
      group(
        "Reports and disputes",
        empty(data.reports, (r) =>
          card(
            r.subject + " · " + r.title + " · " + r.status,
            "<p>" +
              h(r.reason) +
              "</p><small>" +
              h(r.name + " · " + when(r.time) + " · v" + r.version) +
              "</small><details><summary>Reported content</summary><pre>" +
              h(r.evidence) +
              "</pre></details>" +
              jump(r, r.comment ? "discussion" : "history") +
              (r.status === "open"
                ? form(
                    field("Resolution", "answer", "", 1000) +
                      (r.comment
                        ? '<label><input type="checkbox" name="hide"> Hide reported comment</label>'
                        : "") +
                      submit("Resolve report"),
                    async (value) => {
                      await call("resolve", {
                        report: r.id,
                        answer: value.answer,
                        hide: !!value.hide,
                      });
                      await show("moderation");
                      msg("Report resolved.");
                    },
                  )
                : "<p>" + h(r.answer) + "</p>"),
          ),
        ),
      ) +
      group(
        "Editor access",
        form(
          field("Public name prefix", "search", search, 55, false) +
            submit("Find editors"),
          async (input) => {
            await moderation(input.search);
          },
        ) +
          '<datalist id="ehSubjects">' +
          [...new Set(list.map((t) => JSON.parse(t.scope).at(-4)))]
            .sort()
            .map((s) => '<option value="' + h(s) + '"></option>')
            .join("") +
          "</datalist>" +
          empty(
            data.people,
            (p) =>
              "<details><summary>" +
              h(p.name) +
              (p.suspended ? " · Suspended" : "") +
              "</summary><p>" +
              h(
                [p.institution, p.qualifications, p.subjects, p.languages]
                  .filter(Boolean)
                  .join(" · "),
              ) +
              "</p><small>Verified · " +
              h(p.verified.join(", ") || "None") +
              "</small>" +
              (p.id === uid
                ? "Another publisher must manage your account."
                : form(
                    '<label>Access change<select name="operation"><option value="verify">Verify reviewer for subject</option><option value="revoke">Revoke subject verification</option><option value="' +
                      (p.suspended ? "restore" : "suspend") +
                      '">' +
                      (p.suspended ? "Restore editor" : "Suspend editor") +
                      '</option></select></label><label>Catalogue subject (for verification)<input name="subject" list="ehSubjects"></label>' +
                      field("Reason", "reason", "", 1000) +
                      submit("Apply access change"),
                    async (value) => {
                      await call("access", { ...value, uid: p.id });
                      await moderation(search);
                      msg("Access updated for " + p.name + ".");
                    },
                  )) +
              "</details>",
          ),
      );
  }
  async function show(next) {
    actions = [];
    page = next;
    dialog.scrollTop = 0;
    main.replaceChildren();
    nav.replaceChildren();
    if (account.profile?.suspended) {
      msg(
        "Your community access is suspended. Contact a publisher for review.",
      );
      return;
    }
    if (!account.profile) {
      profilePage();
      return;
    }
    if (!list) {
      const { tasks } = await import("./chapter-board.js");
      list = await tasks();
      selected = list.find((t) => t.scope === scope);
    }
    const tabs = account.publisher ? [...controls, "Moderation"] : controls;
    nav.innerHTML = tabs
      .map((name) =>
        button(
          name,
          () => show(name.toLowerCase()),
          name.toLowerCase() === page,
        ),
      )
      .join("");
    if (page === "profile") return profilePage();
    if (page === "dashboard") return dashboard();
    if (page === "watchlist") return watchlist();
    if (page === "moderation") return moderation();
    if (!selected) {
      main.innerHTML = card(
        "Choose a mapped chapter",
        button("Find a chapter", async () => {
          dialog.close();
          if (after) return;
          const { chapterBoard } = await import("./chapter-board.js");
          await chapterBoard({ uid, scope, h, render });
        }),
      );
      return;
    }
    const info = await call("chapter");
    main.innerHTML =
      chapterHeader(info) +
      { edit, review, history, discussion }[page](info) +
      report();
    $("select[aria-label='Chapter resource']").onchange = (e) =>
      run(async () => {
        index = Number(e.target.value);
        await show(page);
      });
    if (page === "edit" && $("[data-save]")) {
      const note = $("[data-save]"),
        f = note.closest("form");
      f.oninput = () => {
        try {
          localStorage.setItem(
            "academic-contribution:" + uid + ":" + selected.id + ":" + index,
            JSON.stringify({
              base: info.version,
              values: [...new FormData(f).values()],
            }),
          );
          note.textContent = "Draft saved on this device.";
        } catch {
          note.textContent = "Storage unavailable. Keep a separate copy.";
        }
      };
    }
  }
  await run(async () => {
    account = await call("account");
    await show(page);
  });
}
