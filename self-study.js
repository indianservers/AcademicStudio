import "./self-study.css";

const modes = [
  ["infographics", "Infographics", "ChartNoAxesCombined"],
  ["explanation", "Explanation", "BookOpen"],
  ["mind-map", "Mind Map", "Network"],
  ["flashcards", "Flashcards", "Layers"],
];

export function studyBar(state, icon) {
  if (!state.library.ch || (!state.whole && !state.library.current)) return "";
  return `<section class="selfStudy" aria-label="${state.whole ? "Chapter" : "Topic"} self-study">
    <h3>Self-study</h3>
    <div class="studyModes">${modes.map(([key, title, pic]) => `<button data-study="${key}" aria-controls="studyView" aria-expanded="false">${icon(pic)}${title}</button>`).join("")}</div>
    ${state.study==="mind-map"?'<div class="curriculumCanvas">Opening mind map…</div>':""}
    <div id="studyView" hidden></div></section>`;
}

export function bindStudy(root, state, catalogue, body, h, render) {
  const bar = root.querySelector(".selfStudy");
  if (!bar) return;
  const { ch, items, current } = state.library;
  const target = state.whole ? null : current;
  const heading = h(target?.title || ch.name);
  const view = bar.querySelector("#studyView");

  const selected = target
    ? [target]
    : items.length
      ? items
      : [{ title: ch.name }];
  const rows = selected.map((item, i) => {
    const { definition, explanation, example } = item.sample || {};
    const terms = [
      ...new Set([...(item.concepts || []), ...(item.detail?.subtopics || [])]),
    ].filter((t) => t && t !== item.title);
    const note =
      definition || explanation
        ? null
        : target
          ? body(6)
          : catalogue.get(ch, items[i])?.[6];
    const intro = definition || explanation || note || terms.join(" · ");
    const title = h(item.title);
    const chips = terms.map((t) => `<span>${h(t)}</span>`).join("");
    const topic =
      !target && items.length
        ? `<button data-topic="${state.chapter}:${i}">Explore topic →</button>`
        : "";
    return {
      title,
      intro,
      definition,
      explanation,
      example,
      terms,
      chips,
      topic,
    };
  });
  const summary = target ? body(6) : body(13) || body(6);
  const text = (t) => (t ? `<p>${h(t)}</p>` : "");
  const number = (i) => String(i + 1).padStart(2, "0");
  const branches = target
    ? [
        [
          "Key idea",
          rows[0].intro !== rows[0].terms.join(" · ") && rows[0].intro,
          "What is the main idea?",
        ],
        [
          "How it works",
          rows[0].explanation !== rows[0].intro && rows[0].explanation,
          "How does it work?",
        ],
        ["Example", rows[0].example, "Can you give an example?"],
        [
          "Related concepts",
          rows[0].terms.join(" · "),
          "Which concepts are connected to this topic?",
        ],
      ].filter(([, value]) => value)
    : [];
  const recallable = target
    ? branches.map(([, answer, prompt]) => ({
        title: heading,
        intro: answer,
        prompt,
      }))
    : rows.filter((r) => r.intro || r.example);
  function contents(key) {
    if (key === "infographics" && body(22)) {
      return `<div class="studyTiles">${body(22).split(/\n/).map((line,i)=>{
        const [title,...parts] = line.split("|");
        return `<div><b>${number(i)}</b><h4>${h(title.trim())}</h4>${text(parts.join("|").trim())}</div>`;
      }).join("")}</div>`;
    }
    if (key === "infographics")
      return `<div class="studyTiles">${rows
        .map(
          (r, i) => `
      <div><b>${number(i)}</b><h4>${r.title}</h4>
      ${factorGraphic(r.title, r.definition)}
      ${text(r.definition || r.explanation || r.intro?.split("\n").find(Boolean))}
      <div class="studyTerms">${r.chips}</div>${r.topic}</div>`,
        )
        .join("")}</div>`;
    if (key === "mind-map" && target)
      return `<div class="studyMap"><strong>${heading}</strong><div>${branches.map(([label, value]) => `<details open><summary>${label}</summary>${label === "Related concepts" ? `<div class="studyTerms">${rows[0].chips}</div>` : text(value)}</details>`).join("") || text(body(5)) || "<p>No connections are mapped for this topic yet.</p>"}</div></div>`;
    if (key === "mind-map")
      return `<div class="studyMap"><strong>${h(ch.name)}</strong>
      <div>${rows
        .map(
          (r) => `<details open><summary>${r.title}</summary>
        <div class="studyTerms">${r.chips || text(r.intro)}</div>${r.topic}</details>`,
        )
        .join("")}</div></div>`;
    if (key === "explanation")
      return `<div class="studyRead">
      ${!target && !recallable.length ? text(summary) || "<p>Only the syllabus outline is available for this chapter.</p>" : ""}
      ${rows
        .map(
          (
            r,
            i,
          ) => `<details ${i === 0 ? "open" : ""}><summary>${number(i)} · ${r.title}</summary>
        ${text(r.definition)}${text(r.explanation)}
        ${!r.definition && !r.explanation ? text(r.intro) || "<p>No explanation is available for this topic yet.</p>" : ""}
        ${r.example ? `<div class="studyExample"><strong>Example</strong>${text(r.example)}</div>` : ""}${r.topic}</details>`,
        )
        .join("")}</div>`;
    if (!recallable.length)
      return (
        text(body(10)) ||
        "<p>No answers are available for this selection yet.</p>"
      );
    return `<div class="studyRecall"></div>`;
  }
  function card(i) {
    const r = recallable[i];
    view.querySelector(".studyRecall").innerHTML =
      `<small>Card ${i + 1} of ${recallable.length}</small>
      <h4>${r.title}</h4><p>${r.prompt || "Explain this topic in your own words."}</p>
      <details><summary>Show answer</summary>${text(r.intro || r.example)}</details>
      <button data-card="${i - 1}" ${i === 0 ? "disabled" : ""}>Previous</button>
      <button data-card="${(i + 1) % recallable.length}">${i === recallable.length - 1 ? "Start again" : "Next card"}</button>`;
  }
  const active = modes.find(([key]) => key === state.study);
  function refresh() {
    if (!active) return;
    const [key, title] = active;
    view.hidden = false;
    view.innerHTML = `<div class="studyHeading"><strong>${title} · ${heading}</strong><button data-collapse>Close</button></div>${contents(key)}`;
    bar
      .querySelector(`[data-study="${key}"]`)
      .setAttribute("aria-expanded", "true");
    if (key === "flashcards" && recallable.length) card(0);
  }
  refresh();
  bar.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-card")) return card(+button.dataset.card);
    if (!button.dataset.study && !button.hasAttribute("data-collapse")) return;
    const last = active?.[0];
    state.study =
      button.dataset.study === last ? undefined : button.dataset.study;
    render();
    document
      .querySelector(`[data-study="${state.study || last}"]`)
      ?.focus({ preventScroll: true });
  });
  return refresh;
}

// Show the same two integers side by side so learners can compare the rules.
function factorGraphic(title, definition) {
  if (!definition) return "";
  if (title === "Prime factors")
    return `<div class="studyFactors"><strong>60</strong><div>↓</div><div><b>2</b> × <b>2</b> × <b>3</b> × <b>5</b></div></div>`;
  if (title !== "HCF" && title !== "LCM") return "";
  const common = title === "HCF";
  const factors = (n, values) =>
    `<div>${n} = ${values.map(([value, selected]) => (selected ? `<b>${value}</b>` : value)).join(" × ")}</div>`;
  return `<div class="studyFactors">
    ${factors(12, [
      [2, true],
      [2, !common],
      [3, common],
    ])}
    ${factors(18, [
      [2, common],
      [3, true],
      [3, !common],
    ])}
    <strong>${common ? "Shared factors · 2 × 3 = 6" : "Highest powers · 2² × 3² = 36"}</strong></div>`;
}
