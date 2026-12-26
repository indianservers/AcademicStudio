import { boardCase } from "./board-cases.mjs";
import assert from "node:assert/strict";
import { hash } from "./db.mjs";

// Each lens specifies the evidence to collect, a modelling move, a likely
// error, a diagnostic question and the standard for a defensible answer.
function lens(c, h, x, y) {
  const s = c.subject,
    t = h.name + " " + h.topics;
  const young = c.segment === "School" && +c.grade <= 5;
  if (young && /math/i.test(s))
    return [
      "a drawing or set of counters",
      "show " + x + " with objects, then sketch the same arrangement",
      "point to the part of the drawing that each mark or number describes",
      "counting the same object twice or changing the arrangement while copying",
      "Can you show " + y + " another way without changing what it means?",
      "Both displays preserve the number, shape or relationship the child named",
    ];
  if (young && /environment|science/i.test(s))
    return [
      "a picture from the textbook",
      "circle a visible clue about " + x + " and describe it aloud",
      "say what you see before suggesting why it might be there",
      "presenting a guess about the picture as something visible",
      "Which part of the picture helps you explain " + y + "?",
      "The child points to a relevant feature and separates it from a guess",
    ];
  if (young)
    return [
      "a short read-aloud and a picture",
      "match a word heard in " + x + " to a gesture or sketch",
      "read slowly in the class language and pause at the word the picture helps explain",
      "remembering the sound but choosing an unrelated picture",
      "What would you draw to help a friend remember " + y + "?",
      "The child links a detail heard in the reading to a recognisable feature in the drawing",
    ];
  if (
    /seminar|dissertation|project work|internship|viva.voce|major project|industrial training/i.test(
      s + " " + h.name,
    )
  )
    return [
      "an anonymised submission and the assessment criteria",
      "match a claim about " + x + " to a specific piece of submitted evidence",
      "distinguish work the author demonstrates from work merely proposed",
      "treating the length of a report as evidence of achievement",
      "What would a reviewer need to see before accepting the claim about " +
        y +
        "?",
      "The response names a criterion, locates evidence and identifies a limit on what it proves",
    ];
  if (
    /english|hindi|telugu|urdu|sanskrit|language|tamil|kannada|malayalam|bengali|punjabi|literature|arabic|marathi|french|odia|german|gujarati|assamese|spanish|persian|linguistic/i.test(
      s,
    )
  )
    return [
      "a short extract in the language being studied",
      "annotate a phrase that illustrates " +
        x +
        " and try a different wording",
      "read both versions aloud and underline the smallest change that affects meaning, register or rhythm",
      "assuming that two words with similar dictionary meanings work equally well in context",
      "Which choice of words best conveys " + y + " in this extract, and why?",
      "The answer cites the words, describes their effect in context and explains what the alternative loses",
    ];
  if (
    /math|algebra|calculus|statistics|probability|numerical methods|quantitative|geometry|operations research/i.test(
      s,
    )
  )
    return [
      "a worked problem with its last line covered",
      "connect the givens in a problem on " +
        x +
        " to a rule that permits the first step",
      "write the condition for using the rule beside the line where it matters and check the result in the original problem",
      "copying the form of a solution without checking whether the rule applies",
      "How could you check a result involving " +
        y +
        " without repeating the entire calculation?",
      "A valid check uses the original constraints, a second representation or a simple limiting case and states what would disprove the result",
    ];
  if (/account|finance|financial|banking|taxation|costing/i.test(s))
    return [
      "a fictional transaction or statement from the course",
      "trace how one entry is classified under " + x,
      "mark the reporting period, the unit and the perspective of the party recording the event",
      "confusing when a transaction is recorded with when money changes hands",
      "What missing detail could change your reading of " +
        y +
        " in this record?",
      "The answer identifies a specific entry and explains how the classification depends on the missing information",
    ];
  if (
    /history|social science|politic|geograph|sociolog|civic|constitution|anthropology|law\b|public administration|ethic|philosophy/i.test(
      s,
    )
  )
    return [
      "a dated source, map or case from the reading",
      "separate what the source records about " +
        x +
        " from your interpretation",
      "mark the speaker or author, setting and scope before offering a second reading",
      "generalising from one place, group or period to all others",
      "Whose perspective is missing from this account of " +
        y +
        ", and what evidence could add it?",
      "A defensible answer locates a detail, names a relevant perspective and limits the conclusion to the available evidence",
    ];
  if (
    /business|management|marketing|entrepreneur|economics|commerce|retail|tourism|hospitality|organi[sz]ational/i.test(
      s,
    )
  )
    return [
      "a short organisational case",
      "compare two possible responses to a constraint involving " + x,
      "put the decision maker, objective and scarce resource in separate columns before ranking options",
      "calling an option best without specifying whose objective matters",
      "Which change in the case would reverse your recommendation about " +
        y +
        "?",
      "A sound recommendation identifies a trade-off and explains when the competing option becomes preferable",
    ];
  if (
    /music|dance|painting|visual art|fine art|design studio|theatre|drawing|physical education|sports/i.test(
      s,
    )
  )
    return [
      "two course illustrations or performance descriptions",
      "describe a visible or audible feature of " + x + " without judging it",
      "isolate one choice of form, placement or timing and compare its effect in the two examples",
      "giving a preference without identifying the feature behind it",
      "What single change would make " +
        y +
        " easier for an observer to recognise?",
      "The learner specifies a feature and predicts a perceptible difference using the vocabulary of the discipline",
    ];
  if (
    /security|cryptogr|virology|microbi|genetic engineering|pathogen/i.test(s)
  )
    return [
      "a published course glossary and a non-procedural overview",
      "distinguish a definition of " + x + " from an example of its purpose",
      "underline the defining property and contrast it with background information",
      "using a familiar example as if it were the entire definition",
      "What does the course definition of " +
        y +
        " include that the short caption leaves out?",
      "The response restores a necessary qualifier and stays within the descriptive scope of the reading",
    ];
  if (
    /programm|algorithms?|data structure|python|java\b|database|web tech|software|computer science|operating systems|machine learning|artificial intelligence|data science|compiler|data analytics|computing/i.test(
      s + " " + t,
    )
  )
    return [
      "a paper trace of a published example",
      "follow one input or record through the example on " + x,
      "mark the starting state, the rule applied and the first observable change in separate columns",
      "mistaking a printed result for a change to the stored value",
      "Which intermediate observation would help you check the explanation of " +
        y +
        " before seeing the final result?",
      "The response identifies a state or record, predicts a property of it and names the rule that justifies that prediction",
    ];
  if (
    /pharma|medical|clinical|health|nurs|anatomy|physiolog|pathology|therapeut|nutrition/i.test(
      s,
    )
  )
    return [
      "an annotated textbook figure or fictional course vignette",
      "distinguish a reported observation about " +
        x +
        " from a proposed explanation",
      "mark what the figure or vignette actually reports and bracket information the author has inferred",
      "treating an association as proof of a mechanism",
      "What additional observation would help distinguish two explanations of " +
        y +
        "?",
      "The learner names a discriminating observation and explains the limits of the existing record without giving clinical advice",
    ];
  if (
    /circuit|electr|communication system|signal|network|microprocess|instrumentation|vlsi|embedded|digital logic|control system|power system/i.test(
      s,
    )
  )
    return [
      "a labelled circuit, signal plot or system diagram",
      "trace a connection relevant to " + x + " and label what passes along it",
      "mark the reference point, direction and quantity at two positions before comparing them",
      "reading an arrow as proof of the size or value of a signal",
      "Where on the figure would you look for evidence of " +
        y +
        ", and what would the label tell you?",
      "A sound answer locates the observation point, names what is represented and distinguishes a schematic connection from a measured value",
    ];
  if (
    /mechanic|civil|structur|manufactur|machine|thermal|fluid|hydraul|construction|automobile|mechatron|transportation|aeronaut|industrial engineering|engineering design/i.test(
      s,
    )
  )
    return [
      "a textbook sketch with dimensions or boundary labels",
      "draw a boundary around the part of the system relevant to " + x,
      "identify what crosses the boundary, what is fixed and which assumptions make the drawing useful",
      "inferring actual dimensions or operating conditions from a schematic",
      "Which assumption in this representation would you revisit first when analysing " +
        y +
        " under different conditions?",
      "The explanation identifies a specific constraint, points to its role in the model and predicts a consequence of relaxing it",
    ];
  if (
    /science|physics|chemistry|biology|botany|zoology|environment|agriculture|geology|ecology|material/i.test(
      s,
    )
  )
    return [
      "a published observation, table or labelled scientific figure",
      "use a detail in the record to support a claim about " + x,
      "distinguish the observation from the mechanism proposed to explain it and identify a possible alternative",
      "assuming a pattern in one example establishes a universal cause",
      "Which detail in the record most strongly supports your interpretation of " +
        y +
        "? What remains uncertain?",
      "The answer identifies an observable feature and explains both its relevance and a limit of the inference",
    ];
  return [
    "a course example and a short contrasting case",
    "identify a defining feature of " + x + " and test it against both cases",
    "underline the qualifying words in the course description and show how one changes the interpretation",
    "classifying a case by a familiar label while ignoring its defining conditions",
    "Which detail would make you reconsider whether this is an example of " +
      y +
      "?",
    "The learner states a criterion, applies it to a detail and identifies a change that would alter the judgement",
  ];
}

