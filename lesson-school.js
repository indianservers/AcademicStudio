// Match the school catalogue before broader higher education keywords.
// Each routine supplies materials, a starter, a learner task, a check and success criteria.
const profiles = [
  [
    /early numeracy|math/i,
    "Number models",
    "Counters, squared paper or a number line",
    "Estimate an answer before calculating.",
    "Represent a problem with a diagram. Solve it and check the result by a second method.",
    "Which step explains the result?",
    "The diagram matches the quantities and the check supports the answer.",
  ],
  [
    /rhymes|music/i,
    "Listen and perform",
    "Short teacher performance and rhythm cards",
    "Tap the pulse of a familiar phrase.",
    "Echo a short pattern. Repeat it with one change in tempo or emphasis.",
    "Can a partner hear the change?",
    "Listen for a steady pulse and an intentional change.",
  ],
  [
    /dance|motor development/i,
    "Movement sequences",
    "Sequence cards and an open demonstration area",
    "Mirror a simple hand gesture or point to its picture.",
    "Arrange three movements into a pattern. Perform it seated or standing, or direct a partner with cards.",
    "Can you show the order in reverse?",
    "The sequence has a clear start and finish and follows the chosen rhythm.",
  ],
  [
    /drama/i,
    "Role and expression",
    "Character cards and a short scene",
    "Say a line in two different moods.",
    "Act out a short exchange twice. Change the speaker’s intention while keeping the words the same.",
    "How did the audience recognise the change?",
    "A gesture or change of voice conveys the intended mood.",
  ],
  [
    /^(arts|art education|visual arts|painting)$/i,
    "Studio demonstration",
    "Paper, pencils and a reference image",
    "Find a line, shape or colour that catches your eye.",
    "Make two small studies of the same subject. Change the placement or contrast in one.",
    "Which version draws attention to the subject?",
    "Point to a specific visual choice and its effect.",
  ],
  [
    /physical education|physical activity|yoga|cadet corps/i,
    "Observe and coach",
    "Teacher demonstration and sequence cards",
    "Identify the start and finish of a familiar movement.",
    "Order the demonstration cards. In pairs, describe one cue at each stage and give a partner feedback.",
    "Which cue helps a beginner follow the sequence?",
    "The sequence is accurate and feedback identifies one observable action.",
  ],
  [
    /life skills|value education|social and emotional/i,
    "Perspective taking",
    "Fictional classroom scenario and feelings cards",
    "Name two ways a character might feel.",
    "Act out two responses to the same situation. Swap roles and compare how each response affects the other person.",
    "Which response shows respect?",
    "Identify a feeling, a respectful action and a likely consequence.",
  ],
  [
    /environment|my world|world around/i,
    "Observe and classify",
    "Local scene pictures and sorting cards",
    "Find one familiar feature of the scene.",
    "Group details by a visible feature. Change the sorting rule and move one item to its new group.",
    "What changed when the rule changed?",
    "The learner explains a grouping with a visible detail.",
  ],
  [
    /geography|tamil nadu studies/i,
    "Map reading",
    "Local map, key and tracing paper",
    "Locate a familiar landmark using the key.",
    "Trace a route between two places. Compare two locations using symbols and direction.",
    "Which symbol supports your comparison?",
    "The learner uses the key correctly and describes a spatial relationship.",
  ],
  [
    /political science|civics/i,
    "Class council",
    "Fictional community proposal and role cards",
    "Who would be affected by the proposal?",
    "Represent two groups and compare their needs. Propose a fair rule and a way to review it.",
    "Whose viewpoint is still missing?",
    "The proposal identifies who decides, who is affected and why the rule is fair.",
  ],
  [
    /history|social science|social studies|global perspectives/i,
    "Source analysis",
    "Map, timeline or two short sources",
    "Identify the place, date and author of a source.",
    "Place two pieces of evidence side by side. Write a claim, cite a detail from each and mark one limitation.",
    "What conclusion is supported by both sources?",
    "Separate evidence from opinion and explain how each detail supports the claim.",
  ],
  [
    /general knowledge|knowledge and inquiry/i,
    "Check a claim",
    "Two short reference extracts",
    "Which part of the statement can we check?",
    "Locate a supporting detail in each source. Mark agreement, disagreement and unanswered questions.",
    "What would you check next?",
    "Distinguish a supported claim from an opinion and identify a source.",
  ],
  [
    /robotics|electronic/i,
    "System modelling",
    "Component cards and a block diagram",
    "Locate one input and one output.",
    "Arrange component cards into a working model on paper. Trace a signal through each block.",
    "What changes if one input is absent?",
    "The diagram shows a plausible sequence and a reasoned output prediction.",
  ],
  [
    /artificial intelligence|data science/i,
    "Patterns in data",
    "Small fictional dataset and category cards",
    "Pick a feature that might separate two groups.",
    "Group samples by one feature. Test the rule on unseen examples and record exceptions.",
    "Which example did the rule misclassify?",
    "Explain a prediction and identify a limitation of the sample.",
  ],
  [
    /coding|computer|information technology/i,
    "Predict and trace",
    "Printed trace sheet or offline example",
    "Predict the result of one input.",
    "Trace an input through the example. Change one value and mark where the output changes.",
    "Which test would reveal an error?",
    "The trace shows the input, intermediate steps and expected output.",
  ],
  [
    /multi-media|design/i,
    "Design critique",
    "User brief and storyboard sheets",
    "Who will use the design?",
    "Sketch two solutions to a brief. Ask a partner to follow each sketch and revise one confusing step.",
    "Which change best meets the brief?",
    "The revision responds to a specific user need and feedback.",
  ],
  [
    /home science|food production/i,
    "Resource planning",
    "Menu, ingredient cards and a sample budget",
    "Identify one constraint in the brief.",
    "Plan a menu on paper. Compare portions, cost and preferences, then revise one choice.",
    "Which constraint changed your choice?",
    "The plan fits the stated quantities and budget and explains a substitution.",
  ],
  [
    /agriculture/i,
    "Field observations",
    "Crop pictures, rainfall chart and observation grid",
    "Spot one difference between two fields.",
    "Compare two crop records. Plot a change over time and suggest one explanation.",
    "Which additional observation would help?",
    "Distinguish recorded changes from a possible cause.",
  ],
  [
    /biology|pharmaceutical/i,
    "Structure and function",
    "Labelled illustrations and tracing sheets",
    "Identify a visible structure in a diagram.",
    "Sketch two related structures. Label a difference and connect it to a possible function using the text.",
    "Which feature supports your explanation?",
    "Connect a correctly labelled feature to its role with evidence.",
  ],
  [
    /chemistry/i,
    "Particle models",
    "Particle cards and textbook diagrams",
    "Identify what a symbol represents.",
    "Use cards to represent a textbook example. Compare the starting and final arrangements and count each kind of particle.",
    "What does the model leave out?",
    "The key is consistent and counts support the comparison.",
  ],
  [
    /physic/i,
    "Prediction and measurement",
    "Data table, graph paper and ruler",
    "Predict a trend from the first two readings.",
    "Plot the supplied measurements with units. Estimate a missing reading and compare it with the original.",
    "Which point least follows the trend?",
    "Axes and units are correct and the estimate follows the data.",
  ],
  [
    /science/i,
    "Evidence and explanation",
    "Labelled diagram and observation table",
    "Predict what the next picture will show.",
    "Compare two textbook observations. Sketch a model and separate visible details from inferences.",
    "Which observation supports the model?",
    "Link one observation to the model and identify a limitation.",
  ],
  [
    /account|book keeping/i,
    "Ledger practice",
    "Fictional receipts and a ledger grid",
    "Which details belong in a transaction record?",
    "Record three transactions, total each column and compare the balance with the receipts.",
    "How would you spot a missing entry?",
    "Each entry traces to a receipt and totals reconcile.",
  ],
  [
    /financial|banking|economics|business|marketing|retail/i,
    "Case discussion",
    "Fictional price list and decision table",
    "Identify a choice and one constraint.",
    "Compare two options using the supplied figures. Change one assumption and reconsider the decision.",
    "Which figure changed your recommendation?",
    "Show the calculation and explain how it supports the choice.",
  ],
  [
    /apparel/i,
    "Textile study",
    "Fabric images, swatches and a design brief",
    "Describe a texture or pattern.",
    "Match two fabrics to different uses. Sketch a product and label the feature that suits its purpose.",
    "Which alternative material could work?",
    "Relate an observable property to the intended use.",
  ],
  [
    /automotive/i,
    "Component analysis",
    "Vehicle diagram and component cards",
    "Locate a familiar component.",
    "Trace a system on a printed diagram. Match parts to functions and explain how two parts interact.",
    "What would change if one component were absent?",
    "The labels and sequence match the reference diagram.",
  ],
  [
    /tourism|front office|healthcare|beauty|^security$/i,
    "Service role play",
    "Fictional client brief and service checklist",
    "What does the visitor need?",
    "Role-play a welcome, a clarifying question and a handover. Swap roles and record one improvement.",
    "When should a supervisor take over?",
    "Confirm the request, respect privacy and refer issues beyond the role.",
  ],
  [
    /vocational|kaushal|multi skill|work experience/i,
    "Skill demonstration",
    "Task photographs and a quality checklist",
    "Identify the intended finished result.",
    "Sequence the task cards and match each step to a quality check. Ask a partner to find an omitted stage.",
    "How can you verify completion?",
    "The sequence includes all required stages and one observable quality measure.",
  ],
  [
    /early literacy|hindi|arabic|assamese|bahasa|bengali|bhoti|bhutia|bodo|dogri|english|french|german|gujarati|gurung|japanese|kannada|kashmiri|kokborok|konkani|lepcha|limboo|maithili|malayalam|manipuri|marathi|mizo|nepali|odia|persian|punjabi|^rai$|russian|sanskrit|santhali|sherpa|sindhi|spanish|tamang|tamil|tangkhul|telugu|thai|tibetan|urdu/i,
    "Reading and expression",
    "Short text and word cards in the target language",
    "Listen to a line and pick out a familiar word.",
    "Read a short passage together. Use a phrase from it in a new sentence and retell the main idea.",
    "Which word helped you understand the speaker?",
    "Use the target language to convey meaning and justify a word choice.",
  ],
];

