import grade6 from './catalog/ready6-index.json' with {type:'json'}
import grade7 from './catalog/ready7-index.json' with {type:'json'}
import grade8 from './catalog/ready8-index.json' with {type:'json'}
import grade9 from './catalog/ready9-index.json' with {type:'json'}
import {loadClass10} from './class10-library.js'

export async function loadCurriculumLibrary(course) {
  const grade = String(course.grade)
  if (course.board !== 'CBSE' || !['6','7','8','9'].includes(grade)) return loadClass10(course)
  const entry = ({6:grade6,7:grade7,8:grade8,9:grade9}[grade])[course.subject]
  if (!entry) return { get: () => undefined }
  const {default:packs} = grade === '6'
    ? await import(`./catalog/ready6/${entry.id}.json`, {with:{type:'json'}})
    : grade === '7'
    ? await import(`./catalog/ready7/${entry.id}.json`, {with:{type:'json'}})
    : grade === '8'
    ? await import(`./catalog/ready8/${entry.id}.json`, {with:{type:'json'}})
    : await import(`./catalog/ready9/${entry.id}.json`, {with:{type:'json'}})
  return {
    get(ch,item) {
      const pack = packs[ch.name]?.[item?.title ?? '@chapter']
      return Array.isArray(pack) ? pack : undefined
    },
    label(ch,item) {
      const linked = grade !== '9' || entry.textbook[ch.name]?.includes(item?.title ?? '@chapter')
      return linked ? 'NCERT-based · v1' : 'Syllabus practice · v1'
    }
  }
}
