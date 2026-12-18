import { prepare, passages, analyzeNext, progress } from './js/compiler.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { checkpoint, undoAnswer, counts, day, record, choose, mastery, mark } from './js/learner.js'
import { book, initial } from './js/storage.js'
import { lunar } from './js/starter.js'
import {
  deferCase,
  generate,
  verify,
  compose,
  fill,
  provider,
  specify,
  similar,
  seminar,
} from './js/engine.js'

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
  const b = book('Bad quote', quote)
  await analyzeNext(b, async () => ({ concepts: [idea('Bad', 'made up quote')] }))
  assert.equal(b.concepts.length, 0)
  assert.equal(progress(b).failed, 1)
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
  // A malformed step retries itself twice with the reason fed back, then rejects.
  await assert.rejects(ask('', '{"a":"false"}', { a: 'boolean' }))
  assert.deepEqual(await ask('', '```json\n{"a":true}\n```', { a: 'boolean' }), { a: true })
  assert.equal(metrics.cost, 0.4)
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
test('a heading alone is never sent as the whole passage', () => {
  const body =
    'Electron apps run a main process and renderer processes. The renderer displays web content in a BrowserWindow. Node integration must stay off for remote content.'
  const chunks = passages('Electron\n\n' + body)
  assert.ok(chunks.length >= 1)
  assert.ok(chunks[0].includes('main process'))
  assert.ok(chunks.every((c) => c.length <= 1400))
})
test('an ungroundable passage is skipped, not retried forever', async () => {
  const text =
    'Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu.\n\n' +
    'Zebra mussels filter up to one liter of water per day. Their sharp shells clog intake pipes at power plants.'
  const b = book('Mussels', text)
  let compiles = 0
  const ask = async (task, input, shape) => {
    if (shape.concepts) {
      compiles++
      return {
        concepts: [
          idea(
            'Filtration',
            input.source.includes('Zebra')
              ? 'Zebra mussels filter up to one liter of water per day'
              : 'not in source at all',
          ),
        ],
      }
    }
    if ('scene' in shape)
      return {
        context: 'harbor',
        scene: 'A harbor keeper needs two liters filtered daily.',
        claim: 'A single zebra mussel can manage that volume.',
      }
    if ('verdict' in shape) return { ...verdict, detail: 'two liters', decision: 'manage that volume' }
    if ('hint' in shape)
      return {
        supported: false,
        hint: 'Think volume.',
        basics: 'A filter cleans water.',
        takeaway: 'Count how many filters work together.',
        why: 'It filters a liter daily. Colonies add up.',
      }
    throw Error('unexpected shape')
  }
  await analyzeNext(b, ask, 1)
  await analyzeNext(b, ask, 1)
  const q = await fill(b, '', ask)
  assert.ok(compiles >= 2)
  assert.match(q.q, /zebra mussel/i)
  assert.equal(b.concepts.length, 1)
})
test('definition quizzes and unrelated worlds are rejected before another model call', async () => {
  for (const q of [
    'Free fall is defined as motion under gravity.',
    'A worker drops two tools in a vacuum. The larger tool lands first.',
  ]) {
    const b = { ...lunar, states: {}, level: 0, serial: 0 }
    let calls = 0
    await assert.rejects(
      fill(b, 'characters=Mira', async (task) => {
        calls++
        return { context: 'workshop', scene: q.split('. ')[0], claim: q.split('. ')[1] || q }
      }),
      /obstacle|named person/,
    )
    assert.equal(calls, 1)
  }
})

test('a lore introduction cannot disguise a verbatim misconception', async () => {
  const b = { ...lunar, states: {}, level: 0.2, serial: 0 }
  const session = seminar()
  await assert.rejects(
    generate(
      b,
      b.concepts[0],
      'characters=Mira',
      async (task) => ({
        scene: 'Mira is carrying a heavy book up a flight of steps in a vacuum chute.',
        claim: 'More mass means faster fall in a vacuum.',
        context: 'Library chute',
      }),
      '',
      session,
    ),
    /repeated the misconception/,
  )
  assert.match(session.history.at(-1).content, /predict a concrete outcome/)
})

test('an uncontrolled comparison asks the writer for missing conditions', async () => {
  const b = { ...lunar, states: {}, level: 0.2, serial: 0 }
  await assert.rejects(
    generate(b, b.concepts[0], 'characters=Mira', async (task) => ({
      scene: 'Mira is carrying a heavy book in a vacuum chute and trying to return it to the Lunar library.',
      claim: 'Mira will return the heavy book faster than a lighter book.',
      context: 'Lunar library',
    })),
    /stay equal/,
  )
})

import { styles, matchesStyle } from './js/styles.js'

test('attempts survive reload and a revisit needs a new context even if the old one is overdue', () => {
  const b = book()
  const [first, second] = lunar.pool
  record(b, first, false, false, 0)
  const repeat = { ...first, q: 'A rewritten version of the same scenario.' }
  assert.equal(choose(b, [first, repeat], day), undefined)
  assert.equal(choose(b, [repeat, second], day), second)
  record(b, second, true, true, day)
  record(b, lunar.pool[5], false, false, day)
  const tally = counts(JSON.parse(JSON.stringify(b)))
  assert.equal(tally.explored, 2)
  assert.equal(tally.revisits, 1)
  assert.equal(tally.attempts.get(0), 2)
  assert.equal(b.states[0].seen.length, 2)
  assert.equal(b.states[0].contexts.length, 1)
})

const example = {
  use: 'A librarian deciding whether to stagger two deliveries to avoid a collision.',
  scene: 'Mira opens paired latches in the vacuum chute at the same height.',
  claim: 'Her heavy atlas will land before the loose page.',
  context: 'library chute',
}
const agree = {
  hint: 'Compare initial conditions.',
  basics: 'Gravity pulls objects toward the ground.',
  why: 'Gravity accelerates them equally.',
  takeaway: 'Check for air before predicting a winner.',
  supported: false,
}
const verdict = {
  detail: 'same height',
  decision: 'will land before',
  verdict: 'FALSE',
  reason: 'The masses accelerate equally.',
}
function practice() {
  return { ...lunar, serial: 0, states: {}, level: 0.2, events: [], recent: [] }
}
test('a valid conceptual analogy without shared vocabulary can pass using quoted evidence', async () => {
  const b = practice()
  const draft = {
    scene: 'Two dancers on an airless stage let go of a silk scarf and a stone side by side.',
    claim: 'The stone touches down first.',
    context: 'theater',
  }
  const q = await generate(b, b.concepts[0], '', async (task, input) => {
    if (task.startsWith('Challenge'))
      return {
        ...verdict,
        evidence: 'regardless of mass',
        detail: 'a silk scarf and a stone',
        decision: 'touches down first',
        relationship: 'Their different weights do not affect acceleration.',
      }
    if (task.startsWith('How do people')) return draft
    return agree
  })
  assert.ok(q.seminar.turns.some((t) => t.speaker === 'Transfer'))
})
test('question and answer preferences stay out of checks and distinguish cached cases', async () => {
  const cfg = {
    questionEnabled: true,
    questionStyle: 'ELI5',
    answerEnabled: true,
    answerStyle: 'Custom',
    answerCustom: 'Use a quiet voice.',
  }
  const voice = styles(cfg)
  const b = practice()
  const q = await generate(
    b,
    b.concepts[0],
    '',
    async (task, input) => {
      if (task.startsWith('How do people')) {
        assert.match(input.writingStyle, /familiar words/)
        assert.doesNotMatch(JSON.stringify(input), /quiet voice/)
        return example
      }
      if (task.startsWith('Give a non')) {
        assert.equal(input.writingStyle, cfg.answerCustom)
        return agree
      }
      assert.equal(input.writingStyle, undefined)
      return verdict
    },
    '',
    seminar('test', voice),
  )
  assert.ok(matchesStyle(q, voice))
  cfg.answerEnabled = false
  assert.equal(styles(cfg).answer, '')
  assert.equal(matchesStyle(q, styles(cfg)), false)
})

test('all seven bundled concepts have a different second application and migrate once', async () => {
  const { installRevisits } = await import('./js/revisits.js')
  const { books } = initial({ getItem: () => null })
  installRevisits(books)
  assert.equal(books.flatMap((b) => b.pool).length, 39)
  for (const b of books) {
    for (const c of b.concepts) {
      const pool = b.pool.filter((p) => p.id === c.id)
      const first = choose(b, pool, 0)
      assert.ok(!first.transfer)
      record(b, first, first.a, false, 0)
      const next = choose(b, pool, 1)
      assert.equal(next.transfer, true)
      assert.notEqual(next.context, first.context)
      assert.equal(choose(b, [first], 1), undefined)
    }
  }
})

