// Keep the author, intended answer and review history out of this call.
export function judgePair(ask, source, { scene, first, second, change, result }) {
  return ask(
    'Check both predictions under the original scene using the source rule applied to the stated scene facts. For definitions judge whether the example qualifies. Never infer personal choices from a definition. Mark each true or false. decidable requires all essential conditions and incompatible outcomes. changeWorks requires that one changed input makes a different result follow by the same rule. A changed classification counts. Reject changes that assume the conclusion. Reject unsupported assumptions.',
    { source, scene, first, second, change, result },
    { firstTrue: 'boolean', secondTrue: 'boolean', decidable: 'boolean', changeWorks: 'boolean' },
  )
}

export function classify(v) {
  if (!v.decidable || v.firstTrue === v.secondTrue || !v.changeWorks) return null
  return v.firstTrue ? 'first' : 'second'
}

export const experimentShape = { actor: 'string', setting: 'string', decision: 'string', action: 'string' }
export const controlsShape = { variable: 'string', required: 'string', variation: 'string' }

export function memory(book, c, world, spec) {
  const examples = book.pool
    .filter((p) => p.id === c.id && p.world === world && p.contract && p.contract.misconception === c.trap)
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, 2)
  function rank(p) {
    return Number(p.kind === spec.kind) - Math.abs(p.level - spec.level)
  }
  const mistakes = (book.failures || [])
    .filter(
      (f) =>
        f.id === c.id && f.world === world && f.misconception === c.trap && book.pool.length - f.poolSize < 8,
    )
    .slice(-2)
  return {
    examples: examples.map(({ contract: k, kind }) => ({
      kind,
      task: k.decision,
      variable: k.variable,
      controls: k.required,
      outcome: k.correct,
      misconceptionOutcome: k.incorrect,
    })),
    mistakes: mistakes.map((f) => ({ attempt: f.attempt, reason: f.reason })),
  }
}

export function rememberFailure(book, c, world, session, reason) {
  const failures = (book.failures ??= [])
  const plan = session.plan
  const attempt =
    session.revision?.previous?.scene || session.revision?.previous?.action || plan?.experiment?.action || ''
  failures.push({
    id: c.id,
    world,
    misconception: c.trap,
    poolSize: book.pool.length,
    kind: session.spec.kind,
    level: session.spec.level,
    attempt: attempt.slice(0, 180),
    reason: reason.slice(0, 240),
  })
  if (failures.length > 24) failures.shift()
}

const normalize = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const invalid = (value) =>
  typeof value !== 'string' ||
  value.trim().length < 2 ||
  /^(none|null|unknown|n\/a|placeholder|string|passage|decision)$/i.test(value.trim())

