import test from "node:test";
import assert from "node:assert/strict";
import { collections, mappedChapters } from "./data.js";
import { curriculumUpdate } from "./explorer-directory.js";
import { outlines } from "./cbse-outlines.js";

const records = collections.schoolMappings.filter(m=>m.board==="CBSE");
test("all primary and middle subjects have study paths and each named outline resolves",()=>{
  for(const m of records.filter(m=>+m.grade<=8)) assert.ok(outlines.has(m.grade+"/"+m.title),m.id);
  for(const key of outlines.keys()) assert.ok(records.some(m=>m.grade+"/"+m.title===key),key);
});
test("chapter paths survive the workspace topic parser with official references",()=>{
  for(const m of records){
    for(const ch of mappedChapters(m.units).filter(c=>c.topicDetails)){
      assert.match(ch.sourceUrl,/^https:\/\/(ncert\.nic\.in|cbseacademic\.nic\.in)\//);
      assert.deepEqual(ch.topics.split(",").map(t=>t.trim()),ch.topicDetails.map(t=>t.title),m.id);
      for(const detail of ch.topicDetails) assert.ok(detail.subtopics[0] && detail.concepts[0]);
    }
  }
});
test("extending a legacy course is additive and idempotent",()=>{
  const c={board:"CBSE",grade:"10",subject:"Mathematics",chapters:[{name:"Linear Equations",topics:"Graphing",done:1,actual:2}],questions:[{chapter:"Linear Equations"}]};
  const before=structuredClone(c);
  const plan=curriculumUpdate(c);
  assert.deepEqual(c,before);
  plan.apply();
  assert.equal(c.chapters.length,14);
  assert.equal(c.chapters[0].done,1);
  assert.equal(c.chapters[0].actual,2);
  assert.ok(c.chapters[0].topics.startsWith("Graphing,"));
  assert.deepEqual(c.questions,before.questions);
  assert.equal(curriculumUpdate(c),undefined);
});

test("all CBSE class-subject combinations have linked material, including subject skills",()=>{
  const cbse=records.filter(m=>Number(m.grade)>=1 && Number(m.grade)<=12);
  assert.equal(cbse.length,442);
  for(const m of cbse){
    assert.ok(m.units.some(u=>u.topicDetails?.length),m.id);
    if(m.units.some(u=>u.name.startsWith("Part A ·")))
      assert.ok(m.units.some(u=>u.name.startsWith("Part B ·")),m.id);
    if(m.units.some(u=>u.sourceUrl?.includes("CurriculumMain26/")))
      assert.ok(m.units.every(u=>u.name.startsWith("2025–26")),m.id);
  }
});

test("missing concept fields are added without overwriting teacher notes",()=>{
 const c={board:"CBSE",grade:"10",subject:"Science",chapters:[{
   name:"Life Processes",topics:"nutrition",topicDetails:[{title:"nutrition",definition:"Class notes",concepts:["Metabolism"],subtopics:[]}]
 }]};
 curriculumUpdate(c).apply();
 const item=c.chapters[0].topicDetails[0];
 assert.equal(item.definition,"Class notes");
 assert.equal(item.title,"nutrition");
 assert.deepEqual(item.concepts,["Metabolism"]);
 assert.ok(item.subtopics.length);
 assert.equal(curriculumUpdate(c),undefined);
});
