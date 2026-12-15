import test from 'node:test'
import assert from 'node:assert/strict'
import { day, record, choose, mastery, mark } from './js/learner.js'
import { book, initial } from './js/storage.js'
import { lunar } from './js/starter.js'
import { verify, compile, compose, fill, provider, specify, passages, similar } from './js/engine.js'

test('legacy text, including markup, is preserved without changing the old library', () => {
  const text = '<cat>\nbar'
  const data = initial({ getItem: (key) => (key.endsWith('library') ? JSON.stringify([text]) : null) })
  assert.equal(data.worlds[0].text, text)
  assert.equal(data.books[1].title, 'Photosynthesis')
  assert.equal(compose(data.worlds), '')
  data.worlds[1].active = data.worlds[0].active = true
  assert.match(compose(data.worlds), /Mira/)
  assert.ok(compose(data.worlds).includes(text))
})
test('no binary streak alone establishes mastery; delayed evidence and retrieval are independent', () => {
  const b = book(),
    [q, r, t] = lunar.pool
  for (const [i, p] of [q, r, t].entries()) record(b, p, p.a, false, i)
  const s = b.states[0]
  assert.ok(mastery(s) < 0.5)
  record(b, r, r.a, false, day)
  assert.ok(!s.retained)
  record(b, t, t.a, false, day * 2)
  assert.equal(s.due, day * 5)
  assert.ok(mastery(s) < 1)
  s.recalled = true
  mark(s, day * 2)
  assert.equal(s.learned, day * 2)
  record(b, q, !q.a, false, day * 5)
  assert.equal(s.retained, false)
  assert.equal(s.recalled, false)
  assert.ok(specify(b, lunar.concepts[0]).level < b.level)
})
test('hints do not add evidence and repeat errors are logged', () => {
  const b = book(),
    q = lunar.pool[0]
  record(b, q, q.a, true)
  assert.equal(mastery(b.states[0]), 0)
  for (let i = 0; i < 2; i++) record(b, q, !q.a, false)
  assert.ok(b.events.at(-1).recurrence)
  assert.equal(b.states[0].misses, 2)
})
test('interleave a miss then return from a different angle', () => {
  const b = book(),
    q = choose(b, lunar.pool, 0)
  assert.equal(q, lunar.pool[0])
  record(b, q, !q.a, false, 0)
  b.recent = [q.q]
  const next = choose(b, lunar.pool, 1)
  assert.notEqual(next.id, q.id)
  record(b, next, next.a, false, 1)
  const repair = choose(b, lunar.pool, 2)
  assert.equal(repair.id, q.id)
  assert.notEqual(repair.q, q.q)
})
test('all starter fixtures have evidence and a boolean verdict', () => {
  assert.equal(lunar.pool.length, 20)
  for (const q of lunar.pool) {
    assert.ok(lunar.text.includes(q.quote))
    assert.equal(typeof q.a, 'boolean')
    assert.ok(q.why && q.hint)
  }
})
test('long input splits without losing words', () => {
  const text = 'abcdefghij '.repeat(500).trim()
  assert.equal(passages(text).join(' '), text)
})
test('reject ungrounded principles, duplicates, ambiguous or unsupported verdicts', async () => {
  const { quote, q } = lunar.pool[0]
  await assert.rejects(compile(quote, [], async () => ({ quote: 'made up quote' })))
  assert.ok(similar(q, q.replace('hammer', 'pebble')))
  await assert.rejects(
    verify(quote, quote, [], async () => ({ clear: true })),
    /Copied/,
  )
  for (const v of [{ clear: false }, { duplicate: true }]) {
    await assert.rejects(verify(quote, q, [], async () => ({ clear: true, duplicate: false, ...v })))
  }
})
test('provider uses strict schemas, rejects wrong types and recovers fenced JSON', async () => {
  const metrics = { calls: 0, ms: 0, priced: 0, cost: 0 }
  const ask = provider({ schema: true }, '', metrics, async (_, opts) => {
    const { response_format, messages } = JSON.parse(opts.body)
    assert.equal(response_format.json_schema.strict, true)
    return {
      ok: true,
      json: () => ({
        usage: { cost: 0.1 },
        choices: [{ message: { content: JSON.parse(messages[1].content) } }],
      }),
    }
  })
  await assert.rejects(ask('', '{"a":"false"}', { a: 'boolean' }))
  assert.deepEqual(await ask('', '```json\n{"a":true}\n```', { a: 'boolean' }), { a: true })
  assert.equal(metrics.cost, 0.2)
})
test('five narrow calls and a blind verdict before feedback', async () => {
  const source = 'Light provides energy for photosynthesis.'
  const b = book('Plant', source)
  const steps = []
  const ask = async (task, input) => {
    steps.push(task)
    switch (steps.length) {
      case 1:
        return { name: 'Light', rule: source, quote: source }
      case 2:
        return { trap: 'Air provides energy' }
      case 3:
        assert.match(task, /FALSE/)
        return { q: 'A plant needs no light to photosynthesize.', context: 'garden' }
      case 4:
        assert.equal(input.answer, undefined)
        return { answer: specify(book(), { id: 0, links: [] }).answer, clear: true, duplicate: false }
      case 5:
        return { hint: 'energy', why: source }
    }
  }
  const q = await fill(b, '', ask)
  assert.equal(steps.length, 5)
  assert.equal(q.quote, source)
})
test('the initial stream covers all topics without recycling the previous question', () => {
  const b = book()
  for (let i = 0; i < 20; i++) {
    const q = choose(b, lunar.pool, i)
    assert.notEqual(q.q, b.recent[0])
    b.recent.unshift(q.q)
    record(b, q, q.a, false, i)
  }
  assert.equal(Object.keys(b.states).length, 4)
  assert.equal(new Set(b.recent).size, 20)
})
test('unseen difficult cases ease after misses and practice does not count as a day of retention', () => {
  const a = book(),
    b = book()
  for (let i = 0; i < 8; i++) {
    const q = lunar.pool[i]
    record(a, q, q.a, false, i)
    record(b, q, !q.a, false, i)
  }
  assert.ok(a.level > b.level)
  assert.ok(Object.values(a.states).every((s) => !s.retained))
})
test('verification never accepts a mismatched truth value', async () => {
  const b = { ...lunar, level: 0, states: {}, serial: 0 }
  let answer
  await assert.rejects(
    fill(b, '', async (task, input) => {
      if (task.startsWith('Invent')) {
        answer = task.includes('TRUE')
        return { q: 'A new object falls in a vacuum just as on Earth.', context: 'mars' }
      }
      return { clear: true, answer: !answer, duplicate: false }
    }),
    /Verdict mismatch/,
  )
})

