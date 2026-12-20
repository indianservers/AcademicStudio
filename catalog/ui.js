import { relationships } from "./relationships.js";
import {
  collections,
  courseContext,
  mappedChapters,
  search,
  topicById as baseNames,
  sourceById,
  subjectById,
  bands,
  boards,
  schoolSubjects,
  byTopic as baseIndex,
  extracted,
  schoolTopics,
  normalize,
  offerings,
} from "./data.js";
import "./ui.css";
import { matchCSV } from "./match.js";
const { subjects, courses } = collections;
const unique = (items) => [...new Set(items)].sort();
export function mount(
  root,
  {
    db,
    cloud,
    paint,
    btn,
    icon,
    state,
    save,
    startTopics,
    esc: h,
    form,
    field,
    openCourse,
  },
) {
  const custom = (db.catalogTopics || []).filter(
    (t) => /^local-[a-z0-9-]+$/.test(t.id) && subjectById.has(t.subjectId),
  );
  const topics = [...collections.topics, ...custom];
  const topicById = new Map(baseNames),
    byTopic = new Map(baseIndex);
  for (const t of custom) {
    topicById.set(t.id, t.name);
    byTopic.set(t.id, [subjectById.get(t.subjectId)]);
  }
  const select = (name, label, options) =>
    field(name, label, "All", ["All", ...options], false);
  const tags = (ids) =>
    ids
      .map(
        (id) =>
          '<button type="button" data-topic="' +
          id +
          '" title="See all linked subjects">' +
          h(topicById.get(id)) +
          " <b>" +
          byTopic.get(id).length +
          "</b></button>",
      )
      .join("");
  root.innerHTML =
    '<div class="row smTitle"><div><h1>Subject Master</h1><span></span></div><i></i><div class="row smActions"></div></div><details class="smDownloads"><summary>Downloads</summary><div class="row"><a download="topics.csv" href="' +
    new URL("./topic-master.csv", import.meta.url).href +
    '">Download topics ↓</a><a download="school.csv" href="' +
    new URL("./school-mappings.csv", import.meta.url).href +
    '">Board curricula ↓</a><a download="school-subjects.csv" href="' +
    new URL("./school-subjects.csv", import.meta.url).href +
    '">School list ↓</a><a download="subjects.csv" href="' +
    new URL("./subject-master.csv", import.meta.url).href +
    '">All subjects ↓</a><a download="university-mappings.csv" href="' +
    new URL("./university-mappings.csv", import.meta.url).href +
    '">University mappings ↓</a><a download="curriculum-coverage.csv" href="' +
    new URL("./curriculum-coverage.csv", import.meta.url).href +
    '">Semester coverage ↓</a></div></details>' +
    '<div class="smStats">' +
    [
      [subjects.length, "Master subjects"],
      [topics.length, "Topic tags"],
      [schoolSubjects.length, "School subjects"],
      [courses.length, "Course mappings"],
    ]
      .map(
        ([n, l], i) =>
          "<div>" +
          icon(["Layers", "BookOpen", "GraduationCap", "Network"][i]) +
          "<b>" +
          n.toLocaleString("en-IN") +
          "</b> " +
          l +
          "</div>",
      )
      .join("") +
    "</div>" +
    '<div class="smViews"><button data-view="subjects">Subjects</button><button data-view="topics">Master topics</button></div><div class="smFilters"><label>Search subjects, topics or codes<input name="q" type="search" placeholder="Boolean logic, fractions, CS205ES…"></label>' +
    select("sector", "Education", ["School", "University", "Engineering"]) +
    select("grade","Class", Array.from({ length: 12 }, (_, i) => i + 1)) +
    select("board", "Board / school tag", boards) +
    select("band", "School level", Object.values(bands)) +
    select(
      "university",
      "University",
      unique(courses.map((c) => c.university)),
    ) +
    select(
      "regulation",
      "Regulation",
      unique(courses.map((c) => c.regulation)),
    ) +
    select("programme", "Programme", unique(courses.map((c) => c.programme))) +
    select("branch", "Branch", unique(courses.map((c) => c.branch))) +
    select("semester", "Semester", [1, 2, 3, 4, 5, 6, 7, 8]) +
    '</div><div class="smHint"></div>' +
    '<div class="smColumns"><div class="smSheet"><div class="row"><b id="smCount"></b><div><button data-do="prev" aria-label="Previous subjects">‹</button><button data-do="next" aria-label="Next subjects">›</button></div></div><div id="smList"></div></div><div class="smSheet" id="smDetails"></div></div>';
  const $ = (s) => root.querySelector(s);
  $(".smFilters").insertAdjacentHTML(
    "afterend",
    '<details class="smMatch"><summary>Match another university’s subject list</summary><p>Choose a CSV with a <b>title</b> column. The downloaded review file keeps your columns and adds master IDs for exact matches. Similar names are suggestions only. Processing stays on this device.</p><input type="file" accept=".csv" aria-label="University subjects CSV"><p role="status"></p></details>',
  );
  $(".smMatch input").onchange = async (ev) => {
    const file = ev.target.files[0];
    if (!file) return;
    try {
      $(".smMatch [role=status]").textContent = await matchCSV(file);
    } catch (error) {
      $(".smMatch [role=status]").textContent = error.message;
    }
    ev.target.value = "";
  };
  let view = startTopics || state.focus ? "topics" : "subjects",
    topic = "",
    offset = 0,
    selected = state.focus;
  if (selected) $("[name=q]").value = topicById.get(selected);
  delete state.focus;
  $(".smActions").append($(".smMatch"), $(".smViews"));
  if (cloud.role !== "Viewer")
    $(".smActions").insertAdjacentHTML(
      "beforeend",
      btn("Add subject", "course", "Plus", "primary"),
    );
  $(".smFilters").insertAdjacentHTML(
    "beforeend",
    '<label class="topicFilter">Subject<select name="subject"><option value="All">All subjects</option>' +
      subjects
        .map((s) => '<option value="' + s.id + '">' + h(s.name) + "</option>")
        .join("") +
      "</select></label>",
  );
  if (cloud.role !== "Viewer") {
    $(".smActions").insertAdjacentHTML(
      "beforeend",
      '<button class="topicFilter" data-import>Import topics</button><button class="topicFilter primary" data-create>＋ New topic</button>',
    );
    function create(many) {
      const chosen = subjectById.get($("[name=subject]").value);
      form(
        many ? "Import topics" : "New topic",
        field(
          "subject",
          "Subject",
          chosen?.name || subjects[0].name,
          subjects.map((s) => s.name),
        ) +
          field(
            "names",
            many ? "Topic names, one per line" : "Topic name",
            "",
            many ? "area" : "text",
          ) +
          (many
            ? ""
            : field("description", "Topic description", "", "area", false)),
        (d) => {
          const parent = subjects.find((s) => s.name === d.subject);
          const names = unique(
            d.names
              .split("\n")
              .map((t) => t.trim())
              .filter(Boolean),
          );
          if (
            !names.length ||
            names.length > 100 ||
            names.some((t) => t.length > 120)
          )
            throw Error(
              "Enter up to 100 topics of at most 120 characters each.",
            );
          const seen = new Set(topics.map((t) => t.name.toLowerCase()));
          const added = names.map((name) => {
            if (seen.has(name.toLowerCase()))
              throw Error(
                name + " already exists. Search for the existing topic.",
              );
            seen.add(name.toLowerCase());
            return {
              id: "local-" + crypto.randomUUID(),
              name,
              subjectId: parent.id,
              description: (d.description || "").slice(0, 1200),
            };
          });
          db.catalogTopics = [...custom, ...added];
          state.focus = added[0].id;
        },
      );
    }
    $("[data-create]").onclick = () => create(false);
    $("[data-import]").onclick = () => create(true);
  }
  $(".smMatch summary").textContent = "Compare universities";
  $(".smMatch").ontoggle = () => {
    $(".smMatch").classList.toggle("expanded", $(".smMatch").open);
  };
  for (const sel of root.querySelectorAll(".smFilters select"))
    sel.options[0].value = "All";
  const pager = $("[data-do=prev]").parentElement;
  pager.className = "smPage";
  $("#smList").after(pager);
  pager.insertAdjacentHTML(
    "beforeend",
    "<label>Rows per page <select><option>7</option><option selected>12</option><option>20</option><option>50</option></select></label>",
  );
  pager.querySelector("select").onchange = () => {
    offset = 0;
    draw();
  };
  function draw() {
    const filters = Object.fromEntries(
      [...root.querySelectorAll(".smFilters [name]")].map((el) => [
        el.name,
        el.value === "All" ? "" : el.value,
      ]),
    );
    filters.band =
      Object.keys(bands).find((k) => bands[k] === filters.band) || "";
    const school = filters.sector === "School";
    const universityLevel = ["Engineering", "University"].includes(
      filters.sector,
    );
    for (const name of ["board", "band", "grade"])
      $("[name=" + name + "]").closest("label").hidden = universityLevel;
    for (const name of [
      "programme",
      "branch",
      "university",
      "regulation",
      "semester",
    ])
      $("[name=" + name + "]").closest("label").hidden = school;
    $(".smHint").innerHTML =
      (topic
        ? '<button data-do="clear">× ' + h(topicById.get(topic)) + "</button> "
        : "") +
      "Select any topic to see all linked subjects. Numbers show subject counts. Choose a class for sourced board entries. Grade bands also include suggestions.";
    for (const button of root.querySelectorAll("[data-view]")) {
      button.classList.toggle("primary", view === button.dataset.view);
      button.setAttribute("aria-pressed", String(view === button.dataset.view));
    }
    const browsing = view === "topics";
    for (const option of root.querySelectorAll(".smFilters select"))
      option.options[0].textContent =
        "All " +
        ({
          sector: "levels",
          q: "",
          subject: "subjects",
          board: "boards",
          grade: "classes",
          band: "grades",
          semester: "semesters",
          university: "universities",
          programme: "programmes",
          branch: "branches",
          regulation: "regulations",
        }[option.name] || "");
    root.classList.toggle("browsing", browsing);
    $(".smFilters label").firstChild.textContent = browsing
      ? "Search topics"
      : "Search subjects or codes";
    $(".smTitle h1").textContent = browsing
      ? "Topics Studio"
      : "Subject Master";
    $(".smTitle span").textContent = browsing
      ? "Explore relationships and prerequisites across your syllabus."
      : "Create, organize and map subjects, topics and course coverage across universities.";
    $(".smSheet b#smCount").parentElement.classList.add("smListHead");
    $("[name=q]").placeholder = browsing
      ? "Search topics"
      : "Search subjects or codes";
    let result = search({ ...filters, topic, q: browsing ? "" : filters.q });
    if (topic?.startsWith("local-"))
      result = search({ ...filters, topic: "", q: "" }).filter(
        (r) => r.s.id === custom.find((t) => t.id === topic)?.subjectId,
      );
    result = result.map((r) => {
      const extra = custom.filter((t) => t.subjectId === r.s.id);
      return extra.length
        ? { ...r, ids: r.ids.concat(extra.map((t) => t.id)) }
        : r;
    });
    if (browsing) {
      if (filters.subject)
        result = result.filter((r) => r.s.id === filters.subject);
      const index = new Map();
      for (const { s, ids } of result)
        for (const id of ids) {
          if (!index.has(id)) index.set(id, []);
          index.get(id).push(s);
        }
      const term = normalize(filters.q);
      result = topics
        .filter(
          (t) =>
            index.has(t.id) &&
            normalize([t.name, ...(t.aliases || [])].join(" ")).includes(term),
        )
        .map((s) => ({ s, linked: index.get(s.id) }));
      $(".smHint").textContent =
        "Choose a topic to explore its linked subjects. Board and grade tags indicate general relevance only.";
    }
    if (!browsing) {
      const q = normalize(filters.q);
      const rank = (s) => {
        if (!q) return 0;
        const name = normalize(s.name);
        if (name === q || s.aliases.some((a) => normalize(a) === q)) return 0;
        return name.startsWith(q) ? 1 : name.includes(q) ? 2 : 3;
      };
      const ranks = new Map(result.map(({ s }) => [s, rank(s)]));
      result.sort(
        (a, b) =>
          ranks.get(a.s) - ranks.get(b.s) || a.s.name.localeCompare(b.s.name),
      );
    }
    const size = Number($(".smPage select").value);
    const slice = result.slice(offset, offset + size);
    const active = slice.find((row) => row.s.id === selected) || slice[0];
    selected = active?.s.id;
    $("#smCount").textContent = result.length
      ? offset +
        1 +
        "–" +
        (offset + slice.length) +
        " of " +
        result.length +
        (browsing ? " topics" : " subjects")
      : browsing
        ? "No matching topics"
        : "No matching subjects";
    $("[data-do=prev]").disabled = !offset;
    $("[data-do=next]").disabled = offset + size >= result.length;
    const badges = (items) =>
      unique(items)
        .map((value) => "<span>" + h(value) + "</span>")
        .join("");
    $("#smList").innerHTML = slice
      .map(({ s, matches, ids, linked, classes }) => {
        const start =
          '<button class="smSubject ' +
          (selected === s.id ? "chosen" : "") +
          '" data-subject="' +
          s.id +
          '">';
        if (browsing)
          return (
            start +
            h(s.name) +
            "<small>" +
            linked.length +
            " subjects</small></button>"
          );
        const visible = school ? [] : matches;
        const tags = visible.length
          ? badges(visible.map((m) => m.university)) +
            badges(visible.map((m) => m.programme))
          : "";
        return (
          start +
          "<strong>" +
          h(s.name) +
          '</strong><small class="subjectTags">' +
          tags +
          (s.school && !universityLevel ? (classes?.length ? badges(classes.map(m=>m.board)) : "<span>School</span>") : "") +
          (ids.length ? ids.length + " topics" : "Structure only") +
          "</small></button>"
        );
      })
      .join("");
    paint();
    const panel = $("#smDetails");
    if (!active) {
      panel.innerHTML = "<p>Try a broader search or remove a filter.</p>";
      return;
    }
    const { s, matches } = active;
    if (browsing) {
      panel.scrollTop = 0;
      panel.innerHTML =
        "<h2>" +
        h(s.name) +
        "</h2><small>Topic ID · " +
        s.id +
        "</small>" +
        (s.aliases?.length
          ? "<p>Also known as " + s.aliases.map(h).join(" · ") + "</p>"
          : "") +
        "<h3>Linked subjects (" +
        active.linked.length +
        ')</h3><div class="smLinks">' +
        active.linked
          .map((item) => {
            const levels = Object.entries(item.school?.bands || {})
              .filter(([, ids]) => ids.includes(s.id))
              .map(([key]) => bands[key]);
            if (
              offerings.get(item.id).length &&
              (!item.school || extracted(item).includes(s.id))
            )
              levels.push("University");
            return (
              '<button class="smSubject" data-jump="' +
              item.id +
              '">' +
              h(item.name) +
              "<small>" +
              h(levels.join(" · ")) +
              "</small></button>"
            );
          })
          .join("") +
        "</div>";
      relationships(panel, active, {
        db,
        cloud,
        h,
        save,
        paint,
        icon,
        state,
        topics,
        topicById,
        byTopic,
      });
      return;
    }
    const general = (s.curated || []).filter(
      (t) => !schoolTopics(s).includes(t),
    );
    const boardDetails = !universityLevel && active.classes?.length
      ? "<h3>Board curricula</h3>" + active.classes.map(m =>
        '<details class="boardMapping"' + (active.classes.length === 1 ? " open" : "") + '><summary>' +
        h([m.board, "Class " + m.grade, m.title, m.code, m.year].filter(Boolean).join(" · ")) +
        '</summary><p><a target="_blank" rel="noopener noreferrer" href="' + h(m.url) + '">' +
        h(m.group || "Syllabus source") + " ↗</a></p>" +
        m.units.map(u => '<h4>' + (u.semester ? 'Sem ' + u.semester + ' · ' : '') + h(u.name) + ' <a target="_blank" rel="noopener noreferrer" href="' +
          h(u.sourceUrl || m.url) + (u.page ? '#page=' + u.page + '">p. ' + u.page : '">Source ↗') + '</a></h4><div class="smTags">' + tags(u.topics) + "</div>").join("") +
        (!m.units.length ? "<p>Subject listing only. See the source for the syllabus.</p>" : "") + "</details>"
      ).join("") : "";
    const schoolPanel =
      !universityLevel && s.school && !boardDetails
        ? '<h3>School tags</h3><div class="smTags">' +
          s.school.tags.map((t) => "<span>" + h(t) + "</span>").join("") +
          "</div>" +
          Object.entries(s.school.bands)
            .filter(([key]) => !filters.band || filters.band === key)
            .map(
              ([key, ids]) =>
                "<h3>" +
                bands[key] +
                '</h3><div class="smTags">' +
                tags(ids) +
                "</div>",
            )
            .join("")
        : "";
    panel.scrollTop = 0;
    panel.innerHTML =
      "<h2>" +
      h(s.name) +
      "</h2><small>Subject ID · " +
      h(s.id) +
      "</small>" +
      (s.aliases.length
        ? "<p>Also listed as " + s.aliases.map(h).join(" · ") + "</p>"
        : "") +
      (custom.some((t) => t.subjectId === s.id)
        ? '<h3>Workspace topics</h3><div class="smTags">' +
          tags(custom.filter((t) => t.subjectId === s.id).map((t) => t.id)) +
          "</div>"
        : "") +
      boardDetails + schoolPanel +
      (!school && general.length
        ? '<h3>Master topics · curated</h3><div class="smTags">' +
          tags(general) +
          "</div>"
        : "") +
      (!school && extracted(s).length
        ? '<h3>Topics found across syllabi</h3><div class="smTags">' +
          tags(extracted(s)) +
          "</div>"
        : "") +
      (s.suggested.length
        ? '<h3>Suggested topics · requires review</h3><div class="smTags proposed">' +
          tags(s.suggested) +
          "</div>"
        : "") +
      (!school && matches.length
        ? "<h3>University course mappings</h3><p>Topic tags are extracted keywords. Check the linked syllabus for exact coverage. R22 is shown separately for earlier ANU cohorts.</p>"
        : "") +
      (school ? [] : matches)
        .map((m) => {
          const src = sourceById.get(m.source);
          const existing = db.courses.some((c) => c.mappingId === m.id);
          return (
            '<div class="smCourse"><div class="row"><b>' +
            h(
              [
                m.university,
                m.regulation,
                courseContext(m).grade,
                "Sem " + m.semester,
              ].join(" · "),
            ) +
            '</b><a target="_blank" rel="noopener noreferrer" href="' +
            h(src.url) +
            "#page=" +
            m.page +
            '">Source p. ' +
            m.page +
            " ↗</a></div><p>" +
            h([m.code, m.title].filter(Boolean).join(" · ")) +
            "</p><small>" +
            h(
              [m.mode, (m.credits ?? "—") + " credits", m.role, m.scope]
                .filter((x) => x !== "Listed")
                .join(" · "),
            ) +
            "</small>" +
            (m.detail && m.detail !== m.page
              ? '<p><a target="_blank" rel="noopener noreferrer" href="' +
                h(src.url) +
                "#page=" +
                m.detail +
                '">Topic source p. ' +
                m.detail +
                " ↗</a></p>"
              : "") +
            (m.structureSource ? '<p><a target="_blank" rel="noopener noreferrer" href="' +
              h(sourceById.get(m.structureSource).url) + '#page=' + m.structurePage +
              '">Course structure p. ' + m.structurePage + ' ↗</a></p>' : '') +
            (m.detailTitle ? '<p>The detailed syllabus uses the title “' + h(m.detailTitle) + '”.</p>' : '') +
            (m.requirementNote ? '<p>' + h(m.requirementNote) + '</p>' : '') +
            (m.units?.length
              ? '<details class="boardMapping"><summary>View ' + h(/requirements$/i.test(m.scope) ? m.scope.toLowerCase() : 'syllabus sections') + ' (' + m.units.length + ')</summary>' +
                m.units.map(u => '<h4>' + h(u.name) + (u.page || m.detail
                  ? ' <a target="_blank" rel="noopener noreferrer" href="' + h(src.url) + '#page=' + (u.page || m.detail) + '">p. ' + (u.page || m.detail) + '</a>'
                  : '') + '</h4><div class="smTags">' + tags(u.topics) + '</div>').join('') +
                '</details>' : '') +
            (m.topics.length
              ? '<div class="smTags">' + tags(m.topics) + "</div>"
              : "<p>No course-specific tags verified.</p>") +
            (cloud.role === "Viewer"
              ? ""
              : '<button data-use="' +
                m.id +
                '">' +
                (existing ? "Open course" : "Add course") +
                "</button>") +
            "</div>"
          );
        })
        .join("");
    if (!school && matches.length) {
      const holder = document.createElement("div");
      holder.className = "smMappings";
      holder.append(...panel.querySelectorAll(".smCourse"));
      const label = (k, v, i) =>
        "<span>" +
        icon(i) +
        "<span><small>" +
        k +
        "</small>" +
        h(v) +
        "</span></span>";
      function path(item) {
        return (
          '<div class="mappingPath">' +
          [
            label("University", item.university, "Landmark"),
            label("Regulation", item.regulation, "FileText"),
            label("Programme", item.programme, "GraduationCap"),
            label("Branch", item.branch, "Network"),
            label("Semester", item.semester, "Layers"),
          ].join("") +
          "</div>"
        );
      }
      const groups = new Map();
      for (const [i, el] of Array.from(holder.children).entries()) {
        const item = matches[i],
          key = path(item);
        if (!groups.has(key)) {
          const group = document.createElement("div");
          group.innerHTML =
            key +
            '<div class="courseRow headingRow"><b>Code</b><b>Mapping type</b><b>Credits</b><b>Source</b></div>';
          holder.append(group);
          groups.set(key, group);
        }
        const group = groups.get(key);
        const sources = document.createElement("div");
        sources.append(...el.querySelectorAll("a"));
        const use = el.querySelector("[data-use]");
        const tags = el.querySelector(".smTags");
        const row = document.createElement("div");
        row.className = "courseRow";
        row.dataset.row = "details";
        row.tabIndex = 0;
        row.dataset.labels = "Code|Mapping type|Credits|Source";
        row.innerHTML =
          "<strong>" +
          h(item.code || "—") +
          "</strong><span>" +
          h(
            normalize(item.title) === normalize(s.name)
              ? item.mode
              : item.title,
          ) +
          "<small>" +
          h(
            [item.mode === "Lab" ? "Lab" : "", item.role, item.scope]
              .filter((x) => x && x !== "Listed")
              .join(" · "),
          ) +
          "</small></span><span>" +
          h(item.credits ?? "—") +
          "</span>";
        row.title = item.title;
        row.append(sources);
        if (use) row.append(use);
        el.replaceChildren(row);
        group.append(el);
        if (tags) {
          const details = document.createElement("details");
          details.innerHTML =
            "<summary>Related topics (" + item.topics.length + ")</summary>";
          details.open = matches.length === 1;
          details.append(tags);
          el.append(details);
        }
      }
      if (matches.length > 1 && active.ids.length)
        holder.insertAdjacentHTML(
          "beforeend",
          '<div class="smTags"><b>Related topics</b>' +
            tags(active.ids.slice(0, 4)) +
            (active.ids.length > 4
              ? "<button data-more>+" +
                (active.ids.length - 4) +
                " more</button>"
              : "") +
            "</div>",
        );
      const title = panel.querySelector("h2");
      title.insertAdjacentHTML(
        "beforebegin",
        '<div class="smCover ' +
          (/electronic|circuit|microprocessor/i.test(s.name) ? "chip" : "") +
          '">' +
          icon("BookOpen") +
          "</div>",
      );
      title.nextElementSibling.innerHTML =
        '<div class="subjectTags">' +
        badges(matches.map((c) => c.university)) +
        badges(matches.map((c) => c.programme)) +
        badges(matches.map((c) => c.regulation)) +
        '</div><div class="smByline">' +
        h(unique(matches.map((c) => c.branch)).join(" · ")) +
        "</div>";
      const nav = document.createElement("div");
      nav.className = "smNav";
      nav.innerHTML =
        '<button aria-pressed="true">Course mappings (' +
        matches.length +
        ")</button><button>Topics (" +
        active.ids.length +
        ")</button>";
      title.nextElementSibling.after(nav);
      const info = document.createElement("div");
      info.hidden = true;
      while (nav.nextSibling) info.append(nav.nextSibling);
      panel.append(holder, info);
      const more = holder.querySelector("[data-more]");
      if (more) more.onclick = () => nav.lastElementChild.click();
      nav.querySelectorAll("button").forEach(
        (b, i) =>
          (b.onclick = () => {
            holder.hidden = !!i;
            info.hidden = !i;
            for (const a of nav.children)
              a.setAttribute("aria-pressed", String(a === b));
          }),
      );
      paint();
    }
  }
  $(".smFilters").oninput = (event) => {
    const name = event.target.name;
    const sector = $("[name=sector]");
    const clear = (names) =>
      names.forEach((n) => {
        $("[name=" + n + "]").value = "All";
      });
    if (name === "q") topic = "";
    if (name === "grade") clear(["band"]);
    if (name === "band") clear(["grade"]);
    if (["board", "band", "grade"].includes(name)) sector.value = "School";
    if (
      ["programme", "university", "branch", "semester", "regulation"].includes(
        name,
      ) &&
      (sector.value !== "Engineering" || name === "programme")
    )
      sector.value = "University";
    if (["sector", "university", "programme", "regulation"].includes(name)) {
      const value = (key) => $("[name=" + key + "]").value;
      let pool = courses.filter(
        (c) =>
          (sector.value !== "Engineering" ||
            courseContext(c).segment === "Engineering") &&
          (value("university") === "All" ||
            value("university") === c.university),
      );
      for (const key of ["programme", "regulation", "branch"]) {
        const el = $("[name=" + key + "]");
        const choices = new Set(pool.map((c) => c[key]));
        for (const option of el.options)
          option.hidden = option.value !== "All" && !choices.has(option.value);
        if (!choices.has(el.value)) el.value = "All";
        if (el.value !== "All") pool = pool.filter((c) => c[key] === el.value);
      }
    }
    if (sector.value !== "School") clear(["board", "band", "grade"]);
    if (!["Engineering", "University"].includes(sector.value))
      clear(["programme", "university", "branch", "semester", "regulation"]);
    offset = 0;
    selected = null;
    draw();
  };
  root.onclick = (event) => {
    const node = event.target.closest("button");
    if (!node) return;
    if (node.dataset.focus) {
      selected = node.dataset.focus;
      for (const el of root.querySelectorAll(".smFilters [name]"))
        el.value = el.name === "q" ? topicById.get(selected) : "All";
      offset = 0;
      draw();
      return;
    }
    if (
      !["view", "topic", "do", "jump", "use", "subject"].some(
        (k) => k in node.dataset,
      )
    )
      return;
    if (node.dataset.view) {
      if (view === node.dataset.view) return;
      view = node.dataset.view;
      $("[name=subject]").value = "All";
      topic = "";
      offset = 0;
      selected = null;
      $("[name=q]").value = "";
      draw();
      return;
    }
    if (
      node.dataset.topic ||
      node.dataset.do === "clear" ||
      node.dataset.jump
    ) {
      topic = node.dataset.topic || (node.dataset.jump ? selected : "");
      view = "subjects";
      for (const el of root.querySelectorAll(".smFilters [name]"))
        el.value = el.name === "q" ? "" : "All";
      selected = node.dataset.jump || null;
      offset = selected
        ? Number($(".smPage select").value) *
          Math.floor(
            byTopic.get(topic).findIndex((s) => s.id === selected) /
              Number($(".smPage select").value),
          )
        : 0;
      draw();
      $("#smList").scrollTop = 0;
      return;
    }
    if (node.dataset.use) {
      if (cloud.role === "Viewer") return;
      const m = courses.find((t) => t.id === node.dataset.use);
      const current = db.courses.find((c) => c.mappingId === m.id);
      if (current) return openCourse(current);
      const s = subjectById.get(m.subjectId);
      form(
        "Add mapped course",
        "<p>" +
          h(
            s.name +
              " · " +
              m.university +
              " " +
              m.regulation +
              " · " +
              courseContext(m).grade +
              " · Semester " +
              m.semester,
          ) +
          "</p>" +
          field("teacher", "Faculty") +
          field("section", "Batch / section", m.regulation) +
          (m.topics.length
            ? field(
                "topics",
                "Review extracted topics (comma separated)",
                m.topics.map((t) => topicById.get(t)).join(", "),
                "area",
                false,
              ) +
              field("date", "Target date", "", "date") +
              field("periods", "Teaching periods", "", "number")
            : "<p>This mapping has no extracted topics. You can add units in Subjects & Topics.</p>"),
        (d) => {
          const list = unique(
            (d.topics || "")
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean),
          );
          if (list.length && (!Number.isInteger(+d.periods) || +d.periods < 1))
            throw Error("Enter positive teaching periods.");
          openCourse({
            subjectId: s.id,
            mappingId: m.id,
            subject:
              s.name +
              (m.mode === "Lab" && !/\b(lab|laboratory)\b/i.test(s.name)
                ? " Lab"
                : ""),
            courseCode: m.code || "",
            regulation: m.regulation,
            credits: m.credits,
            ...courseContext(m),
            programme: m.programme,
            branch: m.branch,
            institution: db.name,
            board: "University",
            authority: m.university,
            section: d.section,
            teacher: d.teacher,
            term: String(m.semester),
            reference: sourceById.get(m.source).url + "#page=" + (m.detail || m.page),
            chapters: m.units?.length && d.topics === m.topics.map(id => topicById.get(id)).join(", ")
              ? mappedChapters(m.units,sourceById.get(m.source).url).map((unit, i) => ({ ...unit, date: d.date, periods: Math.floor(+d.periods / m.units.length) + Number(i < +d.periods % m.units.length) }))
              : list.length
              ? [
                  {
                    name: "Reviewed topics",
                    topics: list.join(", "),
                    done: 0,
                    periods: +d.periods,
                    date: d.date,
                    actual: 0,
                    outcome: "",
                  },
                ]
              : [],
            lessons: [],
            sheets: [],
            papers: [],
            questions: [],
          });
        },
        "Add to workspace",
      );
      return;
    }
    if (node.dataset.subject) selected = node.dataset.subject;
    if (node.dataset.do)
      offset +=
        node.dataset.do === "prev"
          ? -Number($(".smPage select").value)
          : Number($(".smPage select").value);
    draw();
  };
  draw();
}
