import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {directoryRows} from './explorer-directory.js'
import sources from './class10-sources.json' with {type:'json'}
import {types} from '../materials.js'

const output='catalog/ready10'
mkdirSync(output,{recursive:true})
function save(name,data){
  const path=output+'/'+name+'.json'
  const text=JSON.stringify(data,null,1)+'\n'
  if(process.argv.includes('--check')) {
    if(readFileSync(path,'utf8')!==text) throw Error('Stale resources: '+name)
  } else writeFileSync(path,text)
}
const rows=name=>readFileSync('catalog/class10-'+name+'.txt','utf8').trim().split(/\r?\n/).map(line=>line.split('|'))
const cases=new Map()
for(const file of ['language','skills','applied']){
  for(const [titles,q,a] of rows(file)){
    for(const title of titles.split('~')){
      assert(!cases.has(title),title)
      cases.set(title,{q,a})
    }
  }
}
const texts=new Map()
for(const name of ['english','social']){
  for(const [code,term,q,a,second,answer,title] of rows(name)){
    const ref=sources.texts[code+'-'+term]
    assert(ref && second && answer,term)
    texts.set(title,{q,a,second,answer,ref})
  }
}
const readers=JSON.parse(readFileSync('catalog/readers-sources.json','utf8'))
for(const [chapter,title,code,page,q,a,second,answer] of rows('readers')){
  const book=readers[code]
  assert(book && Number(page)>0 && Number(page)<=book.pages && answer,title)
  texts.set(chapter+'|'+title,{q,a,second,answer,ref:{url:book.url,page}})
}
function compose(subject,chapter,items,whole){
  const label=whole?chapter:items[0].title
  const list=fn=>items.map((t,i)=>(i+1)+'. '+t.title+'\n'+fn(t)).join('\n\n')
  const questions=list(t=>t.q)
  const answers=list(t=>t.a)
  const models=list(t=>t.q+'\n'+t.a)
  const independent=list(t=>t.second)
  const key=list(t=>t.answer)
  const links=list(t=>t.links.join(' → ')+'\n'+t.a)
  const guide='\n\nTeacher guide\n'
  const reference=[...new Set(items.map(t=>t.ref?t.ref.url+'#page='+t.ref.page:sources.syllabi[subject].url))].join('\n')
  const textbook=items.every(t=>t.ref)
  const source=(textbook?'NCERT reading · ': 'CBSE syllabus · Original practice · ')+subject+'\n'+reference
  const opening='Class 10 · '+subject+' · '+label
  const pack=[
    ['40 minutes · '+label,'Goal · Explain the reasoning behind each response and defend it with evidence.',
    '5 min · Recall\n'+items.map(t=>t.links.join(' → ')).join('\n'),
    '10 min · Model\n'+models,
    '15 min · Pairs\n'+independent,'5 min · Compare responses\nUnderline evidence and circle conclusions. Switch roles.',
    '5 min · Exit ticket\nWrite the strongest reason for your conclusion from memory.',
    'Homework · Correct one answer using the evidence discussed in class.',source,'Teacher guide\n'+key].join('\n\n'),
    'Name __________________  Date __________\nAnswer each question and underline the evidence you used.\n\n'+questions+guide+answers,
    [opening,...items.flatMap(t=>[t.title+'\n'+t.q,'Discuss\n'+t.a,'Apply\n'+t.second,'Check\n'+t.answer]),'Exit ticket\nWhich detail most influenced your answer?'].join('\n\n'),
    'Read the model. Mark the reasoning in the margin.\n\n'+models+'\n\nTry independently\n'+independent+'\n\nReflection · Which detail did you overlook on the first reading?'+guide+key,
    list(t=>'A · '+t.q+'\nB · '+t.second)+guide+list(t=>'A · '+t.a+'\nB · '+t.answer),
    label+'\n'+items.map(t=>'├─ '+t.title+'\n    ├─ '+t.links.join(' → ')+'\n    └─ '+t.a).join('\n'),
    links+'\n\nClose the notes and recall\n'+questions+guide+answers,
    list(t=>'Problem · '+t.q+'\nReasoning · '+t.a+'\nCheck · '+t.second+'\nResponse · '+t.answer),
    (items.length*4)+' marks · 2 marks per response. Give a conclusion and a supporting detail.\n\nSection A\n'+questions+'\n\nSection B\n'+independent+guide+'Award 1 mark for a valid conclusion and 1 for a relevant reason. Accept equivalent wording.\nA\n'+answers+'\nB\n'+key,
    'Evidence exchange · 12 minutes\nWork alone for 3 minutes on the prompts below. Exchange answers with a partner for 5 minutes. Ask for evidence before accepting each claim. Use the final 4 minutes to present a correction.\n\n'+questions+guide+answers,
    items.flatMap(t=>['Front · '+t.q+'\nBack · '+t.a,'Front · '+t.second+'\nBack · '+t.answer]).join('\n\n'),
    'Independent work · Record one reason for each decision.\n\n'+independent+guide+key,
    'Paper investigation · '+label+'\nMaterials · Paper, pencil and the case cards below.\n1. Fold the sheet into three columns headed Prediction, Evidence and Revision.\n2. Write an initial response. Mark the specific detail you used.\n3. Compare with the model after completing the table. Explain one difference.\n\n'+questions+guide+answers,
    list(t=>t.a+(t.ref?' '+t.answer:'')),
    list(t=>'Start with · '+t.links.join(' → ')+'\nRead aloud · '+t.q+'\nModel · '+t.a+'\nCover the model and retry · '+t.second)+guide+key
  ]
  assert.equal(pack.length,types.length)
  return pack.map((body,i)=>i===0?body:body+'\n\n'+source)
}