function numberCase(title, grade, n) {
  const a =
      grade <= 1
        ? 2 + (n % 3)
        : grade === 2
          ? 10 + (n % 22)
          : 10 ** Math.min(grade - 2, 3) + (n % 83),
    b = grade <= 1 ? 2 : grade === 2 ? 6 : 13 + (n % 19);
  if (/addition and subtraction/i.test(title))
    return [
      "A depot has " +
        a +
        " parcels. It receives " +
        b +
        " and sends out " +
        (b + 8) +
        ". How many remain?",
      a -
        8 +
        " remain. The shipment removes all " +
        b +
        " arrivals and eight earlier parcels. Check by adding eight back.",
    ];
  if (/addition|let us add/i.test(title))
    return [
      "One basket holds " +
        a +
        " shells and another holds " +
        b +
        ". How many together?",
      a +
        b +
        " shells. Join the two collections, count on from " +
        a +
        " and separate the second group to check.",
    ];
  if (/subtraction|how much left/i.test(title))
    return [
      "There are " +
        (a + b) +
        " chalk sticks. Give away " +
        b +
        ". How many stay in the box?",
      a +
        " stay. Count back " +
        b +
        " places from " +
        (a + b) +
        ". Verify by returning the sticks.",
    ];
  if (/fraction/i.test(title)) {
    const d = 3 + (n % 6),
      k = 1 + ((n >> 4) % (d - 1));
    return [
      "Shade " +
        k +
        " of " +
        d +
        " equal strips. Cut each strip in two. Has the shaded share doubled?",
      "No. Both counts double, so " +
        k +
        "/" +
        d +
        " = " +
        2 * k +
        "/" +
        2 * d +
        ". The shaded area and the whole have stayed fixed.",
    ];
  }
  if (/multiplication|division/i.test(title)) {
    let m = 3 + (n % 6),
      r = 4 + ((n >> 3) % 8);
    return [
      "Pack " +
        m * r +
        " pencils in rows of " +
        r +
        ". Draw the rows and write the related multiplication fact.",
      m +
        " rows. Each row uses " +
        r +
        " pencils, so " +
        m +
        " × " +
        r +
        " = " +
        m * r +
        ". A count of pencils per row alone does not give the number of rows.",
    ];
  }
  if (/quadratic equations/i.test(title)) {
    const p = 2 + (n % 7),
      q = p + 1 + ((n >> 4) % 6);
    return [
      "A rectangle has area " +
        p * q +
        " square units and perimeter " +
        2 * (p + q) +
        ". Find its sides.",
      "The sides sum to " +
        (p + q) +
        ". If one is x, then x² − " +
        (p + q) +
        "x + " +
        p * q +
        " = 0. Factor as (x − " +
        p +
        ")(x − " +
        q +
        "). The roots " +
        p +
        " and " +
        q +
        " exchange length and width.",
    ];
  }
  if (/arithmetic progression|arithmetic sequence/i.test(title)) {
    const f = 3 + (n % 10),
      d = 2 + ((n >> 5) % 6),
      k = 6 + ((n >> 8) % 9);
    return [
      "A theatre starts with " +
        f +
        " seats in row one. Each new row adds " +
        d +
        ". How many in row " +
        k +
        "?",
      f +
        (k - 1) * d +
        " seats. There are only " +
        (k - 1) +
        " increases from row one. Check by moving back one row and adding " +
        d +
        " again.",
    ];
  }
}

