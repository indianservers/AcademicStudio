// Explicitly mapped curriculum paths support a self-contained recall
// exercise even when an authored subject explanation is not yet available.
export function recallExercise(item) {
  const sub = item.detail?.subtopics?.filter(Boolean);
  const keys = item.concepts?.filter(Boolean);
  if (!sub?.length || !keys?.length) return;
  const topic = item.title, branch = sub.join(" / "), terms = keys.join(" · ");
  const path = [topic, branch, terms];
  return {
    outline: path.join(" → "),
    worked: [
      "Worked example · Rebuild a concept map",
      "Place these labels in order from topic to key ideas.",
      [terms,topic,branch].join("   |   "),
      "1. Start with the lesson topic “" + topic + "”.",
      "2. Follow the branch “" + branch + "”.",
      "3. Attach " + terms + " to this branch.",
      "Check · " + path.join(" → ")
    ].join("\n"),
    tests:[
      ["Complete the study map from memory. " + topic + " → _____ → " + terms, branch],
      ["Which "+(keys.length===1?"key idea is":"key ideas are")+" listed for “"+branch+"” under “"+topic+"”?", terms],
      ["Write the heading above “"+branch+"” in the study map. Then draw the complete branch.", path.join(" → ")]
    ],
    task: "Make one paper card per label. Shuffle the cards, then pair the topic with its branch and attach the key ideas. Have a partner check the links against the study map. Swap roles and repeat without looking.\nLabels · "+[...keys, topic, ...sub].join(" | ")
  };
}
