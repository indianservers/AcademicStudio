import {test} from 'node:test'
import assert from 'node:assert/strict'
import {directoryRows} from './explorer-directory.js'
import {loadCurriculumLibrary} from '../curriculum-library.js'
import books from './class6-books.json' with {type:'json'}
import pages from './class6-pages.json' with {type:'json'}

test('All Class 6 formats reopen with checked NCERT references and matching keys',async()=>{
  const courses=directoryRows.filter(c=>c.board==='CBSE'&&c.grade==='6')
  assert.equal(courses.length,10)
  let chapters=0,topics=0,formats=0
  const seen=new Set()
  for(const course of courses){
    const library=await loadCurriculumLibrary(course)
    const reopen=await loadCurriculumLibrary(course)
    for(const ch of course.chapters){
      chapters++
      for(const item of [null,...ch.topicDetails]){
        if(item)topics++
        const pack=library.get(ch,item)
        assert(pack,course.subject+' / '+ch.name+' / '+item?.title)
        assert.equal(reopen.get(ch,item),pack)
        assert.equal(pack.length,15)
        assert.equal(new Set(pack).size,15)
        assert(pack[2].startsWith('Class 6 · '+course.subject+' · '))
        assert.equal(library.label(ch,item),'NCERT-based · v1')
        for(const text of pack){
          formats++
          assert(text.length>90 && text.length<=30000)
          assert.doesNotMatch(text,/undefined|Awaiting content|Practice template/)
          const refs=[...text.matchAll(/https:\/\/ncert\.nic\.in\/textbook\/pdf\/(\w+)\.pdf#page=(\d+)/g)]
          assert(refs.length)
          for(const [,code,page] of refs){
            assert(ch.sourceUrl.includes(code.slice(0,5)))
            assert(Object.values(pages[code]).includes(Number(page)))
            assert(Number(page)>0 && Number(page)<=books[code].pages)
            seen.add(code)
          }
        }
        for(const i of [0,1,3,4,8,9,11,12,14])assert.match(pack[i],/Teacher guide\n+\S/)
        for(const i of [1,11]){
          const answer=pack[i].split('Teacher guide\n')[1].split('\n\nNCERT reading')[0]
          assert(pack[8].includes(answer))
        }
        if(['Mathematics','Science'].includes(course.subject)){
          const count=item?1:ch.topicDetails.length
          assert(pack[8].startsWith((count*4+2)+' marks'))
          assert(pack[8].includes('Section C · 2 marks'))
          assert(pack[8].includes(pack[12].split('Teacher guide\n\n')[1].split('\n\nNCERT')[0]))
        }
      }
      assert(!library.get(ch,{title:'unknown'}))
    }
  }
  assert.deepEqual({chapters,topics,formats},{chapters:91,topics:188,formats:4185})
  assert.equal(seen.size,117)
  assert.deepEqual([...seen].sort(),Object.keys(books).sort())
})