test('call inspector stores only messages and structured results, never transport credentials', async () => {
  const s = seminar('fake')
  const ask = provider(
    { model: 'fake', temperature: 0.63 },
    'private-key',
    { calls: 0, ms: 0, priced: 0, cost: 0 },
    async () => ({
      ok: true,
      json: () => ({ usage: { cost: 0.003 }, choices: [{ message: { content: '{"ok":true}' } }] }),
    }),
    s,
  )
  for (const t of [0.1, 0.3, 0.8, 0.2, true, false]) await ask('test', {}, { ok: 'boolean' }, t)
  assert.deepEqual(
    s.exchanges.map((e) => e.heat),
    [0.1, 0.3, 0.8, 0.2, 0.63, 0],
  )
  assert.ok(s.exchanges.every((e) => e.reply.ok && e.cost === 0.003 && e.ms >= 0))
  assert.doesNotMatch(JSON.stringify(s), /private-key|Authorization/)
})

import { defaults, parseTheme } from './js/theme.js'
test('palette tokens round trip with zero corner radius and no provider settings', () => {
  for (const palette of ['Ivory', 'Midnight', 'Ink', 'Moss', 'Amethyst']) {
    const tokens = { ...defaults(palette), radius: 0 }
    assert.deepEqual(parseTheme({ version: 1, tokens: { ...tokens, model: 'ignore' } }), tokens)
  }
})
test('theme imports reject arbitrary CSS, invalid choices and out of range sizes', () => {
  for (const change of [
    { ink: 'url(x)' },
    { type: 'remote' },
    { radius: -1 },
    { scale: 1000 },
    { width: '700' },
  ])
    assert.throws(() => parseTheme({ version: 1, tokens: { ...defaults('Ink'), ...change } }))
})
test('a reasoning model that leaves content empty still yields its JSON', async () => {
  const settings = { url: 'https://example.invalid', model: 'm', schema: false }
  const metrics = { calls: 0, ms: 0, cost: 0, priced: 0 }
  const send = async () => ({
    ok: true,
    json: async () => ({
      choices: [
        {
          finish_reason: 'stop',
          message: { content: '', reasoning: 'Thinking it over. {"trap":"Mussels barely filter."}' },
        },
      ],
    }),
  })
  const ask = provider(settings, '', metrics, send)
  assert.deepEqual(await ask('task', {}, { trap: 'string' }), { trap: 'Mussels barely filter.' })
  const starved = provider(settings, '', metrics, async () => ({
    ok: true,
    json: async () => ({ choices: [{ finish_reason: 'length', message: { content: null } }] }),
  }))
  await assert.rejects(starved('task', {}, { trap: 'string' }), /ran out of output budget/)
})
test('a failed step retries itself with the reason, keeping earlier work', async () => {
  const settings = { url: 'https://example.invalid', model: 'm', schema: false }
  const metrics = { calls: 0, ms: 0, cost: 0, priced: 0 }
  const bodies = []
  let calls = 0
  const send = async (url, options) => {
    bodies.push(JSON.parse(options.body))
    calls++
    return {
      ok: true,
      json: async () => ({
        choices: [
          calls === 1
            ? { finish_reason: 'stop', message: { content: null } }
            : { finish_reason: 'stop', message: { content: '{"trap":"Mussels barely filter."}' } },
        ],
      }),
    }
  }
  const ask = provider(settings, '', metrics, send)
  assert.deepEqual(await ask('task', {}, { trap: 'string' }), { trap: 'Mussels barely filter.' })
  assert.equal(calls, 2)
  assert.match(bodies[1].messages.at(-1).content, /previous reply failed: the reply came back empty/)
  const denied = provider(settings, '', metrics, async () => ({ ok: false, status: 401 }))
  await assert.rejects(denied('task', {}, { trap: 'string' }), /Provider HTTP 401/)
})

import { ProviderError } from './js/engine.js'
test('provider failure leaves the same source unit ready for resume', async () => {
  const b = book('Units', 'An exchange allows only whole units.')
  await assert.rejects(
    analyzeNext(b, async () => {
      throw new ProviderError('Missing model output')
    }),
    ProviderError,
  )
  assert.equal(b.analysis.cursor, 0)
  await analyzeNext(b, async () => ({ concepts: [idea('Unit', b.text)] }))
  assert.equal(b.analysis.cursor, 1)
  assert.equal(b.concepts.length, 1)
})
test('provider handles text blocks, refusals, null envelopes and truncation explicitly', async () => {
  const ask = (message) =>
    provider({}, '', { calls: 0, ms: 0 }, async () => ({ ok: true, json: async () => message }))(
      'task',
      {},
      { answer: 'boolean' },
    )
  assert.deepEqual(
    await ask({ choices: [{ message: { content: [{ type: 'text', text: '{"answer":false}' }] } }] }),
    { answer: false },
  )
  await assert.rejects(ask(null), /Missing model output/)
  await assert.rejects(ask({ choices: [{ message: { refusal: 'no' } }] }), /declined/)
  await assert.rejects(
    ask({ choices: [{ finish_reason: 'length', message: { content: '{"answer":true}' } }] }),
    /budget/,
  )
})
test('status labels are enforced by strict schema and local validation', async () => {
  const metrics = { calls: 0, ms: 0 }
  const ask = provider({ schema: true }, '', metrics, async (_, opts) => {
    const schema = JSON.parse(opts.body).response_format.json_schema.schema
    assert.deepEqual(schema.properties.status, { type: 'string', enum: ['SUPPORTED', 'AMBIGUOUS'] })
    return { ok: true, json: async () => ({ choices: [{ message: { content: '{"status":"UNKNOWN"}' } }] }) }
  })
  await assert.rejects(ask('judge', {}, { status: ['SUPPORTED', 'AMBIGUOUS'] }), /status must be one of/)
  assert.equal(metrics.calls, 3)
})

test('create, challenge, explain take three calls with no target, style or lore brief in the judge', async () => {
  const b = practice(),
    s = seminar('small', { question: 'ELI5', answer: 'brief' }),
    steps = []
  const q = await generate(
    b,
    b.concepts[0],
    'characters=Mira',
    async (task, input, shape, heat, history) => {
      steps.push(task.split(' ')[0])
      if (task.startsWith('How do people')) {
        assert.match(task, /FALSE/)
        assert.equal(input.world, 'characters=Mira')
        return example
      }
      if (task.startsWith('Challenge')) {
        assert.equal(history, undefined)
        assert.deepEqual(Object.keys(input).sort(), ['claim', 'passage', 'priorCases', 'scene', 'support'])
        return verdict
      }
      assert.equal(input.writingStyle, 'brief')
      return agree
    },
    '',
    s,
  )
  assert.deepEqual(steps, ['How', 'Challenge', 'Give'])
  assert.equal(q.a, false)
  assert.ok(q.quote.startsWith(b.concepts[0].quote))
  assert.ok(q.seminar.turns.some((t) => t.speaker === 'Blind check'))
})

test('a definition can yield a classified transfer without a counterfactual', async () => {
  const b = book('Units', 'A quantum is the smallest discrete unit allowed in an exchange.')
  const s = seminar(),
    steps = []
  await analyzeNext(b, async (task) => {
    steps.push(task)
    return { concepts: [idea('Quantum', b.text)] }
  })
  const q = await fill(
    b,
    '',
    async (task, input, shape) => {
      steps.push(task)
      if (shape.scene)
        return {
          context: 'market register',
          scene: 'A seller accepts only multiples of half a carrot.',
          claim: 'A transfer of one carrot is a single quantum.',
        }
      if (shape.verdict)
        return {
          verdict: 'FALSE',
          detail: 'half a carrot',
          decision: 'a single quantum',
          reason: 'Two half-carrot units are transferred.',
        }
      return { ...agree, why: 'One carrot is two minimum transfers.' }
    },
    '',
    s,
  )
  assert.equal(steps.length, 4)
  assert.equal(q.a, false)
  assert.equal(b.concepts.length, 1)
})

