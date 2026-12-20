import { recallExercise } from "./study-practice.js";
export const types = [
  ["Teaching Plan", "CalendarDays", "Objectives, timing and guided practice"],
  ["Worksheet", "FileText", "Independent practice with an answer key"],
  ["Classroom PPT", "Laptop", "One idea per slide with discussion prompts"],
  ["Workbook", "BookOpen", "Guided exercises and reflection"],
  ["Question Bank", "Library", "Recall, application and reasoning"],
  ["Mind Map", "Network", "Branch from the topic to related concepts"],
  ["Revision Notes", "BookMarked", "Key ideas and quick recall"],
  ["Solved Examples", "CircleCheck", "Step-by-step worked solutions"],
  ["Question Paper", "Copy", "Marks, instructions and marking guide"],
  ["Classroom Activity", "Layers", "Group task with a debrief"],
  ["Flashcards", "Copy", "Front and back recall cards"],
  ["Homework Sheet", "House", "Independent tasks and self-check"],
  ["Practical Manual", "FlaskConical", "Materials, procedure and observations"],
  ["Chapter Summary", "Folder", "Connections across the chapter"],
  ["Remedial Material", "Activity", "Scaffolded steps and checks for gaps"],
];
export function scopeFor(c, path, ch, item) {
  return JSON.stringify([
    ...path.map((p) => p.value),
    c.subject,
    c.courseCode || "",
    ch.name,
    item?.title || null,
  ]);
}
export function buildPack(ch, items, current, options = {}) {
  const selected = current
    ? [current]
    : items.length
      ? items
      : [{ title: ch.name, concepts: [] }];
  const names = selected.map((t) => t.title).join(", ") || ch.name;
  const recall = new Map(selected.filter(t=>!t.sample).map(t=>[t,recallExercise(t)]));
  const notes = (t) => recall.get(t)?.outline ||
    [
      t.sample?.definition,
      t.sample?.explanation,
      ...(t.detail?.subtopics || []),
      ...t.concepts,
    ]
      .filter(Boolean)
      .join(" ");
  const outline = selected.map((t) => t.title + "\n" + notes(t)).join("\n\n");
  const worked = selected
    .map((t) => t.sample ? t.title + "\n" + t.sample.explanation + "\n" + t.sample.example : recall.get(t)?.worked)
    .filter(Boolean)
    .join("\n\n");
  const prime = ["Prime factors","Prime factorisation"].includes(current?.title) && current.sample;
  const hcf = current?.title === "HCF" && current.sample;
  const lcm = current?.title === "LCM" && current.sample;
  const tests = hcf
    ? [
        [
          "List the common factors of 12 and 18.",
          "The factors shared by both lists are 1, 2, 3 and 6.",
        ],
        [
          "Find the HCF of 36 and 60 using prime powers.",
          "36 = 2² × 3² and 60 = 2² × 3 × 5. Take the smaller shared powers to get 2² × 3 = 12.",
        ],
        [
          "Cut ribbons of lengths 84 cm and 126 cm into equal pieces with no waste. What is the greatest possible piece length?",
          "84 = 2² × 3 × 7 and 126 = 2 × 3² × 7. The HCF is 42 cm, giving two and three pieces respectively.",
        ],
        [
          "Is the HCF of two numbers always smaller than both? Justify.",
          "No. HCF(8, 24) = 8 because 8 divides 24 and no larger number divides 8.",
        ],
      ]
    : lcm
      ? [
          [
            "Write the first three positive common multiples of 4 and 6.",
            "12, 24 and 36. Each is divisible by both 4 and 6.",
          ],
          [
            "Find the LCM of 18 and 24 using prime powers.",
            "18 = 2 × 3² and 24 = 2³ × 3. Take the largest powers to get 2³ × 3² = 72.",
          ],
          [
            "Two buses leave together at 9 am and run every 12 and 20 minutes. When do they next leave together?",
            "12 = 2² × 3 and 20 = 2² × 5, so LCM = 60 minutes. They next leave together at 10 am.",
          ],
          [
            "Is the LCM always the product of the two numbers? Explain.",
            "No. For 4 and 6 the product is 24, but their common factor 2 is counted twice. The LCM is 12.",
          ],
        ]
      : prime
        ? [
            [
              "Which of 1, 2, 9 and 11 are prime?",
              "2 and 11 have exactly two factors. 1 has only one and 9 = 3 × 3.",
            ],
            [
              "Express 84 as a product of primes.",
              "84 = 2 × 42 = 2 × 2 × 21 = 2² × 3 × 7.",
            ],
            [
              "A student writes 90 = 9 × 10. Is this a prime factorisation? Explain and correct it.",
              "Both factors are composite. 9 = 3² and 10 = 2 × 5, so 90 = 2 × 3² × 5.",
            ],
            [
              "Two students start trees for 72 with 8 × 9 and 6 × 12. Explain why the results agree.",
              "8 × 9 = 2³ × 3². Also 6 × 12 = (2 × 3)(2² × 3) = 2³ × 3². Prime factorisation is unique up to order.",
            ],
          ]
        : selected.flatMap((t) => recall.get(t)?.tests || [
            [
              "Explain " + t.title + " in your own words.",
              t.sample?.definition ||
                "Check the explanation against the course text. Include " +
                  (t.concepts.join(", ") || t.title) +
                  ".",
            ],
            t.sample?.check || [
              "Describe how to apply " +
                t.title +
                " to an example. Justify each step.",
              t.sample?.example ||
                "Look for a relevant example and an explicit link to " +
                  (notes(t) || t.title) +
                  ".",
            ],
            [
              "How could you check a classmate’s explanation of " +
                t.title +
                "?",
              t.sample?.explanation ||
                "Compare the reasoning with the assigned reading and identify supporting evidence.",
            ],
          ]);
  const questions = tests.map(([q], i) => i + 1 + ". " + q).join("\n\n");
  const key =
    "Teacher guide\n" + tests.map(([, a], i) => i + 1 + ". " + a).join("\n");
  const task = hcf
    ? "Arrange 24 red counters and 36 blue counters into identical groups without leftovers. List all possible group counts. Explain why 12 groups is the maximum."
    : lcm
      ? "Use two colours to mark jumps of 6 and 8 on a number line up to 48. Identify the first positive overlap and explain why the next occurs at 48."
      : prime
        ? "In pairs, draw two factor trees for 72 starting with different pairs. Circle the prime leaves. Compare their products."
        : current?.sample?.check
          ? "Solve independently, compare methods in pairs and justify each step.\n" + current.sample.check[0]
        : recall.size && [...recall.values()].every(Boolean) && recall.size===selected.length
          ? [...recall.values()].map(card=>card.task).join("\n\n")
        : "In pairs, annotate a textbook example of " +
          names +
          ". Label the key ideas, cover the example and reconstruct it from memory. Swap and identify one missing link.";
  const home = prime
    ? "Factor 120 in two ways. Multiply the primes to check your answer."
    : current?.sample?.check?.[0] || (recall.get(current) ? "Recreate the study map for " + names + " from memory. Mark a correction in a different colour." : "Find a second example of " +
      names +
      " in your course text. Explain it in three steps and cite the page.");
  const {
    duration = 40,
    method = "Activity based",
    ability = "Mixed ability",
    life = true,
    assessment = true,
    homework = true,
  } = options;
  const n = Number(duration),
    start = Math.floor(n / 8),
    model = Math.floor(n / 4),
    end = assessment ? start : 0;
  const plan = [
    n + " minutes · " + method + " · " + ability,
    "Goal\n" +
      (prime
        ? "Break a composite number into primes and verify the product."
        : "Explain " + names + " and justify an example using evidence."),
    start + " min · Recall\n" + tests[0]?.[0],
    model + " min · Model\n" + (worked || outline),
    life &&
      "Everyday connection\n" +
        (prime
          ? "Arrange 60 chairs in rows of 6. Split 6 and 10 into prime factors. How does the result change for rows of 5?"
          : "Ask learners to connect " +
            names +
            " to a situation at home or work. Which details fit, and where does the comparison break down?"),
    n -
      start -
      model -
      end +
      " min · Practice\n" +
      (method === "Direct instruction"
        ? "Demonstrate the task first, then repeat independently. "
        : method === "Inquiry based"
          ? "Predict the result before comparing approaches. "
          : "") +
      task,
    ability === "Extension"
      ? "Challenge learners to construct and defend a counterexample."
      : ability === "Foundation"
        ? "Model the first step, provide a word bank and rehearse each step aloud."
        : "Pair a narrator with a checker. Switch roles halfway.",
    assessment &&
      end +
        " min · Exit ticket\n" +
        tests[1]?.[0] +
        "\nLook for · " +
        tests[1]?.[1],
    homework && "Homework\n" + home,
  ]
    .filter(Boolean)
    .join("\n\n");
  return [
    plan,
    "Name __________________   Date __________\nShow your reasoning.\n\n" +
      questions +
      "\n\n" +
      key,
    [
      "Opening question\n" + tests[0]?.[0],
      outline,
      worked,
      "Try together\n" + task,
      "Exit ticket\n" + tests[1]?.[0],
    ]
      .filter(Boolean)
      .join("\n\n"),
    "Read and underline key words\n" +
      outline +
      "\n\nModel\n" +
      (worked || task) +
      "\n\nYour turn\n" +
      questions +
      "\n\nReflection\nWhich step did you revise and why?\n\n" +
      key,
    tests.map(([q, a], i) => i + 1 + ". " + q + "\n" + a).join("\n\n"),
    ch.name +
      "\n" +
      selected
        .map(
          (t) =>
            "├─ " +
            t.title +
            "\n" +
            [...t.concepts, ...(t.detail?.subtopics || [])]
              .map((v) => "    └─ " + v)
              .join("\n"),
        )
        .join("\n"),
    outline + "\n\nRecall without looking\n" + questions,
    worked,
    "Total " +
      tests.length * 2 +
      " marks · Answer all questions. Show your reasoning.\n\n" +
      questions +
      "\n\nAward 1 mark for the idea and 1 for the justification per question.\n" +
      key,
    "Materials · Paper, pencils and course text\n\n" +
      task +
      "\n\nDebrief\nWhich steps were essential? Compare two groups’ work and justify one correction.",
    tests.map(([q, a]) => "Front · " + q + "\nBack · " + a).join("\n\n"),
    home +
      "\n\n" +
      questions +
      "\n\nSelf-check\n" +
      (prime
        ? "120 = 2³ × 3 × 5."
        : current?.sample?.check?.[1] || recall.get(current)?.outline || "Underline the evidence supporting each claim."),
    "Investigation · " +
      names +
      "\nMaterials · Paper, pencils and textbook\n\nProcedure\n" +
      task +
      "\n\nObservation log\nPrediction | First attempt | Second attempt | Difference\n\nConclusion\nState one finding and cite the observation that supports it.",
    (items.length ? items : selected)
      .map((t) => t.title + "\n" + notes(t))
      .join("\n\n"),
    "Check prior knowledge\n" +
      tests[0]?.[0] +
      "\n\nRevisit\n" +
      tests[0]?.[1] +
      "\n\nModel one step at a time\n" +
      (worked || outline) +
      "\n\nRetry\n" +
      tests[1]?.[0] +
      "\n\nCheck together\n" +
      tests[1]?.[1],
  ];
}
