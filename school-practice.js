import {loadCurriculumLibrary} from './curriculum-library.js'
import {schoolExamples} from './school-examples.js'
import {relatedName} from './ap-related.js'
import {chapterCase} from './school-cases.js'

export const supportsPractice=c=>['CBSE','AP State Board'].includes(c.board)&&/^([1-9]|10)$/.test(c.grade)

function cards(pack){
  return [...(pack?.[10]||'').split(/\n\n(?:NCERT reading|CBSE syllabus)/)[0].matchAll(/^Front · (.+)\r?\nBack · (.+)$/gm)]
    .map(([,q,a])=>({q,a}))
}

function maths(text,grade){
  const rows=[]
  const add=(q,a)=>rows.push({q,a})
  for(let i=2;i<=13;i++){
    if(+grade===1&&i>4)break
    const n=i+3
    if(/fraction|भिन्न/i.test(text))add('Write '+i+'/'+n+' with denominator '+(2*n)+'. Explain your step.', 'Multiply both parts by 2 to obtain '+(2*i)+'/'+(2*n)+'. The value stays the same.')
    else if(/pattern|sequence/i.test(text))add('Continue '+i+', '+(2*i)+', '+(3*i)+', … by equal jumps. Give two terms.', 'Add '+i+' each time to get '+4*i+' and '+5*i+'.')
    else if(/perimeter|area of rectangle/i.test(text))add('Find the boundary length of a '+n+' m by '+i+' m rectangular field.', 'Two pairs of sides give 2 × ('+n+' + '+i+') = '+(2*(n+i))+' m.')
    else if(/linear equation.*one variable|simple equations|finding the unknown/i.test(text))add('Solve 2x + '+i+' = '+(2*n+i)+'. Check by substitution.', 'Subtract '+i+' and divide by 2. x = '+n+'. Check 2 × '+n+' + '+i+' = '+(2*n+i)+'.')
    else if(/integer|other side of zero/i.test(text))add('Start at −'+n+' and move '+i+' places left. Where do you land?', 'Subtract '+i+' from −'+n+' to reach −'+(n+i)+'.')
    else if(/multiplication|times table|equal groups|how many times/i.test(text))add('Draw '+i+' groups of 3 dots. How many dots?',i+' × 3 = '+3*i+' dots.')
    else if(/addition|adding|let us add|arithmetic|operations|journey calculations/i.test(text))add('There are '+i+' red beads and '+n+' blue beads. How many altogether?',i+' + '+n+' = '+(i+n)+' beads.')
    else if(/subtraction|subtracting/i.test(text))add('Take 2 away from '+n+'. Show the change on a number line.', 'Move left two steps from '+n+' to '+(n-2)+'.')
    else if(/position|spatial reasoning/i.test(text))add('Place a star between a circle on the left and '+i+' squares on the right. What is left of the star?', 'The circle. The order is circle, star, then '+i+' squares.')
    else if(/solid|shapes|geometry/i.test(text))add('Draw '+i+' separate triangles. Count all their corners.', 'Each triangle has three corners, giving '+3*i+' corners.')
    else if(/division|share|grouping/i.test(text))add('Share '+3*i+' fruits equally among three children. How many each?',3*i+' ÷ 3 = '+i+' each.')
    else if(/money|sales/i.test(text))add('A pencil costs ₹'+i+'. Pay ₹'+n+'. Find the change.', '₹'+n+' − ₹'+i+' = ₹3.')
    else if(/length|measure|mass|capacity/i.test(text))add('A ribbon is '+n+' cm long. Cut off '+i+' cm. What remains?',n+' cm − '+i+' cm = 3 cm.')
    else if(/time|calendar/i.test(text))add('An event starts at '+(i%8+1)+' o’clock and lasts two hours. When does it end?', 'Count forward two hours to '+(i%8+3)+' o’clock.')
    else if(/data|graph|chart/i.test(text))add('Draw a picture chart for '+i+' apples and '+n+' pears. Which row is longer?', 'The pears row has '+n+' pictures, three more than the apples.')
    else if(/factor/i.test(text))add('Give two different factors of '+(2*i)+'.','1 and 2 both divide '+2*i+' without a remainder.')
    else if(/numbers|count|number sense/i.test(text)&&i<=9)add('Draw '+i+' dots. Cross out one. Count the rest.',i+' − 1 = '+(i-1)+' dots.')
  }
  return rows
}