for (const [value, reason] of [
  ['TRUE', 'Verdict mismatch'],
  ['UNCLEAR', 'UNCLEAR'],
  ['TRIVIA', 'TRIVIA'],
  ['REPEAT', 'REPEAT'],
]) {
  test('challenge blocks ' + value + ' before explanation', async () => {
    const b = practice(),
      s = seminar()
    await assert.rejects(
      generate(
        b,
        b.concepts[0],
        '',
        async (task, input, shape) => {
          if (shape.scene) return example
          if (shape.verdict) return { ...verdict, verdict: value }
          assert.fail('unverified case reached explanation')
        },
        '',
        s,
      ),
      new RegExp(reason),
    )
    assert.equal(s.verified, undefined)
    assert.equal(s.history[0].role, 'assistant')
    assert.match(s.history[1].content, /masses/)
  })
}
test('second identical draft skips judge and changes strategy with clean conversation', async () => {
  const b = practice(),
    s = seminar(),
    dialogs = []
  let checks = 0
  const run = () =>
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input, shape, temp, history) => {
        if (shape.scene) {
          dialogs.push(history)
          return example
        }
        checks++
        return { ...verdict, verdict: 'UNCLEAR' }
      },
      '',
      s,
    )
  await assert.rejects(run(), /UNCLEAR/)
  const kind = s.spec.kind
  await assert.rejects(run(), /Repeated draft/)
  assert.notEqual(kind, s.spec.kind)
  assert.equal(checks, 1)
  await assert.rejects(run(), /Repeated draft/)
  assert.deepEqual(
    dialogs.map((d) => d.length),
    [0, 2, 0],
  )
  assert.equal(b.serial, 1)
})
test('challenge failure preserves draft, explanation failure preserves verdict, conflicting feedback rejected', async () => {
  const b = practice(),
    s = seminar(),
    steps = []
  const run = () =>
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input, shape) => {
        steps.push(task.split(' ')[0])
        if (steps.length === 2 || steps.length === 4) throw new ProviderError('Missing model output')
        if (shape.scene) return example
        if (shape.verdict) return verdict
        return { ...agree, supported: true }
      },
      '',
      s,
    )
  await assert.rejects(run(), ProviderError)
  assert.equal(deferCase(b, s), false)
  await assert.rejects(run(), ProviderError)
  await assert.rejects(run(), /disagree/)
  assert.deepEqual(steps, ['How', 'Challenge', 'Challenge', 'Give', 'Give'])
  assert.equal(s.verified, undefined)
})
test('revisit passes the previous scene to the critic and rejects disguised repetition', async () => {
  const b = practice()
  record(b, b.pool[0], false, false, 0)
  await assert.rejects(
    generate(b, b.concepts[0], '', async (task, input, shape) => {
      if (shape.scene) return example
      assert.equal(input.priorCases[0], b.pool[0].q)
      return { verdict: 'REPEAT', reason: 'Same decision' }
    }),
    /Same decision/,
  )
})
test('an exhausted concept yields to another even when due for repair, without changing learner state', async () => {
  const b = practice(),
    s = seminar()
  b.states[0] = { repair: true, seen: [], contexts: [], last: 1 }
  const reject = () => fill(b, '', async () => ({ ...example, claim: 'A quiz?' }), '', s)
  for (let i = 0; i < 3; i++) await assert.rejects(reject())
  assert.equal(s.concept.id, 0)
  assert.ok(deferCase(b, s))
  const next = seminar()
  await assert.rejects(
    fill(
      b,
      '',
      async () => {
        throw new ProviderError('stop here')
      },
      '',
      next,
    ),
    /stop here/,
  )
  assert.notEqual(next.concept.id, 0)
  assert.equal(b.states[0].repair, true)
  assert.equal(b.events.length, 0)
  assert.equal(deferCase({ ...b, concepts: [s.concept] }, s), false)
})
test('provider describes keys without literal string placeholders', async () => {
  const ask = provider({ schema: true }, '', { ms: 0, calls: 0 }, async (_, opts) => {
    const body = JSON.parse(opts.body)
    assert.doesNotMatch(body.messages[0].content, /"string"/)
    assert.equal(body.response_format.json_schema.schema.properties.claim.type, 'string')
    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: '{"claim":"A useful conclusion."}' } }] }),
    }
  })
  await ask('Invent', {}, { claim: 'string' })
})

test('a setting pasted as the entire scene needs a concrete case before review', async () => {
  const b = practice()
  let calls = 0
  await assert.rejects(
    generate(b, b.concepts[0], example.scene, async () => {
      calls++
      return example
    }),
    /repeats the setting/,
  )
  assert.equal(calls, 1)
})
test('unsupported analogies cannot pass on a verdict alone', async () => {
  const b = practice()
  const draft = {
    scene: 'A dry landscape surrounds a town.',
    claim: 'The town will experience a storm tomorrow.',
    context: 'desert',
  }
  await assert.rejects(
    generate(b, b.concepts[0], '', async (task) => (task.startsWith('How do people') ? draft : verdict)),
    /No shared topic/,
  )
})
test('a clue that gives away the claim is rejected before caching', async () => {
  const b = practice()
  await assert.rejects(
    generate(b, b.concepts[0], '', async (_, input, shape) =>
      shape.scene ? example : shape.verdict ? verdict : { ...agree, hint: example.claim },
    ),
    /hint reveals/,
  )
})
test('changing a decisive word on repair still earns a new blind check', async () => {
  const b = practice(),
    s = seminar()
  let checks = 0
  const run = () =>
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input, shape) => {
        if (shape.scene)
          return checks ? example : { ...example, claim: example.claim.replace('will land', 'will not land') }
        if (shape.verdict)
          return ++checks === 1 ? { ...verdict, decision: 'will not land', verdict: 'TRUE' } : verdict
        return agree
      },
      '',
      s,
    )
  await assert.rejects(run(), /Verdict mismatch/)
  assert.equal((await run()).a, false)
  assert.equal(checks, 2)
})
test('two verdict mismatches switch the next target, never the rejected answer', async () => {
  const b = practice(),
    s = seminar(),
    targets = []
  const cases = [
    example,
    { ...example, claim: 'The loose page will land before the heavy atlas.' },
    {
      context: 'observatory',
      scene: 'Two clocks fall from rest together at equal height in a vacuum.',
      claim: 'The heavier clock and the lighter clock arrive together.',
    },
  ]
  let checks = 0
  const run = () =>
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input, shape) => {
        if (shape.scene) {
          targets.push(task.includes('a TRUE conclusion'))
          return cases.shift()
        }
        if (shape.verdict) {
          checks++
          return checks === 3
            ? { ...verdict, detail: 'equal height', decision: 'arrive together', verdict: 'TRUE' }
            : { ...verdict, verdict: 'TRUE' }
        }
        return { ...agree, supported: true }
      },
      '',
      s,
    )
  await assert.rejects(run(), /Verdict mismatch/)
  await assert.rejects(run(), /Verdict mismatch/)
  assert.equal(s.verified, undefined)
  const accepted = await run()
  assert.deepEqual(targets, [false, false, true])
  assert.equal(accepted.a, true)
  assert.equal(checks, 3)
  assert.match(accepted.q, /clocks/)
})

function idea(name, quote, extra = {}) {
  return {
    name,
    rule: quote,
    quote,
    trap: 'Common error about ' + name,
    conditions: '-',
    prerequisite: '-',
    related: '-',
    ...extra,
  }
}
test('200 short lines stay separate and all 200 can be compiled without a single question', async () => {
  const text = Array.from({ length: 200 }, (_, i) => 'Concept ' + i + ' has a separate rule.').join('\n')
  const b = book('Notes', text)
  assert.equal(passages(text).length, 200)
  let calls = 0
  while (
    await analyzeNext(b, async (_, input, shape) => {
      calls++
      assert.equal(shape.concepts.max, 3)
      assert.ok(input.source.length <= 1400)
      return { concepts: input.source.split('\n').map((row) => idea(row.split(' has')[0], row)) }
    })
  ) {}
  assert.equal(calls, 67)
  assert.equal(b.concepts.length, 200)
  assert.equal(progress(b).percent, 100)
  assert.equal(b.pool.length, 0)
})
test('multiple ideas in one sentence link within a batch and preserve prerequisites', async () => {
  const b = book('Water', 'Ice melts with heat and water freezes in cold conditions.')
  await analyzeNext(b, async () => ({
    concepts: [
      idea('Melting', 'Ice melts with heat', { related: 'Freezing' }),
      idea('Freezing', 'water freezes in cold conditions', { prerequisite: 'Melting' }),
    ],
  }))
  assert.deepEqual(
    b.concepts.map((c) => c.links),
    [[1], [0]],
  )
  assert.deepEqual(b.concepts[1].prerequisites, [0])
  assert.equal(progress(b).done, 1)
})
test('migration rescans previously collapsed imports without overwriting learned concepts', async () => {
  const b = book('Legacy', 'A blue filter passes blue light.\nRed glass blocks blue light.')
  const old = { ...idea('Blue', 'A blue filter passes blue light.'), id: 0, links: [] }
  Object.assign(b, {
    concepts: [old],
    states: { 0: { seen: ['old'] } },
    chunkVersion: 2,
    cursor: 1,
    chunks: [b.text],
  })
  assert.equal(prepare(b).cursor, 0)
  await analyzeNext(b, async () => ({
    concepts: [
      idea('Blue filter', old.quote),
      idea('Red', 'Red glass blocks blue light.', { related: 'Blue' }),
    ],
  }))
  assert.equal(b.concepts[0], old)
  assert.equal(b.concepts.length, 2)
  assert.deepEqual(b.states[0].seen, ['old'])
  assert.deepEqual(b.concepts[1].links, [0])
})
test('resume after reload and a changed batch size continues from the text cursor', async () => {
  let b = book('Raw', 'First rule here.\nSecond rule here.\nThird rule here.')
  const ask = async (_, input) => ({ concepts: input.source.split('\n').map((v) => idea(v, v)) })
  await analyzeNext(b, ask, 1)
  b = JSON.parse(JSON.stringify(b))
  b.analysis.paused = true
  assert.equal(await analyzeNext(b, ask), undefined)
  b.analysis.paused = false
  await analyzeNext(b, ask, 5, () => false)
  assert.equal(b.analysis.cursor, 1)
  await analyzeNext(b, ask, 5)
  assert.equal(b.concepts.length, 3)
  assert.equal(b.analysis.cursor, 3)
})
test('nested concept schema is validated for providers with or without schema support', async () => {
  const b = book('Text', 'Light travels through a vacuum.')
  let calls = 0
  const ask = provider({ schema: true }, '', { calls: 0, ms: 0 }, async (_, opts) => {
    const body = JSON.parse(opts.body)
    const field = body.response_format.json_schema.schema.properties.concepts
    assert.equal(field.type, 'array')
    assert.equal(field.maxItems, 2)
    assert.ok(field.items.required.includes('prerequisite'))
    const row = idea('Light', b.text)
    const concepts = [[row, row, row], [{ ...row, trap: 123 }], [row]][calls++]
    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: JSON.stringify({ concepts }) } }] }),
    }
  })
  await analyzeNext(b, ask, 2)
  assert.equal(calls, 3)
  assert.equal(b.concepts.length, 1)
})
test('a model returning one idea for a three-line batch gets the uncovered lines separately', async () => {
  let b = book('Lists', 'Blue transmits blue.\nRed transmits red.\nGreen transmits green.')
  const ask = async (_, input) => {
    const rows = input.source.split('\n')
    const one = rows[1] || rows[0]
    return { concepts: [idea(one, one)] }
  }
  await analyzeNext(b, ask)
  assert.equal(progress(b).done, 1)
  b = structuredClone(b)
  await analyzeNext(b, ask)
  await analyzeNext(b, ask)
  assert.equal(b.concepts.length, 3)
  assert.equal(progress(b).percent, 100)
  assert.equal(await analyzeNext(b, ask), undefined)
})
test('flagged passages can be retried after a completed scan without duplicating valid entries', async () => {
  const b = book('Source', 'A filter passes blue and blocks red.')
  const blue = idea('Blue', 'A filter passes blue'),
    red = idea('Red', 'blocks red.')
  await analyzeNext(b, async () => ({ concepts: [blue, { ...red, quote: 'invented quote' }] }))
  assert.equal(b.concepts.length, 1)
  assert.equal(progress(b).failed, 1)
  b.analysis.retry = b.analysis.failed.splice(0)
  await analyzeNext(b, async () => ({ concepts: [blue, red] }))
  assert.deepEqual(
    b.concepts.map((c) => c.id),
    [0, 1],
  )
  assert.equal(progress(b).failed, 0)
})
test('a copied misconception is removed and a retry can repair that field in place', async () => {
  const b = book('Matter', 'A solid has a definite shape.')
  await analyzeNext(b, async () => ({
    concepts: [idea('Shape', b.text, { trap: b.text, conditions: b.text })],
  }))
  const c = b.concepts[0]
  assert.equal(c.trap, '')
  assert.equal(c.conditions, '')
  assert.equal(progress(b).failed, 1)
  b.analysis.retry = b.analysis.failed.splice(0)
  await analyzeNext(b, async () => ({
    concepts: [idea('Shape', b.text, { trap: 'Solids take the shape of every container.' })],
  }))
  assert.equal(b.concepts.length, 1)
  assert.equal(b.concepts[0], c)
  assert.match(c.trap, /Solids take/)
  assert.equal(progress(b).failed, 0)
})