// Keep independent intermediate results so only the failed operation is retried.
export async function resolveContract(session, ask, log) {
  if (session.contract) return session.contract
  const { plan, brief, spec } = session
  const base = { ...plan.experiment, ...plan.controls }
  function repair(field) {
    const reason =
      'Supply a concrete ' +
      field +
      ' for this decision. The variable is what changes between cases, not the actor or place.'
    session.revision = { objection: reason, previous: base }
    if (field in experimentShape) delete plan.experiment
    delete plan.controls
    log('Repair', reason)
    throw Error(reason)
  }
  for (const field of Object.keys({ ...experimentShape, ...controlsShape })) {
    if (field === 'variation') continue
    if (invalid(base[field]) || normalize(base[field]) === field) repair(field)
  }
  if (
    [base.actor, base.setting, base.required].some((value) => normalize(value) === normalize(base.variable))
  )
    repair('variable')
  const scene = {
    actor: base.actor,
    objective: base.decision,
    environment: base.setting,
    action: base.action,
    variable: base.variable,
    controls: base.required,
  }
  log(
    'Case contract',
    Object.entries(scene)
      .map(([key, value]) => key + ' · ' + value)
      .join('\n'),
  )
  const repairChange = session.pairRepair?.part === 'change'
  if (!session.pair && repairChange) {
    const { first, second, change, result } = session.pairRepair.previous
    const revised = await ask(
      'Change only one decisive condition and state its new effect. Use the source. Keep both original predictions.',
      {
        source: brief.passage,
        scene,
        first,
        second,
        previous: { change, result },
        reason: session.pairRepair.reason,
      },
      { change: 'string', result: 'string' },
      0.2,
    )
    session.pair = { first, second, change: revised.change, result: revised.result }
  }
  const pair = (session.pair ??= await ask(
    'Propose two incompatible answers about ONE observable consequence or classification. For definitions test whether a concrete example qualifies. Avoid guessing what a character will choose. One follows from the evidence and one follows from the mistaken belief. Do not label their truth. Change one concrete input, keeping the rule fixed. Give the new answer. Never use the conclusion as the input. Each field under 16 words.',
    { source: brief.passage, case: base, belief: plan.assumption.belief, repair: session.pairRepair },
    { first: 'string', second: 'string', change: 'string', result: 'string' },
    0.2,
  ))
  log('Predictions', 'A · ' + pair.first + '\nB · ' + pair.second)
  log('Counterfactual', pair.change + ' → ' + pair.result)
  function retry(reason, part) {
    if (part === 'change' && session.pairRepair?.part === 'change') {
      part = 'experiment'
      reason +=
        ' The changed condition still fails. Choose a new action with a source-supported boundary case.'
    }
    // The full verdict remains in Pair check. Lead with the repair in the compact status.
    const detail = reason.replace(/^The pair judge ruled: [^.]+\. /, '')
    session.pairRepair = { reason, part, previous: pair }
    delete session.pair
    if (part === 'experiment') {
      session.revision = { previous: { ...base, ...pair }, objection: reason }
      delete plan.experiment
      delete plan.controls
      delete session.pairRepair
      delete session.fixedScene
      delete session.prompt
      session.history = []
      delete spec.answer
    }
    if (part === 'controls') {
      session.revision = { previous: base, objection: reason }
      delete plan.controls
    }
    log('Repair', detail)
    throw Error(detail)
  }
  if ([pair.first, pair.second].some(invalid) || normalize(pair.first) === normalize(pair.second))
    retry('Offer two different outcomes for the same action. Keep the setting and controls.')
  if (
    [pair.change, pair.result].some(invalid) ||
    normalize(pair.change) === normalize(base.required) ||
    normalize(pair.change) === normalize(pair.result)
  )
    retry('Change a condition and predict its effect separately.', 'change')
  const judgment = await judgePair(ask, brief.passage, { scene, ...pair })
  log(
    'Pair check',
    'A · ' +
      judgment.firstTrue +
      '\nB · ' +
      judgment.secondTrue +
      '\nDecidable · ' +
      judgment.decidable +
      '\nChanged outcome supported · ' +
      judgment.changeWorks,
  )
  // Send the judge's actual verdicts back with the repair instruction, so the
  // model hears why its output failed, not just that it failed.
  const verdicts =
    'The pair judge ruled: prediction A ' +
    judgment.firstTrue +
    ', prediction B ' +
    judgment.secondTrue +
    ', decidable ' +
    judgment.decidable +
    ', changed outcome supported ' +
    judgment.changeWorks +
    '. '
  const neither = !judgment.firstTrue && !judgment.secondTrue
  const ambiguous = !judgment.decidable || judgment.firstTrue === judgment.secondTrue
  if (
    ambiguous &&
    (neither || session.pairRepair?.part === 'controls' || session.pairRepair?.part === 'predictions')
  ) {
    retry(
      verdicts +
        (neither ? 'Neither outcome was supported. ' : 'The revised task is still ambiguous. ') +
        'Replace the decision and action. Apply the source rule to explicit facts. For a definition, give observable criteria and classify an example. Do not predict a personal choice.',
      'experiment',
    )
  }
  if (judgment.firstTrue && judgment.secondTrue)
    retry(verdicts + 'Both can hold. Give mutually exclusive answers to one question.', 'predictions')
  if (!judgment.decidable)
    retry(verdicts + 'Specify the missing starting conditions without assuming the outcome.', 'controls')
  const key = classify(judgment)
  if (!key || normalize(pair.result) === normalize(judgment.firstTrue ? pair.first : pair.second))
    retry(verdicts + 'Change one decisive condition so the supported outcome changes.', 'change')
  const contract = {
    ...base,
    misconception: brief.misconception,
    correct: pair[key],
    incorrect: pair[key === 'first' ? 'second' : 'first'],
    change: pair.change,
    result: pair.result,
  }
  // Select the learner-facing side only after both alternatives have been checked.
  spec.answer = Math.imul(spec.ordinal + 17, 2654435761) >>> 0 < 2147483648
  log(
    'Selected prediction',
    (spec.answer ? 'True · ' : 'False · ') + (spec.answer ? contract.correct : contract.incorrect),
  )
  return (session.contract = contract)
}
