import {
  createElement,
  GraduationCap,
  Clock3,
  Target,
  Layers,
  Calendar,
  BookOpen,
  PencilLine,
  ListChecks,
} from "lucide";
import { isFoundation } from "./lesson-school.js";
import { applyExamples } from "./school-practice.js";
import { scopeFor } from "./materials.js";
import {
  adaptRoutine,
  schedule,
  schedulePages,
  periodCount,
} from "./lesson-engine.js";

export const symbol = (shape) => {
  const node = createElement(shape);
  node.setAttribute("aria-hidden", "true");
  return node.outerHTML;
};
export const escapeText = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export function planContext({
  c,
  ch,
  items,
  target,
  path,
  cloud,
  published,
  school,
  translation,
}) {
  const item = target || items[0];
  const prime =
    /mathematics/i.test(c.subject) &&
    ch.name === "Real Numbers" &&
    (!target ||
      /^prime fact|fundamental theorem of arithmetic/i.test(target.title));
  const title = prime
    ? "Fundamental Theorem of Arithmetic"
    : target?.title || ch.name;
  const key =
    "studio:plan:" +
    JSON.stringify([
      cloud.user?.uid || "local",
      cloud.owner || "local",
      c.bankId,
      scopeFor(c, path, ch, target),
    ]);
  const reference = item?.node?.verified || item?.sample || item?.detail || {};
  const points = (
    target
      ? [...(target.concepts || []), ...(target.detail?.subtopics || [])]
      : items.map((t) => t.title)
  ).slice(0, 4);
  const selected = items.length ? items : target ? [target] : [];
  const urls = [
    ch.sourceUrl,
    c.reference,
    ...selected.flatMap((t) => (t.node?.evidence || []).map((s) => s.url)),
  ];
  return {
    segment: c.segment,
    board: c.board,
    suggested: c.segment === "School" && ch.name === "Suggested topics",
    topics: target ? [target.title] : selected.map((t) => t.title),
    topicDetails: selected.map((t) => ({
      title: t.title,
      points: [...(t.concepts || []), ...(t.detail?.subtopics || [])],
      reference: t.node?.verified || t.sample || t.detail || {},
    })),
    curriculum: [...path.map((p) => p.value), c.subject, c.courseCode]
      .filter(Boolean)
      .join(" · "),
    sources: [
      ...new Set(
        urls.filter(
          (url) =>
            typeof url === "string" &&
            /^https:\/\//i.test(url) &&
            URL.canParse(url),
        ),
      ),
    ],
    evidence: [
      ...new Set(
        selected
          .flatMap((t) =>
            (t.node?.evidence || []).map((s) => s.name || s.title),
          )
          .filter(Boolean),
      ),
    ],
    version: published?.version,
    canApprove: cloud.role !== "Viewer",
    periods: ch.periods,
    key,
    title,
    grade: c.grade || c.term,
    subject: c.subject,
    chapter: ch.name,
    prime,
    reference,
    points,
    school: school || c.institution || "",
    reviewed: !!published && !translation,
    localResource: !!published?.local,
    source: translation || published?.body || "",
    outcome: ch.outcome,
  };
}
export function loadOptions(ctx) {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(ctx.key));
  } catch {}
  return {
    duration: 40,
    syllabusTopics: "",
    span: "Daily",
    weekly: 5,
    periods: Math.min(60, Math.max(1, +ctx.periods || ctx.topics.length || 1)),
    date: "",
    references: false,
    edits: {},
    copyName: "Original",
    method: "Activity based",
    ability: "Mixed ability",
    life: true,
    assessment: true,
    homework: true,
    school: ctx.school,
    header: false,
    keys: false,
    notes: "",
    ...saved,
  };
}
const arithmetic = {
  objectives: [
    "State the Fundamental Theorem of Arithmetic.",
    "Express a given composite number as a product of primes (prime factorisation).",
    "Recognise the uniqueness of the prime factorisation of a number.",
  ],
  materials: [
    "Board and markers / chalk",
    "Worksheet (activity and practice questions)",
    "Projector (optional)",
  ],
  stages: [
    [
      "Recall prime numbers and composite numbers.",
      "Ask “What are the prime factors of 30?” (30 = 2 × 3 × 5).",
    ],
    [
      "State the Fundamental Theorem of Arithmetic.",
      "“Every composite positive integer can be expressed as a product of primes. This factorisation is unique apart from the order of the factors.”",
      "Explain with a simple example, 60 = 2² × 3 × 5.",
    ],
    [
      "Pair activity. Find the prime factorisation of 72 and 90.",
      "Compare the results and discuss why factorisation is unique.",
    ],
    [
      "Solve two short questions together. Start with 84.",
      "Clarify when to stop splitting factors.",
    ],
    [
      "Individually, write the prime factorisation of 60.",
      "Collect responses and check for composite factors.",
    ],
  ],
  activities: [
    [
      "Warm-up",
      "List the factors of 2, 9 and 11. Which numbers have exactly two positive factors? Why does 1 belong to neither group?",
    ],
    [
      "Model a factor tree",
      "Write 60 at the top of the board. Split it into 6 × 10. Break each composite factor down until all leaves are prime.",
      "60 = (2 × 3) × (2 × 5) = 2² × 3 × 5. Multiply the factors to check the product.",
    ],
    [
      "Compare two approaches",
      "One partner begins with 72 = 8 × 9. The other begins with 72 = 6 × 12. Circle the prime leaves and arrange them in ascending order.",
      "Repeat with 90. Compare your lists. Which part of the tree changes, and what stays the same?",
    ],
    [
      "Everyday connection",
      "Arrange 60 chairs in 6 rows of 10 or 5 rows of 12. Show how both arrangements lead to the same prime factors.",
    ],
  ],
  practice: [
    [
      "Work together",
      "Start with 84 = 7 × 12. Split 12 into smaller factors and write the result using powers. Check the product.",
    ],
    [
      "Spot the error",
      "A learner writes 90 = 9 × 10 and stops. Explain why this is a factorisation but not a prime factorisation. Correct it.",
    ],
    [
      "Independent practice",
      "1. Draw a factor tree for 108. Write the result in index form.",
      "2. Find the HCF of 72 and 90 using their common prime powers.",
      "3. Choose a different starting pair for 108 and explain why the final factors agree.",
    ],
    [
      "Check for understanding",
      "Ask a partner to check that every final factor is prime, that repeated factors are counted and that the product is correct.",
    ],
  ],
  assess: [
    [
      "Exit ticket",
      "1. Express 60 as a product of prime powers.",
      "2. Could a different factor tree give a different list of prime factors? Explain in one sentence.",
    ],
    [
      "Success criteria",
      "Look for prime leaves only, accurate multiplicities and an explanation of uniqueness up to order.",
    ],
    [
      "Homework",
      "Draw two factor trees for 120 using different starting pairs. Write the prime factors in ascending order and check by multiplication.",
    ],
    [
      "Follow-up",
      "If a composite factor remains, ask the learner to test divisibility by 2, 3 and 5. Invite early finishers to construct a number with four prime factors counting repetitions.",
    ],
  ],
  key: "72 = 2³ × 3², 90 = 2 × 3² × 5, 84 = 2² × 3 × 7, 108 = 2² × 3³. HCF(72, 90) = 18. The exit ticket gives 60 = 2² × 3 × 5. Only the order changes. For homework, 120 = 2³ × 3 × 5.",
};
function general(ctx) {
  const { title, points, reference: r, subject } = ctx;
  const focus = points.join(", ") || title;
  const start =
    r.definition ||
    "Select an example of " +
      title +
      " from the assigned reading. Identify its most important features.";
  const model =
    r.example ||
    "Use an example from the " +
      subject +
      " course text. Mark the detail that explains why the example fits.";
  return {
    objectives: [
      ctx.outcome || "Explain " + title + " in your own words.",
      "Identify the key ideas in " + focus + ".",
      "Justify an example using evidence from the lesson.",
    ],
    materials: [
      subject + " course text",
      "Board and markers",
      "Notebooks and practice sheets",
    ],
    stages: [
      [
        "Ask what learners already know about " + title + ".",
        "Record two initial ideas.",
      ],
      ["Introduce " + focus + ".", start],
      [
        "In pairs, annotate an example from the course text.",
        "Compare the evidence each partner chose.",
      ],
      [
        "Model one response and ask for a second example.",
        "Correct one misconception together.",
      ],
      [
        "Write one explanation of " + title + ".",
        "Collect and compare responses.",
      ],
    ],
    activities: [
      [
        "Recall",
        "List three words connected with " +
          title +
          ". Compare with a partner and explain the connection.",
      ],
      ["Teacher model", start, r.explanation || model],
      [
        "Collaborative task",
        "Assign pairs one of these ideas – " +
          focus +
          ". Ask them to explain it with a labelled example, then swap work and ask a clarifying question.",
      ],
      [
        "Everyday connection",
        "Where might you encounter " +
          title +
          " outside the classroom? Identify one similarity and one limitation of the comparison.",
      ],
    ],
    practice: [
      ["Worked example", model],
      [
        "Guided questions",
        "Which details matter most? Explain your choice and cite a specific term, step or source.",
      ],
      [
        "Independent practice",
        "1. Summarise " + title + " in two sentences.",
        "2. Illustrate " + (points[0] || title) + " with a different example.",
        "3. Contrast it with a non-example and explain the difference.",
      ],
      [
        "Partner check",
        "Exchange responses. Underline the strongest evidence and mark one claim that needs clarification.",
      ],
    ],
    assess: [
      [
        "Exit ticket",
        "Explain " +
          title +
          " without using the textbook. Support your answer with one relevant detail.",
      ],
      [
        "Success criteria",
        "Check for accurate terms, relevant evidence and a clear connection between the example and the idea.",
      ],
      [
        "Homework",
        "Find another example of " +
          title +
          ". Record the source and explain how it relates to " +
          focus +
          ".",
      ],
      [
        "Follow-up",
        "Group responses by misconception. Revisit one difficult idea and ask learners to revise their explanations.",
      ],
    ],
    key:
      [r.definition, r.example].filter(Boolean).join(" ") ||
      "Accept responses that explain " +
        title +
        " accurately, address " +
        focus +
        " and justify an example with specific evidence from the assigned reading.",
  };
}
function splitText(text) {
  const parts = [];
  while (text.length > 0) {
    let end = Math.min(text.length, 1050);
    if (end < text.length)
      end = Math.max(
        text.lastIndexOf(" ", end),
        text.lastIndexOf("\n", end),
        900,
      );
    const lines = text.slice(0, end).split("\n");
    if (lines.length > 16) end = lines.slice(0, 16).join("\n").length + 1;
    parts.push(text.slice(0, end));
    text = text.slice(end);
  }
  return parts;
}
export const outline = [
  "Lesson overview",
  "Classroom activities",
  "Guided practice",
  "Assessment & homework",
];
function basePages(ctx, opts) {
  const data = adaptRoutine(
    ctx,
    structuredClone(ctx.prime ? arithmetic : general(ctx)),
  );
  applyExamples(data,ctx);
  const duration = +opts.duration;
  const times = [1, 2, 3, 1, 1].map((x) => Math.round((x * duration) / 8));
  times[2] += duration - times.reduce((a, b) => a + b, 0);
  const stageNames = [
    "Warm-up",
    "Concept explanation",
    "Activity",
    "Guided practice",
    "Exit ticket",
  ];
  if (!opts.life) data.activities.pop();
  if (!opts.homework) data.assess.splice(2, 1);
  if (!opts.assessment) {
    data.assess.shift();
    stageNames[4] = "Recap";
    data.stages[4] = ["Ask learners to summarise the lesson with a partner."];
  }
  if (opts.method !== "Activity based") {
    const intro =
      opts.method === "Direct instruction"
        ? "Demonstrate the task before learners try it."
        : "Ask for a prediction before showing the example.";
    data.stages[2].unshift(intro);
    data.activities[2].splice(1, 0, intro);
  }
  if (opts.ability !== "Mixed ability")
    data.practice[1].push(
      isFoundation(ctx)
        ? "Offer a choice of pictures and allow extra response time."
        : opts.ability === "Foundation"
          ? "Provide a word bank and model the first step."
          : "Ask learners to defend an alternative approach.",
    );
  if (opts.notes) data.activities.push(["Teacher notes", opts.notes]);
  if (opts.keys) data.assess.push(["Answer key", data.key]);
  const pages = [
    {
      title: ctx.title,
      objectives: data.objectives,
      materials: data.materials,
      rows: stageNames.map((name, i) => [
        times[i] + " min",
        name,
        data.stages[i],
      ]),
    },
    ...[data.activities, data.practice, data.assess].map((blocks, i) => ({
      title:
        i === 2 && !opts.homework ? "Assessment & support" : outline[i + 1],
      blocks,
    })),
  ];
  if (
    !ctx.source &&
    ctx.preparedPlan &&
    opts.span === "Daily" &&
    Number(opts.duration) === 40 &&
    opts.method === "Activity based" &&
    opts.ability === "Mixed ability" &&
    opts.life &&
    opts.assessment &&
    opts.homework &&
    !opts.notes &&
    !opts.references
  ) {
    ctx = { ...ctx, source: ctx.preparedPlan };
  }
  if (ctx.source) {
    const text = opts.keys
      ? ctx.source
      : ctx.source.split(
          /\r?\n[ \t]*(?:#{1,6}[ \t]*)?\**(?:teacher guide|answer keys?|self-check)\b/i,
        )[0];
    const original = splitText(text).map((body, i) => ({
      original: true,
      title:
        (ctx.reviewed ? "Published plan" : "Teaching plan") +
        (i ? " (continued)" : ""),
      blocks: [[ctx.title, body]],
    }));
    if ((!ctx.reviewed || ctx.localResource) && original.length) return original;
    return [...original, ...pages];
  }
  return pages;
}

export function schoolTopics(opts) {
  return [
    ...new Set(
      (opts.syllabusTopics || "")
        .split(/\r?\n/)
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ];
}
export function schoolLabel(ctx, opts) {
  if (!ctx.suggested) return "";
  return (
    (schoolTopics(opts).length ? "Teacher topics" : "Suggested topics") +
    " · Verify with " +
    (ctx.board || "your board")
  );
}
export function makePages(ctx, opts) {
  const multi = opts.span === "Chapter" || opts.span === "Weekly";
  if (opts.span === "Chapter" && ctx.topicDetails.length)
    ctx = { ...ctx, topics: ctx.topicDetails.map((t) => t.title) };
  const custom = ctx.suggested ? schoolTopics(opts) : [];
  if (ctx.suggested) {
    const topics = custom.length
      ? custom
      : ctx.topics.slice(0, periodCount(ctx, opts));
    const title = topics[0] || ctx.subject;
    ctx = {
      ...ctx,
      topics: multi ? topics : [title],
      title,
      chapter: ctx.subject,
      points: multi ? topics : [title],
      ...(custom.length
        ? {
            reference: {},
            topicDetails: [],
            source: "",
            evidence: [],
            reviewed: false,
            version: undefined,
          }
        : {}),
    };
  }
  const shared =
    multi && ctx.topics.length > 1
      ? {
          ...ctx,
          title: ctx.chapter,
          points: ctx.topics,
          prime: false,
          reference: {},
        }
      : ctx;
  const base = basePages(shared, opts);
  const original = base.filter((p) => p.original);
  const content = base.filter((p) => !p.original);
  if (!content.length) return original;
  const [overview, ...rest] = content;
  const pages = [...original];
  if (!opts.span || opts.span === "Daily") {
    pages.push({
      ...overview,
      id: "daily",
      label: outline[0],
      date: opts.date,
    });
  } else {
    pages.push(...schedulePages(ctx, opts));
    for (const [i, row] of schedule(ctx, opts).entries()) {
      const detail = ctx.topicDetails.find((t) => t.title === row.focus);
      const sub = {
        ...ctx,
        title: row.focus,
        points: detail?.points.length ? detail.points : [row.focus],
        reference: detail?.reference || {},
        prime:
          ctx.chapter === "Real Numbers" &&
          /mathematics/i.test(ctx.subject) &&
          /^(prime factors?|prime factorisation|fundamental theorem of arithmetic)$/i.test(
            row.focus,
          ),
        source: "",
      };
      const stage = basePages(sub, opts)[0];
      stage.title = row.label + " · " + row.focus;
      stage.id = opts.span + "-" + i + "-" + row.focus;
      stage.label = row.label + " · " + row.focus;
      if (isFoundation(ctx)) {
        if (row.step !== "Introduce")
          stage.rows[1][2] = [
            "Invite children to show what they remember about " +
              row.focus +
              ". Repeat the demonstration with a different picture.",
          ];
      } else if (row.step === "Practise") {
        stage.rows[1][2] = [
          "Ask learners to demonstrate a second example of " + row.focus + ".",
          "Compare their approach with the previous lesson.",
        ];
        stage.rows[2][2] = [
          "Work independently, then compare reasoning with a partner. Mark one revision.",
        ];
      } else if (row.step === "Assess and consolidate") {
        stage.rows[1][2] = [
          "Recall the main steps of " + row.focus + " without notes.",
        ];
        stage.rows[2][2] = [
          "Collect an individual response. Give feedback against the learning objectives and invite a correction.",
        ];
      }
      pages.push(stage);
    }
  }
  rest.forEach((p, i) =>
    pages.push({ ...p, id: opts.span + "-section-" + i, label: p.title }),
  );
  if (opts.references)
    pages.push({
      id: "references",
      label: "References",
      title: "Curriculum references",
      blocks: [
        ["Curriculum", ctx.curriculum, ctx.chapter],
        ["Topics", ctx.topics.join(" · ") || ctx.title],
        [
          "Sources",
          ...([...ctx.sources, ...ctx.evidence].length
            ? [...ctx.sources, ...ctx.evidence]
            : ["No source linked. Verify against the assigned syllabus."]),
        ],
        [
          "Material status",
          ctx.version
            ? "Includes published material v" +
              ctx.version +
              ". Teacher adaptations require separate review."
            : "Teaching template. Check the content against the original source.",
        ],
      ],
    });
  for (const page of pages) {
    if (page.original || page.id === "references") continue;
    if (custom.length) page.id = JSON.stringify([custom, page.id]);
    for (const field of editableSections(page)) {
      const changed = opts.edits?.[field.id];
      if (changed) field.set(changed);
    }
  }
  return pages;
}
export function editableSections(page) {
  if (page.original || page.id === "references") return [];
  const sections = [];
  const field = (key, name, lines, set) =>
    sections.push({ id: JSON.stringify([page.id, key]), name, lines, set });
  if (page.rows) {
    field(
      "goals",
      "Learning objectives",
      page.objectives,
      (v) => (page.objectives = v),
    );
    field(
      "materials",
      "Materials",
      page.materials,
      (v) => (page.materials = v),
    );
    page.rows.forEach((row) =>
      field(row[1], row[1], row[2], (v) => (row[2] = v)),
    );
  } else
    page.blocks.forEach((block) =>
      field(block[0], block[0], block.slice(1), (v) =>
        block.splice(1, block.length, ...v),
      ),
    );
  return sections;
}

const h = escapeText;
const bullets = (items) =>
  `<ul>${items.map((v) => `<li>${h(v)}</li>`).join("")}</ul>`;
const heading = (icon, text) => `<h3>${symbol(icon)}${h(text)}</h3>`;
export function pageHTML(page, ctx, opts) {
  const { grade, chapter } = ctx;
  const overview = !!page.rows;
  const gradeLabel = /^\d+$/.test(grade)
    ? "Class: " + grade
    : grade || ctx.subject;
  const school =
    opts.header && opts.school
      ? `<div class="lpSchool">${h(opts.school)}</div>`
      : "";
  return `<div class="lpPaper"><div class="lpContent">${school}
 <h2>${h(page.title)}</h2>
 <div class="lpTags"><span>${symbol(GraduationCap)}${h(gradeLabel)}</span><span>${symbol(Clock3)}Duration: ${h(opts.duration)} minutes</span>${page.date ? `<span>${h(page.date)}</span>` : ""}${ctx.suggested ? `<span>${h(schoolLabel(ctx, opts))}</span>` : overview ? "" : `<span>${h(chapter)}</span>`}</div>
 ${
   overview
     ? `<div class="lpIntro"><div>${heading(Target, "Learning Objectives")}${bullets(page.objectives)}</div><div>${heading(Layers, "Materials")}${bullets(page.materials)}</div></div>
 ${heading(Calendar, "Teaching Plan Timeline (" + opts.duration + " Minutes)")}
 <table><thead><tr><th>Time</th><th>Stage</th><th>Teacher Actions &amp; Key Details</th></tr></thead>
 <tbody>${page.rows.map(([time, stage, actions]) => `<tr><td><span>${time}</span></td><td>${h(stage)}</td><td>${actions.map((v) => (v.startsWith("“") ? `<blockquote>${h(v)}</blockquote>` : `<div class="lpPoint">${h(v)}</div>`)).join("")}</td></tr>`).join("")}</tbody></table>`
     : `<div class="lpSections">${page.blocks.map(([label, ...texts], i) => `<div>${heading([BookOpen, PencilLine, ListChecks, Target, Layers][i % 5], label)}${texts.map((text) => `<p>${h(text)}</p>`).join("")}</div>`).join("")}</div>`
 }
 </div></div>`;
}
export function sizePaper(el) {
  const inner = el.firstElementChild;
  inner.style.zoom = 1;
  const scale = Math.min(1, 644 / inner.scrollHeight);
  if (scale < 1) inner.style.zoom = scale;
}
export function planText(pages, ctx, opts) {
  return [
    ctx.subject +
      " · " +
      (schoolLabel(ctx, opts) || ctx.chapter) +
      " · " +
      opts.duration +
      " minutes",
    ...pages.flatMap((p) => [
      [p.title, p.date].filter(Boolean).join(" · "),
      ...(p.rows
        ? [
            "Learning objectives",
            ...p.objectives,
            "Materials",
            ...p.materials,
            ...p.rows.map((row) => row.flat().join(" · ")),
          ]
        : p.blocks.map((b) => b.join("\n"))),
    ]),
  ].join("\n\n");
}