test('undo restores learning and scheduling state once and flags retries as assisted', () => {
  const b = initial({ getItem: () => null }).books[0]
  const v = { start: 3, count: 1 }
  const q = (b.current = b.pool[0])
  record(b, q, q.a, false, 100)
  const before = structuredClone(b.states)
  const level = b.level
  checkpoint(b, v)
  v.count++
  record(b, q, !q.a, false, 200)
  b.response = !q.a
  assert.equal(undoAnswer(b, [v]), true)
  assert.deepEqual(b.states, before)
  assert.equal(v.count, 1)
  assert.equal(b.events.length, 1)
  assert.equal(b.level, level)
  assert.equal(b.hint, true)
  assert.equal(undoAnswer(b, [v]), false)
})
test('previous themes receive safe touch and feedback defaults', () => {
  const { touch, feedback, ...tokens } = defaults('Ivory')
  assert.deepEqual(parseTheme({ version: 1, tokens }), defaults('Ivory'))
  const custom = { ...defaults('Mainframe'), type: 'Shuffle', touch: 60 }
  assert.deepEqual(parseTheme({ version: 1, tokens: custom }), custom)
  assert.throws(() => parseTheme({ version: 1, tokens: { ...custom, touch: 10 } }))
})

test('all reviewed explanations and resumed copies teach in three parts', async () => {
  const { installRevisits } = await import('./js/revisits.js')
  const { books } = initial({ getItem: () => null })
  books[0].current = { ...books[0].pool[0], why: 'Old copy' }
  installRevisits(books)
  for (const q of [...books.flatMap((b) => b.pool), books[0].current])
    assert.equal(q.why.split('\n\n').length, 3)
})

test('ELI5 expands explanations and Caveman is an answer-only preset', () => {
  const settings = { answerEnabled: true, questionEnabled: true, answerStyle: 'ELI5', questionStyle: 'ELI5' }
  assert.match(styles(settings).answer, /90 to 140 words/)
  assert.doesNotMatch(styles(settings).question, /90 to 140/)
  settings.answerStyle = settings.questionStyle = 'Caveman'
  assert.equal(styles(settings).question, '')
  assert.match(styles(settings).answer, /cause, then effect/)
})

test('OpenRouter search only reaches the writer, thinking is independent and local requests stay portable', async () => {
  const { openRouter } = await import('./js/engine.js')
  for (const [url, thinking, webSearch] of [
    [openRouter, true, true],
    [openRouter, false, true],
    [openRouter, true, false],
    [openRouter, false, false],
    ['http://localhost', true, true],
  ]) {
    const requests = []
    const session = seminar('tiny', styles({ answerEnabled: true, answerStyle: 'Caveman' }))
    const ask = provider(
      { url, model: 'tiny:online', schema: true, thinking, webSearch },
      '',
      { calls: 0, ms: 0 },
      async (_, opts) => {
        const body = JSON.parse(opts.body)
        const content = [example, verdict, agree][requests.length]
        requests.push(body)
        return {
          ok: true,
          json: async () => ({
            choices: [
              {
                message: {
                  content: JSON.stringify(content),
                  annotations: [{ url_citation: { url: 'https://example.org/article' } }],
                },
              },
            ],
          }),
        }
      },
      session,
    )
    const b = practice()
    const q = await generate(b, b.concepts[0], '', ask, '', session)
    assert.equal(q.why, [agree.basics, agree.why, agree.takeaway].join('\n\n'))
    assert.equal(requests.length, 3)
    for (const [i, req] of requests.entries()) {
      assert.equal(req.model, url === openRouter ? 'tiny' : 'tiny:online')
      assert.deepEqual(req.reasoning, url === openRouter ? { enabled: thinking } : undefined)
      assert.deepEqual(
        req.plugins,
        url === openRouter && webSearch && i === 0 ? [{ id: 'web', max_results: 3 }] : undefined,
      )
      assert.equal(!!session.exchanges[i].sources, !!req.plugins)
      assert.equal(req.messages[1].content.includes('caveman'), i === 2)
    }
  }
})

import { autoFree, freeModels, limits } from './js/free.js'
import { openRouter as routerURL } from './js/engine.js'
const freeId = 'demo/tiny:free'
const throttle = (message, headers = {}) =>
  new Response(JSON.stringify({ error: { message } }), { status: 429, headers })
test('free picker excludes paid, ambiguous and non-text models', () => {
  const sample = { id: freeId, pricing: { prompt: '0', completion: '0' } }
  assert.deepEqual(
    freeModels([
      sample,
      sample,
      { ...sample, id: 'paid/model' },
      { id: 'missing/pricing:free' },
      { ...sample, id: 'x/y:free', pricing: { prompt: 0, completion: 1 } },
      { ...sample, id: 'x/z:free', architecture: { output_modalities: ['image'] } },
    ]),
    [freeId],
  )
})
test('an upstream limit retries the same step with the free router and records the actual model', async () => {
  const session = seminar(freeId),
    requests = []
  const ask = provider(
    { model: freeId, url: routerURL, freeSwitch: true },
    '',
    { ms: 0, calls: 0 },
    async (_, opts) => {
      requests.push(JSON.parse(opts.body))
      if (requests.length === 1) return throttle('Rate limited upstream', { 'Retry-After': '30' })
      return new Response(
        JSON.stringify({ model: 'demo/other:free', choices: [{ message: { content: '{"ok":true}' } }] }),
      )
    },
    session,
    { gate: limits() },
  )
  assert.deepEqual(await ask('test', {}, { ok: 'boolean' }), { ok: true })
  assert.deepEqual(
    requests.map((r) => r.model),
    [freeId, autoFree],
  )
  assert.deepEqual(requests[0].messages, requests[1].messages)
  assert.equal(session.exchanges[1].servedBy, 'demo/other:free')
})
test('shared cooldown honors Retry-After dates and long account limits pause without switching', async () => {
  let now = 1700000000000
  const gate = limits(
    () => now,
    async (ms) => {
      now += ms
    },
  )
  const future = now + 9000
  await gate.limited(
    throttle('account limit', { 'Retry-After': new Date(future).toUTCString() }),
    freeId,
    0,
    true,
  )
  assert.equal(await gate.pick(autoFree, true), autoFree)
  assert.equal(now, future)
  await gate.limited(
    throttle('daily account limit', { 'X-RateLimit-Reset': String(now + 3600000) }),
    freeId,
    0,
    true,
  )
  await assert.rejects(gate.pick(freeId, true), /Retry after/)
})
test('no automatic switch for paid models or disabled fallback and waits are cancellable', async () => {
  for (const [model, rotate] of [
    ['demo/paid', true],
    [freeId, false],
  ]) {
    let now = 0
    const gate = limits(
      () => now,
      async (ms) => {
        now += ms
      },
    )
    await gate.limited(throttle('upstream', { 'Retry-After': '7' }), model, 0, rotate)
    assert.equal(await gate.pick(model, rotate), model)
    assert.equal(now, 7000)
  }
  const controller = new AbortController()
  const gate = limits()
  await gate.limited(throttle('account limit'), freeId, 0, true)
  const pending = gate.pick(freeId, true, controller.signal)
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError' })
})

