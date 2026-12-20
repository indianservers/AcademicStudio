import {chromium,expect} from '@playwright/test'
import {directoryRows} from './explorer-directory.js'
import {loadCurriculumLibrary} from '../curriculum-library.js'

const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(r.url().includes('/api/draft'))errors.push('Unexpected generation')})
  p.setDefaultTimeout(7000)
  await p.goto(process.env.STUDIO_URL||'http://localhost:4467')
  await p.getByLabel('Class',{exact:true}).selectOption({label:'Class 8'})
  const grid=p.locator('.materialGrid')
  for(const course of directoryRows.filter(c=>c.grade==='8'&&c.board==='CBSE')){
    await p.getByLabel('Subject',{exact:true}).selectOption({label:course.subject})
    await expect(grid.locator('article')).toHaveCount(15)
    await expect(grid).toContainText('NCERT-based')
    const library=await loadCurriculumLibrary(course), ch=course.chapters[0]
    await grid.locator('[data-preview="1"]').click()
    const content=await p.getByLabel('Resource text').inputValue()
    expect([library.get(ch)[1],library.get(ch,ch.topicDetails[0])[1]]).toContain(content)
    await p.locator('[data-do="close"]').click()
  }
  await p.reload()
  await expect(p.getByLabel('Class',{exact:true}).locator('option:checked')).toHaveText('Class 8')
  await expect(grid.locator('article')).toHaveCount(15)
  expect(errors).toEqual([])
  console.log('Class 8 browser previews matched the stored materials for all ten subjects without generation.')
}finally{await browser.close()}
