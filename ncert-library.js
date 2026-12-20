import library from './catalog/ncert10.json' with {type:'json'}

export function ncertPack(course, chapter, item) {
  if (course.board !== 'CBSE' || String(course.grade) !== '10') return
  const pack = library.packs[course.subject]?.[chapter.name]?.[item?.title ?? '@chapter']
  return Array.isArray(pack) ? pack : undefined
}