test('self-explanation rotates across the three offline plant concepts', () => {
  const b = initial({ getItem: () => null }).books[1]
  const prompts = new Set()
  for (let i = 0; i < 24; i++) {
    const q = choose(b, b.pool, i)
    record(b, q, q.a, false, i)
    if (b.events.at(-1).prompt) {
      prompts.add(q.id)
      b.states[q.id].recalled = true
    }
    b.recent.unshift(q.q)
  }
  assert.equal(prompts.size, 3)
})
test('reviewing an overdue concept takes priority over new material', () => {
  const b = book()
  record(b, lunar.pool[0], false, false, 0)
  record(b, lunar.pool[5], true, false, day / 2)
  const due = choose(b, lunar.pool, day)
  assert.equal(due.id, 0)
  assert.notEqual(due.q, lunar.pool[0].q)
})
test('world flavor is withheld from the factual judge', async () => {
  const b = { ...lunar, level: 0, states: {}, serial: 0 }
  let target
  const q = await fill(b, 'library of secrets', async (task, input) => {
    if (task.startsWith('Invent')) {
      assert.equal(input.world, 'library of secrets')
      target = task.includes('TRUE')
      return {
        context: 'sealed chamber',
        q: 'A gold ball falls faster than a lighter ball released alongside it in a vacuum.',
      }
    }
    assert.equal(input.world, undefined)
    return task.startsWith('Is the')
      ? { answer: target, clear: true, duplicate: false }
      : { hint: 'Consider air.', why: 'Equal acceleration.' }
  })
  assert.equal(q.a, false)
})
test('an unrelated scenario cannot pass even if the model endorses it', async () => {
  const b = { ...lunar, level: 0, states: {}, serial: 0 }
  await assert.rejects(
    fill(b, '', async () => ({
      context: 'desert',
      q: 'A meteorite from outer space hit the Earth’s surface and caused a global winter.',
    })),
    /No shared topic/,
  )
})
test('a heading alone is never sent as the whole passage', () => {
  const body =
    'Electron apps run a main process and renderer processes. The renderer displays web content in a BrowserWindow. Node integration must stay off for remote content.'
  const chunks = passages('Electron\n\n' + body)
  assert.ok(chunks.length >= 1)
  assert.ok(chunks[0].includes('main process'))
  assert.ok(chunks.every((c) => c.length >= 60 || chunks.length === 1))
})
test('an ungroundable passage is skipped, not retried forever', async () => {
  const text =
    'Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu.\n\n' +
    'Zebra mussels filter up to one liter of water per day. Their sharp shells clog intake pipes at power plants.'
  const b = book('Mussels', text)
  let compiles = 0
  const ask = async (task, input, shape) => {
    if ('quote' in shape) {
      compiles++
      if (!input.source.includes('Zebra')) return { name: 'x', rule: 'y', conditions: 'z', quote: 'not in source at all', related: '-' }
      return {
        name: 'Filtration',
        rule: 'A zebra mussel filters up to one liter daily.',
        conditions: 'In water',
        quote: 'Zebra mussels filter up to one liter of water per day',
        related: '-',
      }
    }
    if ('trap' in shape) return { trap: 'Mussels barely filter.' }
    if ('q' in shape)
      return { context: 'harbor', q: 'A zebra mussel in a harbor tank filters far less than a liter of water in a day.' }
    if ('answer' in shape) return { answer: false, clear: true, duplicate: false }
    if ('hint' in shape) return { hint: 'Think volume.', why: 'It filters a liter daily. Colonies add up.' }
    throw Error('unexpected shape')
  }
  const q = await fill(b, '', ask)
  assert.ok(compiles >= 2)
  assert.match(q.q, /zebra mussel/i)
  assert.equal(b.concepts.length, 1)
})
test('a rejection is fed back so the retry is a different attempt', async () => {
  const { rejectionGuidance } = await import('./js/engine.js')
  assert.match(rejectionGuidance('Verdict mismatch'), /opposite truth value/)
  const b = { ...lunar, level: 0, states: {}, serial: 0 }
  let inventTask = ''
  const q = await fill(
    b,
    '',
    async (task) => {
      if (task.startsWith('Invent')) {
        inventTask = task
        return {
          context: 'sealed chamber',
          q: 'A gold ball falls faster than a lighter ball released alongside it in a vacuum.',
        }
      }
      return task.startsWith('Is the')
        ? { answer: false, clear: true, duplicate: false }
        : { hint: 'Consider air.', why: 'Equal acceleration.' }
    },
    rejectionGuidance('Verdict mismatch'),
  )
  assert.match(inventTask, /previous attempt was rejected: the judge ruled the opposite truth value/)
  assert.equal(q.a, false)
})