// Each choice is a paired learner action and a teacher follow-up.
function strategies(x, y, z) {
  return [
    [
      [
        "Hide the caption for " +
          x +
          ". Ask for a prediction from the remaining clues.",
        "Reveal the caption in two parts. Ask which word settled the prediction about " +
          x +
          ".",
      ],
      [
        "Offer two possible meanings for " +
          x +
          " from the class discussion. Take a private vote.",
        "Keep both readings of " +
          x +
          " visible. Ask what evidence would distinguish them before polling again.",
      ],
      [
        "Sketch what " +
          x +
          " brings to mind. Partners point to one part they cannot explain.",
        "Draw a dotted line from the unclear part to the first place the reading clarifies " +
          x +
          ".",
      ],
      [
        "Read the first example of " +
          x +
          " aloud, stopping before the explanation. Collect two possible endings.",
        "Return to the stopping point. Identify which detail about " +
          x +
          " rules out one ending.",
      ],
      [
        "Ask for an example of " +
          x +
          " and a near miss. Keep their labels hidden.",
        "Swap the labels. Have a learner correct you by identifying a feature of " +
          x +
          " that the near miss lacks.",
      ],
      [
        "Display the heading “" +
          x +
          "”. Ask learners to complete “I expect to see … because …”.",
        "Sort the predictions about " +
          x +
          " into those the lesson can settle today and those needing another source.",
      ],
      [
        "Remove one important word from a sentence about " +
          x +
          " and invite replacements.",
        "Restore the missing word. Test whether the class suggestion changes the scope of the statement about " +
          x +
          ".",
      ],
      [
        "Show a detail from the end of the section on " +
          x +
          ". Invite a question it might answer.",
        "Work backwards from that detail to the first clue about " +
          x +
          " and read the two together.",
      ],
    ],
    [
      [
        "Make a two-panel sketch of " +
          y +
          ". Label what is given and what you added to explain it.",
        "Cover each panel in turn. Check whether the other panel alone could mislead someone about " +
          y +
          ".",
      ],
      [
        "Write a question about " +
          y +
          " for another pair. Supply one helpful clue on the reverse.",
        "Try the clue before revealing the question. If it gives away the answer about " +
          y +
          ", replace it with a pointer.",
      ],
      [
        "Give a short explanation of " +
          y +
          " with one deliberate omission. A partner repairs it.",
        "Ask the listener to repeat the repaired explanation of " +
          y +
          " and point to the detail that made the repair possible.",
      ],
      [
        "Create a three-card puzzle for " +
          y +
          " using a clue, an explanation and a distracting detail.",
        "Mix the cards. Ask why the distractor sounds plausible but does not settle the question about " +
          y +
          ".",
      ],
      [
        "Choose a detail about " +
          y +
          " that deserves a label. Partners write competing captions.",
        "Read each caption against the source. Keep the shortest version that preserves the essential detail about " +
          y +
          ".",
      ],
      [
        "Mark the strongest and weakest parts of a sample response about " +
          y +
          " in different colours.",
        "Ask what would turn the weak part into evidence for " +
          y +
          ". Add that detail in the margin.",
      ],
      [
        "Explain " +
          y +
          " first to a partner who has the page open, then to one who cannot see it.",
        "Note the first request for clarification. Add the missing context to the opening of the explanation of " +
          y +
          ".",
      ],
      [
        "Place an example of " +
          y +
          " beside a related example. Draw a line between matching features.",
        "Erase one link and ask the group to restore it. Require a reason tied to " +
          y +
          ", not visual similarity alone.",
      ],
      [
        "Turn a paragraph about " +
          y +
          " into a numbered sequence of questions. Swap and answer them orally.",
        "Check whether the questions lead a listener to explain " +
          y +
          " or simply repeat the heading. Replace one recall question.",
      ],
      [
        "Hold a short interview about " +
          y +
          ". The interviewer may ask for evidence twice.",
        "Listen for the first unsupported statement about " +
          y +
          ". Pause there and invite the speaker to locate the evidence.",
      ],
    ],
    [
      [
        "Produce a one-minute explanation of " +
          z +
          " using a single annotated example.",
        "If the example is clear but the reasoning is missing, ask which annotation carries the argument about " +
          z +
          ".",
      ],
      [
        "Correct a misleading summary of " +
          z +
          " by changing as few words as possible.",
        "Ask which correction changes the meaning of " +
          z +
          " most. Restore the original wording to test that claim.",
      ],
      [
        "Draw a symbol for " +
          z +
          " and explain one thing the symbol cannot show.",
        "Invite a second symbol that fixes the omission. Check what it sacrifices in its account of " +
          z +
          ".",
      ],
      [
        "Write or dictate a margin note that would help a learner who missed " +
          z +
          ".",
        "Read the note without its heading. Can a listener recover the idea of " +
          z +
          " from the example alone?",
      ],
      [
        "Find a second detail that confirms or qualifies the class explanation of " +
          z +
          ".",
        "Ask whether the new detail changes the conclusion about " +
          z +
          " or just increases confidence in it.",
      ],
      [
        "Choose the most useful clue about " +
          z +
          " and explain why a different clue is less helpful.",
        "Remove the preferred clue. Ask how the remaining evidence changes what can be said about " +
          z +
          ".",
      ],
      [
        "Make a flashcard for " +
          z +
          " with a question on one side and a reasoned answer on the other.",
        "Reject cards that give away " +
          z +
          " in the question. Ask for a clue that requires interpretation.",
      ],
      [
        "Record a first thought about " +
          z +
          " and a revision prompted by the lesson.",
        "Ask learners to identify the exact moment that changed their reading of " +
          z +
          " and explain why.",
      ],
    ],
  ];
}

