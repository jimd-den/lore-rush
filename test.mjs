import test from 'node:test'
import assert from 'node:assert/strict'
import { counts, day, record, choose, mastery, mark } from './js/learner.js'
import { book, initial } from './js/storage.js'
import { lunar } from './js/starter.js'
import {
  generate,
  verify,
  compile,
  compose,
  fill,
  provider,
  specify,
  passages,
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
  // A malformed step retries itself twice with the reason fed back, then rejects.
  await assert.rejects(ask('', '{"a":"false"}', { a: 'boolean' }))
  assert.deepEqual(await ask('', '```json\n{"a":true}\n```', { a: 'boolean' }), { a: true })
  assert.equal(metrics.cost, 0.4)
})
const belief = { belief: 'More mass means faster fall.' }
const experiment = {
  actor: 'Mira',
  setting: 'Lunar library',
  decision: 'Which book arrives first?',
  action: 'Drop two books down the chute.',
}
const controls = {
  variable: 'Mass',
  required: 'Release at equal height together in a vacuum.',
  variation: 'Open one latch earlier.',
}
const pair = {
  first: 'Both reach the bottom together.',
  second: 'Her heavy atlas will land before the loose page.',
  change: 'Release the page earlier.',
  result: 'The page arrives first.',
}
const checked = { firstTrue: true, secondTrue: false, decidable: true, changeWorks: true }
function planning(task) {
  if (task.startsWith('Propose two')) return pair
  if (task.startsWith('Check both')) return checked
  if (task.startsWith('What assumption')) return belief
  if (task.startsWith('What practical')) return experiment
  if (task.startsWith('What conditions')) return controls
  if (task.startsWith('What relationship'))
    return { mapped: false, evidence: 'none', detail: 'none', relationship: 'No connection' }
}
const approval = {
  faithful: true,
  applied: true,
  grounded: true,
  critique: 'The constraint matters.',
  question: 'What if it changes?',
}

test('eleven narrow calls and a blind verdict before feedback', async () => {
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
        return { belief: 'Plants can grow without light.' }
      case 4:
        assert.match(input.belief, /without light/)
        return {
          actor: 'Grower',
          setting: 'Garden',
          decision: 'Where to grow?',
          action: 'Block the sunlight.',
        }
      case 5:
        assert.equal(input.action, 'Block the sunlight.')
        return { variable: 'Lighting', required: 'No artificial light', variation: 'Restore sunlight.' }
      case 6:
        return {
          first: 'No glucose is produced.',
          second: 'More water will keep photosynthesis running.',
          change: 'Restore light.',
          result: 'Glucose production can resume.',
        }
      case 7:
        assert.equal(input.answer, undefined)
        return checked
      case 8:
        assert.equal(input.plan.controls.required, 'No artificial light')
        assert.doesNotMatch(task, /FALSE/)
        assert.equal(input.prediction, 'More water will keep photosynthesis running.')
        return {
          scene: 'A grower seals a greenhouse in darkness.',
          claim: 'More water will keep photosynthesis running.',
          context: 'garden',
        }
      case 9:
        return approval
      case 10:
        assert.equal(input.answer, undefined)
        return { answer: false, clear: true, duplicate: false }
      case 11:
        return { supported: false, hint: 'energy', why: source }
    }
  }
  const q = await fill(b, '', ask)
  assert.equal(steps.length, 11)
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
      if (planning(task)) return planning(task)
      if (task.startsWith('Invent')) {
        answer = input.prediction === pair.first
        return {
          scene: 'Mira drops a coin and leaf together in a vacuum.',
          claim: 'It falls more slowly than a coin released alongside it.',
          context: 'mars',
        }
      }
      if (task.startsWith('Review')) return approval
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
    if (planning(task)) return planning(task)
    if (task.startsWith('Invent')) {
      assert.equal(input.world, 'library of secrets')
      target = input.prediction === pair.first
      return {
        context: 'sealed chamber',
        scene: 'The library seals a scroll and a heavy book inside a vacuum display.',
        claim: 'Dropped together from rest at equal height, the book hits first.',
      }
    }
    if (task.startsWith('Review')) return approval
    assert.equal(input.world, undefined)
    return task.startsWith('Is the')
      ? { answer: target, clear: true, duplicate: false }
      : { supported: false, hint: 'Consider air.', why: 'Equal acceleration.' }
  })
  assert.equal(q.a, false)
})
test('an unrelated scenario cannot pass even if the model endorses it', async () => {
  const b = { ...lunar, level: 0, states: {}, serial: 0 }
  await assert.rejects(
    fill(
      b,
      '',
      async (task) =>
        planning(task) ?? {
          context: 'desert',
          scene: 'In a desert far away.',
          claim: 'A meteorite from outer space hit the Earth’s surface and caused a global winter.',
        },
    ),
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
    if (planning(task)) return planning(task)
    if ('quote' in shape) {
      compiles++
      if (!input.source.includes('Zebra'))
        return { name: 'x', rule: 'y', conditions: 'z', quote: 'not in source at all', related: '-' }
      return {
        name: 'Filtration',
        rule: 'A zebra mussel filters up to one liter daily.',
        conditions: 'In water',
        quote: 'Zebra mussels filter up to one liter of water per day',
        related: '-',
      }
    }
    if ('trap' in shape) return { trap: 'Mussels barely filter.' }
    if ('scene' in shape)
      return {
        context: 'harbor',
        scene: 'A harbor keeper needs two liters filtered daily.',
        claim: 'A single zebra mussel can manage that volume.',
      }
    if ('applied' in shape) return approval
    if ('answer' in shape) return { answer: false, clear: true, duplicate: false }
    if ('hint' in shape)
      return { supported: false, hint: 'Think volume.', why: 'It filters a liter daily. Colonies add up.' }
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
      if (task.startsWith('Review')) return approval
      if (planning(task)) return planning(task)
      if (task.startsWith('Invent')) {
        inventTask = task
        return {
          context: 'sealed chamber',
          scene: 'The library seals a scroll and a heavy book inside a vacuum display.',
          claim: 'Dropped together from rest at equal height, the book hits first.',
        }
      }
      return task.startsWith('Is the')
        ? { answer: false, clear: true, duplicate: false }
        : { supported: false, hint: 'Consider air.', why: 'Equal acceleration.' }
    },
    rejectionGuidance('Verdict mismatch'),
  )
  assert.match(inventTask, /previous attempt was rejected: the judge ruled the opposite truth value/)
  assert.equal(q.a, false)
})