export function schoolRoutine(ctx) {
  if (ctx.segment !== "School") return;
  if (/hindi/i.test(ctx.subject) && +ctx.grade > 5) return; // Keep the shared Hindi reading routine.
  if (isFoundation(ctx)) {
    const row =
      play.find(([pattern]) => pattern.test(ctx.subject)) || play.at(-1);
    return [
      row[1],
      "Picture cards and " + row[2],
      "Show a familiar picture. Invite a word, sound or gesture.",
      row[3],
      row[4],
      "Accept a matching gesture, word or demonstration. Note whether a prompt was needed.",
    ];
  }
  const topic = ctx.title || "";
  if (/social studies|social science/i.test(ctx.subject)) {
    if (/map|landform|weather|climate|river|geograph/i.test(topic))
      return schoolRoutine({ ...ctx, subject: "Geography" });
    if (/government|democracy|rights|civic/i.test(topic))
      return schoolRoutine({ ...ctx, subject: "Civics" });
  }
  if (/^science$/i.test(ctx.subject)) {
    if (/plants|living things|animals|habitat|cell|organism/i.test(topic))
      return schoolRoutine({ ...ctx, subject: "Biology" });
    if (/force|motion|light|sound|electricity/i.test(topic))
      return schoolRoutine({ ...ctx, subject: "Physics" });
  }
  const row = profiles.find(([pattern]) => pattern.test(ctx.subject));
  if (!row) return;
  if (row[1] === "Reading and expression") {
    if (/speaking|listening|dialogue|conversation/i.test(topic))
      return [
        "Paired conversation",
        "Dialogue cards in " + ctx.subject,
        "Listen for the speaker’s purpose.",
        "Model a question and response. Swap roles, changing one detail in the reply.",
        "Can you restate what your partner meant?",
        "Respond to the speaker’s meaning using appropriate words and tone.",
      ];
    if (/writing|letter|essay/i.test(topic))
      return [
        "Writing workshop",
        "Short model and planning sheet",
        "Who is the intended reader?",
        "Mark the main idea in a model. Draft a short response and revise it for the audience.",
        "Which change makes the meaning clearer?",
        "Organise ideas for the reader and explain one revision.",
      ];
    if (/grammar|vocabulary/i.test(topic))
      return [
        "Language patterns",
        "Sentence strips and word cards",
        "Spot a repeated pattern in two sentences.",
        "Swap one word and read both sentences. Discuss what changed and make another example.",
        "Can you use the pattern in a new context?",
        "The new sentence preserves the intended meaning and follows the pattern.",
      ];
  }
  return row.slice(1);
}

