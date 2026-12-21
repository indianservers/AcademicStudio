import {sheet,passageQuestions} from './school-practice.js'
import {exportMaterial} from './material-export.js'
import './worksheet-generator.css'

export function openWorksheet(sets,h){
 const dlg=document.createElement('dialog')
 dlg.className='wsMaker'
 dlg.setAttribute('aria-label','Worksheet generator')
 document.body.append(dlg)
 dlg.onclose=()=>dlg.remove()
 dlg.innerHTML=`<header><strong>Worksheet generator</strong><button data-close>Close</button></header>
 <div class="wsControls">
 <label>Lesson<select name="lesson">${sets.map((x,i)=>'<option value="'+i+'">'+h(x.title)+'</option>').join('')}</select></label>
 <label>Questions<input name="count" type="number" min="1" required></label>
 <label>Marks each<input name="marks" type="number" min="1" max="10" value="2" required></label>
 <label>Answer lines<select name="lines"><option>2</option><option>4</option><option>6</option><option>0</option></select></label>
 <button data-build>Generate worksheet</button></div>
 <details><summary>Use a passage from your textbook or notes</summary>
 <label>Lesson text · stays on this device<textarea aria-label="Lesson text" maxlength="12000" dir="auto" style="height:100px"></textarea></label>
 <button data-passage>Make fill-in-the-blanks</button> <button data-reset>Use lesson questions</button></details>
 <small></small>
 <div class="wsPages"><label>Student copy<textarea aria-label="Student copy" dir="auto"></textarea></label>
 <label>Teacher key<textarea aria-label="Teacher key" dir="auto"></textarea></label></div>
 <footer><select aria-label="Export version"><option>Student copy</option><option>Teacher key</option><option>Both</option></select>
 <button data-format="pdf">PDF</button><button data-format="docx">Word</button><button data-format="print">Print</button></footer>
 <div role="status"></div>`
 const $=s=>dlg.querySelector(s), lesson=$('[name=lesson]'),count=$('[name=count]'),student=$('[aria-label="Student copy"]'),key=$('[aria-label="Teacher key"]'),msg=$('[role=status]')
 let current,offset=0,dirty=false,passage=null
 const confirmReset=()=>!dirty||confirm('Replace your edits with a new worksheet?')
 function build(change){
   const set=passage||sets[+lesson.value]
   if(change){
     count.max=Math.min(30,set.rows.length)
     count.value=Math.min(5,set.rows.length)
     offset=0
   }
   for(const input of dlg.querySelectorAll('input'))if(!input.reportValidity())return
   if(!confirmReset()){lesson.value=sets.findIndex(x=>x.title===current.title);passage=sets.includes(current)?null:current;count.max=Math.min(30,current.rows.length);return}
   current=set
   const rows=Array.from({length:+count.value},(_,i)=>set.rows[(offset+i)%set.rows.length])
   offset=(offset+1)%set.rows.length
   const result=sheet(rows,+$('[name=marks]').value,+$('[name=lines]').value)
   student.value=(passage?'Word bank · '+rows.map(r=>r.a).sort().join(' / ')+'\n\n':'')+result.student
   key.value=result.key
   $('small').textContent=set.subtitle+' · '+set.rows.length+' prompts available'+(set.related?' · Related CBSE practice for AP review':'')+(rows.some(x=>x.rubric)?' · Includes open-book tasks with marking criteria':'')
   msg.textContent='Review both copies before sharing. Generate again to rotate questions.'
   dirty=false
 }
 dlg.oninput=e=>{
   if(e.target===student||e.target===key){dirty=true;msg.textContent='Edited copy. Check numbering and marks in both copies.'}
   else if(e.target.closest('.wsControls'))msg.textContent='Generate to apply settings. Exports use the current preview.'
 }
 lesson.onchange=()=>{passage=null;build(true)}
 $('[data-reset]').onclick=()=>{passage=null;build(true)}
 $('[data-passage]').onclick=()=>{
   const rows=passageQuestions($('[aria-label="Lesson text"]').value)
   if(!rows.length){msg.textContent='Enter full sentences with at least four words each.';return}
   passage={...sets[+lesson.value],related:false,rows}
   build(true)
 }
 $('[data-build]').onclick=()=>build(false)
 $('[data-close]').onclick=()=>{if(!dirty||confirm('Close and discard worksheet edits?'))dlg.close()}
 dlg.oncancel=e=>{if(dirty&&!confirm('Discard worksheet edits?'))e.preventDefault()}
 for(const b of dlg.querySelectorAll('[data-format]'))b.onclick=async()=>{
   const mode=$('footer select').selectedIndex
   if((mode!==1&&!student.value.trim())||(mode!==0&&!key.value.trim())){msg.textContent='The selected copy is empty.';return}
   const body=[mode!==1?student.value:'',mode!==0?'Teacher guide\n'+key.value:''].filter(Boolean).join('\n\n')
   b.disabled=true
   try{
     await exportMaterial(b.dataset.format,['Worksheet','Teacher key','Worksheet and key'][mode]+' · '+current.title,body,current.subtitle)
     msg.textContent='Prepared '+$('footer select').value
   }catch(e){msg.textContent=e.message}finally{b.disabled=false}
 }
 dlg.showModal()
 build(true)
}
