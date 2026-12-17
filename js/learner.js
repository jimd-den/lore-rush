export const day = 86400000
export function mastery(s) {
  if (!s) return 0
  return Math.min(3, s.contexts.length) * 0.15 + (s.recalled ? 0.25 : 0) + (s.retained ? 0.3 : 0)
}
export function review(s, ok, now) {
  if (!ok) return now + 5 * 60000
  return now + day * [1, 3, 7, 14, 30][Math.min(4, s.intervals)]
}
// Old libraries already have one event per answered question, including assisted answers.
export function counts(book) {
  const attempts = new Map()
  for (const { id } of book.events) attempts.set(id, (attempts.get(id) || 0) + 1)
  return { attempts, explored: attempts.size, revisits: book.events.length - attempts.size }
}

export function record(book, q, given, hint, now = Date.now(), target = 80) {
  const s = (book.states[q.id] ??= { contexts: [], seen: [], errors: 0, misses: 0, intervals: 0, start: now })
  const correct = given === q.a,
    ok = correct && !hint
  const novel = !s.seen.includes(q.context)
  const delayed = s.lastSuccess != null && now - s.lastSuccess >= day && now >= s.due
  const recurrence = !correct && s.errors > 0
  if (novel) s.seen.push(q.context)
  if (ok) {
    if (!s.contexts.includes(q.context)) s.contexts.push(q.context)
    if (delayed) {
      s.retained = true
      s.intervals++
    }
    s.lastSuccess = now
    s.misses = 0
  } else {
    if (!correct) {
      s.errors++
      s.misses++
      s.recalled = false
    }
    s.lastSuccess = null
    s.intervals = 0
    s.retained = false
  }
  // A maintenance attempt should not reset a long interval, but allow a day without practice.
  const due = review(s, ok, now)
  s.due = ok && s.due > now && !s.repair ? Math.max(s.due, now + day) : due
  s.repair = !ok
  s.lastCase = q.q
  s.lastContext = q.context
  s.last = book.events.length
  const prompt = ok && !s.recalled && book.events.length >= (book.nextPrompt ?? 2)
  if (prompt) book.nextPrompt = book.events.length + (book.promptGap === 3 ? 4 : 3)
  if (prompt) book.promptGap = book.nextPrompt - book.events.length
  book.events.push({ id: q.id, now, correct, hint, novel, delayed, recurrence, prompt })
  const first = book.events.filter((e) => e.novel).slice(-12)
  const rate = first.filter((e) => e.correct && !e.hint).length / (first.length || 1)
  book.level = Math.max(0, Math.min(1, book.level + 0.16 * (rate - target / 100) + (ok ? 0.025 : -0.09)))
  mark(s, now)
}
export function mark(s, now = Date.now()) {
  if (mastery(s) >= 0.99) s.learned ??= now
}
export function priority(book, id, now = Date.now()) {
  const s = book.states[id]
  if (!s) return 4
  const gap = book.events.length - s.last
  return (gap === 1 ? -8 : 0) + (s.due <= now ? 7 : s.repair ? 5 : 1) + Math.min(3, gap * 0.25) - mastery(s)
}
// Prefer distant, unrelated sections among equally urgent choices.
// Include the current card and queued drafts so prefetch cannot form a block.
export function interleave(book, queued = [], now = Date.now()) {
  const recent = [
    ...new Set([
      ...queued,
      book.current?.id,
      book.skipped?.current?.id,
      ...(book.events || [])
        .slice(-4)
        .reverse()
        .map((e) => e.id),
    ]),
  ]
    .map((id) => book.concepts[id])
    .filter(Boolean)
    .slice(0, 4)
  const span = book.analysis?.units.length || book.concepts.length
  return (id) => {
    const c = book.concepts[id]
    if (!c || !recent.length) return 0
    const state = book.states[id]
    if (state?.repair || state?.due <= now) return 0
    let distance = 1
    for (const [i, last] of recent.entries()) {
      if (last.id === id) return i === 0 ? -6 : -1
      const gap = Math.abs((c.position ?? c.id) - (last.position ?? last.id))
      const related = c.links?.includes(last.id) || (c.source && c.source === last.source)
      const separation = related ? 0 : Math.min(1, gap / Math.max(1, span))
      distance = Math.min(distance, separation + i * 0.04)
    }
    return distance * 1.5
  }
}
export function choose(book, pool, now = Date.now()) {
  const spread = interleave(book, [], now)
  // Novelty is an eligibility rule. Priority and difficulty only rank eligible cases.
  const fresh = new Set(pool.filter((q) => !book.states[q.id]?.seen.includes(q.context)).map((q) => q.id))
  pool = pool.filter((q) => {
    const s = book.states[q.id]
    if (!s) return !q.transfer
    if (q.q === s.lastCase || q.context === (s.lastContext ?? s.seen.at(-1))) return false
    return !fresh.has(q.id) || !s.seen.includes(q.context)
  })
  const score = (q) => {
    const state = book.states[q.id]
    const recent = book.recent.indexOf(q.q)
    const target = state?.misses ? 0 : book.level
    const repair = state?.repair && q.repairFor === state.last
    const penalty = recent < 0 ? 0 : recent === 0 ? 100 : Math.max(0, 6 - recent * 0.32)
    return (
      priority(book, q.id, now) +
      spread(q.id) +
      (repair ? 2 : 0) +
      (q.seminar && recent < 0 ? 2 : 0) +
      (q.transfer && state?.seen.length === 1 ? 1.1 : 0) -
      Math.abs(target - q.level) * 2 -
      (state?.seen.includes(q.context) ? (state.due <= now ? 1 : 5) : 0) -
      penalty
    )
  }
  return pool.slice().sort((a, b) => score(b) - score(a))[0]
}

// Only the most recent answer can be reversed. Feedback has disclosed the answer.
export function checkpoint(book, visit) {
  const id = book.current.id
  const { level, nextPrompt, promptGap } = book
  book.undo = {
    id,
    visit: visit.start,
    index: book.events.length,
    state: structuredClone(book.states[id]),
    level,
    nextPrompt,
    promptGap,
  }
}

export function undoAnswer(book, visits) {
  const u = book.undo
  if (!u || book.response == null || book.current?.id !== u.id || u.index !== book.events.length - 1)
    return false
  const visit = visits.find((v) => v.start === u.visit)
  if (visit) visit.count = Math.max(0, visit.count - 1)
  if (u.state) book.states[u.id] = u.state
  else delete book.states[u.id]
  for (const k of ['level', 'nextPrompt', 'promptGap']) book[k] = u[k]
  book.events.pop()
  Object.assign(book, { hint: true, response: null, reflected: false, peeked: true, draft: '' })
  delete book.undo
  return true
}
