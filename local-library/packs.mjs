import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { resourceIds } from "../pack-model.js";
export const names = {
  0: "Teaching plan",
  1: "Worksheet",
  2: "Classroom slides",
  3: "Student workbook",
  4: "Question bank",
  5: "Mind map",
  6: "Revision notes",
  7: "Solved examples",
  8: "Mock test",
  9: "Classroom activity",
  11: "Homework",
  14: "Remedial exercises",
  15: "Prerequisite assessment",
  16: "Teaching aids",
  17: "Learning outcomes",
  18: "Common misconceptions",
  19: "Interactive quiz",
  20: "Exit assessment",
  21: "Teacher reference",
};
assert.deepEqual(
  Object.keys(names).map(Number),
  [...resourceIds].sort((a, b) => a - b),
);
const dir = new URL("./authored/", import.meta.url);
export const packs = new Map();
for (const file of readdirSync(dir).filter((f) => f.endsWith(".txt"))) {
  const text = readFileSync(new URL(file, dir), "utf8");
  const pack = new Map();
  for (const line of text.trim().split(/\r?\n/).filter(Boolean)) {
    const [raw, body] = line.split(/(?<=^\d+)\|/);
    const id = Number(raw);
    assert(names[id] && !pack.has(id) && body?.trim(), file + " " + raw);
    const segments = body.split("§");
    assert.equal(
      segments.length,
      [1, 3, 4, 8, 11, 15, 19, 20].includes(id) ? 2 : 1,
      file + " guide " + id,
    );
    if (id === 19)
      assert.equal(
        segments[0].split("¶").length,
        segments[1].split("~").length,
        file,
      );
    pack.set(
      id,
      segments
        .map((p) => p.trim().replaceAll("¶", "\n\n").replaceAll("~", "\n"))
        .join("\n\nTeacher guide\n"),
    );
  }
  assert.equal(pack.size, 19, file);
  assert.equal(new Set(pack.values()).size, 19, file);
  packs.set(file.slice(0, -4), pack);
}
export function assignedPack(scope) {
  const values = JSON.parse(scope);
  const [subject, , chapter, topic] = values.slice(-4);
  if (
    values[0] === "Schools" &&
    values[1] === "CBSE" &&
    values[2] === "Class 10" &&
    subject === "Mathematics" &&
    chapter === "Real Numbers"
  ) {
    return {
      "Prime factors": "prime",
      "Prime factorisation": "prime",
      "Fundamental theorem of arithmetic": "unique",
      "Irrational numbers": "irrational",
      HCF: "hcf",
      LCM: "lcm",
      null: "real",
    }[topic];
  }
  const unit = topic ?? (chapter === subject ? subject : "");
  const grade =
    values[0] === "Schools" ? Number(values[2].replace("Class ", "")) : 0;
  if (grade >= 6 && grade <= 10) {
    if (["Music", "Dance"].includes(subject) && unit === "Rhythm")
      return "rhythm";
    if (
      [
        "Social and Emotional Learning",
        "Physical Education",
        "Life Skills",
      ].includes(subject) &&
      unit === "Teamwork"
    )
      return "team";
  }
  if (grade === 9 || grade === 10) {
    if (subject === "Mathematics") {
      if (/^prime factorisation$/i.test(unit)) return "prime";
      if (/^irrational numbers$/i.test(unit)) return "irrational";
      if (grade === 10 && /^real numbers$/i.test(unit)) return "real";
    }
    if (
      [
        "Computer Science",
        "Computer Applications",
        "Coding",
        "Information Technology",
        "Artificial Intelligence",
      ].includes(subject)
    ) {
      const match = {
        Python: "python",
        Java: "java",
        Algorithms: "algorithms",
        "Data types": "types",
      }[unit];
      if (match) return match;
    }
  }
  const higher = [
    "Engineering",
    "Degree Colleges",
    "Higher Secondary",
  ].includes(values[0]);
  const secondary = higher || grade >= 6;
  if (
    higher &&
    /database|\bDBMS\b|computer science|computer applications|data science|information technology|data analytics|big data|data management/i.test(
      subject,
    ) &&
    /^(sql|structured query language|select queries)$/i.test(unit)
  )
    return "sql";
  if (
    higher &&
    /cloud|computer|information technology|distributed systems|computing/i.test(
      subject,
    ) &&
    /^cloud computing$/i.test(unit)
  )
    return "cloud";
  if (
    higher &&
    /engineering physics/i.test(subject) &&
    /^diffraction$/i.test(unit)
  )
    return "diffraction";
  if (
    subject === "Mathematics" &&
    (grade >= 8 || values[0] === "Higher Secondary")
  ) {
    if (/^(classical probability|probability)$/i.test(unit))
      return "probability";
    if (grade === 10 && chapter === "Probability" && !topic)
      return "probability";
    if (
      grade === 9 &&
      chapter === "Introduction to Probability" &&
      (!topic || topic === "Chance")
    )
      return "probability";
  }
  if (
    higher &&
    /differential equations|engineering mathematics|calculus|applied mathematics/i.test(
      subject,
    ) &&
    /^differential equations$/i.test(unit)
  )
    return "ode";
  if (
    higher &&
    /machine learning|artificial intelligence|data science|statistics|analytics|statistical|\bML\b/i.test(
      subject,
    ) &&
    /^(simple linear regression|regression|linear regression)$/i.test(unit)
  )
    return "regression";
  if (
    secondary &&
    /^(?:IT Workshop|Computer Applications|Computer Science|Information Technology|Digital Literacy|Digital Applications|Office Automation|Computer Fundamentals|Business Computer Applications)$/i.test(
      subject,
    )
  ) {
    if (/^IT Workshop$/i.test(subject)) {
      if (
        /Calculating GPA/i.test(chapter) &&
        (!topic || /^excel$/i.test(topic))
      )
        return "gpa";
      if (
        /Creating a Newsletter$/i.test(chapter) &&
        (!topic || /^creating a newsletter$/i.test(topic))
      )
        return "newsletter";
      if (
        /Connectivity Boot Camp$/i.test(chapter) &&
        (!topic ||
          /^(internet|connectivity|orientation|orientation & connectivity boot camp)$/i.test(
            topic,
          ))
      )
        return "network";
      if (
        /Word Orientation$/i.test(chapter) &&
        (!topic || /^(orientation|word orientation|saving)$/i.test(topic))
      )
        return "orientation";
      if (
        /(?:Power ?Point|Presentations)$/i.test(chapter) &&
        (!topic || /^(power ?point|presentations|orientation)$/i.test(topic))
      )
        return "slides";
    }
    if (/^internet$/i.test(unit) && chapter === "Suggested topics")
      return "network";
    if (
      /^presentations?$/i.test(unit) ||
      (!topic && /^(?:Part B · )?Presentations$/i.test(chapter))
    )
      return "slides";
    if (
      /^spreadsheets$/i.test(unit) ||
      (!topic && /^(?:Part B · )?Spreadsheets$/i.test(chapter))
    )
      return "excel";
  }
  if (
    (higher ||
      (values[0] === "Schools" &&
        ["6", "7", "8", "9", "10"].includes(
          values[2].replace("Class ", ""),
        ))) &&
    /\bEnglish\b/i.test(subject)
  ) {
    if (/^reading comprehension$/i.test(unit)) return "reading";
    if (/^essay writing$/i.test(unit)) return "essay";
    if (/^prose$/i.test(unit)) return "prose";
    if (/^poetry$/i.test(unit)) return "poetry";
    if (/^drama$/i.test(unit)) return "drama";
    if (/^report writing$/i.test(unit)) return "reports";
    if (/^(listening|listening skills)$/i.test(unit)) return "listening";
    if (/^(speaking|speaking skills)$/i.test(unit)) return "speaking";
    if (/^creative writing$/i.test(unit)) return "creative";
    if (/^literary analysis$/i.test(unit)) return "analysis";
  }
  if (higher && /data structures/i.test(subject) && /^queues?$/i.test(unit))
    return "queue";
  if (
    higher &&
    /computer|programming|data structure|algorithm|python|software|java|machine learning|artificial intelligence|\bIT\b|information technology|\bCSE\b|data science|object oriented|web development|coding|computing|application development/i.test(
      subject,
    )
  )
    return {
      arrays: "arrays",
      sorting: "sorting",
      strings: "strings",
      python: "python",
      java: "java",
      algorithms: "algorithms",
      "data types": "types",
    }[unit.toLowerCase()];
  if (
    higher &&
    /algebra|math|matrices|calculus/i.test(subject) &&
    unit.toLowerCase() === "matrices"
  )
    return "matrices";
  if (
    higher &&
    /operating system/i.test(subject) &&
    /^(cpu )?scheduling$/i.test(unit)
  )
    return "scheduling";
}