import { buildLore, loreFields } from './js/lore.js'
import { refersToReading } from './js/engine.js'
test('a word creates an editable structured lorebook with no study material sent', async () => {
  const draft = await buildLore(' Clockwork ', async (task, input, shape) => {
    assert.deepEqual(input, { seed: 'Clockwork' })
    assert.deepEqual(Object.keys(shape), loreFields)
    return Object.fromEntries(loreFields.map((k) => [k, 'Clockwork ' + k]))
  })
  assert.equal(draft.characters, 'Clockwork characters')
  await assert.rejects(
    buildLore('Seed', async () => ({ name: 'Unknown' })),
    /Missing/,
  )
})
test('long lore rotates through later chunks while keeping a stable world key', () => {
  const worlds = [
    {
      active: true,
      name: 'Harbor',
      text: 'The tide covers the docks. '.repeat(30) + 'Nara repairs the lighthouse. '.repeat(12),
    },
  ]
  const key = compose(worlds)
  assert.match(compose(worlds, 1), /Nara/)
  assert.ok(compose(worlds, 1).length < 950)
  assert.equal(compose(worlds), key)
  worlds[0].text += ' More.'
  assert.notEqual(compose(worlds), key)
})
test('reject references to the reading in either part before calling the judge', async () => {
  for (const phrase of [
    'The passage suggests',
    'According to the text',
    'As noted above',
    'The provided material says',
    'The author believes',
    'The chapter states',
  ]) {
    const b = practice()
    let calls = 0
    await assert.rejects(
      generate(b, b.concepts[0], '', async () => {
        calls++
        return { ...example, claim: phrase + ' the heavy atlas lands first.' }
      }),
      /self-contained/,
    )
    assert.equal(calls, 1)
  }
  assert.equal(refersToReading('Mira drops a map in the courtyard.'), false)
})
test('long source scans interleaved contiguous batches, preserving coverage across reload and batch changes', async () => {
  const lines = Array.from({ length: 120 }, (_, i) => 'Concept ' + i + ' has a separate rule.')
  let b = book('Long', lines.join('\n'))
  const starts = []
  const ask = async (_, input) => {
    const batch = input.source.split('\n')
    starts.push(lines.indexOf(batch[0]))
    assert.deepEqual(batch, lines.slice(starts.at(-1), starts.at(-1) + batch.length))
    return { concepts: batch.map((row) => idea(row.split(' has')[0], row)) }
  }
  for (let i = 0; i < 4; i++) await analyzeNext(b, ask)
  assert.deepEqual(starts, [0, 30, 60, 90])
  b = structuredClone(b)
  while (await analyzeNext(b, ask, 5)) {}
  assert.equal(new Set(b.concepts.map((c) => c.quote)).size, 120)
  assert.equal(progress(b).done, 120)
})
test('cached inquiries and generation spread equal-priority concepts across a long source', async () => {
  const b = book()
  for (let id = 0; id < 100; id++) {
    b.concepts.push({ id, links: [], name: 'Topic ' + id, rule: 'Rule ' + id, quote: 'Rule ' + id })
    b.pool.push({ id, context: 'Example ' + id, q: 'Scenario ' + id, level: 0, a: true, world: '' })
  }
  const ids = []
  for (let i = 0; i < 12; i++) {
    const q = choose(b, b.pool)
    if (i) assert.ok(Math.abs(ids.at(-1) - q.id) > 12)
    ids.push(q.id)
    record(b, q, true, false)
  }
  b.events = []
  b.states = {}
  b.pool = b.pool.slice(0, 2)
  const session = seminar()
  await assert.rejects(
    fill(
      b,
      '',
      async () => {
        throw Error('stop after selection')
      },
      '',
      session,
    ),
    /stop after selection/,
  )
  assert.equal(session.concept.id, 99)
})

test('the writer sees the selected lore excerpt but the judge sees only the case and study evidence', async () => {
  const b = practice()
  const s = seminar()
  s.setting = 'characters=Mira, text=The library has a vacuum chute.'
  const result = await generate(
    b,
    b.concepts[0],
    'stable-world-key',
    async (task, input) => {
      if (task.startsWith('How do people')) {
        assert.equal(input.world, s.setting)
        return example
      }
      assert.equal(input.world, undefined)
      return task.startsWith('Challenge') ? verdict : agree
    },
    '',
    s,
  )
  assert.equal(result.world, 'stable-world-key')
  assert.ok(result.seminar.turns.some((t) => t.text === s.setting))
})

import { playable, claimRejection } from './js/engine.js'
test('claim rejection names the trigger and hands back the next claim', () => {
  const message = claimRejection(
    'Bugs Bunny should connect the device with terminal A as the negative terminal because the negatively charged ball is attracted to A.',
  )
  assert.match(message, /contains "because"/)
  assert.match(
    message,
    /replace the claim with exactly: "Bugs Bunny should connect the device with terminal A as the negative terminal\."/,
  )
  assert.match(message, /Move the explanation \("because the negatively charged ball is attracted to A"\) to feedback/)
  assert.equal(claimRejection('Bugs should approve the antenna repair.'), null)
})
test('the welding example fails before review and stays out of saved queues', async () => {
  const draft = {
    scene:
      'Bugs fires an electron beam at a welded seam in the Looney Tunes lab; it scatters and won’t focus.',
    claim:
      'That failure doesn’t show strong-force interaction—electrons are first-generation leptons and don’t feel it.',
    context: 'lab',
  }
  const b = practice(),
    s = seminar()
  let calls = 0
  await assert.rejects(
    generate(
      b,
      b.concepts[0],
      '',
      async () => {
        calls++
        return draft
      },
      '',
      s,
    ),
    /gives away/,
  )
  assert.equal(calls, 1)
  assert.match(s.history[1].content, /Move the explanation/)
  assert.equal(playable({ q: draft.scene + ' ' + draft.claim, world: 'lab' }), false)
})
test('first encounter supplies a clue and tests a practical action without asking for particle vocabulary', async () => {
  const rule = 'Electrons do not interact directly through the strong force.'
  const c = { name: 'Electron classification', rule, quote: rule, id: 0, links: [] }
  const b = { ...practice(), level: 0.9, concepts: [c], pool: [] }
  const q = await generate(b, c, 'characters=Bugs', async (task, input, shape) => {
    if (shape.scene) {
      assert.match(task, /zero background/)
      return {
        scene:
          'Bugs is checking a simulation of two electrons pushing apart. Electrons ignore the strong force.',
        claim: 'Turning off only that force will stop them moving apart.',
        context: 'simulation',
      }
    }
    if (shape.verdict)
      return {
        ...verdict,
        detail: 'Electrons ignore the strong force',
        decision: 'stop them moving apart',
        reason: 'The force being disabled cannot directly cause this motion.',
      }
    return {
      ...agree,
      basics: 'A simulation models what happens.',
      why: 'The switch changes a force these electrons ignore.',
      takeaway: 'Change a cause that can affect the particles.',
    }
  })
  assert.equal(q.a, false)
  assert.ok(q.seminar.turns.some((t) => t.speaker === 'Practical check'))
})
test('a correct verdict with a fabricated clue or a copied conclusion fails', async () => {
  for (const detail of ['a magnet', example.claim]) {
    const b = practice()
    await assert.rejects(
      generate(b, b.concepts[0], '', async (task, input, shape) =>
        shape.scene ? example : { ...verdict, detail },
      ),
      /Separate the clue/,
    )
  }
})

