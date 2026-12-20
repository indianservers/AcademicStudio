import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(r.url().includes('/api/draft'))errors.push('AI request')})
  await p.goto(process.env.STUDIO_URL||'http://localhost:4467')
  p.setDefaultTimeout(6500)
  await p.getByLabel('Class',{exact:true}).selectOption({label:'Class 9'})
  for(const [subject,source,fragment] of [
    ['Science','NCERT-based','darker paper'],
    ['English','NCERT-based','granddaughter'],
    ['Hindi','Syllabus practice','रीना'],
    ['Mathematics','NCERT-based','0.272727']
  ]){
    await p.getByLabel('Subject',{exact:true}).selectOption({label:subject})
    const grid=p.locator('.materialGrid')
    await expect(grid.locator('article')).toHaveCount(15)
    await expect(grid).toContainText(source)
    await grid.locator('[data-preview="1"]').click()
    await expect(p.getByLabel('Resource text')).toHaveValue(new RegExp(fragment))
    await p.locator('[data-do="close"]').click()
  }
  await p.reload()
  await expect(p.getByLabel('Class',{exact:true}).locator('option:checked')).toHaveText('Class 9')
  await expect(p.locator('.materialGrid article')).toHaveCount(15)
  expect(errors).toEqual([])
  console.log('Class 9 previews, subject switching and reload without generation passed')
}finally{await browser.close()}
