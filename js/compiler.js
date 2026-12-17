// A cursor counts text units, never concepts. Rebatch the unread suffix freely.
export function passages(text) {
  const units = []
  for (const line of text.split(/\r?\n/)) {
    for (let part of line.trim().split(/(?<=[.!?])\s+(?=\p{Lu})/u)) {
      while (part.length > 1400) {
        const space = part.lastIndexOf(' ', 1400)
        const end = space > 700 ? space : 1400
        units.push(part.slice(0, end))
        part = part.slice(end).trimStart()
      }
      if (part) units.push(part)
    }
  }
  // Attach a single heading to its body without recursively absorbing a list.
  const result = []
  for (let i = 0; i < units.length; i++) {
    const part = units[i],
      next = units[i + 1]
    if (part.length < 60 && !/[.!?]$/.test(part) && next?.length >= 50 && part.length + next.length < 1400) {
      result.push(part + '\n' + next)
      i++
    } else result.push(part)
  }
  return result
}

export function prepare(book) {
  if (book.bundled) return
  if (!book.analysis) {
    book.analysis = { cursor: 0, units: passages(book.text), failed: [], paused: false }
    delete book.chunks
    delete book.chunkVersion
    delete book.cursor
  }
  return book.analysis
}
export function progress(book) {
  const a = book.analysis
  const total = a?.units.length || 0,
    done = (a?.cursor || 0) - (a?.remaining?.length || 0)
  return {
    done,
    total,
    percent: book.bundled ? 100 : total ? Math.floor((done * 100) / total) : 0,
    failed: a?.failed.length || 0,
  }
}
const fields = {
  name: 'string',
  rule: 'string',
  quote: 'string',
  trap: 'string',
  conditions: 'string',
  related: 'string',
  prerequisite: 'string',
}
const key = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(/[.!?]+$/, '')
function merge(book, items, source, position) {
  const names = new Map(),
    rules = new Map()
  for (const c of book.concepts) {
    names.set(key(c.name), c.id)
    rules.set(key(c.rule), c.id)
  }
  const newly = [],
    quotes = [],
    linkCandidates = []
  let invalid = 0
  for (const item of items) {
    const quote = item.quote.trim()
    if (
      (quote.length < 8 && !source.split('\n').includes(quote)) ||
      !source.includes(quote) ||
      [item.name, item.rule].some((x) => /^(?:-|string|unknown|null|none)$/i.test(x.trim()))
    ) {
      invalid++
      continue
    }
    quotes.push(quote)
    const copy = (value) =>
      [item.rule, quote].some((t) => key(t) === key(value)) ||
      /^(?:-|string|unknown|null|none)$/i.test(value.trim())
    const trap = copy(item.trap) ? '' : item.trap
    const conditions = copy(item.conditions) ? '' : item.conditions
    const sameName = names.get(key(item.name))
    const match =
      rules.get(key(item.rule)) ??
      (sameName !== undefined && key(book.concepts[sameName].quote) === key(quote) ? sameName : undefined)
    if (match !== undefined) {
      names.set(key(item.name), match)
      const old = book.concepts[match]
      if (!old.trap || key(old.trap) === key(old.rule)) old.trap = trap
      if (!old.trap) invalid++
      linkCandidates.push([old, item])
      continue
    }
    if (!trap) invalid++
    const c = {
      ...item,
      trap,
      conditions,
      quote,
      id: book.concepts.length,
      position,
      source,
      links: [],
      prerequisites: [],
    }
    book.concepts.push(c)
    newly.push(c)
    linkCandidates.push([c, item])
    names.set(key(c.name), c.id)
    rules.set(key(c.rule), c.id)
  }
  // Resolve forward references in a batch after assigning all stable IDs.
  for (const [c, item] of linkCandidates) {
    for (const field of ['related', 'prerequisite']) {
      const id = names.get(key(item[field]))
      if (id === undefined || id === c.id) continue
      if (field === 'prerequisite' && !c.prerequisites?.includes(id)) (c.prerequisites ??= []).push(id)
      if (!c.links.includes(id)) c.links.push(id)
      const other = book.concepts[id]
      if (!other.links.includes(c.id)) other.links.push(c.id)
    }
  }
  return { added: newly.length, invalid, quotes }
}

export async function analyzeNext(book, ask, size = 3, current = () => true) {
  const a = prepare(book)
  if (!a || a.paused) return
  const limit = Number.isInteger(size) ? Math.max(1, Math.min(5, size)) : 3
  // Walk four distant sections round-robin. Keep each request contiguous
  // and leave processed indices (including outstanding repairs) untouched.
  if (!a.order && a.units.length - a.cursor >= 24) {
    const first = a.cursor
    const blocks = []
    for (let i = first; i < a.units.length; i += limit) blocks.push(i)
    const stride = Math.ceil(blocks.length / 4)
    a.order = Array.from({ length: first }, (_, i) => i)
    for (let i = 0; i < stride; i++) {
      for (let j = i; j < blocks.length; j += stride) {
        for (let k = blocks[j]; k < Math.min(blocks[j] + limit, a.units.length); k++) a.order.push(k)
      }
    }
  }
  const index = (i) => a.order?.[i] ?? i
  const retry = a.retry?.[0]
  const backfill = !retry && a.remaining?.length > 0
  const start = retry?.start ?? (backfill ? a.remaining[0] : a.cursor)
  if (start >= a.units.length) return
  let end = start + 1
  while (
    !backfill &&
    end < Math.min(a.units.length, start + limit, retry?.end ?? Infinity) &&
    index(end) === index(start) + end - start &&
    a.units.slice(index(start), index(end) + 1).join('\n').length <= 1400
  )
    end++
  const source = a.units.slice(index(start), index(start) + end - start).join('\n')
  const previous = book.concepts.slice(-24).map((c) => c.name)
  const { concepts } = await ask(
    'Extract up to ' +
      limit +
      ' distinct atomic ideas across this passage. Cover separate points, including multiple ideas per sentence. For each idea, identify what someone can predict, decide or question from the evidence. Express that as one plain-language rule. Preserve attribution and limits. If only a definition is supported, keep it literal. Never invent applications. Give a specific name, a short verbatim quote, a false belief contradicted by the rule (trap), and conditions or exceptions. Never repeat the rule in trap. For related and prerequisite use exact names from this batch or previous. Use "-" for absent conditions or links. Return an empty list only for material without claims.',
    { source, previous },
    { concepts: { items: fields, max: limit } },
    0.1,
  )
  if (!current()) return
  const { added, invalid, quotes } = merge(book, concepts, source, index(start))
  if (retry) {
    if (end < retry.end) retry.start = end
    else a.retry.shift()
  } else if (backfill) a.remaining.shift()
  else {
    a.cursor = end
    // A short list from the model must not silently skip other lines.
    // Recheck each uncovered unit once, without recursively splitting.
    if (end - start > 1 && quotes.length) {
      a.remaining = []
      for (let i = start; i < end; i++) {
        const unit = a.units[index(i)]
        if (!quotes.some((q) => unit.includes(q) || q.includes(unit))) a.remaining.push(i)
      }
    }
  }
  if (invalid || !concepts.length) a.failed.push({ start, end })
  a.last = { start, end, added, invalid }
  return a.last
}
