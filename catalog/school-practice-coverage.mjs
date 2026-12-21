import {writeFileSync} from 'node:fs'
import {directoryRows} from './explorer-directory.js'
import {loadCurriculumLibrary} from '../curriculum-library.js'
import {practiceFor,supportsPractice} from '../school-practice.js'
const rows=[['Board','Class','Subject','Chapter','Keyed prompts','Rubric prompts','Related CBSE practice','Curriculum link']]
for(const c of directoryRows.filter(c=>supportsPractice(c)&&c.segment==='School')){
  const library=await loadCurriculumLibrary(c)
  for(const ch of c.chapters){
    const set=await practiceFor(c,ch,null,library)
    const rubrics=set.rows.filter(r=>r.rubric).length
    rows.push([c.board,c.grade,c.subject,ch.name,set.rows.length-rubrics,rubrics,set.related?'Yes':'No',set.source])
  }
}
writeFileSync(new URL('./school-practice-coverage.csv',import.meta.url),'\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n')+'\n')
