import test from 'node:test'
import assert from 'node:assert/strict'
import {directoryRows} from './explorer-directory.js'
import {practiceFor,sheet,supportsPractice,passageQuestions} from '../school-practice.js'
import {loadCurriculumLibrary} from '../curriculum-library.js'
import {planContext,makePages,loadOptions} from '../lesson-document.js'

test('School chapter worksheets and lesson plans cover both boards',async()=>{
 for(const board of ['CBSE','AP State Board']){
  let count=0,keyed=0,topics=0
  for(const c of directoryRows.filter(c=>supportsPractice(c)&&c.board===board&&c.segment==='School')){
   const lib=await loadCurriculumLibrary(c)
   for(const ch of c.chapters){
    const practice=await practiceFor(c,ch,null,lib)
    const items=(ch.topicDetails||[]).map(detail=>({title:detail.title,detail}))
    const ctx=planContext({c,ch,items,path:[{value:board},{value:c.grade}],cloud:{role:'Owner'}})
    ctx.practice=practice
    const pages=makePages(ctx,loadOptions(ctx))
    assert.ok(pages.length>=4)
    const {student,key}=sheet(practice.rows.slice(0,5),2,2)
    assert.ok(student&&key&&!student.includes('Teacher guide'))
    if(practice.rows.some(r=>!r.rubric))keyed++
    count++
    for(const t of items){
      const selection=await practiceFor(c,ch,t,lib)
      assert.ok(selection.rows.length>=2)
      topics++
    }
   }
  }
  console.log({board,count,keyed,topics})
  assert.equal(count,board==='CBSE'?1323:499)
  assert.equal(keyed,count)
 }
})
test('Teacher passages yield distinct restorable blanks across scripts',()=>{
 for(const passage of ['Triangles have three sides. Circles have no corners.','పిల్లలు పాఠశాలలో పుస్తకాలు చదువుతారు.','बच्चे मैदान में खेलते हैं।']){
   const rows=passageQuestions(passage)
   assert.ok(rows.length)
   for(const {q,a} of rows)assert.ok(passage.includes(q.slice('Complete from the passage. '.length).replace('________',a)))
 }
 assert.deepEqual(passageQuestions(''),[])
})
test('Worksheet marks, key isolation and safe bounds',()=>{
 const rows=[{q:'One plus two?',a:'Three'}]
 const result=sheet(rows,3,2)
 assert.match(result.student,/3 marks/)
 assert.ok(!result.student.includes('Three')&&result.key.includes('Three'))
 assert.throws(()=>sheet([],2,2))
 assert.throws(()=>sheet(rows,0,4))
})