test('the writer receives the previous draft and critique while the blind judge sees neither', async () => {
  const b = { ...lunar, level: 0, states: {}, serial: 0 }
  const session = seminar('test-model')
  const first = { scene: 'Mira stands in a vacuum chamber.', claim: 'She says heavier objects fall faster.' }
  const next = {
    scene: 'Mira opens the library vacuum display’s paired latches at equal height.',
    claim: 'The heavy atlas lands before the loose page.',
  }
  const requests = []
  const ask = provider({ model: 'test-model' }, 'secret', { calls: 0, ms: 0 }, async (_, opts) => {
    const { messages } = JSON.parse(opts.body)
    requests.push(messages)
    const replies = [
      belief,
      experiment,
      controls,
      pair,
      checked,
      { context: 'display', ...first },
      {
        ...approval,
        grounded: false,
        critique: 'Mira only recites a rule.',
        question: 'Which library mechanism causes the drop?',
      },
      { ...experiment, action: 'Open paired display latches.' },
      controls,
      pair,
      checked,
      { context: 'library', ...next },
      approval,
      { answer: false, clear: true, duplicate: false },
      { supported: false, hint: 'Consider drag.', why: 'Both accelerate equally.' },
    ]
    return {
      ok: true,
      json: () => ({ choices: [{ message: { content: JSON.stringify(replies[requests.length - 1]) } }] }),
    }
  })
  const run = () => fill(b, 'characters=Mira, locations=library', ask, '', session)
  await assert.rejects(run(), /mechanism/)
  const q = await run()
  assert.equal(b.serial, 1)
  assert.equal(q.q, next.scene + ' ' + next.claim)
  assert.match(requests[8][1].content, /mechanism/)
  assert.match(requests[11][1].content, /paired display/)
  assert.equal(requests.filter((r) => r[0].content.startsWith('What assumption')).length, 1)
  assert.deepEqual(
    requests[11].map((m) => m.role),
    ['system', 'user', 'assistant', 'user'],
  )
  assert.equal(JSON.parse(requests[11][2].content).claim, first.claim)
  assert.match(requests[11][3].content, /mechanism/)
  assert.equal(requests[13].length, 2)
  assert.doesNotMatch(JSON.stringify(requests[13]), /mechanism|plausible but FALSE/)
  assert.doesNotMatch(JSON.stringify(q.seminar), /secret/)
  assert.ok(q.seminar.turns.some((t) => t.speaker === 'Revision' && t.text === q.q))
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
        if (planning(task)) return planning(task)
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
      async (task) =>
        planning(task) ?? {
          scene: 'Mira is carrying a heavy book up a flight of steps in a vacuum chute.',
          claim: 'More mass means faster fall in a vacuum.',
          context: 'Library chute',
        },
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
    generate(
      b,
      b.concepts[0],
      'characters=Mira',
      async (task) =>
        planning(task) ?? {
          scene:
            'Mira is carrying a heavy book in a vacuum chute and trying to return it to the Lunar library.',
          claim: 'Mira will return the heavy book faster than a lighter book.',
          context: 'Lunar library',
        },
    ),
    /stay equal/,
  )
})