test('the writer plans a real decision before applying lore and the blind critic never sees the plan', async () => {
  const b = practice()
  const draft = {
    use: 'Check a lab sorting system before paying for unreliable measurements.',
    scene:
      'Mira must sort heavy parcels from light ones. In her airless delivery chute, all parcels dropped together from the same height land together.',
    claim: 'A timer alone can sort the parcels by mass.',
    context: 'parcel inspection',
  }
  const q = await generate(b, b.concepts[0], 'characters=Mira', async (task, input, shape) => {
    if (shape.scene) {
      assert.equal(Object.keys(shape)[0], 'use')
      assert.match(task, /^How do people actually use this idea in real life/)
      assert.ok(task.indexOf('First write use') < task.indexOf('Only now adapt'))
      assert.match(task, /which assumption could mislead/)
      assert.match(task, /removing the clue/)
      return draft
    }
    if (shape.verdict) {
      assert.equal(input.use, undefined)
      assert.match(task, /plausible real decision/)
      return { ...verdict, detail: 'land together', decision: 'sort the parcels by mass' }
    }
    return agree
  })
  assert.ok(q.seminar.turns.some((t) => t.speaker === 'Real-world use' && t.text === draft.use))
  assert.ok(!q.q.includes(draft.use))
})

test('a copied rule is not a real-world use even if the writer fills the field', async () => {
  const b = practice()
  await assert.rejects(
    generate(b, b.concepts[0], '', async () => ({ ...example, use: b.concepts[0].rule })),
    /real task/,
  )
})

test('the first source request looks for usable implications without inventing applications', async () => {
  const b = book('Notes', 'A meter is a unit of length.')
  await analyzeNext(b, async (task, input) => {
    assert.match(task, /predict, decide or question from the evidence/)
    assert.match(task, /Never invent applications/)
    assert.equal(input.source, b.text)
    return { concepts: [idea('Meter', b.text)] }
  })
  assert.equal(b.concepts[0].quote, b.text)
})

import { ProposalRejected } from './js/engine.js'
const pitch = {
  decision: 'Can the librarian trust a delivery timer?',
  clue: 'Two parcels leave the same trapdoor together.',
  stakes: 'A collision damages the books.',
}
const improved = {
  decision: 'Should Mira delay the second delivery?',
  clue: 'The vacuum chute releases both loads at the same height.',
  stakes: 'Both loads could hit the receiver at once.',
}
const critique = { verdict: 'REVISE', challenge: 'What keeps air from slowing the page?' }
const approval = {
  inference: 'The loads arrive together.',
  change: 'Delayed release staggers arrival.',
  verdict: 'READY',
  challenge: 'Keep the simultaneous release visible.',
}
test('proctor challenge is answered in context, then independently judged without the plan', async () => {
  const s = seminar('tiny', {}, true)
  const calls = []
  const b = practice()
  const ask = async (task, input, shape, heat, history, search) => {
    calls.push(task.split(' ')[0])
    if (shape.stakes) {
      assert.equal(input.answer, undefined)
      assert.equal(search, undefined)
      if (!history.length) return pitch
      assert.deepEqual(JSON.parse(history[0].content), pitch)
      assert.equal(JSON.parse(history[1].content).proctor, critique.challenge)
      return improved
    }
    if (shape.challenge) {
      assert.equal(history, undefined)
      assert.equal(input.answer, undefined)
      return input.proposal === pitch ? critique : approval
    }
    if (shape.scene) {
      assert.deepEqual(input.proposal, improved)
      assert.equal(input.proctor, approval.challenge)
      assert.equal(search, true)
      return example
    }
    if (shape.verdict) {
      assert.equal(input.proposal, undefined)
      assert.equal(input.proctor, undefined)
      assert.equal(history, undefined)
      return { ...verdict, observation: 'S1' }
    }
    return agree
  }
  const q = await fill(b, '', ask, '', s)
  assert.deepEqual(calls, [
    'Practitioner:',
    'Proctor:',
    'Practitioner:',
    'Proctor:',
    'How',
    'Challenge',
    'Give',
  ])
  assert.equal(q.seminar.turns.filter((t) => t.speaker === 'Proctor').length, 2)
  assert.ok(q.seminar.turns.some((t) => t.text.includes(critique.challenge)))
})
test('proctor stops after two weak proposals even if the reviewer approves a repeated definition', async () => {
  const b = practice(),
    s = seminar('tiny', {}, true)
  let calls = 0
  await assert.rejects(
    fill(
      b,
      '',
      async (task, input, shape) => {
        calls++
        if (shape.stakes) return { ...pitch, decision: input.rule }
        if (shape.challenge) return approval
        assert.fail('weak plan reached writer')
      },
      '',
      s,
    ),
    ProposalRejected,
  )
  assert.equal(calls, 3)
  assert.equal(b.events.length, 0)
  assert.equal(deferCase(b, s), true)
})
test('retrying a failed proctor request keeps the practitioner pitch and does not repeat successful work', async () => {
  const b = practice(),
    s = seminar('tiny', {}, true)
  let calls = 0
  const run = () =>
    fill(
      b,
      '',
      async (task, input, shape) => {
        calls++
        if (calls === 2) throw new ProviderError('timed out')
        if (shape.stakes) return pitch
        if (shape.challenge) return approval
        if (shape.scene) return example
        if (shape.verdict) return { ...verdict, observation: 'S1' }
        return agree
      },
      '',
      s,
    )
  await assert.rejects(run(), ProviderError)
  const q = await run()
  assert.equal(calls, 6)
  assert.equal(q.seminar.turns.filter((t) => t.speaker === 'Practitioner').length, 1)
})

test('a second proctor veto blocks writing even when the proposed decision changed', async () => {
  const b = practice(),
    session = seminar('tiny', {}, true)
  const pitches = [pitch, improved]
  let calls = 0
  const ask = async (task, input, shape) => {
    calls++
    if (shape.stakes) return pitches.shift()
    if (shape.challenge) return critique
    assert.fail('no question should be written')
  }
  await assert.rejects(fill(b, '', ask, '', session), ProposalRejected)
  assert.equal(calls, 4)
  assert.equal(session.turns.filter((t) => t.speaker === 'Proctor').length, 2)
})

import { assistantTurn, validate as validateShape } from './js/provider.js'
import { imageModels, illustrate } from './js/illustrations.js'

test('thinking continuity stays in memory and only follows the same assistant and model', async () => {
  const s = seminar('a')
  const requests = []
  const send = async (_, options) => {
    requests.push(JSON.parse(options.body))
    return Response.json({
      choices: [
        {
          message: {
            content: '{"clue":"Tracks under the bridge"}',
            reasoning_details: [{ data: 'opaque-test' }],
          },
        },
      ],
    })
  }
  const ask = (model) => provider({ url: routerURL, model, thinking: true }, '', { calls: 0, ms: 0 }, send, s)
  const plan = await ask('a')('plan', {}, { clue: 'string' })
  const history = [assistantTurn(plan), { role: 'user', content: 'revise' }]
  await ask('a')('plan', {}, { clue: 'string' }, false, history)
  await ask('b')('plan', {}, { clue: 'string' }, false, history)
  assert.equal(requests[1].messages[2].reasoning_details[0].data, 'opaque-test')
  assert.equal(requests[2].messages[2].reasoning_details, undefined)
  assert.ok(!JSON.stringify(s).includes('opaque-test'))
})
test('truncated thinking retries with thinking off and accepts wrapped structured output', async () => {
  const settings = { url: routerURL, model: 'tiny', thinking: true }
  const calls = []
  const ask = provider(settings, '', { calls: 0, ms: 0 }, async (_, options) => {
    calls.push(JSON.parse(options.body))
    return Response.json({
      choices: [
        calls.length === 1
          ? { finish_reason: 'length' }
          : { message: { content: '<think>discard {"ok":false}</think> Final: {"ok":true}' } },
      ],
    })
  })
  assert.deepEqual(await ask('check', {}, { ok: 'boolean' }), { ok: true })
  assert.deepEqual(
    calls.map((c) => c.reasoning.enabled),
    [true, false],
  )
  assert.equal(settings.thinking, true)
})
test('format rotation avoids the last five cases on a concept', () => {
  const b = practice()
  b.pool = []
  const sequence = []
  for (let i = 0; i < 22; i++) {
    const item = specify(b, b.concepts[0])
    assert.ok(!sequence.slice(-5).includes(item.format))
    sequence.push(item.format)
    b.pool.push({ ...item, id: 0 })
  }
  assert.equal(new Set(sequence).size, 10)
})
test('illustrations only accept inline raster output from the chosen image model', async () => {
  const rows = imageModels(
    ['image', 'text'].map((id) => ({
      id,
      architecture: { input_modalities: ['text'], output_modalities: [id] },
    })),
  )
  assert.deepEqual(rows, [{ label: 'image', value: 'image|image' }])
  const metrics = { calls: 0, ms: 0, priced: 0, cost: 0 }
  const run = (src) =>
    illustrate(
      rows[0].value,
      { q: 'case', why: 'why' },
      'test',
      metrics,
      new AbortController().signal,
      async (url, opts) => {
        assert.equal(url, routerURL)
        assert.deepEqual(JSON.parse(opts.body).modalities, ['image'])
        return Response.json({
          usage: { cost: 0.01 },
          choices: [{ message: { images: [{ image_url: { url: src } }] } }],
        })
      },
    )
  await assert.rejects(run('https://example.com/image.png'), /No usable/)
  const result = await run('data:image/png;base64,QUJD')
  assert.equal(result.cost, 0.01)
  assert.equal(metrics.calls, 2)
})