export const isFoundation = (ctx) =>
  ctx.segment === "School" && /^(nursery|lkg|ukg|1|2)$/i.test(ctx.grade);
const play = [
  [
    /math|numeracy/i,
    "Count and match",
    "large counters",
    "Make a small group of counters. Match each counter to a dot on a card.",
    "Can you make another group that matches?",
  ],
  [
    /music|rhymes/i,
    "Echo a pattern",
    "a rhyme",
    "Clap a short rhythm from a rhyme. Take turns copying it and adding one sound.",
    "Can you repeat the last two sounds?",
  ],
  [
    /arts/i,
    "Look and draw",
    "crayons",
    "Trace a shape in the air. Draw it twice and change the colour.",
    "Can you point to the same shape in the picture?",
  ],
  [
    /dance|motor|physical|yoga/i,
    "Mirror and move",
    "action cards",
    "Show two hand movements. Invite children to copy, point or direct a partner.",
    "Which movement comes first?",
  ],
  [
    /emotional|life skills|value/i,
    "Feelings and choices",
    "puppets",
    "Show a puppet waiting for a turn. Choose a face card and model a kind response.",
    "Can you show how to invite the puppet to join?",
  ],
  [
    /science|world|studies|knowledge|inquiry/i,
    "Notice and sort",
    "familiar objects",
    "Sort two pictures by one visible feature. Invite children to add a third picture.",
    "Which two belong together?",
  ],
  [
    /coding|computer/i,
    "Follow a sequence",
    "arrow cards",
    "Use arrows to guide a toy across a picture grid. Swap two cards and try again.",
    "Which arrow helps the toy reach the picture?",
  ],
  [
    /drama/i,
    "Act out a story",
    "puppets",
    "Let a puppet act out a familiar scene. Invite a child to finish the scene.",
    "Can you show what happened next?",
  ],
  [
    /./,
    "Listen and tell",
    "a short illustrated story",
    "Name a picture in the lesson language. Echo a phrase and arrange two pictures in story order.",
    "Can you say or point to what happened first?",
  ],
];

