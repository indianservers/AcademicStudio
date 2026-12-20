import index from './catalog/ready10-index.json' with {type:'json'}
import { ncertPack } from './ncert-library.js'

export function class10Entry(course) {
  if (course.board === 'CBSE' && String(course.grade) === '10')
    return index[course.subject]
}

export async function loadClass10(course) {
  const entry = class10Entry(course)
  if (!entry) return { get: (ch, item) => ncertPack(course, ch, item), label: () => 'NCERT-based · v1' }
  const {default:packs} = await import(`./catalog/ready10/${entry.id}.json`, {with:{type:'json'}})
  return {
    get(ch,item) {
      const pack = packs[ch.name]?.[item?.title ?? '@chapter']
      return Array.isArray(pack) ? pack : undefined
    },
    label(ch) {
      return entry.textbook.includes(ch.name) ? 'NCERT-based · v1' : 'Syllabus practice · v1'
    }
  }
}
