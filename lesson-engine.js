import { schoolRoutine, adaptSchool, isFoundation } from "./lesson-school.js";
// Subject routines describe a teaching task, the evidence to collect and a check.
// The curriculum supplies all chapter and topic labels.
export function routineFor(ctx, opts) {
  if (opts?.span === "Daily" && ctx.suggested) {
    const title =
      opts.syllabusTopics
        ?.split(/\r?\n/)
        .map((t) => t.trim())
        .find(Boolean) ||
      ctx.topics[0] ||
      ctx.subject;
    ctx = { ...ctx, title };
  }
  const school = schoolRoutine(ctx);
  if (school) return school;
  const s = ctx.subject,
    topic = ctx.title;
  if (/^(nursery|lkg|ukg)$/i.test(ctx.grade))
    return [
      "Play and recall",
      "Picture cards and familiar objects",
      "Show a picture and ask children to point to a familiar detail.",
      "Sort the cards together, then let a child explain a choice with a gesture or word.",
      "Choose one card and show what you remember.",
      "Accept a matching gesture, picture or spoken word.",
    ];
  if (/math|algebra|calculus|statistic/i.test(s))
    return [
      "Worked problems",
      "Squared paper and pencils",
      "Predict a result before doing the calculation.",
      "Solve one worked problem two ways. Compare the intermediate steps, then verify the result by substitution or estimation.",
      "Find and correct an incorrect step in a partner’s solution.",
      "A complete response shows a valid method, the intermediate steps and an independent check.",
    ];
  if (/social science|history|geograph|political|civics|sociology/i.test(s))
    return [
      "Source analysis",
      "Map, timeline or two short sources",
      "Identify the place, date and author of a source.",
      "Place two pieces of evidence side by side. Write a claim, cite a detail from each and mark one limitation.",
      "What conclusion is supported by both sources?",
      "Separate evidence from opinion and explain how each cited detail supports the claim.",
    ];
  if (/hindi/i.test(s))
    return [
      "पठन और अभिव्यक्ति",
      "पाठ्यपुस्तक, शब्द कार्ड और कॉपी",
      "शीर्षक पढ़कर पाठ के विषय का अनुमान लगाएँ।",
      "जोड़ी में पाठ पढ़ें। मुख्य विचार लिखें और उसके समर्थन में पाठ से दो संकेत खोजें।",
      "अपने शब्दों में एक निष्कर्ष लिखें। उसका आधार क्या है?",
      "उत्तर में मुख्य विचार, पाठ से प्रमाण और सही वाक्य रचना देखें।",
    ];
  if (
    /english|language|literature|telugu|tamil|urdu|sanskrit|french|kannada/i.test(
      s,
    )
  )
    return [
      "Close reading",
      "Short passage and highlighters",
      "Read the title aloud. Invite two predictions and record them.",
      "Read the passage twice. Mark a word that shapes the tone and support an interpretation with a quotation.",
      "Which phrase changed your first impression?",
      "Accept a clear interpretation supported by textual evidence and an explanation in the learner’s own words.",
    ];
  if (
    /computer|programming|software|data structures|informat|artificial intelligence|network/i.test(
      s,
    )
  )
    return [
      "Predict and trace",
      "Offline example, projector or printed trace sheet",
      "Predict the result of one input before revealing the output.",
      "Trace one input through the example. Change a single value, record the result and explain where the behaviour changed.",
      "Give a test case that might expose a mistake.",
      "Check the predicted result against the trace and justify the difference.",
    ];
  if (/science|chemistry|biology|physics|environment/i.test(s))
    return [
      "Evidence and explanation",
      "Labelled diagram and observation table",
      "Ask for a prediction based on a textbook diagram.",
      "Compare two observations from the course text. Separate what is visible from what is inferred, then sketch a labelled model.",
      "Which observation supports the model?",
      "A strong explanation links one precise observation to the proposed model and identifies a limitation.",
    ];
  if (/account|economics|commerce|business|management/i.test(s))
    return [
      "Case discussion",
      "Case sheet and data table",
      "Identify a decision and the information needed to make it.",
      "Compare two decisions using the data. Record the assumptions and quantify one consequence.",
      "What assumption would change the decision?",
      "Check the calculation and connect the recommendation to the evidence.",
    ];
  if (/engineering|electronics|mechanic|circuit|electrical|design/i.test(s))
    return [
      "Design analysis",
      "Schematic, specification and calculation sheet",
      "Mark the input, output and constraint on the diagram.",
      "Compare two design choices on paper. Estimate the expected output and check the units against the specification.",
      "Which constraint determines the design?",
      "Explain assumptions, units and the trade-off between alternatives.",
    ];
  return [
    "Guided inquiry",
    s + " course text",
    "Ask learners to recall a prior idea connected to " + topic + ".",
    "Compare an example and a non-example. Annotate the evidence and explain what distinguishes them.",
    "Which detail is essential, and why?",
    "Accept a clear explanation grounded in the course text.",
  ];
}

