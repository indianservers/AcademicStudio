import test from 'node:test'
import assert from 'node:assert/strict'
import {directoryRows} from './explorer-directory.js'
import {ncertPack} from '../ncert-library.js'
import library from './ncert10.json' with {type:'json'}
import sources from './ncert-sources.json' with {type:'json'}

test('Class 10 NCERT packs cover the mapped curriculum and legacy selections',()=>{
  let count=0
  for(const [subject,chapters] of Object.entries(library.packs)){
    const course=directoryRows.find(c=>c.board==='CBSE'&&c.grade==='10'&&c.subject===subject)
    for(const chapter of course.chapters){
      for(const topic of [null,...chapter.topicDetails]){
        assert.equal(ncertPack(course,chapter,topic)?.length,15,chapter.name)
      }
    }
    for(const [name,scopes] of Object.entries(chapters)){
      for(const [title,pack] of Object.entries(scopes)){
        const topic=title==='@chapter'?null:{title}
        assert.equal(ncertPack(course,{name},topic),pack)
        assert.equal(ncertPack({...course,board:'Other'},{name},topic),undefined)
        assert.equal(new Set(pack).size,15)
        for(const text of pack){
          assert(text.length>100 && text.length<=30000)
          assert.doesNotMatch(text,/undefined|Awaiting content|Practice template/)
          const [,pages,code]=text.match(/PDF p\. ([\d, ]+)\nhttps:\/\/ncert\.nic\.in\/textbook\/pdf\/(\w+)\.pdf/)
          assert(pages.split(', ').every(p=>Number(p)>0&&Number(p)<=sources[code].pages))
          count++
        }
        for(const i of [0,1,3,6,8,9,11,12,14]) assert.match(pack[i],/Teacher guide\n./)
        assert(pack[8].includes(pack[1].split('Teacher guide\n')[1].split('\n\nNCERT')[0]))
      }
    }
  }
  assert.equal(count,1485)
})