import { reframe, validate as validateReply } from './js/engine.js'
test('a new application resets blocked planning without losing focus or learner evidence', () => {
  const b = practice(),
    s = seminar()
  s.concept = b.concepts[0]
  s.spec = specify(b, s.concept)
  const format = s.spec.format
  s.rounds = [{}, {}]
  s.history = [{ role: 'user', content: 'old' }]
  reframe(s, 'The clue is missing.')
  assert.notEqual(s.spec.format, format)
  assert.equal(s.concept, b.concepts[0])
  assert.equal(s.rounds, undefined)
  assert.equal(b.events.length, 0)
  assert.match(s.recovery, /missing/)
})
test('malformed output names the field, the row and what arrived instead', () => {
  assert.throws(
    () => validateShape({ status: 'UNKNOWN', extra: 1 }, { status: ['SUPPORTED', 'AMBIGUOUS'] }),
    /status must be one of SUPPORTED, AMBIGUOUS, got a string of 7 characters starting "UNKNOWN"; reply remove extra field extra/,
  )
  assert.throws(
    () =>
      validateShape({ items: [{ name: 'ok' }, { name: 5 }] }, { items: { max: 3, items: { name: 'string' } } }),
    /items\[1\]\.name must be a nonempty string up to 600 characters, got number 5/,
  )
  assert.throws(() => validateShape('nope', { a: 'string' }), /reply expected one JSON object, got a string/)
})
test('long evidence and extended scene survive planning, review and explanation', async () => {
  const clue = 'Both parcels are released at the same height. '.repeat(16)
  validateReply({ clue, scene: clue, hint: clue }, { clue: 'string', scene: 'string', hint: 'string' })
  const b = practice()
  const q = await generate(b, b.concepts[0], '', async (task, input, shape) => {
    if (shape.scene) return { ...example, scene: clue + example.scene }
    if (shape.verdict) return { ...verdict, observation: 'S1' }
    return agree
  })
  assert.ok(q.q.length > 600)
})
test('a refill budget stops requests before another charge, including provider retries', async () => {
  for (const allowance of [{ remaining: 1 }, { remaining: 4, limit: 0.01, spent: 0 }]) {
    let calls = 0
    const ask = provider(
      {},
      '',
      { calls: 0, ms: 0, cost: 0, priced: 0 },
      async () => {
        calls++
        return Response.json({ usage: { cost: 0.02 }, choices: [{ message: { content: 'invalid' } }] })
      },
      null,
      { allowance },
    )
    await assert.rejects(ask('test', {}, { ok: 'boolean' }), /limit reached/)
    assert.equal(calls, 1)
  }
})

import { evidenceFor } from './js/reasoning.js'
test('context stays in the book, prefers linked passages and expands only when needed', () => {
  const concepts = [
    'Electron charge',
    'Charge transfer',
    'Electrical neutrality',
    'Electron affinity',
    'Electron detector',
  ].map((name, id) => ({ id, name, rule: name, quote: name + ' fact', links: [] }))
  concepts[0].links = [1, 2]
  concepts[4].source = 'unrelated'
  const b = { concepts }
  assert.deepEqual(
    evidenceFor(b, concepts[0]).support.map((s) => s.name),
    ['Charge transfer', 'Electrical neutrality'],
  )
  assert.equal(evidenceFor(b, concepts[0], true).support.length, 3)
})

test('proctor and reviewer use app-owned evidence without transcribing any excerpts', async () => {
  const s = seminar('tiny', {}, true),
    b = practice()
  const q = await generate(
    b,
    b.concepts[0],
    '',
    async (task, input, shape) => {
      if (shape.stakes) return improved
      if (shape.challenge) {
        assert.equal(shape.evidence, undefined)
        assert.equal(input.targetQuote, b.concepts[0].quote)
        return approval
      }
      if (shape.scene) {
        assert.equal(input.contract.evidence, b.concepts[0].quote)
        return { ...example, scene: 'Mira checks the clock. ' + example.scene }
      }
      if (shape.verdict) {
        assert.deepEqual(shape.observation, ['S1', 'S2', 'NONE'])
        assert.equal(input.scene.S2, example.scene)
        assert.equal(input.contract, undefined)
        return { observation: 'S2', verdict: 'FALSE', reason: verdict.reason }
      }
      return agree
    },
    '',
    s,
  )
  assert.ok(
    q.seminar.turns.some((t) => t.speaker === 'Practical check' && t.text.includes('S2 · ' + example.scene)),
  )
})

test('antenna approval without a result gets a scene repair, preserving the decision and rerunning the blind check', async () => {
  const b = practice()
  const c = {
    id: 0,
    links: [],
    name: 'Electron negative charge',
    rule: 'Electrons carry negative charge.',
    quote: 'Electrons carry negative charge.',
  }
  b.concepts = [c]
  const plan = {
    decision: 'Should Bugs accept the positive label?',
    clue: 'Only electrons were sampled from the antenna.',
    stakes: 'A mislabeled sample.',
  }
  const draft = {
    use: 'Label the collected sample',
    scene: 'Bugs samples particles from an antenna and runs a particle identification test.',
    claim: 'Bugs should label the collected particles positive.',
    context: 'antenna sample',
  }
  const s = seminar('tiny', {}, true)
  const stages = []
  const run = () =>
    generate(
      b,
      c,
      '',
      async (task, input, shape) => {
        stages.push(task.split(' ')[0])
        if (task.startsWith('Repair:')) {
          assert.deepEqual(Object.keys(shape), ['scene'])
          assert.equal(input.draft.claim, draft.claim)
          return { scene: draft.scene + ' ' + plan.clue }
        }
        if (shape.stakes) return plan
        if (shape.challenge)
          return {
            ...approval,
            inference: 'The particles carry negative charge.',
            change: 'A different particle identification would remove this evidence.',
          }
        if (shape.scene) return draft
        if (shape.verdict) {
          assert.equal(input.contract, undefined)
          assert.equal(input.claim, draft.claim)
          if (!Object.values(input.scene).includes(plan.clue))
            return { ...verdict, verdict: 'MISSING', reason: 'Test result missing.' }
          return {
            ...verdict,
            reason: 'Electrons are negative.',
            observation: 'S2',
            decision: 'label the collected particles positive',
          }
        }
        return { ...agree, why: 'Electrons are negative.' }
      },
      '',
      s,
    )
  await assert.rejects(run(), /MISSING/)
  const q = await run()
  assert.equal(q.claim, draft.claim)
  assert.deepEqual(stages, ['Practitioner:', 'Proctor:', 'How', 'Challenge', 'Repair:', 'Challenge', 'Give'])
  assert.equal(q.seminar.turns.filter((t) => t.speaker === 'Reasoning contract').length, 1)
})

test('claim-only correction keeps scene, and unsupported mechanism discards the approved plan', async () => {
  const b = practice(),
    s = seminar('tiny', {}, true)
  let proposals = 0
  const run = () =>
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input, shape) => {
        if (shape.stakes) {
          if (++proposals === 2) {
            assert.ok(input.avoid[0].includes(pitch.decision))
            assert.match(input.focus, /relaxed/)
            return improved
          }
          return pitch
        }
        if (shape.challenge) return approval
        if (task.startsWith('Repair:')) {
          assert.deepEqual(Object.keys(shape), ['claim'])
          return { claim: example.claim }
        }
        if (shape.scene)
          return proposals === 1
            ? { ...example, claim: example.claim + ' Because the atlas weighs more.' }
            : { ...example, scene: 'Two loads start at the same height in a vacuum drop experiment.' }
        if (shape.verdict) {
          if (proposals === 1) assert.equal(input.scene.S1, example.scene)
          return proposals === 1
            ? { ...verdict, verdict: 'UNSUPPORTED', reason: 'Unsupported mechanism' }
            : { ...verdict, observation: 'S1' }
        }
        return agree
      },
      '',
      s,
    )
  await assert.rejects(run(), /gives away/)
  await assert.rejects(run(), /UNSUPPORTED/)
  assert.equal(s.rounds, undefined)
  await run()
  assert.equal(proposals, 2)
  assert.equal(b.events.length, 0)
})

test('a revealing hint costs only a hint call and preserves the approved explanation', async () => {
  const b = practice(),
    s = seminar('tiny', {}, true)
  let calls = 0
  const run = () =>
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input, shape) => {
        calls++
        if (calls === 6) {
          assert.deepEqual(Object.keys(shape), ['hint'])
          return { hint: agree.hint }
        }
        if (shape.stakes) return improved
        if (shape.challenge) return approval
        if (shape.scene) return example
        if (shape.verdict) return { ...verdict, observation: 'S1' }
        return { ...agree, hint: example.claim }
      },
      '',
      s,
    )
  await assert.rejects(run(), /hint reveals/)
  const q = await run()
  assert.equal(calls, 6)
  assert.equal(q.hint, agree.hint)
  assert.ok(q.why.includes(agree.why))
})

