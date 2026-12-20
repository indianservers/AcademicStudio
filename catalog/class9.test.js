import {test} from 'node:test'
import assert from 'node:assert/strict'
import {directoryRows} from './explorer-directory.js'
import {loadCurriculumLibrary} from '../curriculum-library.js'
import books from './class9-books.json' with {type:'json'}
import sources from './class9-sources.json' with {type:'json'}

test('Class 9 has complete stored selections, reference bounds and assessment keys',async()=>{
  const courses=directoryRows.filter(c=>c.grade==='9'&&c.board==='CBSE')
  assert.equal(courses.length,74)
  const pages=new Map(Object.values(books).map(b=>[b.url,b.pages]))
  let units=0,topics=0,resources=0,linked=0
  for(const course of courses){
    const library=await loadCurriculumLibrary(course)
    const reopen=await loadCurriculumLibrary(course)
    assert.equal(sources.syllabi[course.subject].url,course.reference)
    for(const ch of course.chapters){
      units++
      for(const item of [null,...ch.topics.split(',').map(s=>({title:s.trim()}))]){
        if(item)topics++
        const pack=library.get(ch,item)
        assert(pack,course.subject+' '+ch.name+' '+item?.title)
        assert.equal(reopen.get(ch,item),pack)
        assert.equal(pack.length,15)
        assert.equal(new Set(pack).size,15)
        assert(pack[2].startsWith('Class 9 · '+course.subject+' · '))
        const textbook=library.label(ch,item).startsWith('NCERT')
        if(textbook)linked++
        for(const text of pack){
          resources++
          assert(text.length>90 && text.length<30000)
          assert.doesNotMatch(text,/undefined|Write a different example|Awaiting content|Practice template/)
          const refs=[...text.matchAll(/(https:\/\/ncert\.nic\.in\/\w+\/pdf\/\w+\.pdf)#page=(\d+)/g)]
          if(textbook)assert(refs.length>0)
          else assert(text.includes(course.reference))
          for(const [,url,page] of refs)assert(Number(page)>0&&Number(page)<=pages.get(url))
        }
        for(const i of [0,1,3,4,8,9,11,12,14])assert.match(pack[i],/Teacher guide\n./)
        for(const i of [1,11]){
          const answer=pack[i].split('Teacher guide\n')[1].split(/\n\n(?:CBSE syllabus|NCERT reading)/)[0]
          assert(pack[8].includes(answer))
        }
      }
      assert(!library.get(ch,{title:'No such lesson'}))
    }
  }
  assert.deepEqual({units,topics,resources,linked},{units:364,topics:589,resources:14295,linked:258})
})

test('Class 9 scope is isolated from other grades and boards',async()=>{
  const c={board:'CBSE',grade:9,subject:'Mathematics'}
  const ch={name:'Number System'}
  const pack=(await loadCurriculumLibrary(c)).get(ch,{title:'Real numbers'})
  assert(pack[7].includes('3/11'))
  for(const other of [{...c,grade:10},{...c,board:'Other'}]) assert(!(await loadCurriculumLibrary(other)).get(ch))
})