export function adaptSchool(ctx, data, routine) {
  if (ctx.segment !== "School") return;
  const [method, , , task, check, criteria] = routine;
  const focus = ctx.title;
  const materials = routine[1];
  const young = isFoundation(ctx);
  if (young) {
    const model =
      "Show one example of " +
      focus +
      ". Name it slowly and let children copy or point.";
    data.objectives = [
      "Recognise an example of " + focus + ".",
      "Take a turn in the activity.",
      "Show the idea through a word, picture or action.",
    ];
    data.materials = [materials, "A familiar example of " + focus];
    data.stages[1] = [model];
    data.stages[3] = [
      "Repeat with a new picture. Pause so each child can respond.",
    ];
    data.activities[1] = ["Show and tell", model];
    data.activities[3] = [
      "Everyday connection",
      "Find a matching object or picture in the room.",
    ];
    data.practice = [
      ["My turn", model],
      ["Our turn", task],
      ["Your turn", check],
      ["Observe", criteria],
    ];
    data.assess[2] = [
      "At home",
      "Invite the child to show someone the activity using a familiar object.",
    ];
    data.assess[3] = [
      "Follow-up",
      "Repeat with fewer choices. Accept pointing or a response in the home language.",
    ];
    data.key = criteria;
    return;
  }
  const primary = +ctx.grade <= 5;
  const middle = +ctx.grade <= 8;
  const evidence = primary
    ? "Show the idea with a drawing, action or short sentence."
    : middle
      ? "Compare two examples and explain one difference."
      : "Apply the idea to an unfamiliar example and justify your choice.";
  const model =
    ctx.reference.example ||
    ctx.reference.definition ||
    "Use a class example of " +
      focus +
      ". Demonstrate the first step and invite a prediction.";
  data.objectives = [
    ctx.outcome || "Recognise and explain " + focus + ".",
    evidence,
    "Use the activity to explain a choice or show a result.",
  ];
  data.stages[1] = [model];
  data.stages[3] = [evidence];
  data.activities[1] = [
    "Teacher model",
    model,
    ctx.reference.explanation ||
      "Pause before the last step and invite a learner to finish.",
  ];
  data.practice = [
    ["Model", model],
    [method, task],
    ["Independent practice", evidence, check],
    ["Partner feedback", criteria],
  ];
  data.assess[2] = [
    "Homework",
    primary
      ? "Draw or describe one example of " + focus + " from your day."
      : "Use a new example of " + focus + " to answer the question below.",
    ...(primary ? [] : [check]),
  ];
  data.assess[3] = [
    "Follow-up",
    primary
      ? "Offer two choices and repeat the demonstration together."
      : "Compare two anonymous responses against the success criteria. Improve one response.",
  ];
}
