// Reference answers are never included in the model input. null means refuse this pair.
const diagnoses = [
  'SUPPORTED',
  'INSUFFICIENT_EVIDENCE',
  'WRONG_QUESTION_TYPE',
  'UNSUPPORTED_ASSUMPTION',
  'AMBIGUOUS',
  'NO_NATURAL_COUNTERFACTUAL',
]
// Keep the author, intended answer and review history out of this call.
export function judgePair(ask, source, { scene, first, second, change, result }) {
  const changing = change !== undefined
  return ask(
    'Check both alternatives against source and stated facts alone. Exactly one must follow and the other must contradict it. Mark decidable false for missing facts or compatible answers. Never infer personal choices or agreement. ' +
      (changing
        ? 'changeWorks requires one changed input to imply a different result by the same rule. '
        : 'Judge only the two interpretations. ') +
      'Give a status and a short reason naming the decisive fact or missing evidence.',
    { source, scene, first, second, change, result },
    {
      firstTrue: 'boolean',
      secondTrue: 'boolean',
      decidable: 'boolean',
      ...(changing ? { changeWorks: 'boolean' } : {}),
      status: changing ? diagnoses : diagnoses.slice(0, -1),
      reason: 'string',
    },
  )
}

export function classify(v, changing = true) {
  if (
    !v.decidable ||
    v.firstTrue === v.secondTrue ||
    (changing && !v.changeWorks) ||
    v.status !== 'SUPPORTED'
  )
    return null
  return v.firstTrue ? 'first' : 'second'
}

import { provider } from './js/engine.js'
const fall =
  'In a vacuum, objects released together from rest at equal heights fall together regardless of mass. An earlier release gives an object a head start.'
const lift =
  'At equal volume, a lower density fluid has less mass. At equal density, doubling volume doubles mass.'
const fare = 'Each paying adult may bring one child for free. Each extra child needs a ticket.'
const evidence =
  'A preserved footprint proves prior presence. Without a date or independent evidence it cannot establish when the visitor arrived.'
const rows = [
  [
    fall,
    'Two parcels of unequal mass are released together from rest at the same height in a vacuum.',
    'They land together.',
    'The heavy one lands first.',
    'Release the heavy parcel a second earlier.',
    'The heavy one lands first.',
    'first',
  ],
  [
    lift,
    'A and B each fill a liter bottle. A is denser than B.',
    'B has more mass.',
    'A has more mass.',
    'Make the densities equal.',
    'The masses match.',
    'second',
  ],
  [
    fare,
    'Two paying adults travel with three children.',
    'One child needs a ticket.',
    'All three children ride free.',
    'Add one paying adult.',
    'All three children ride free.',
    'first',
  ],
  [
    evidence,
    'A scout finds an undated footprint and no other clues.',
    'The print proves the visitor arrived today.',
    'The visitor could have arrived earlier.',
    'Add a dated recording of the print being made today.',
    'The date of the visit is now known.',
    'second',
  ],
  [
    fall,
    'Two balls of unknown starting height fall in a vacuum.',
    'They land together.',
    'One lands earlier.',
    'Release both together from rest at equal heights.',
    'They land together.',
    null,
  ],
  [
    fare,
    'A paying adult travels with two children.',
    'One child needs a ticket.',
    'Both ride free.',
    'Change the color of their clothes.',
    'Both ride free.',
    null,
  ],
]
export async function benchmark(model, send = fetch) {
  const metrics = { calls: 0, ms: 0, cost: 0, priced: 0 }
  const ask = provider(
    {
      url: process.env.ENDPOINT || 'https://openrouter.ai/api/v1/chat/completions',
      model,
      schema: process.env.SCHEMA === '1',
    },
    process.env.API_KEY,
    metrics,
    send,
  )
  let correct = 0,
    unsafe = 0,
    rejectedValid = 0,
    errors = 0
  for (const [source, scene, first, second, change, result, expected] of rows) {
    try {
      const actual = classify(await judgePair(ask, source, { scene, first, second, change, result }))
      if (actual === expected) correct++
      else if (actual !== null) unsafe++
      else rejectedValid++
      console.log({ expected, actual })
    } catch (e) {
      errors++
      console.error(e.message)
    }
  }
  const { calls, ms, cost, priced } = metrics
  console.log({
    model,
    calls,
    correct,
    unsafe,
    rejectedValid,
    errors,
    ms,
    cost: calls === priced ? cost : null,
  })
}
if (import.meta.main) {
  if (!process.env.MODEL) throw Error('Specify MODEL')
  await benchmark(process.env.MODEL)
}
