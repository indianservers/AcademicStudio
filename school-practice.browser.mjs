import {chromium,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import Zip from 'jszip'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6000)
 await p.goto(process.env.STUDIO_URL||'http://localhost:4467')
 for(const board of ['CBSE','AP State Board']){
  for(const [field,label] of Object.entries({Board:board,Class:'Class 6',Subject:'Mathematics'}))
   await p.locator('main').getByLabel(field,{exact:true}).selectOption({label})
  await p.locator('[data-school-sheet]').click()
  const d=p.locator('.wsMaker')
  await d.locator('[name=count]').fill('2')
  await d.locator('[name=marks]').fill('3')
  await d.locator('[data-build]').click()
  await expect(d.getByLabel('Student copy',{exact:true})).toHaveValue(/6 marks/)
  await d.locator('summary').click()
  await d.getByLabel('Lesson text',{exact:true}).fill('Triangles have three sides. Squares have four sides.')
  await d.locator('[data-passage]').click()
  await expect(d.getByLabel('Student copy',{exact:true})).toHaveValue(/Word bank/)
  await d.locator('textarea').last().fill('SECRET_KEY_FOR_TEST')
  for(const format of ['docx','pdf']){
   const file=p.waitForEvent('download')
   await d.locator('[data-format='+format+']').click()
   const buf=await readFile(await (await file).path())
   if(format==='docx'){
    const xml=await (await Zip.loadAsync(buf)).file('word/document.xml').async('string')
    expect(xml).not.toContain('SECRET_KEY_FOR_TEST')
    expect(xml).toContain('6 marks')
   }else expect(buf.subarray(0,4).toString()).toBe('%PDF')
  }
  p.once('dialog',a=>a.accept())
  await d.locator('[data-close]').click()
  await p.locator('[data-school-plan]').click()
  await expect(p.locator('.lpViewer')).toBeVisible()
  await p.getByRole('button',{name:'Back to resources',exact:true}).click()
  await expect(p.locator('.lpViewer')).toHaveCount(0)
 }
 await p.locator('[data-pack-open]').click()
 await p.locator('.wsActions button').getByText('Worksheet generator').or(p.getByRole('button',{name:'Worksheet generator'})).first().click()
 await expect(p.locator('.wsMaker')).toBeVisible()
 expect(errors).toEqual([])
 console.log('Both boards, lesson previews, worksheet marks, student Word key isolation, PDF and teaching packs passed')
}finally{await browser.close()}