export function chapterWriter() {
  const used = new Set(),
    cases = new Set(),
    seen = new Set(),
    rows = [];
  function make(id, c, h, scope, samples) {
    if (seen.has(id)) return;
    seen.add(id);
    const path = JSON.parse(scope).slice(0, -4).join(" / ");
    const details = h.topicDetails || [];
    const terms = [
      ...new Map(
        [
          ...h.topics.split(","),
          ...details.flatMap((d) => [
            ...(d.subtopics || []),
            ...(d.concepts || []),
          ]),
        ]
          .map((t) => String(t).trim())
          .filter((t) => t && t.length < 170)
          .map((t) => [t.toLowerCase(), t]),
      ).values(),
    ];
    if (!terms.length) terms.push(h.name);
    const title = h.name,
      n = parseInt(id.slice(0, 7), 16);
    const x = terms[0],
      y = terms[Math.floor(terms.length / 2)],
      z = terms.at(-1);
    const young = c.segment === "School" && +c.grade <= 5;
    const [material, goal, model, error, question, answer] = lens(c, h, x, z);
    const bank = strategies(x, y, z);
    let start, pair, solo;
    // Reject a repeated combination even when boards, paths or titles differ.
    for (let i = 0; i < 640; i++) {
      const k = (n + i) % 640;
      start = bank[0][k % 8];
      pair = bank[1][Math.floor(k / 8) % 10];
      solo = bank[2][Math.floor(k / 80)];
      const key = hash([start[0], pair[0], solo[0], goal].join(" "));
      if (!used.has(key)) {
        used.add(key);
        break;
      }
      assert(i < 639, "No distinct activity remaining for " + x);
    }
    let qa;
    const maths = /math/i.test(c.subject);
    const available = [...samples];
    for (let j = 0; j < 12; j++) {
      const task = boardCase(c, h, n + j * 7919);
      if (!task) break;
      available.push(task);
    }
    if (maths)
      for (let j = 0; j < 48; j++)
        available.push(numberCase(title, +c.grade || 6, n + j * 101));
    for (const item of available) {
      if (!item || !item[0] || !item[1]) continue;
      const key = hash(item[0].toLowerCase().replace(/\s+/g, " "));
      if (!cases.has(key)) {
        cases.add(key);
        qa = item;
        break;
      }
    }
    const source = h.sourceUrl || c.reference;
    const route = terms.join(" • ");
    const position = c.chapters.indexOf(h);
    const adjacent = c.chapters[position - 1] || c.chapters[position + 1];
    const bridge =
      position >= 0 && adjacent ? adjacent.topics.split(",")[0].trim() : "";
    const connection =
      bridge && bridge.toLowerCase() !== x.toLowerCase()
        ? (position > 0 ? "Recall “" : "Preview “") +
          bridge +
          "” from " +
          adjacent.name +
          ". Ask learners to sort two examples under “" +
          bridge +
          "” and “" +
          x +
          "”. Accept overlap only if they can explain why both headings apply."
        : "";
    const sections = details
      .filter((d) => d.subtopics?.length && d.concepts?.length)
      .map((v, j) => {
        const sub = v.subtopics[(n + j) % v.subtopics.length],
          idea = v.concepts[(n + j) % v.concepts.length];
        return (
          v.title +
          " • " +
          [
            "Use “" +
              sub +
              "” to introduce “" +
              idea +
              "”. Hide the term and ask which clue in the example would help recover it.",
            "Ask where “" +
              idea +
              "” appears in the section on “" +
              sub +
              "”. Mark the precise phrase or feature, then test the choice against a second example.",
            "Under “" +
              sub +
              "”, write one claim about “" +
              idea +
              "”. Ask for a detail that would make the claim more precise.",
            "Collect two questions about “" +
              idea +
              "” while reading “" +
              sub +
              "”. Answer one from the page and identify what the other would require.",
          ][(n + j) % 4]
        );
      });
    const header =
      title +
      " | " +
      c.subject +
      "\n" +
      path +
      (c.courseCode ? " · " + c.courseCode : "");
    const times = young
      ? [4, 11, 20, 27, 30]
      : c.segment === "School"
        ? [5, 15, 27, 36, 40]
        : [6, 20, 34, 45, 50];
    const [a, b, d, e, f] = times;
    const plan = [
      header,
      "Teaching plan · " +
        f +
        " minutes" +
        (young
          ? " · Use pictures, gestures and oral answers. Read any written instructions aloud."
          : ""),
      "Learning goal\nBy the end, learners can " + goal + ".",
      "Prepare\nBring " +
        material +
        " for “" +
        title +
        "”. Mark these points in the chapter before class: " +
        route +
        ".",
      "0–" + a + " min · Opening\n" + start[0],
      a +
        "–" +
        b +
        " min · Demonstration\n" +
        (qa
          ? qa[0]
          : "Open the example on " + x + ". Show how to " + model + "."),
      b + "–" + d + " min · Partner work\n" + pair[0],
      d + "–" + e + " min · Individual task\n" + solo[0],
      e + "–" + f + " min · Exit question\n" + question,
      "Evidence to collect\n" + answer + ".",
    ].join("\n\n");
    const guide = [
      header,
      "Teaching guide · " + route,
      "Before class\nSelect " +
        material +
        " that makes “" +
        x +
        "” visible. Mark a second detail for “" +
        z +
        "” and keep it covered until the individual task." +
        (young
          ? " Let children point, draw or act out their responses in the language they know best."
          : ""),
      ...(connection && !young ? ["Link to the course\n" + connection] : []),
      "Opening discussion\n" + start[1],
      ...(sections.length && !young
        ? ["Topic prompts for follow-up lessons\n" + sections.join("\n")]
        : []),
      "Think aloud\n" +
        (qa ? "Ask: " + qa[0] + "\nWorked response: " + qa[1] + "\n" : "") +
        "Model how to " +
        model +
        ". " +
        (terms.length > 1
          ? "When moving from “" +
            x +
            "” to “" +
            y +
            "”, ask which part of the first explanation remains useful and which part needs new evidence."
          : "Pause before naming “" +
            x +
            "”. Ask learners to supply the name from the clues you have shown."),
      "During partner work\n" + pair[1],
      "Watch for " +
        error +
        ".\n" +
        (qa
          ? "Return to the question about " +
            x +
            " and ask which fact the answer uses first. Cover the worked response and reconstruct that link together."
          : "Return to the example of " +
            x +
            ". Present only the relevant detail and a similar but irrelevant one. Ask which one actually supports the explanation, then restore the context."),
      "Independent check\n" + solo[1],
      "Marking the exit response\n" +
        question +
        "\nFull credit: " +
        answer +
        ".\nPartial credit: The learner locates a relevant detail about " +
        z +
        " but cannot yet justify the choice. Ask for a reason using the marked example.\nReteach: If the response only repeats “" +
        z +
        "”, demonstrate the first decision again and ask the learner to finish it with the second detail.",
      "Extension\n" +
        (terms.length > 2
          ? "Build a short explanation connecting “" +
            x +
            "” and “" +
            z +
            "”. Place “" +
            y +
            "” where it helps, or explain why it needs a separate example."
          : "Find a different example of " +
            x +
            " in the course material. Identify one feature that can change and one that must stay for the example to fit."),
      source
        ? "Curriculum reference\n" + source
        : "Use the prescribed text for " + c.subject + " · " + title + ".",
    ].join("\n\n");
    rows.push([
      path,
      c.subject,
      c.courseCode || "",
      title,
      h.topics,
      qa ? "Worked response" : "Requires course example",
      "http://127.0.0.1:4478/mysql-library/?location=" + id,
    ]);
    return [plan, guide];
  }
  return { make, rows };
}
