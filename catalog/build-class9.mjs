import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {directoryRows} from './explorer-directory.js'
import sources from './class9-sources.json' with {type:'json'}
import {compose} from './resource-formats.mjs'

const output='catalog/ready9'
mkdirSync(output,{recursive:true})
function save(path,data){
  const text=JSON.stringify(data,null,1)+'\n'
  if(process.argv.includes('--check')){
    if(readFileSync(path,'utf8')!==text) throw Error('Stale resources: '+path)
  } else writeFileSync(path,text)
}
function rows(name){
  return readFileSync('catalog/'+name+'.txt','utf8').trim().split(/\r?\n/).filter(Boolean).map(line=>line.split('|'))
}
const exercises=new Map(), extensions=new Map()
for(const file of ['class10-language','class10-skills','class10-applied','class9-skills','class9-extension','class9-checks']){
  for(const [titles,q,a] of rows(file)){
    assert(q&&a,titles)
    for(const title of titles.split('~')){
      const table=['class9-extension','class9-checks'].includes(file)?extensions:exercises
      assert(!table.has(title),title)
      table.set(title,{q,a})
    }
  }
}
for(const file of ['maths','science','english','social','vocational','readers']){
  for(const [titles,code,term,q,a,second,answer] of rows('class9-'+file)){
    const ref=code==='-'?undefined:sources.texts[code+'-'+term]
    assert((ref||code==='-')&&q&&a&&second&&answer,titles)
    for(const title of titles.split('~')){
      exercises.set(title,{q,a,ref,second,answer})
    }
  }
}
const index={},report=[]
let total=0,aligned=0
for(const course of directoryRows.filter(c=>c.board==='CBSE'&&c.grade==='9')){
  const {subject}=course
  const entry=sources.syllabi[subject]
  assert.equal(entry.url,course.reference)
  const id=entry.sha256.slice(0,16)+'-'+subject.replace(/[^A-Za-z0-9]+/g,'-')
  const packs={}, textbook={}
  let count=0,linked=0
  for(const chapter of course.chapters){
    const scopes=packs[chapter.name]={}
    const items=chapter.topics.split(',').map(s=>s.trim()).map(title=>{
      const detail=chapter.topicDetails?.find(d=>d.title===title)
      const links=[...new Set([...(detail?.subtopics||[]),...(detail?.concepts||[])])]
      if(!links.length) links.push(title)
      const example=exercises.get(subject+'::'+title)??exercises.get(title)
      assert(example,subject+' / '+title)
      const {q,a,ref}=example
      const extra=extensions.get(title)
      const second=example.second??extra?.q
      const answer=example.answer??extra?.a
      assert(second && answer && second!==q && answer!==a,subject+' / '+title)
      return {title,q,a,ref,links,second,answer}
    })
    const keys=textbook[chapter.name]=[]
    for(const item of [null,...items]){
      const selected=item?[item]:items
      const key=item?.title??'@chapter'
      const pack=compose(9,sources,subject,chapter.name,selected,!item)
      assert(pack.every(s=>s.length<30000&&!s.includes('undefined')),chapter.name)
      assert(!Object.hasOwn(scopes,key),key)
      scopes[key]=pack
      count++
      if(selected.every(t=>t.ref)){
        keys.push(key)
        linked++
      }
    }
  }
  index[subject]={id,textbook}
  save(output+'/'+id+'.json',packs)
  total+=count
  aligned+=linked
  report.push([subject,course.chapters.length,count-course.chapters.length,count*15,linked*15,(count-linked)*15,entry.url])
}
save('catalog/ready9-index.json',index)
const csv=['Subject,Units,Topics,Resources,NCERT linked,Syllabus practice,CBSE source',...report.map(row=>row.map(v=>JSON.stringify(v)).join(','))].join('\n')+'\n'
if(process.argv.includes('--check'))assert.equal(readFileSync('catalog/class9-coverage.csv','utf8'),csv)
else writeFileSync('catalog/class9-coverage.csv',csv)
console.log({subjects:report.length,total:total*15,aligned:aligned*15,practice:(total-aligned)*15})

