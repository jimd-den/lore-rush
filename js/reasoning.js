// Retrieve only within this book. A link suggests context, never proof.
export function evidenceFor(book, target, expand = false) {
  const primary = target.source || target.quote
  const seen = new Set([target.id])
  const support = []
  const terms = (text) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || [])
  const keys = terms(target.name)
  const candidates = [...(target.links || []), ...(target.prerequisites || [])]
  for (const c of book.concepts) {
    if (c.links?.includes(target.id) || [...terms(c.name + ' ' + c.rule)].some((t) => keys.has(t)))
      candidates.push(c.id)
  }
  for (const id of candidates) {
    const c = book.concepts[id]
    if (
      !c?.quote ||
      seen.has(id) ||
      primary.includes(c.quote) ||
      (c.source && !c.source.includes(c.quote)) ||
      support.some((s) => s.quote === c.quote)
    )
      continue
    seen.add(id)
    support.push({ name: c.name, quote: c.quote })
    if (support.length >= (expand ? 4 : 2)) break
  }
  return { primary, support, passage: [primary, ...support.map((s) => s.quote)].join('\n') }
}

// Scene IDs let the reviewer point to exact original text without copying it.
export function observations(scene) {
  const parts =
    typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(scene)].map((s) => s.segment)
      : scene.split(/(?<=[.!?])\s+/)
  return Object.fromEntries(parts.map((text, i) => ['S' + (i + 1), text.trim()]))
}

export function contractIssue(review) {
  if (
    [review.inference, review.change].some((v) => !v || v.trim().length < 8) ||
    review.inference === review.change
  )
    return 'Give the supported inference and a distinct observation that would change it.'
}

export function repairFor(message) {
  if (/^The claim gives away/.test(message)) return 'claim'
  if (/^The hint reveals/.test(message)) return 'hint'
  if (/^MISSING/.test(message)) return 'scene'
  if (/^UNSUPPORTED/.test(message)) return 'evidence'
  if (/^UNCLEAR/.test(message)) {
    if (/unsupported|mechanism|outside knowledge|does not establish|not supported/i.test(message))
      return 'evidence'
    return 'scene'
  }
  if (/^REPEAT|already in the library|recent decision|Repeated draft|^TRIVIA/.test(message))
    return 'application'
  return 'draft'
}
