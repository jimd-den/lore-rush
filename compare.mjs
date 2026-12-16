// Run this same harness against both checkouts by setting ENGINE to the engine module URL.
const { provider, generate, seminar, ProviderError } = await import(process.env.ENGINE || './js/engine.js')
const cases = [
  [
    'Unit',
    'A quantum is the smallest discrete unit permitted in an exchange.',
    'Any tiny quantity is a quantum.',
    'A clerk records carrot payments at a market.',
  ],
  [
    'Free fall',
    'In a vacuum, objects released from rest together at equal height land together regardless of mass.',
    'More mass means faster fall.',
    'Mira returns books in a lunar library with a vacuum chute.',
  ],
]
export async function benchmark(model, send = fetch) {
  const rows = []
  const rounds = Number(process.env.ROUNDS || 1)
  if (![1, 2, 3].includes(rounds)) throw Error('ROUNDS must be 1, 2 or 3')
  for (const [name, source, trap, world] of cases) {
    const concept = { id: 0, name, rule: source, source, quote: source, trap, links: [] }
    const book = { concepts: [concept], states: {}, level: 0.2, serial: 0, pool: [] }
    const session = seminar(model),
      m = { calls: 0, ms: 0, cost: 0, priced: 0 }
    const ask = provider(
      { model, url: process.env.ENDPOINT, schema: true, temperature: 0.55 },
      process.env.API_KEY,
      m,
      send,
      session,
    )
    let q,
      error,
      round = 0
    while (!q && round < rounds) {
      round++
      try {
        q = await generate(book, concept, world, ask, '', session)
      } catch (e) {
        error = e.message
        if (e.name !== 'Error' || e instanceof ProviderError) break
      }
    }
    const row = {
      name,
      model,
      accepted: !!q,
      firstPass: !!q && round === 1,
      repairs: round - 1,
      calls: m.calls,
      ms: m.ms,
      cost: m.priced === m.calls ? m.cost : null,
      question: q?.q,
      why: q?.why,
      error: q ? undefined : error,
      strategy: session.spec?.kind,
      source,
      world,
      drafts: session.turns.filter((t) => ['Draft', 'Revision'].includes(t.speaker)).map((t) => t.text),
      decisions: session.turns
        .filter((t) =>
          ['Pair check', 'Critic', 'Repair', 'Source repair', 'Blind check', 'New strategy'].includes(
            t.speaker,
          ),
        )
        .map((t) => t.text),
    }
    rows.push(row)
    console.log(JSON.stringify(row))
  }
  const accepted = rows.filter((r) => r.accepted).length
  const total = (key) => rows.reduce((n, row) => n + row[key], 0)
  console.log(
    JSON.stringify({
      model,
      attempted: rows.length,
      firstPass: rows.filter((r) => r.firstPass).length,
      accepted,
      repairCases: rows.filter((r) => r.repairs).length,
      ms: total('ms'),
      calls: total('calls'),
      callsPerAccepted: accepted ? total('calls') / accepted : null,
      costPerAccepted: accepted && rows.every((r) => r.cost !== null) ? total('cost') / accepted : null,
    }),
  )
  return rows
}
if (import.meta.main) {
  if (!process.env.MODEL || !process.env.ENDPOINT) throw Error('Set MODEL and ENDPOINT')
  await benchmark(process.env.MODEL)
}
