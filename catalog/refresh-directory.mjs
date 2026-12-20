// Run manually and review the JSON diff before accepting a new academic year.
import { writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
const clean = (s) =>
  s
    .replace(/<[^>]*>/g, " ")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replace(/\s+/g, " ")
    .trim();
async function html(url, file) {
  if (process.argv.includes("--cached"))
    return readFile(tmpdir() + "/" + file + ".html", "utf8");
  const res = await fetch(url);
  if (!res.ok) throw Error(url);
  return res.text();
}
const cbse = {};
const ncertURL = "https://ncert.nic.in/textbook.php";
const source = (await html(ncertURL, "cx-ncert"))
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/\/\/.*$/gm, "");
for (const [, grade, block] of source.matchAll(
  /else if\s*\(document.test.tclass.value==([1-8])\)\s*\{([^}]+)\}/g,
)) {
  cbse[grade] = Array.from(
    block.matchAll(/tsubject.options\[\d+\].text="([^"]+)"/g),
    (m) => ({ subject: m[1], url: ncertURL, group: "NCERT textbooks" }),
  ).slice(1);
}
for (let i = 1; i <= 8; i++)
  if (!cbse[i]?.length) throw Error("Check NCERT textbook index");
const base = "https://cbseacademic.nic.in/";
for (const skills of [false, true]) {
  const t = (
    await html(
      base +
        (skills ? "skill-education-curriculum.html" : "curriculum_2027.html"),
      skills ? "skills-cx" : "cbse-cx",
    )
  ).replace(/<!--[\s\S]*?-->/g, "");
  let grade = 0,
    group = "";
  for (const m of t.matchAll(
    /<h4[^>]*>([\s\S]*?)<\/h4>|<a\s[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi,
  )) {
    if (m[1]) {
      const v = clean(m[1]);
      if (/XI-XII/.test(v)) grade = 11;
      else if (/Class IX/.test(v)) grade = 9;
      else if (/Class X\b/.test(v)) grade = 10;
      else group = v.split(" -")[0];
      continue;
    }
    if (
      m[2].includes("/middle/") ||
      !grade ||
      !m[2].startsWith("web_material/Curriculum") ||
      !m[2].toLowerCase().includes(".pdf")
    )
      continue;
    let subject = clean(m[3]);
    if (
      !subject ||
      /Reading Material|initial pages|curriculum|click here|download/i.test(
        subject,
      )
    )
      continue;
    if (skills) {
      const li = t.slice(t.lastIndexOf("<li", m.index), m.index);
      subject = clean(li.split(/<br/i)[0])
        .replace(/\s*\(\d+\)\s*$/, "")
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase());
      if (!subject || /employability/i.test(subject)) continue;
    } else if (/^Course [AB]$/.test(subject)) subject = "Urdu " + subject;
    subject = subject.replace("Communiucative", "Communicative");
    const url = new URL(m[2], base);
    if (url.origin !== new URL(base).origin) throw Error("Unexpected source");
    const levels =
      grade === 11
        ? skills && !/XI.*XII/.test(clean(m[3]))
          ? /^XII/.test(clean(m[3]))
            ? [12]
            : [11]
          : [11, 12]
        : [grade];
    for (const g of levels) {
      const list = (cbse[g] ??= []);
      if (!list.some((x) => x.subject === subject))
        list.push({
          subject,
          group: skills ? "Skill education" : group,
          url: url.href,
        });
    }
  }
}
const degrees = {};
for (const code of [
  "BCA_NEW",
  "BCOMF",
  "BSCM",
  "BAFPS",
  "BAFEG",
  "BAFHI",
  "BAFSO",
  "BBA",
  "BFTTM",
  "MCOM",
]) {
  const t = await html(
    "https://www.ignou.ac.in/schools/programme/" + code,
    "ign-cx-" + code,
  );
  const rows = (degrees[code] = []);
  for (const m of t.matchAll(/<div class="detail-box">([\s\S]*?)<\/div>/g)) {
    const segment = m[1],
      header = clean(segment.match(/<h5>([\s\S]*?)<\/h5>/)?.[1] || "");
    const semester =
      Number(segment.match(/Semester\s+(\d+)/i)?.[1]) ||
      segment.match(/Year(?:ly)?\s+\d+/i)?.[0];
    if (!semester || !header.includes(":")) continue;
    const [id, ...title] = header.split(":");
    if (!rows.some((r) => r.id === id.trim() && r.semester === semester))
      rows.push({ id: id.trim(), title: title.join(":").trim(), semester });
  }
  if (!rows.length) throw Error("Missing courses for " + code);
}
if (!cbse[10]?.some((x) => x.subject === "Science"))
  throw Error("Check CBSE page layout");
await writeFile(
  new URL("./directory.json", import.meta.url),
  JSON.stringify({ cbse, degrees }, null, 2) + "\n",
);