test('a repeated off-topic draft gets a different challenge with the actual principle and world', async () => {
  const b = { ...lunar, states: {}, level: 0.2, serial: 0 }
  const session = seminar()
  const run = () =>
    generate(
      b,
      b.concepts[0],
      'Mira in a vacuum chute',
      async (task) =>
        planning(task) ?? {
          scene: 'Mira is carrying a heavy book up a steep staircase at the Lunar library.',
          claim: 'Mira will return the book in the same amount of time as a lighter book.',
          context: 'Staircase',
        },
      '',
      session,
    )
  await assert.rejects(run(), /No shared topic/)
  await assert.rejects(run(), /No shared topic/)
  assert.match(session.history.at(-1).content, /identical draft/)
  assert.match(session.history.at(-1).content, /uniform gravitational field/)
  assert.match(session.history.at(-1).content, /vacuum chute/)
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
  scene: 'Mira opens paired latches in the vacuum chute at the same height.',
  claim: 'Her heavy atlas will land before the loose page.',
  context: 'library chute',
}
const agree = {
  hint: 'Compare initial conditions.',
  why: 'Gravity accelerates them equally.',
  supported: false,
}
const verdict = { clear: true, duplicate: false, answer: false }
function practice() {
  return { ...lunar, serial: 0, states: {}, level: 0.2, events: [], recent: [] }
}
test('changing labels does not pass the revisit review when the decision is unchanged', async () => {
  const b = practice()
  record(b, b.pool[0], false, false, 0)
  const session = seminar()
  let compared = false
  await assert.rejects(
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input) => {
        if (task.startsWith('What practical')) assert.equal(input.avoid[0], b.pool[0].q)
        if (planning(task)) return planning(task)
        if (task.startsWith('Invent')) return example
        assert.equal(input.priorCases[0], b.pool[0].q)
        compared = true
        return {
          ...approval,
          newSetting: true,
          newDecision: false,
          newAction: false,
          contrast: 'Still a race between two objects.',
        }
      },
      '',
      session,
    ),
    /Still a race/,
  )
  assert.ok(compared)
  assert.ok(session.plan.assumption)
  assert.equal(session.plan.experiment, undefined)
})
test('a control repair preserves the assumption and action, and agreement is checked independently', async () => {
  const b = practice(),
    session = seminar()
  let assumptions = 0,
    experiments = 0,
    conditions = 0,
    writes = 0
  const run = () =>
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input) => {
        if (task.startsWith('What assumption')) assumptions++
        if (task.startsWith('What practical')) experiments++
        if (task.startsWith('What conditions')) conditions++
        if (planning(task)) return planning(task)
        if (task.startsWith('Invent')) {
          writes++
          return writes === 1
            ? {
                ...example,
                scene: 'Mira moves a heavy atlas through a vacuum chute.',
                claim: 'It arrives faster than a page.',
              }
            : example
        }
        if (task.startsWith('Review')) return approval
        if (task.startsWith('Is the')) return verdict
        assert.equal(input.answer, undefined)
        return { ...agree, supported: true }
      },
      '',
      session,
    )
  await assert.rejects(run(), /stay equal/)
  await assert.rejects(run(), /disagree/)
  assert.deepEqual([assumptions, experiments, conditions], [1, 1, 2])
  assert.equal(session.verified, undefined)
})
test('a verdict mismatch repairs only the prediction and malformed feedback retries only feedback', async () => {
  const b = practice(),
    session = seminar()
  let wrote = 0,
    checked = 0,
    explained = 0
  const run = () =>
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input) => {
        if (planning(task)) return planning(task)
        if (task.startsWith('Invent')) {
          wrote++
          return { ...example, claim: 'Both reach the bottom together.' }
        }
        if (task.startsWith('Review')) return approval
        if (task.startsWith('Is the')) return { ...verdict, answer: checked++ === 0 }
        if (!explained++) throw Error('Malformed model output')
        return agree
      },
      '',
      session,
    )
  await assert.rejects(run(), /Verdict mismatch/)
  await assert.rejects(run(), /Malformed model output/)
  const q = await run()
  assert.equal(q.q, example.scene + ' ' + example.claim)
  assert.deepEqual([wrote, checked, explained], [1, 2, 2])
})
test('a valid conceptual analogy without shared vocabulary can pass using quoted evidence', async () => {
  const b = practice()
  const draft = {
    scene: 'Two dancers on an airless stage let go of a silk scarf and a stone side by side.',
    claim: 'The stone touches down first.',
    context: 'theater',
  }
  const q = await generate(b, b.concepts[0], '', async (task, input) => {
    if (task.startsWith('What relationship'))
      return {
        mapped: true,
        evidence: 'regardless of mass',
        detail: 'a silk scarf and a stone',
        relationship: 'Their different weights do not affect acceleration.',
      }
    if (planning(task)) return planning(task)
    if (task.startsWith('Invent')) return draft
    if (task.startsWith('Review')) return approval
    if (task.startsWith('Is the')) return verdict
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
      if (task.startsWith('Invent')) {
        assert.match(input.writingStyle, /familiar words/)
        assert.doesNotMatch(JSON.stringify(input), /quiet voice/)
        return example
      }
      if (task.startsWith('Give a non')) {
        assert.equal(input.writingStyle, cfg.answerCustom)
        return agree
      }
      assert.equal(input.writingStyle, undefined)
      return planning(task) || (task.startsWith('Review') ? approval : verdict)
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

test('placeholder conditions fall back to the exact passage, including in the writer request', async () => {
  const b = practice()
  const session = seminar()
  await generate(
    b,
    b.concepts[0],
    '',
    async (task, input) => {
      if (task.startsWith('What conditions'))
        return { variable: 'mass', required: 'passage', variation: 'decision' }
      if (planning(task)) return planning(task)
      if (task.startsWith('Invent')) {
        assert.equal(input.plan.controls.required, b.concepts[0].quote)
        return example
      }
      if (task.startsWith('Review')) return approval
      if (task.startsWith('Is the')) return verdict
      return agree
    },
    '',
    session,
  )
  assert.ok(session.turns.some((t) => t.speaker === 'Source fallback'))
})

import { classify, resolveContract, memory } from './js/contracts.js'

function prepared(ordinal = 0) {
  return {
    ...seminar(),
    brief: { passage: lunar.concepts[0].quote, misconception: lunar.concepts[0].trap },
    spec: { ordinal },
    plan: { experiment, controls, assumption: belief },
  }
}
test('truth is assigned only after blind verification, independent of outcome order', async () => {
  for (const reverse of [false, true]) {
    const s = prepared()
    const contract = await resolveContract(
      s,
      async (task, input) => {
        assert.equal(s.spec.answer, undefined)
        if (task.startsWith('Propose'))
          return reverse ? { ...pair, first: pair.second, second: pair.first } : pair
        assert.deepEqual(Object.keys(input).sort(), [
          'change',
          'first',
          'result',
          'scene',
          'second',
          'source',
        ])
        return { ...checked, firstTrue: !reverse, secondTrue: reverse }
      },
      () => {},
    )
    assert.equal(contract.correct, pair.first)
    assert.equal(contract.incorrect, pair.second)
    assert.equal(s.spec.answer, false)
  }
  assert.equal(classify({ ...checked, changeWorks: false }), null)
  assert.equal(classify({ ...checked, secondTrue: true }), null)
  assert.equal(classify({ ...checked, decidable: false }), null)
})
test('a failed counterfactual retains the plan and cannot reach the writer', async () => {
  const b = practice(),
    session = seminar()
  const run = () =>
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input) => {
        if (task.startsWith('Check both')) return { ...checked, changeWorks: false }
        if (task.startsWith('Invent')) assert.fail('An invalid pair was rendered')
        return planning(task)
      },
      '',
      session,
    )
  await assert.rejects(run(), /Change one decisive/)
  assert.ok(session.plan.controls)
  assert.equal(session.pair, undefined)
  assert.equal(session.spec.answer, undefined)
  assert.equal(session.pairRepair.previous.first, pair.first)
  const calls = []
  await resolveContract(
    session,
    async (task, input) => {
      calls.push(task)
      assert.equal(input.first, pair.first)
      assert.equal(input.second, pair.second)
      return task.startsWith('Change only') ? { change: pair.change, result: pair.result } : checked
    },
    () => {},
  )
  assert.equal(calls.length, 2)
  assert.match(calls[0], /^Change only/)
  assert.match(calls[1], /^Check both/)
  const saved = JSON.parse(JSON.stringify(b))
  assert.equal(memory(saved, b.concepts[0], '', session.spec).mistakes.length, 1)
  assert.equal(memory(saved, b.concepts[0], 'another world', session.spec).mistakes.length, 0)
})
test('a variable naming the actor reopens controls only', async () => {
  const s = prepared()
  s.plan.controls = { ...controls, variable: experiment.actor }
  await assert.rejects(
    resolveContract(
      s,
      () => assert.fail('invalid controls'),
      () => {},
    ),
    /variable/,
  )
  assert.equal(s.plan.controls, undefined)
  assert.equal(s.plan.experiment, experiment)
  assert.match(s.revision.objection, /actor/)
})
test('identical predictions and inert changes fail before rendering', async () => {
  for (const bad of [
    { ...pair, second: pair.first.toUpperCase() },
    { ...pair, result: pair.first },
    { ...pair, result: pair.change },
  ]) {
    const s = prepared()
    await assert.rejects(
      resolveContract(
        s,
        async (task) => (task.startsWith('Propose') ? bad : checked),
        () => {},
      ),
      /different outcomes|condition/,
    )
    assert.equal(s.contract, undefined)
  }
})
function familiar() {
  const b = practice()
  b.pool = [
    ...b.pool,
    {
      ...b.pool[0],
      world: '',
      kind: 'application',
      contract: {
        ...experiment,
        ...controls,
        correct: pair.first,
        incorrect: pair.second,
        misconception: b.concepts[0].trap,
      },
    },
  ]
  record(b, b.pool[0], b.pool[0].a, false, 0)
  record(b, b.pool[1], b.pool[1].a, false, 1)
  return b
}
test('fast path retrieves a saved example but retains counterfactual, novelty and final checks', async () => {
  const b = familiar(),
    s = seminar(),
    tasks = []
  const q = await generate(
    b,
    b.concepts[0],
    '',
    async (task, input) => {
      tasks.push(task)
      if (task.startsWith('Adapt')) {
        assert.equal(input.examples[0].outcome, pair.first)
        return { ...experiment, ...controls }
      }
      if (planning(task)) return planning(task)
      if (task.startsWith('Invent')) return example
      if (task.startsWith('Review'))
        return {
          ...approval,
          contrast: 'Different task.',
          newAction: true,
          newDecision: true,
          newSetting: true,
        }
      if (task.startsWith('Is the')) return verdict
      return agree
    },
    '',
    s,
  )
  assert.equal(q.seminar.path, 'Fast')
  assert.equal(q.contract.incorrect, pair.second)
  assert.equal(tasks.length, 7)
  assert.ok(tasks.some((t) => t.startsWith('Check both')))
  assert.ok(tasks.some((t) => t.startsWith('Is the claim')))
})
test('fast failures escalate, and new deep plans see the prior failure', async () => {
  const b = familiar(),
    s = seminar()
  await assert.rejects(
    generate(b, b.concepts[0], '', async () => ({ ...experiment, ...controls, variable: 'Mira' }), '', s),
    /variable/,
  )
  assert.equal(s.path, 'Deep')
  assert.equal(s.plan.experiment, undefined)
  const fresh = seminar()
  await assert.rejects(
    generate(
      b,
      b.concepts[0],
      '',
      async (task, input) => {
        if (task.startsWith('What assumption')) return belief
        assert.match(input.memory.mistakes[0].reason, /variable/)
        throw Error('stop here')
      },
      '',
      fresh,
    ),
    /stop here/,
  )
  assert.equal(fresh.path, 'Deep')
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
test('half-carrot case reframes unsupported behavior as classification before drafting', async () => {
  const s = prepared()
  s.brief.passage = 'A quantum is the smallest discrete unit allowed in an exchange.'
  s.plan.experiment = {
    actor: 'Clerk',
    setting: 'Market',
    decision: 'Predict payment acceptance',
    action: 'Offer a half-carrot.',
  }
  const rejected = {
    first: 'The seller accepts.',
    second: 'The seller refuses.',
    change: 'If it is not discrete, the prediction changes.',
    result: 'The seller refuses.',
  }
  await assert.rejects(
    resolveContract(
      s,
      async (task) =>
        task.startsWith('Propose')
          ? rejected
          : { firstTrue: false, secondTrue: false, decidable: false, changeWorks: false },
      () => {},
    ),
    /Neither outcome/,
  )
  assert.equal(s.plan.experiment, undefined)
  assert.equal(s.plan.controls, undefined)
  assert.equal(s.revision.previous.first, rejected.first)
  assert.match(s.revision.objection, /classify/)
  assert.equal(s.spec.answer, undefined)
  s.plan.experiment = {
    actor: 'Clerk',
    setting: 'Market',
    decision: 'Choose a ledger entry',
    action: 'Classify a half-carrot transfer.',
  }
  s.plan.controls = {
    variable: 'Minimum transfer',
    required: 'Only multiples of half a carrot can be transferred.',
  }
  const corrected = {
    first: 'Half a carrot is one quantum.',
    second: 'Half a carrot is two quanta.',
    change: 'Allow multiples of a quarter carrot.',
    result: 'Half a carrot is two quanta.',
  }
  const contract = await resolveContract(
    s,
    async (task, input) => {
      if (task.startsWith('Propose')) return corrected
      assert.equal(input.scene.action, s.plan.experiment.action)
      assert.equal(input.repair, undefined)
      return checked
    },
    () => {},
  )
  assert.equal(contract.correct, corrected.first)
})
test('repeated unsupported change replaces the action instead of looping', async () => {
  const s = prepared()
  const run = () =>
    resolveContract(
      s,
      async (task) => (task.startsWith('Check both') ? { ...checked, changeWorks: false } : pair),
      () => {},
    )
  await assert.rejects(run(), /Change one decisive/)
  assert.ok(s.plan.experiment)
  await assert.rejects(run(), /new action/)
  assert.equal(s.plan.experiment, undefined)
})
test('invalid judge fields get precise feedback and preserve the pair without poisoning memory', async () => {
  const b = practice(),
    s = seminar(),
    requests = []
  const judge = provider(
    {},
    '',
    { calls: 0, ms: 0 },
    async (_, o) => {
      requests.push(JSON.parse(o.body))
      return {
        ok: true,
        json: async () => ({
          choices: [{ message: { content: JSON.stringify({ ...checked, decidable: 'false' }) } }],
        }),
      }
    },
    s,
  )
  const run = () =>
    generate(
      b,
      b.concepts[0],
      '',
      async (task, ...args) => (task.startsWith('Check both') ? judge(task, ...args) : planning(task)),
      '',
      s,
    )
  await assert.rejects(
    run(),
    (e) => e instanceof ProviderError && /decidable must be true or false/.test(e.message),
  )
  assert.equal(requests.length, 3)
  assert.match(requests[1].messages.at(-1).content, /decidable must/)
  assert.deepEqual(s.pair, pair)
  assert.equal(b.failures, undefined)
  assert.equal(s.spec.answer, undefined)
})
test('provider failure during compilation keeps passage and successful extraction for Retry step', async () => {
  const source = 'An exchange allows only whole units.'
  const b = book('Units', source),
    s = seminar()
  let extracted = 0,
    bad = true
  const run = () =>
    fill(
      b,
      '',
      async (task) => {
        if (task.startsWith('Extract')) {
          extracted++
          return { quote: source, rule: source, name: 'Unit' }
        }
        if (task.startsWith('Give one likely')) {
          if (bad) throw new ProviderError('Missing model output')
          return { trap: 'Fractions are allowed' }
        }
        throw new ProviderError('stop after compilation')
      },
      '',
      s,
    )
  await assert.rejects(run(), /Missing model/)
  assert.equal(b.cursor, 0)
  bad = false
  await assert.rejects(run(), /stop after compilation/)
  assert.equal(extracted, 1)
  assert.equal(b.cursor, 1)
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
test('both true replaces predictions, missing conditions reopen controls', async () => {
  for (const both of [true, false]) {
    const s = prepared()
    const run = () =>
      resolveContract(
        s,
        async (task) =>
          task.startsWith('Check both') ? { ...checked, secondTrue: both, decidable: false } : pair,
        () => {},
      )
    await assert.rejects(run(), both ? /Both can hold/ : /starting conditions/)
    assert.ok(s.plan.experiment)
    assert.equal(!!s.plan.controls, both)
    assert.match(s.pairRepair.reason, /pair judge ruled/)
    s.plan.controls = controls
    await assert.rejects(run(), /Replace the decision/)
    assert.equal(s.plan.experiment, undefined)
  }
})