function reading(c,title){
  const young=Number(c.grade)<=3
  const pairs=young?[
    ['Find a picture or word for '+title+'. Show it to a partner.','Accept a matching word, picture or gesture from the page.'],
    ['Draw one thing you remember about '+title+'. Tell its name.','Check that the drawing and spoken name match the example.'],
    ['Tell a friend one thing you notice about '+title+'.','Accept one accurate observation connected to the page.']
  ]:[
    ['Find a passage or diagram about '+title+'. Give its page and describe one important detail.','Check the page and award credit for an accurate observation in the learner’s own words.'],
    ['Choose two details about '+title+'. Explain how they are connected.','Check both details against the text and require an explicit link between them.'],
    ['Create a labelled sketch or short outline explaining '+title+'.','Look for two accurate labels and a relationship supported by the chapter.'],
    ['Write a question about '+title+' that the chapter can answer. Give your answer with evidence.','Require a specific question, an answer and supporting evidence from the same section.'],
    ['Describe one possible misunderstanding about '+title+'. Correct it using the chapter.','Require a plausible error and a correction tied to a passage or figure.']
  ]
  return pairs.map(([q,a])=>({q,a,rubric:true}))
}

export async function practiceFor(c,ch,target,catalogue){
  const title=target?.title||ch.name
  const details=target?[target]:ch.topicDetails||[]
  const broad=!target||title===ch.name
  let examples=cards(catalogue.get(ch,target))
  let related=false
  if(!examples.length&&c.board==='AP State Board'&&Number(c.grade)>=6){
    const subject=({'Social Studies':'Social Science',History:'Social Science',Geography:'Social Science',Economics:'Social Science','Political Science':'Social Science',Biology:'Science','Physical Science':'Science'})[c.subject]||c.subject
    const other=await loadCurriculumLibrary({...c,subject,board:'CBSE'})
    examples=cards(other.get({name:relatedName(c.grade,ch.name)},broad?null:target))
    related=examples.length>0
  }
  const topics=[...new Set(details.map(t=>t.title).filter(Boolean))]
  const sums=/math/i.test(c.subject)&&(!examples.length||+c.grade<=5)?maths(broad&&topics.length===1?topics[0]:title,c.grade):[]
  const prompts=(topics.length?topics:[title]).flatMap(t=>reading(c,t))
  const original=broad?chapterCase(ch.name):[]
  const extra=examples.length||sums.length?[]:original.length?original:schoolExamples(c,broad?ch.name:title)
  const rows=[...new Map([...examples,...sums,...extra,...prompts].map(r=>[r.q,r])).values()]
  return {title,rows,related,source:ch.sourceUrl||'',subtitle:[c.board,'Class '+c.grade,c.subject,ch.name].join(' · ')}
}

export function applyExamples(data,ctx){
  const rows=ctx.practice?.rows
  if(!rows||ctx.source||ctx.prime||ctx.title!==ctx.practice.title)return
  const [model,check,third]=rows
  if(!check)return
  const prompt=third||check
  const modelText=(ctx.practice.related?'Related CBSE example · Check against the AP text. ':'')+(model.rubric?'Open the chapter and demonstrate how to locate evidence. ':'')+model.q
  data.stages[1]=[modelText,model.a]
  data.stages[2]=[check.q,'Compare answers in pairs. Ask each partner to justify one step.']
  data.stages[3]=['Change one detail in the example. Predict how the answer changes and check it together.']
  data.stages[4]=[prompt.q]
  data.activities[1]=['Teacher model',modelText,model.a]
  data.practice[0]=[model.rubric?'Reading demonstration':'Worked example',modelText,model.a]
  data.practice[2]=['Independent practice',check.q]
  data.assess[0]=['Exit ticket',prompt.q]
  data.assess[1]=['Success criteria',prompt.rubric?prompt.a:'Give an accurate answer and explain it with a calculation or supporting detail.']
  data.key='Practice · '+check.a+'\nExit · '+prompt.a
}

export function sheet(rows,marks,lines){
  if(!rows.length||rows.length>30||!Number.isInteger(marks)||marks<1||marks>10||![0,2,4,6].includes(lines))throw Error('Check question count, marks and writing space.')
  const total=marks*rows.length
  return {student:['Name ____________________    Date __________',rows.length+' questions · '+marks+' marks each · '+total+' marks',...rows.map(({q},i)=>(i+1)+'. '+q+'\n________________________________________'.repeat(lines))].join('\n\n'),
    key:rows.map(({a,rubric},i)=>(i+1)+'. '+(rubric?'Marking criteria · ':'')+a).join('\n\n')}
}

export function passageQuestions(text){
  const questions=new Map()
  for(const {segment} of new Intl.Segmenter(undefined,{granularity:'sentence'}).segment(text.slice(0,12000))){
    const sentence=segment.trim()
    if(sentence.length>450)continue
    const words=[...sentence.matchAll(/[\p{L}\p{M}]+/gu)]
    if(words.length<4)continue
    const word=words.filter(([w])=>w.length>=3&&!questions.has(w.toLowerCase())&&words.filter(([x])=>x.toLowerCase()===w.toLowerCase()).length===1)
      .sort((a,b)=>b[0].length-a[0].length)[0]
    if(!word)continue
    const q=sentence.slice(0,word.index)+'________'+sentence.slice(word.index+word[0].length)
    questions.set(word[0].toLowerCase(),{q:'Complete from the passage. '+q,a:word[0]})
    if(questions.size===30)break
  }
  return [...questions.values()]
}
