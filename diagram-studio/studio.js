import "./style.css";
import { diagrams, drawing, esc, shuffle, score } from "./library.js";
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function png(svg) {
  const img = new Image(),
    url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 2880;
    canvas.height = 1344;
    canvas.getContext("2d").drawImage(img, 0, 0, 2880, 1344);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((blob) =>
        blob ? resolve(blob) : reject(Error("Unable to render image.")),
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
export function openDiagrams(course, actor) {
  const container = document.createElement("div");
  container.className = "ds";
  container.setAttribute("role", "dialog");
  container.setAttribute("aria-label", "Diagram Studio");
  container.setAttribute("aria-modal", "true");
  const previous = document.activeElement;
  const inactive = Array.from(
    document.querySelectorAll("body > aside, body > main, body > header"),
  ).filter((v) => !v.inert);
  inactive.forEach((v) => (v.inert = true));
  document.body.append(container);
  const key = "diagram-studio:v1:" + actor + ":" + course.bankId;
  let prefs = JSON.parse(
    localStorage.getItem(key) || '{"saved":[],"scores":{},"chapters":{}}',
  );
  const persist = () => {
    try {
      localStorage.setItem(key, JSON.stringify(prefs));
    } catch {
      status("Browser storage is full. Progress is temporary.");
    }
  };
  const q = (s) => container.querySelector(s);
  const button = (action, name) =>
    `<button type="button" data-ds="${action}">${esc(name)}</button>`;
  const chapters = course.chapters.map((ch) => ch.name);
  const subjects = ["All", "Biology", "Chemistry"];
  const initial =
    subjects
      .slice(1)
      .find((s) => course.subject.toLowerCase().includes(s.toLowerCase())) ||
    "All";
  let current = diagrams.find((d) => d.subject === initial) || diagrams[0],
    items = diagrams,
    mode = "Study",
    saved = false,
    showKey = false,
    zoom = false;
  container.innerHTML = `<div class="ds-head">${button("back", "← Tools")}<div><b>Diagram Studio</b><small>${esc(course.grade)} · ${esc(course.subject)}</small></div>
 <div class="ds-spacer"></div>${button("favorite", "☆ Save")}${button("svg", "SVG")}${button("png", "PNG")}${button("print", "Print / PDF")}</div>
 <div class="ds-body"><div class="ds-browser"><div class="ds-filters">
 <div class="ds-between"><strong>Library · 50</strong>${button("saved", "Saved")}</div>
 <input aria-label="Search diagrams" type="search" placeholder="Search diagrams or parts">
 <div class="ds-subjects">${subjects.map((s, i) => button("subject" + i, s)).join("")}</div>
 <select aria-label="Filter by unit"></select>
 <div class="ds-between"><small class="ds-count"></small>${button("pack", "Print set")}</div>
 </div><div class="ds-list"></div></div>
 <div class="ds-stage"><div class="ds-bar">${button("browse", "Library")}<div class="ds-modes">${["Study", "Practice", "Worksheet"].map((s) => button(s, s)).join("")}</div><div class="ds-spacer"></div>${button("prev", "←")}${button("next", "→")}</div>
 <div class="ds-content"></div><div role="status" class="ds-status"></div></div></div><div class="ds-print"></div>`;
  const control = (k) => q('[data-ds="' + k + '"]');
  const search = q("[type=search]"),
    filter = q(".ds-filters select");
  let subject = initial;
  const status = (t) => (q(".ds-status").textContent = t);
  function units() {
    const list = [
      ...new Set(
        diagrams
          .filter((d) => subject === "All" || d.subject === subject)
          .map((d) => d.unit),
      ),
    ];
    filter.innerHTML = ["All units", ...list]
      .map((t) => "<option>" + esc(t) + "</option>")
      .join("");
  }
  function library() {
    const term = search.value.trim().toLowerCase();
    items = diagrams.filter(
      (d) =>
        (!saved || prefs.saved.includes(d.id)) &&
        (subject === "All" || subject === d.subject) &&
        (filter.selectedIndex === 0 || filter.value === d.unit) &&
        [
          d.title,
          d.unit,
          d.subject,
          prefs.chapters[d.id],
          ...d.parts.map((p) => p.label),
        ]
          .join(" ")
          .toLowerCase()
          .includes(term),
    );
    q(".ds-count").textContent = items.length + " diagrams";
    control("pack").disabled = !items.length;
    control("saved").setAttribute("aria-pressed", saved);
    subjects.forEach((s, i) =>
      control("subject" + i).setAttribute("aria-pressed", subject === s),
    );
    q(".ds-list").innerHTML =
      items
        .map(
          (d) =>
            `<button data-item="${d.id}" aria-pressed="${d === current}">${drawing(d, "Study", true)}<span>${esc(d.title)}<small>${d.unit} ${prefs.scores[d.id] != null ? " · " + prefs.scores[d.id] + "/4" : ""}</small></span></button>`,
        )
        .join("") || "<p>No matches. Try another filter.</p>";
    for (const k of ["next", "prev"]) control(k).disabled = items.length < 2;
  }
  function stage() {
    status("");
    const d = current;
    container.dataset.subject = d.subject;
    control("favorite").textContent = prefs.saved.includes(d.id)
      ? "★ Saved"
      : "☆ Save";
    for (const k of ["Study", "Worksheet", "Practice"])
      control(k).setAttribute("aria-pressed", mode === k);
    const words = shuffle(d.parts);
    const exercise =
      mode === "Practice"
        ? `<div class="ds-quiz"><h3>Match each number to a part</h3><div class="ds-answers">${d.parts.map((p, i) => `<label>${i + 1}<select aria-label="Part ${i + 1}"><option value="">Choose a label</option>${words.map((w) => "<option>" + esc(w) + "</option>").join("")}</select><small></small></label>`).join("")}</div><div class="ds-between">${button("check", "Check answers")}<output aria-live="polite"></output>${button("reset", "Try again")}${button("key", "Reveal labels")}</div></div>`
        : "";
    q(".ds-content").innerHTML =
      `<div class="ds-between"><div><small>${d.subject.toUpperCase()} &nbsp; / &nbsp; ${d.unit.toUpperCase()}</small><h1>${esc(d.title)}</h1></div>${button("zoom", zoom ? "Fit" : "Enlarge")}</div>
 <div class="ds-art ${zoom ? "enlarged" : ""}">${drawing(d, showKey ? "Study" : mode)}</div>
 ${mode === "Study" ? "<p>" + esc(d.caption) + "</p>" : mode === "Worksheet" ? "<p>Write the name of each numbered part, then answer the question below.</p>" : exercise}
 <div class="ds-question"><strong>${esc(d.question)}</strong>${mode === "Worksheet" ? '<div class="ds-lines"></div>' : "<details><summary>Model answer</summary><p>" + esc(d.answer) + "</p></details>"}</div>
 <label class="ds-link">Link to course chapter<select aria-label="Course chapter"><option value="">No chapter selected</option>${chapters.map((name) => `<option ${name === prefs.chapters[d.id] ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label><small>Chapter links, favorites and best scores are saved in this browser for this course.</small>`;
    q(".ds-link select").onchange = (e) => {
      prefs.chapters[d.id] = e.target.value;
      persist();
      library();
    };
    q(".ds-stage").scrollTop = 0;
  }
  container.addEventListener("change", (event) => {
    if (!event.target.closest(".ds-answers")) return;
    q("output").textContent = "";
    event.target.nextElementSibling.textContent = "";
    delete event.target.dataset.right;
  });
  function select(d) {
    current = d;
    showKey = false;
    zoom = false;
    library();
    stage();
    container.classList.remove("browsing");
    q("[data-item][aria-pressed=true]")?.scrollIntoView({ block: "nearest" });
  }
  function filtered() {
    library();
    if (items.length && !items.includes(current)) {
      current = items[0];
      showKey = false;
      stage();
      library();
    }
    q(".ds-list").scrollTop = 0;
  }
  search.oninput = filter.onchange = filtered;
  function print(list) {
    const answer = mode === "Study";
    q(".ds-print").innerHTML = list
      .map(
        (
          d,
        ) => `<article><small>ACADEMIC STUDIO · ${d.subject} / ${d.unit}</small><h1>${esc(d.title)}</h1>
 ${answer ? "" : "<p>Name _________________________ &nbsp; Date ___________________</p>"}
 ${drawing(d, answer ? "Study" : "Worksheet")}
 ${answer ? "<p>" + esc(d.caption) + "</p>" : "<p>Label the numbered parts.</p>"}<strong>${esc(d.question)}</strong>
 ${answer ? "<p>" + esc(d.answer) + "</p>" : '<div class="ds-lines"></div>'}</article>`,
      )
      .join("");
    document.body.classList.add("ds-printing");
    try {
      window.print();
    } finally {
      document.body.classList.remove("ds-printing");
    }
  }
  function close() {
    document.removeEventListener("keydown", keys, true);
    container.remove();
    inactive.forEach((v) => (v.inert = false));
    previous?.focus();
  }
  function keys(e) {
    if (e.key === "Escape") {
      if (container.classList.contains("browsing"))
        container.classList.remove("browsing");
      else close();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "p") {
      e.preventDefault();
      print([current]);
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "k") e.stopPropagation();
  }
  document.addEventListener("keydown", keys, true);
  container.onclick = async (e) => {
    const el = e.target.closest("button");
    if (!el) return;
    if (el.hasAttribute("data-item")) return select(diagrams[+el.dataset.item]);
    const k = el.dataset.ds;
    if (k === "back") return close();
    if (k === "browse") return container.classList.toggle("browsing");
    if (k.startsWith("subject")) {
      subject = subjects[+k.slice(7)];
      units();
      return filtered();
    }
    if (k === "saved") {
      saved = !saved;
      return filtered();
    }
    if (k === "favorite") {
      prefs.saved = prefs.saved.includes(current.id)
        ? prefs.saved.filter((v) => v !== current.id)
        : [...prefs.saved, current.id];
      persist();
      control(k).textContent = prefs.saved.includes(current.id)
        ? "★ Saved"
        : "☆ Save";
      return library();
    }
    if (k === "next" || k === "prev")
      return select(
        items[
          (items.indexOf(current) + (k === "next" ? 1 : -1) + items.length) %
            items.length
        ],
      );
    if (["Study", "Practice", "Worksheet", "reset"].includes(k)) {
      mode = k === "reset" ? "Practice" : k;
      showKey = false;
      return stage();
    }
    if (k === "zoom") {
      zoom = !zoom;
      q(".ds-art").classList.toggle("enlarged", zoom);
      control("zoom").textContent = zoom ? "Fit" : "Enlarge";
      return;
    }
    if (k === "check") {
      const inputs = [...container.querySelectorAll(".ds-answers select")];
      const correct = score(
        current,
        inputs.map((i) => i.value),
      );
      inputs.forEach((v, i) => {
        v.nextElementSibling.textContent = correct[i]
          ? "✓ Correct"
          : v.value
            ? "Try again"
            : "Unanswered";
        v.dataset.right = correct[i];
      });
      const points = correct.filter(Boolean).length;
      q("output").textContent = points + " / 4";
      if (!showKey) {
        prefs.scores[current.id] = Math.max(
          prefs.scores[current.id] || 0,
          points,
        );
        persist();
        library();
      }
      return;
    }
    if (k === "key") {
      showKey = true;
      q(".ds-art").innerHTML = drawing(current);
      control("check").disabled = true;
      control("key").disabled = true;
      return;
    }
    if (k === "print" || k === "pack")
      return print(k === "pack" ? items : [current]);
    if (k === "svg" || k === "png") {
      const svg = drawing(current, showKey ? "Study" : mode),
        name = current.title + " - " + (showKey ? "Study" : mode) + "." + k;
      try {
        download(
          k === "svg"
            ? new Blob([svg], { type: "image/svg+xml" })
            : await png(svg),
          name,
        );
      } catch (err) {
        status(err.message);
      }
    }
  };
  units();
  select(current);
  control("back").focus();
}
