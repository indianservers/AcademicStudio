import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadClass10, class10Entry} from '../class10-library.js'
import {directoryRows} from './explorer-directory.js'
import sources from './class10-sources.json' with {type:'json'}

test('Remaining CBSE 10 subjects reuse all formats with explicit provenance',async()=>{
  let chapters=0,topics=0,textbooks=0
  const courses=directoryRows.filter(c=>c.grade==='10'&&c.board==='CBSE'&&!['Science','Mathematics'].includes(c.subject))
  assert.equal(courses.length,83)
  for(const course of courses){
    assert(!class10Entry({...course,board:'Other'}))
    assert(!class10Entry({...course,grade:'11'}))
    const shelf=await loadClass10(course)
    const next=await loadClass10(course)
    for(const ch of course.chapters){
      chapters++
      const text=shelf.label(ch).startsWith('NCERT')
      for(const title of [null,...ch.topics.split(',').map(s=>s.trim())]){
        const item=title?{title}:null
        if(item)topics++
        if(text)textbooks++
        const pack=shelf.get(ch,item)
        assert.equal(next.get(ch,item),pack)
        assert.equal(pack.length,15)
        assert.equal(new Set(pack).size,15)
        for(const body of pack){
          assert(body.length>100&&body.length<=30000)
          assert.doesNotMatch(body,/undefined|Awaiting content/)
          if(text)assert.match(body,/https:\/\/ncert\.nic\.in\/textbook\/pdf\/\w+\.pdf#page=\d+/)
          else assert(body.includes(sources.syllabi[course.subject].url))
        }
        for(const i of [0,1,3,4,8,9,11,12,14]) assert.match(pack[i],/Teacher guide\n./)
        assert(!shelf.get(ch,{title:'unknown selection'}))
      }
    }
  }
  assert.deepEqual({chapters,topics,textbooks},{chapters:431,topics:656,textbooks:94})
})
