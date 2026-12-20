import { writeFileSync } from "node:fs";
import { collections } from "./data.js";
import { outlines } from "./cbse-outlines.js";
const report = [["Class","Subject","Scope (review required)","Study units","Topic paths","Subtopics","Concept links","Sources"]];
const counts = {};
for (const m of collections.schoolMappings.filter(m=>m.board==="CBSE")) {
  const units = m.units.filter(u=>u.topicDetails);
  const paths = units.flatMap(u=>u.topicDetails);
  const status = units[0]?.sourceUrl?.includes("CurriculumMain26/") ? "Prior edition 2025-26" : outlines.has(m.grade+"/"+m.title) ? "Named study outline" :
    units.length ? (m.group==="Languages"?"Language skills only":"Vocational skills outline") :
    m.units.length ? "Legacy topic index only" : "Pending";
  counts[status]=(counts[status]||0)+1;
  report.push([m.grade,m.title,status,units.length,paths.length,
    paths.flatMap(t=>t.subtopics).length,paths.flatMap(t=>t.concepts).length,
    [...new Set([m.url,...units.map(u=>u.sourceUrl)])].join(" ")]);
}
console.log(counts, [3,4,5,6].map(i=>report.slice(1).reduce((a,r)=>a+r[i],0)));
writeFileSync(new URL("./cbse-coverage.csv",import.meta.url),"\ufeff"+report.map(r=>r.map(v=>JSON.stringify(String(v)).replaceAll('\\"','""')).join(",")).join("\r\n"));
