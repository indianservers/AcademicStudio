import {chromium, expect} from '@playwright/test'
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(r.url().includes('/api/draft'))errors.push('Unexpected AI request')})
  await p.goto(process.env.STUDIO_URL||'http://localhost:4467')
  for(const [subject,label,fragment] of [
    ['Social Science','NCERT-based','Germany'],
    ['Computer Applications','Syllabus practice','browser'],
    ['Hindi Course-A','Syllabus practice','रीना']
  ]){
    await p.getByLabel('Subject',{exact:true}).selectOption({label:subject})
    const grid=p.locator('.materialGrid')
    await expect(grid.locator('article')).toHaveCount(15)
    await expect(grid).toContainText(label)
    await grid.locator('[data-preview="1"]').click()
    await expect(p.getByLabel('Resource text')).toHaveValue(new RegExp(fragment))
    await p.locator('[data-do="close"]').click()
  }
  expect(errors).toEqual([])
  console.log('Subject switching, provenance and worksheet previews passed')
} finally {await browser.close()}