function workedCase(ctx) {
  const topic = ctx.title;
  if (
    ctx.chapter === "Chemical Reactions and Equations" &&
    /^(Chemical Reactions and Equations|Equations)$/i.test(topic)
  )
    return [
      "Balancing equations",
      "The board shows H₂ + O₂ → H₂O. Count the atoms on both sides. Which element is unbalanced?",
      "Draw two water molecules and count atoms again. Adjust coefficients only, keeping the formulas unchanged.",
      "Balance Mg + O₂ → MgO on paper. Explain why changing a subscript would change the substance.",
      "2H₂ + O₂ → 2H₂O has four hydrogen and two oxygen atoms on each side. 2Mg + O₂ → 2MgO has two of each atom on both sides.",
    ];
  if (
    ctx.chapter === "Reading comprehension" &&
    /^(Reading comprehension|Discursive passage)$/i.test(topic)
  )
    return [
      "Inference from a passage",
      "“The library stayed open for one extra hour. By the end of the week, students were waiting outside before the evening bell.”",
      "Underline one fact. Infer why the extra hour might matter and identify one alternative explanation.",
      "Does the passage prove that students’ grades improved? Cite the evidence for your answer.",
      "The queue suggests demand for evening access. The passage gives no grades, so an improvement in marks cannot be inferred.",
    ];
  if (ctx.chapter === "अपठित बोध" && /^(अपठित बोध|गद्यांश)$/.test(topic))
    return [
      "अपठित गद्यांश",
      "“गाँव में गर्मी आते ही कुआँ सूख जाता था। इस बार बच्चों ने वर्षा का पानी इकट्ठा किया। गर्मियों में भी बगीचा हरा रहा।”",
      "कारण और परिणाम को अलग-अलग रेखांकित करें। पाठ का उपयुक्त शीर्षक चुनें।",
      "बगीचा हरा क्यों रहा? अपने उत्तर के समर्थन में पाठ से प्रमाण दें।",
      "बच्चों ने वर्षा का पानी इकट्ठा किया। इसी जल का उपयोग होने से गर्मियों में भी बगीचा हरा रहा। उपयुक्त शीर्षक है ‘जल संरक्षण’।",
    ];
  if (ctx.chapter === "The Rise of Nationalism in Europe")
    return [
      "Comparative timeline",
      "Mark the proclamation of the Kingdom of Italy in 1861 and the German Empire in 1871 on parallel timelines.",
      "Use a textbook map to identify the role of Piedmont-Sardinia and Prussia. Compare political leadership with popular participation.",
      "Which proclamation came first? Does this alone establish that one movement caused the other?",
      "Italy’s proclamation came first by ten years. Sequence alone does not demonstrate causation. Support a causal claim with independent historical evidence.",
    ];
  if (
    ctx.chapter === "Networking" &&
    /^(Networking|Internet services)$/i.test(topic)
  )
    return [
      "Browser or email?",
      "A school posts a timetable on a web page and sends a message announcing the change.",
      "Sketch two routes from the school to a learner. Label the website, browser, sender, mail service and recipient.",
      "Can a web browser be used to read an email? Explain the difference between a tool and a service.",
      "Yes. A browser can display webmail. The browser is an application, while email is a communication service.",
    ];
  if (ctx.chapter === "HTML" && /^(HTML|Tags|Basic tags)$/i.test(topic))
    return [
      "Reading markup",
      "<h1>Sports day</h1><p>Friday at 9 am</p>",
      "Sketch how the heading and paragraph appear. Change only the heading text and compare.",
      "Which element marks the main heading? What does the closing tag do?",
      "The h1 element marks the main heading. Its closing tag ends the heading content.",
    ];
}

export function adaptRoutine(ctx, data) {
  if (ctx.prime) return data;
  const [method, materials, recall, task, check, criteria] = routineFor(ctx);
  const example = !isFoundation(ctx) && workedCase(ctx);
  data.materials[1] = materials;
  data.stages[0] = [recall];
  data.stages[2] = [task];
  data.stages[4] = [check];
  data.activities[0] = ["Opening question", recall];
  data.activities[2] = [method, task];
  data.practice[1] = ["Guided discussion", check];
  data.assess[0] = ["Exit ticket", check];
  data.assess[1] = ["Success criteria", criteria];
  data.key =
    example?.[4] ||
    ctx.reference.example ||
    ctx.reference.definition ||
    criteria;
  adaptSchool(ctx, data, [method, materials, recall, task, check, criteria]);
  if (example) {
    const [label, prompt, work, question] = example;
    data.objectives[1] = work;
    data.stages[1] = [label, prompt];
    data.stages[3] = [work];
    data.stages[4] = [question];
    data.activities[1] = [label, prompt, work];
    data.practice[0] = [label, prompt];
    data.practice[1] = ["Partner task", work];
    data.assess[0] = ["Exit ticket", question];
  }
  return data;
}

