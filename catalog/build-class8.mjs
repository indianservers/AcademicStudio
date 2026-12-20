import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {directoryRows} from './explorer-directory.js'
import {compose} from './resource-formats.mjs'
const grade=[6,7].find(n=>process.argv.includes('--class'+n))??8
const base='catalog/class'+grade
const books=JSON.parse(readFileSync(base+'-books.json','utf8'))
const pages=JSON.parse(readFileSync(base+'-pages.json','utf8'))

const files={
  Mathematics:['maths'], Science:['science'], English:['english'],
  'Social Science':['social'], Hindi:['hindi'], Arts:['arts'],
  'Physical Education and Well Being':['physical'], Sanskrit:grade<=7?['sanskrit']:['sanskrit','appendices'],
  Urdu:['urdu'], 'Vocational Education':['vocational']
}
const folder='catalog/ready'+grade
mkdirSync(folder,{recursive:true})
function save(path,text){
  if(process.argv.includes('--check')){
    if(readFileSync(path,'utf8')!==text) throw Error('Rebuild '+path)
  }else writeFileSync(path,text)
}
function store(path,data){save(path,JSON.stringify(data,null,1)+'\n')}
const index={},coverage=[],seen=new Set()
const tasks=new Map(readFileSync(base+'-investigations.txt','utf8').trim().split(/\r?\n/).map(row=>{
  const [code,method,challenge,solution]=row.split('|')
  assert(books[code]&&method&&challenge&&solution,code)
  return [code,{method,challenge,solution}]
}))
const methods={
  English:'Annotate a scene or stanza. Record the speaker, an action or image and what it implies. Compare two possible interpretations.',
  Hindi:'पाठ से एक प्रसंग चुनिए। पात्र या वक्ता, घटना और उससे निकलने वाला विचार तीन अलग खानों में लिखिए। अपने विचार के समर्थन में पाठ का संकेत दीजिए।',
  Urdu:'سبق سے ایک مثال منتخب کریں۔ موضوع، مثال اور نتیجہ تین الگ خانوں میں لکھیں۔ ساتھی سے کہیں کہ وہ آپ کے نتیجے کی وجہ بتائے۔',
  Sanskrit:'Write the expression in Devanagari. Separate the key words, identify one grammatical feature and explain the meaning in context.',
  Arts:'Create two sketches or performance plans for the same prompt. Change one artistic choice. Let a partner describe its effect before explaining your intention.',
  'Physical Education and Well Being':'Draw the positions or stages from the textbook. Annotate one skill and make an observation chart. Compare two imagined attempts using the same scoring rule.',
  'Social Science':'Draw a three-column evidence table. Separate the claim, supporting information and one limitation. Add a counterexample or a contrasting situation.',
  'Vocational Education':'Make a labelled paper prototype or workflow diagram. Identify the user, required inputs, design constraints and one test of success.'
}
const courses=directoryRows.filter(c=>c.board==='CBSE'&&c.grade===String(grade))
assert.equal(courses.length,Object.keys(files).length)
for(const {subject,chapters} of courses){
  const rows=files[subject].flatMap(name=>readFileSync(base+'-'+name+'.txt','utf8').trim().split(/\r?\n/))
  const packs={}
  let position=0
  for(const chapter of chapters){
    const scopes=packs[chapter.name]={}
    const items=chapter.topicDetails.map(detail=>{
      const [code,anchor,title,q,a,second,answer]=rows[position++].split('|')
      assert.equal(title,detail.title,chapter.name+' / '+detail.title)
      assert(chapter.sourceUrl.includes(code.slice(0,5)),chapter.sourceUrl+' / '+code)
      const page=pages[code][anchor]
      assert(page>0 && page<=books[code].pages,code)
      seen.add(code)
      const ref={url:books[code].url,page}
      coverage.push([subject,chapter.name,title,ref.url+'#page='+page])
      return {title,q,a,second,answer,ref,code,links:[...detail.subtopics,...detail.concepts]}
    })
    for(const item of [null,...items]){
      const key=item?.title??'@chapter'
      assert(!Object.hasOwn(scopes,key),key)
      const group=item?[item]:items
      const pack=compose(grade,{},subject,chapter.name,group,!item)
      const source=pack[1].slice(pack[1].lastIndexOf('NCERT reading'))
      let task=tasks.get(group[0].code)
      if(grade===6 && item && items.length>1 && task){
        const [focus,...terms]=item.links
        task={
          method:'Use the reading on PDF page '+item.ref.page+' to create a labelled '+(subject==='Mathematics'?'worked diagram or number table':'observation chart')+' for '+focus+'. Include '+terms.join(', ')+'.',
          challenge:'Give a different example of '+item.title+' from your reading. Change one feature in your model and explain how the result changes.',
          solution:'Award one mark for a correctly labelled example of '+focus+' and one for a justified change. Check the original relationship against this model answer. '+item.a
        }
      }
      if(task){
        assert(group.every(t=>t.code===group[0].code))
        const {method,challenge,solution}=task
        pack[12]=[key==='@chapter'?chapter.name:key,'Materials · Paper, pencil, ruler and textbook',method,challenge,'Record your prediction, evidence and conclusion. Explain one limitation of the model.','Teacher guide',solution,source].join('\n\n')
        pack[8]=pack[8].replace(/^\d+ marks/,(group.length*4+2)+' marks').replace('Teacher guide','Section C · 2 marks\n'+method+'\n'+challenge+'\n\nTeacher guide').replace(source,'C\n'+solution+'\n\n'+source)
        pack[4]=pack[4].replace('Teacher guide','Extension\n'+method+'\n'+challenge+'\n\nTeacher guide').replace(source,'Extension\n'+solution+'\n\n'+source)
      }else{
        assert(methods[subject],subject)
        pack[12]=[chapter.name,methods[subject],...group.map(t=>t.title+'\n'+t.q+'\n'+t.ref.url+'#page='+t.ref.page),'Teacher guide',...group.map(t=>t.title+'\n'+t.a),source].join('\n\n')
      }
      assert.equal(new Set(pack).size,15)
      assert(pack.every(body=>body.length<=30000&&!body.includes('undefined')),key)
      scopes[key]=pack
    }
  }
  assert.equal(position,rows.length,subject)
  const id=files[subject][0]
  index[subject]={id}
  store(folder+'/'+id+'.json',packs)
}
assert.equal(seen.size,Object.keys(books).length)
store(folder+'-index.json',index)
save(base+'-coverage.csv','\ufeffSubject,Chapter,Topic,NCERT PDF\n'+coverage.map(row=>row.map(s=>'"'+s.replaceAll('"','""')+'"').join(',')).join('\n')+'\n')
const chapters=courses.flatMap(c=>c.chapters).length
console.log({subjects:courses.length,chapters,topics:coverage.length,files:seen.size,resources:15*(coverage.length+chapters)})