let total=0,aligned=0
const index={}
for(const [subject,entry] of Object.entries(sources.syllabi)){
  const course=directoryRows.find(c=>c.grade==='10'&&c.board==='CBSE'&&c.subject===subject)
  assert.equal(course.reference,entry.url)
  const id=entry.sha256.slice(0,16)+'-'+subject.replace(/[^A-Za-z0-9]+/g,'-')
  const packs={}
  const textbook=[]
  for(const chapter of course.chapters){
    const scopes=packs[chapter.name]={}
    const items=chapter.topics.split(',').map(s=>s.trim()).map(title=>{
      const t=chapter.topicDetails?.find(d=>d.title===title)
      const links=[...new Set([...(t?.subtopics||[]),...(t?.concepts||[])])]
      if(!links.length) links.push(title)
      const literary=subject==='English - Language and Literature' && /First Flight|Footprints/.test(chapter.name)
      const reading=literary||subject==='Social Science'
      const example=reading?texts.get(literary?title:chapter.name):texts.get(chapter.name+'|'+title)??cases.get(title)
      assert(example,subject+' / '+title)
      const {q,a,ref}=example
      const second=example.second||'A partner offers this response: “'+a+'”\nReconstruct the question it answers. Identify the detail that connects the two.'
      const answer=example.answer||'One possible question is “'+q+'” Accept equivalent prompts that match the context and required action.'
      return {title,q,a,ref,links,second,answer}
    })
    if(items.every(t=>t.ref)) textbook.push(chapter.name)
    for(const item of [null,...items]){
      const pack=compose(subject,chapter.name,item?[item]:items,!item)
      assert(pack.every(s=>s.length<30000&&!s.includes('undefined')),chapter.name)
      scopes[item?.title??'@chapter']=pack
      total+=pack.length
      if(textbook.includes(chapter.name))aligned+=pack.length
    }
  }
  index[subject]={id,textbook}
  save(id,packs)
}
save('../ready10-index',index)
console.log({subjects:Object.keys(index).length,total,aligned})

