// Invoke with MODEL and ENDPOINT (OpenAI-compatible); no credentials needed for local servers.
import { ProviderError, provider, verify, generate, seminar } from './js/engine.js'
import { lunar } from './js/starter.js'

export async function benchmark(model, send = fetch) {
  const m = { calls: 0, ms: 0, cost: 0, priced: 0 }
  const ask = provider(
    {
      url: process.env.ENDPOINT || 'https://openrouter.ai/api/v1/chat/completions',
      model,
      temperature: 0.6,
      schema: process.env.SCHEMA === '1',
    },
    process.env.API_KEY,
    m,
    send,
  )
  let accepted = 0,
    correct = 0,
    generated = 0
  const fixtures = process.env.QUICK ? [0, 5, 10, 16].map((i) => lunar.pool[i]) : lunar.pool
  for (const { q, a, id } of fixtures) {
    try {
      const v = await verify(lunar.concepts[id].quote, q, [], ask)
      accepted++
      if (v.answer === a) correct++
    } catch (e) {
      console.error(e.message)
    }
  }
  const verificationMs = m.ms
  const b = { ...lunar, serial: 0, states: {}, level: 0.2 }
  const topics = process.env.QUICK ? b.concepts.slice(0, 1) : b.concepts
  let rounds = 0
  for (const c of topics) {
    const session = seminar(model)
    for (let i = 0; i < 3; i++) {
      rounds++
      try {
        const q = await generate(b, c, process.env.MYTHOS || '', ask, '', session)
        console.log(JSON.stringify(q))
        generated++
        break
      } catch (e) {
        console.error(e.message)
        if (e instanceof ProviderError) throw e
        if (i === 2) console.error(JSON.stringify(session.turns))
      }
    }
  }
  console.log({
    model,
    fixtures: fixtures.length,
    accepted,
    correct,
    verificationMs,
    topics: topics.length,
    rounds,
    generated,
    generationMs: m.ms - verificationMs,
    calls: m.calls,
    reportedCost: m.calls === m.priced ? m.cost : null,
  })
}
if (import.meta.main) {
  if (!process.env.MODEL) throw Error('Specify MODEL')
  await benchmark(process.env.MODEL)
}