test('physical emitters and reading references are distinct', () => {
  assert.equal(refersToReading("The source's label shows β−."), false)
  assert.equal(refersToReading('The source emits a beam.'), false)
  assert.equal(refersToReading('The source states that electrons are negative.'), true)
  assert.equal(refersToReading("The source's author argues otherwise."), true)
})
test('a positive review cannot use a copied conclusion or missing observation', async () => {
  for (const observation of ['S2', 'NONE']) {
    const b = practice(),
      s = seminar('tiny', {}, true)
    await assert.rejects(
      generate(
        b,
        b.concepts[0],
        '',
        async (task, input, shape) => {
          if (shape.stakes) return improved
          if (shape.challenge) return approval
          if (shape.scene) return { ...example, scene: example.scene + ' ' + example.claim }
          if (shape.verdict) return { observation, verdict: 'FALSE', reason: 'Same acceleration.' }
          assert.fail('unsupported verdict reached feedback')
        },
        '',
        s,
      ),
      /MISSING/,
    )
    assert.equal(s.patch.field, 'scene')
    assert.equal(s.rounds.length, 1)
  }
})
test('thin evidence with linked facts uses flexible framing and avoids copying earlier cases into planning', async () => {
  const b = practice(),
    s = seminar('tiny', {}, true)
  const c = {
    id: 0,
    links: [1],
    name: 'Electron charge',
    rule: 'Electrons are negative.',
    quote: 'Elementary particle with negative charge',
  }
  b.concepts = [c, { id: 1, name: 'Electron symbol', quote: 'β− in nuclear reactions', links: [] }]
  b.states[0] = { lastCase: 'Bugs fires one unsplit electron at a rod.', seen: ['rod experiment'] }
  await assert.rejects(
    generate(
      b,
      c,
      '',
      async (task, input) => {
        assert.match(input.focus, /relaxed/)
        assert.deepEqual(input.avoid, ['rod experiment'])
        assert.equal(input.targetQuote, c.quote)
        throw new ProviderError('stop after brief')
      },
      '',
      s,
    ),
    /stop after brief/,
  )
})

import { templates, validatePrompt, configurePrompts, instruction } from './js/prompts.js'
import { stageFor } from './js/console.js'
import { planet } from './js/art.js'
test('editable instructions preserve slots and stage identity and support restoration', () => {
  for (const [k, t] of Object.entries(templates)) validatePrompt(k, t)
  assert.throws(() => validatePrompt('Writer', 'Omit the target'))
  assert.throws(() => validatePrompt('Proctor', ' '))
  try {
    configurePrompts({ Writer: 'Rewrite ' + templates.Writer })
    assert.match(instruction('Writer', { truth: 'TRUE' }), /^Rewrite .*a TRUE conclusion/s)
    assert.equal(stageFor({ use: 'string', scene: 'string' }), 'Writer')
    assert.equal(stageFor({ scene: 'string' }), 'Scene repair')
    assert.equal(stageFor({ challenge: 'string', verdict: [] }), 'Proctor')
  } finally {
    configurePrompts()
  }
  assert.match(instruction('Writer'), /^How do people/)
})
test('old display files migrate and orbital art is deterministic', () => {
  const { interface: face, emphasis, texture, ...old } = defaults('Ivory')
  assert.deepEqual(parseTheme({ version: 1, tokens: old }), defaults('Ivory'))
  assert.equal(planet(6), planet(6))
  assert.notEqual(planet(6), planet(9))
  assert.doesNotMatch(planet(6), /NaN|undefined/)
})

import { composeDisplay, families, generators, instrument } from './js/display.js'
test('1000 compositions respect layout, art, face and whole-display spacing', () => {
  const history = [],
    theme = defaults('Mainframe')
  for (let i = 0; i < 1000; i++) {
    const text = i % 5 ? 'Case ' + i : 'Long '.repeat(100)
    const d = composeDisplay(text, history, theme)
    assert.deepEqual(composeDisplay(text, history, theme), d)
    for (const [field, count] of [
      ['family', 6],
      ['art', 4],
      ['pair', 3],
      ['key', 100],
    ]) {
      assert.ok(!history.slice(-count).some((p) => p[field] === d[field]), field + ' at ' + i)
    }
    history.push(d)
  }
  assert.equal(new Set(history.map((v) => v.family)).size, families.length)
  assert.equal(new Set(history.map((v) => v.art)).size, generators.length)
})
test('every graphic is stable, finite and independent of model calls', () => {
  for (const art of generators) {
    const d = { art, seed: 4294967294 }
    const svg = instrument(d)
    assert.equal(instrument(d), svg)
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|<script|https?:/)
    assert.match(svg, /^<svg/)
  }
})
test('fixed and selected layouts honor preferences and migrate original themes', () => {
  const theme = { ...defaults('Mainframe'), layout: 'Selected', families: ['Blueprint'] }
  const history = []
  for (let i = 0; i < 20; i++) {
    const d = composeDisplay('same', history, theme)
    assert.equal(d.family, i % 2 ? 'Blueprint' : 'Observatory')
    history.push(d)
  }
  assert.equal(
    composeDisplay('new', history, { ...theme, layout: 'Fixed', family: 'Artifact' }).family,
    'Artifact',
  )
  assert.deepEqual(parseTheme({ version: 1, tokens: theme }), theme)
  assert.throws(() => parseTheme({ version: 1, tokens: { ...theme, families: ['invalid'] } }))
  const {
    layout,
    families: ignored,
    edge,
    ambient,
    speed,
    complexity,
    reveal,
    variation,
    ornaments,
    family,
    ...legacy
  } = defaults('Ivory')
  assert.deepEqual(parseTheme({ version: 1, tokens: legacy }), defaults('Ivory'))
})

test('single-family display preferences never exhaust the layout pool', () => {
  for (const layout of ['Fixed', 'Selected']) {
    const history = []
    for (let i = 0; i < 12; i++) {
      const d = composeDisplay('q', history, { ...defaults('Mainframe'), layout, family: 'Minimal' })
      assert.equal(d.family, 'Minimal')
      history.push(d)
    }
  }
})

import { verifiedEncounter, encounterBrief, encounterFor } from './js/encounters.js'
const pairDraft = { ...example, left: 'Simultaneous', right: 'Atlas first' }
const pairReview = {
  ...verdict,
  leftFit: 'SUPPORT',
  rightFit: 'REJECT',
  outcome: 'The loads arrive together.',
}
test('all 39 offline encounters retain distinct scenes and actions', () => {
  const pool = initial({ getItem: () => null }).books.flatMap((b) => b.pool)
  assert.equal(new Set(pool.map((q) => q.encounter.scene)).size, 39)
  for (const { encounter: e } of pool) {
    assert.ok(e.title && e.outcome && e.left && e.right)
    assert.notEqual(e.left, e.right)
  }
  assert.equal(new Set(Array.from({ length: 9 }, (_, i) => encounterBrief(i))).size, 9)
})
test('encounters require distinct contextual actions and a single supported outcome', () => {
  for (const left of ['', 'Atlas FIRST!', 'True', 'Agree', 'x'.repeat(29)])
    assert.equal(verifiedEncounter({ ...pairDraft, left }, pairReview, false), undefined)
  for (const patch of [{ rightFit: 'UNCLEAR' }, { rightFit: 'SUPPORT' }, { outcome: '' }])
    assert.equal(verifiedEncounter(pairDraft, { ...pairReview, ...patch }, false), undefined)
  assert.equal(verifiedEncounter(pairDraft, pairReview, true), undefined)
  assert.ok(
    verifiedEncounter(
      { ...pairDraft, left: pairDraft.right, right: pairDraft.left },
      { ...pairReview, leftFit: 'REJECT', rightFit: 'SUPPORT' },
      true,
    ),
  )
})
test('encounters reuse blind review, and discard ambiguous or vetoed options safely', async () => {
  for (const mode of ['pass', 'ambiguous', 'veto']) {
    const b = practice(),
      s = seminar()
    s.encounters = true
    let calls = 0
    const q = await generate(
      b,
      b.concepts[0],
      '',
      async (task, input, shape) => {
        calls++
        if (shape.scene) {
          assert.ok(shape.left)
          return pairDraft
        }
        if (shape.verdict) {
          assert.equal(input.answer, undefined)
          assert.equal(input.left, pairDraft.left)
          return mode === 'ambiguous' ? { ...pairReview, rightFit: 'SUPPORT' } : pairReview
        }
        if (input.encounter)
          return { ...agree, consistent: mode !== 'veto', takeaway: 'Option-specific explanation.' }
        return agree
      },
      '',
      s,
    )
    assert.equal(calls, mode === 'veto' ? 4 : 3)
    assert.equal(q.a, false)
    assert.equal(!!q.encounter, mode === 'pass')
    assert.equal(encounterFor(q).scene, mode === 'pass' ? example.scene : q.q)
    assert.equal(q.why.includes('Option-specific'), mode === 'pass')
  }
})
