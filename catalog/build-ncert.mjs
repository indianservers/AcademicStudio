import {readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {directoryRows} from './explorer-directory.js'
import {exampleFor} from '../curriculum-notes.js'
import {buildPack} from '../materials.js'
import sources from './ncert-sources.json' with {type:'json'}

const packs={}, missing=[]
const normal=s=>s.toLowerCase().replace(/[^a-z]/g,'')
for(const [subject,prefix,file] of [['Mathematics','jemh','ncert-practice'],['Science','jesc','ncert-science-practice']]){
  const course=directoryRows.find(c=>c.board==='CBSE'&&c.grade==='10'&&c.subject===subject)
  const practice=new Map(readFileSync('catalog/'+file+'.txt','utf8').trim().split(/\r?\n/).map(line=>{
    const [title,term,q,a]=line.split('|')
    assert(q&&a,title)
    return [title,{term,q,a}]
  }))
  packs[subject]={}
  const chapters=structuredClone(course.chapters)
  if(subject==='Mathematics'){
    for(const row of readFileSync('catalog/ncert-extensions.txt','utf8').trim().split(/\r?\n/)){
      const [name,title,term,question,answer,q,a]=row.split('|')
      let chapter=chapters.find(c=>c.name===name)
      if(!chapter) chapters.push(chapter={name,topicDetails:[]})
      chapter.topicDetails.push({title,concepts:exampleFor(course,name,title).concepts})
      practice.set(title,{term,q,a,check:[question,answer]})
    }
  }
  for(const [i,ch] of chapters.entries()){
    const code=prefix+(ch.name==='Linear Equations'?103:101+i), source=sources[code]
    const base=join(tmpdir(),'studio-ncert10',code)
    assert.equal(createHash('sha256').update(readFileSync(base+'.pdf')).digest('hex'),source.sha256)
    const pages=readFileSync(base+'.txt','utf8').trim().split(/\r?\n/).map(normal)
    const items=ch.topicDetails.map(detail=>{
      const {title,concepts}=detail, sample=exampleFor(course,ch.name,title)
      const {term,q,a,check}=practice.get(title)
      if(check) sample.check=check
      const scores=pages.map(p=>p.split(normal(term)).length-1)
      const highest=Math.max(...scores)
      const page=highest ? 1+scores.indexOf(highest) : 0
      if(!page) missing.push([code,term])
      assert(sample?.check && sample.example,title)
      return {title,concepts,detail,sample,page,q,a}
    })
    const scopes=packs[subject][ch.name]={}
    for(const current of [null,...items]){
      const group=current?[current]:items
      const pack=buildPack(ch,items,current)
      const list=fn=>group.map((t,i)=>(i+1)+'. '+fn(t)).join('\n\n')
      const guide='\n\nTeacher guide\n'
      const qa=list(t=>t.q), answers=list(t=>t.a)
      const checks=list(t=>t.sample.check[0]), solutions=list(t=>t.sample.check[1])
      const sourceLine='NCERT · Class 10 '+subject+' · '+ch.name+' · PDF p. '+[...new Set(group.map(t=>t.page))].join(', ')+'\n'+source.url
      pack[0]=[
        '40 minutes · '+(current?.title||ch.name),
        'Learning goal · Explain and apply '+group.map(t=>t.title).join(', ')+'.',
        '5 min · Recall\n'+list(t=>'Explain '+t.title+' in your own words.'),
        '10 min · Model on the board\n'+list(t=>t.sample.definition+' '+t.sample.example),
        '20 min · Pair practice\nOne learner represents the problem and the other checks the reasoning. Switch roles.\n'+qa,
        '5 min · Exit ticket\n'+checks,
        'Homework · Reconstruct the model without looking. Annotate each step with the rule or evidence it uses.',
        sourceLine,
        'Teacher guide\nPair practice\n'+answers+'\nExit ticket\n'+solutions
      ].join('\n\n')
      pack[1]='Show your reasoning. Include units where applicable.\n\n'+qa+guide+answers
      pack[2]=['Opening question\nWhat do you already know about '+(current?.title||ch.name)+'?',
        ...group.flatMap(t=>[t.title+'\n'+t.sample.definition+'\n'+t.sample.explanation,'Worked example\n'+t.sample.example,'Your turn\n'+t.q,'Discuss\n'+t.a]),
        'Exit ticket\n'+checks].join('\n\n')
      pack[3]=pack[3].replace('Teacher guide','Extension\n'+qa+guide+answers+'\n\nCore answers')
      pack[4]=list(t=>t.sample.check.join('\n')+'\n'+t.q+'\n'+t.a)
      pack[6]+='\n\nCover and recall\n'+checks+guide+solutions
      pack[7]+='\n\nFurther solutions\n'+list(t=>t.q+'\n'+t.a)
      pack[8]=(4*group.length)+' marks · Answer both sections. Show reasoning.\n\nA · 2 marks each\n'+checks+'\n\nB · 2 marks each\n'+qa+guide+'Award one mark for the method and one for the conclusion per item.\nA\n'+solutions+'\nB\n'+answers
      pack[9]='Pair challenge · 12 minutes\nPredict individually (2 min). Compare representations in pairs (6 min). Present one correction and defend it (4 min).\n\n'+qa+guide+answers
      pack[10]+='\n\n'+group.map(t=>'Front · '+t.q+'\nBack · '+t.a).join('\n\n')
      pack[11]='Work independently. Explain each answer and state one way to check it.\n\n'+checks+guide+solutions
      pack[12]='Paper investigation · Pencil, ruler and paper only\n'+list(t=>t.title+'\nPredict the outcome before you begin. '+t.q+'\nRecord your initial prediction, labelled diagram or calculation, and final inference. Compare with a partner and explain any difference.')+guide+answers
      pack[13]=list(t=>t.title+'\n'+t.sample.definition+' '+t.sample.explanation+'\nIllustration · '+t.sample.example)
      pack[14]=list(t=>t.title+'\nStart here · '+t.sample.definition+'\nModel · '+t.sample.example+'\nHint · '+t.sample.explanation+'\nRetry · '+t.sample.check[0])+guide+solutions
      assert.equal(new Set(pack).size,15)
      assert(pack.every(x=>x && !x.includes('undefined')))
      scopes[current?.title||'@chapter']=pack.map((text,index)=>index===0?text:text+'\n\n'+sourceLine)
    }
  }
}
assert.deepEqual(missing,[])
const output=JSON.stringify({version:1,packs},null,2)+'\n'
if(process.argv.includes('--check')) assert.equal(readFileSync('catalog/ncert10.json','utf8'),output)
else writeFileSync('catalog/ncert10.json',output)

