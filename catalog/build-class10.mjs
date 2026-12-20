import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {directoryRows} from './explorer-directory.js'
import sources from './class10-sources.json' with {type:'json'}
import {compose} from './resource-formats.mjs'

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
      const pack=compose(10,sources,subject,chapter.name,item?[item]:items,!item)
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

