// Imported units only have aggregate totals. Keep these until a teacher records a breakdown.
export function distribute(x, n) {
  if (x.breakdown?.length === n) return x.breakdown.map((t) => ({ ...t }));
  let left = Number(x.actual) || 0;
  const rows = Array.from({ length: n }, (_, i) => {
    const plan = Math.floor(x.periods / n) + Number(i < x.periods % n);
    const taught = Math.min(left, plan);
    left -= taught;
    return { plan, taught, complete: i < x.done };
  });
  if (n) rows[n - 1].taught += left;
  return rows;
}
const percent = (v, t) => (t ? Math.min(100, Math.round((100 * v) / t)) : 0);
function calendarView(units, h) {
  const groups = Map.groupBy(units, ({ item }) => item.date?.slice(0, 7));
  return Array.from(groups, ([month, list]) => {
    if (!month) return "";
    const first = new Date(month + "-01T12:00");
    const count = new Date(
      first.getFullYear(),
      first.getMonth() + 1,
      0,
    ).getDate();
    return (
      "<h3>" +
      first.toLocaleDateString("en-GB", { year: "numeric", month: "long" }) +
      '</h3><div class="teachCalendar">' +
      ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        .map((d) => "<b>" + d + "</b>")
        .join("") +
      "<span></span>".repeat(first.getDay()) +
      Array.from(
        { length: count },
        (_, i) =>
          "<div>" +
          (i + 1) +
          list
            .filter(({ item }) => Number(item.date.slice(-2)) === i + 1)
            .map(
              ({ item, i }) =>
                '<button data-unit="' + i + '">' + h(item.name) + "</button>",
            )
            .join("") +
          "</div>",
      ).join("") +
      "</div>"
    );
  }).join("");
}
export function teaching(
  root,
  {
    db,
    c,
    topics,
    day,
    btn,
    icon,
    esc: h,
    paint,
    switchCourse,
    save,
    cloud,
    unit,
  },
) {
  const ch = c.chapters,
    can = cloud.role !== "Viewer";
  const sum = (k) => ch.reduce((n, x) => n + (+x[k] || 0), 0);
  const p = percent(sum("actual"), sum("periods"));
  const target = ch
    .map((x) => x.date)
    .filter(Boolean)
    .sort()
    .at(-1);
  const date = (d) =>
    d
      ? new Date(d + "T12:00").toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "—";
  const fields = ["grade", "regulation", "term", "subject", "section"];
  const filters = fields
    .map((k, i) => {
      const pool = db.courses.filter((x) =>
        fields.slice(0, i).every((key) => x[key] === c[key]),
      );
      if (!pool.some((x) => x[k])) return "";
      return (
        "<span>" +
        icon(
          ["GraduationCap", "Layers", "CalendarDays", "BookOpen", "School"][i],
        ) +
        '<select aria-label="' +
        k +
        '" data-filter>' +
        Array.from(new Set(pool.map((x) => x[k])))
          .map(
            (v) =>
              '<option value="' +
              db.courses.indexOf(pool.find((x) => x[k] === v)) +
              '" ' +
              (v === c[k] ? "selected" : "") +
              ">" +
              h(
                (k === "term"
                  ? c.regulation
                    ? "Semester "
                    : "Term "
                  : k === "section"
                    ? "Section "
                    : k === "grade" && !isNaN(+v)
                      ? "Class "
                      : "") + (v || "All"),
              ) +
              "</option>",
          )
          .join("") +
        "</select></span>"
      );
    })
    .join("");
  let active = Math.max(
      0,
      ch.findIndex((x) => x.done < topics(x).length),
    ),
    pos = 0,
    calendar = false;
  pos = Math.max(
    0,
    ch[active]
      ? distribute(ch[active], topics(ch[active]).length).findIndex(
          (t) => !t.complete,
        )
      : 0,
  );
  const open = new Set([active]);
  const meter = (v) =>
    '<span class="teachMeter"><i style="width:' +
    v +
    '%"></i></span> ' +
    v +
    "%";
  const status = (complete, started) =>
    '<span class="tStatus ' +
    (complete ? "finished" : started ? "started" : "") +
    '">' +
    (complete ? "✓ Complete" : started ? "◷ In progress" : "Planned") +
    "</span>";
  function draw() {
    const x = ch[active],
      names = x ? topics(x) : [],
      rows = x ? distribute(x, names.length) : [],
      t = rows[pos];
    const units = ch.map((item, i) => ({ item, i }));
    if (calendar)
      units.sort((a, b) =>
        String(a.item.date).localeCompare(String(b.item.date)),
      );
    root.innerHTML = `<div class="row"><h1>Subjects &amp; Topics</h1><div class="row">${can ? btn("Import syllabus", "upload", "CloudUpload") + btn("Create worksheet", "sheet:" + active, "Copy") + btn("Create test", "paper:" + active, "FileText") + btn("Add " + unit.toLowerCase(), "chapter", "Plus", "primary") : ""}</div></div>
 <div class="teachFilters">${filters}</div>
 <div class="teachHero surface"><i class="bookTree"></i><div><h2>${h(c.subject)}</h2>${icon("School")} ${h(c.teacher || "")}<p>${icon("GraduationCap")} ${h(
   fields
     .filter((k) => k !== "subject")
     .map((k) => c[k])
     .filter(Boolean)
     .join(" · "),
 )}</p></div><div class="teachRing" style="--value:${p}%"><b>${p}%<small>Periods taught</small></b></div><div class="teachMetrics"><b>${icon("CalendarDays")} ${sum("actual")} of ${sum("periods")}</b> periods taught<p>${icon("Activity")} Target<br><b>${date(target)}</b></p></div><i class="studentArt"></i></div>
 <div class="teachLayout"><div class="surface"><div class="teachTabs"><strong>${p}%</strong> <div>Teaching progress<br>${meter(p).split("</span>")[0]}</span></div><button data-tab="units" aria-pressed="${!calendar}">${icon("Layers")} Units</button><button data-tab="calendar" aria-pressed="${calendar}">${icon("CalendarDays")} Calendar</button></div>
 ${calendar ? calendarView(units, h) : ""}<div class="teachGrid titles"><b>Unit &amp; topic</b><b>Periods</b><b>Progress</b><b>Target</b><b>Status</b></div>
 ${
   units
     .map(
       ({ item: y, i }) =>
         `<button class="teachGrid ${active === i ? "highlight" : ""}" data-unit="${i}" aria-expanded="${open.has(i)}"><b>${open.has(i) ? "⌄" : "›"}　${icon(["BookOpen", "Layers", "Network", "Network", "Search"][i % 5])}　${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][i] || i + 1}. ${h(y.name)}</b><span>${y.actual || 0} / ${y.periods}</span><span>${meter(percent(y.actual, y.periods))}</span><span>${icon("CalendarDays")} ${date(y.date)}</span>${status(y.done === topics(y).length, y.actual || y.done)}</button>` +
         (open.has(i)
           ? topics(y)
               .map((name, j) => {
                 const r = distribute(y, topics(y).length)[j];
                 return `<button class="teachGrid teachTopic ${active === i && pos === j ? "highlight" : ""}" data-topic="${i},${j}"><span>${r.complete ? "☑" : "☐"}　${h(name)}</span><span>${r.taught} / ${r.plan}</span><span>${meter(r.complete ? 100 : percent(r.taught, r.plan))}</span><span>${date(y.date)}</span>${status(r.complete, r.taught)}</button>`;
               })
               .join("")
           : ""),
     )
     .join("") || "<p>Add a unit or import a syllabus to begin.</p>"
 }</div>
 <div class="surface teachSide"><i class="littleTree"></i><h3>${icon("FileText")} Update progress</h3>${x ? `<b title="${h(x.outcome || "")}">${unit} ${active + 1}. ${h(x.name)}</b>${can ? btn("Edit", "chapter:" + active) : ""}` : ""}
 ${
   t
     ? `<form><label>Topic<select name="topic">${names.map((name, j) => "<option " + (j === pos ? "selected" : "") + ' value="' + j + '">' + h(name) + "</option>").join("")}</select></label>
 <label>Periods taught<span class="teachStepper"><button type="button" data-step="-1" aria-label="Decrease periods">−</button><input name="taught" type="number" min="0" max="10000" required value="${t.taught}"><button type="button" data-step="1" aria-label="Increase periods">＋</button></span></label>
 <small>${t.plan} planned · ${x.breakdown ? "Recorded by topic" : "Estimated allocation from unit totals"}</small>
 <label><input type="checkbox" name="complete" ${t.complete ? "checked" : ""}> Topic completed</label>
 <label>Date<input name="date" type="date" required value="${h(t.date || day())}"></label><label>Notes<textarea name="notes" maxlength="2000">${h(t.notes || "")}</textarea></label>
 ${can ? '<button class="primary">✓　Save progress</button>' : ""}</form>`
     : ""
 }</div></div>`;
    paint();
    const form = root.querySelector("form");
    if (form) {
      for (const b of form.querySelectorAll("[data-step]"))
        b.onclick = () => form.elements.taught.stepUp(Number(b.dataset.step));
      form.elements.topic.onchange = (e) => {
        pos = +e.target.value;
        draw();
      };
      form.onsubmit = (e) => {
        e.preventDefault();
        if (!can) return;
        const d = new FormData(form);
        Object.assign(t, {
          date: d.get("date"),
          notes: d.get("notes"),
          complete: d.has("complete"),
          taught: +d.get("taught"),
          faculty: cloud.user?.uid || c.teacher || "Local",
        });
        x.breakdown = rows;
        x.done = rows.filter((r) => r.complete).length;
        x.actual = rows.reduce((n, r) => n + r.taught, 0);
        save();
      };
    }
  }
  root.onchange = (e) => {
    if (e.target.matches("[data-filter]")) switchCourse(+e.target.value);
  };
  root.onclick = (e) => {
    const d = e.target.closest("button")?.dataset;
    if (!d) return;
    if (d.unit != null) {
      active = +d.unit;
      pos = 0;
      if (open.has(active)) open.delete(active);
      else open.add(active);
    } else if (d.topic) {
      [active, pos] = d.topic.split(",").map(Number);
    } else if (d.tab) calendar = d.tab === "calendar";
    else return;
    draw();
  };
  draw();
}