export function periodCount(ctx, opts) {
  if (opts.span === "Daily") return 1;
  const weekly = opts.span === "Weekly";
  return Math.min(
    weekly ? 7 : 60,
    Math.max(
      1,
      Math.round(
        Number(weekly ? opts.weekly : opts.periods) ||
          (weekly ? 5 : ctx.topics.length || 1),
      ),
    ),
  );
}
export function schedule(ctx, opts) {
  const count = periodCount(ctx, opts);
  const topics = ctx.topics.length ? ctx.topics : [ctx.title];
  return Array.from({ length: count }, (_, i) => {
    const start = Math.floor((i * topics.length) / count);
    const end = Math.max(
      start + 1,
      Math.floor(((i + 1) * topics.length) / count),
    );
    const previous = Math.ceil((start * count) / topics.length);
    const last = Math.ceil(((start + 1) * count) / topics.length) - 1;
    const step =
      i === previous
        ? "Introduce"
        : i === last
          ? "Assess and consolidate"
          : "Practise";
    const focus = topics.slice(start, end).join(" · ");
    const date =
      opts.date && (opts.span === "Weekly" || i === 0)
        ? new Date(opts.date + "T00:00:00Z")
        : null;
    if (date) date.setUTCDate(date.getUTCDate() + i);
    return {
      focus,
      step,
      label:
        (opts.span === "Weekly" ? "Day " : "Period ") +
        (i + 1) +
        (date
          ? " · " +
            date.toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "UTC",
            })
          : ""),
    };
  });
}
export function schedulePages(ctx, opts) {
  const rows = schedule(ctx, opts);
  const pages = [];
  for (let i = 0; i < rows.length; i += 4) {
    const blocks = rows
      .slice(i, i + 4)
      .map(({ label, focus, step }, offset) => {
        const [, , recall, task, check] = routineFor({ ...ctx, title: focus });
        const heading = label + " · " + focus;
        if (isFoundation(ctx))
          return [heading, step === "Introduce" ? recall : check, task];
        if (step === "Practise")
          return [
            heading,
            task,
            "Compare independent work and revise one response.",
          ];
        if (step !== "Introduce")
          return [
            heading,
            check,
            "Record evidence of mastery and one next step.",
          ];
        const example = workedCase({ ...ctx, title: focus });
        if (example) return [heading, example[1], example[2]];
        if (ctx.chapter === "Real Numbers" && /math/i.test(ctx.subject)) {
          if (/irrational/i.test(focus))
            return [
              heading,
              "Compare the prime powers in 18 and 36. Which number has a whole-number square root?",
              "Discuss why a square has even prime exponents. Apply this to a proposed fraction for √2.",
            ];
          if (/HCF|LCM/i.test(focus))
            return [
              heading,
              "List the prime factors of 12 and 18. Use the common powers for the HCF and the highest powers for the LCM.",
              "Check that the HCF times the LCM equals 12 × 18.",
            ];
          if (/prime fact/i.test(focus))
            return [
              heading,
              "Build two factor trees for 60, starting with 6 × 10 and 4 × 15.",
              "Compare the prime factors and explain why their order makes no difference.",
            ];
        }
        const detail = ctx.topicDetails.find((t) => t.title === focus);
        const prompt =
          detail?.reference?.example ||
          detail?.reference?.definition ||
          detail?.points[0];
        return [
          heading,
          prompt
            ? "Discuss “" + String(prompt).slice(0, 180) + "”"
            : [recall, task, check][(i + offset) % 3],
          [
            "Model an example of " + focus + " and ask for another.",
            "Identify one misconception about " +
              focus +
              " and correct it together.",
            "Ask learners to explain " +
              focus +
              " to a partner and give evidence.",
          ][(i + offset) % 3],
        ];
      });
    pages.push({
      id: opts.span + "-schedule-" + i,
      title:
        opts.span +
        " plan · " +
        rows.length +
        " periods · " +
        rows.length * opts.duration +
        " min",
      label: opts.span + " plan" + (i ? " (continued)" : ""),
      blocks,
    });
  }
  return pages;
}
