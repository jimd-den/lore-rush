import { encounterBrief, verifiedEncounter } from './encounters.js'
import { instruction, formatNames, lensCount } from './prompts.js'
import { evidenceFor, contractIssue, repairFor, observations } from './reasoning.js'
import { ProviderError, assistantTurn } from './provider.js'
import { seminar, note, snapshot } from './seminar.js'
export { provider, openRouter, validate, ProviderError } from './provider.js'
export { seminar, note, snapshot, rejectionGuidance } from './seminar.js'
export { compose } from './lore.js'
import { matchesStyle } from './styles.js'
import { priority, interleave } from './learner.js'

const types = [
  'recognition',
  'application',
  'misconception',
  'prediction',
  'cause',
  'analogy',
  'counterexample',
  'contradiction',
  'boundary condition',
  'power and social consequences',
  'connection',
]
// Cases must make sense to someone who has never seen the study material.
export function refersToReading(text) {
  return /\b(?:passage|excerpt|source material|reading material|study material|provided (?:material|information|context)|above (?:text|statement|example)|(?:the|this|that|our|given|provided|original|assigned|above|preceding|following) (?:source(?![’']s\s+(?:label|beam|emission|output)\b|\s+(?:emits|emitted|releases|produces|radiates|sends|label|beam))|text|reading|article|chapter|paragraph|document|lesson|textbook|author|extract|narrator|assigned material)|as (?:stated|described|mentioned|explained|noted|shown) (?:above|below|earlier|in the reading)|according to (?:the )?(?:material|selection|notes|provided|above)|based on (?:the )?(?:material|reading|selection))\b/i.test(
    text.normalize('NFKC').replace(/\s+/g, ' '),
  )
}
const standalone =
  'Make the case self-contained. Remove references to the reading and state the actual facts through an action or observation.'

// Keep the reasoning on the feedback side of the answer.
const explainsPattern =
  /[—;]|\s[–-]\s|\b(?:because|therefore|hence|which means|this means|the reason|due to the fact|as a result|so that proves)\b|[.!?]\s+\p{Lu}/iu
function explainsClaim(claim) {
  return explainsPattern.test(claim)
}
// The rejection names the exact trigger and hands back the next draft's claim,
// so the writer cuts the reasoning instead of re-rolling the same shape.
export function claimRejection(claim) {
  const match = claim.match(explainsPattern)
  if (!match) return null
  const trigger = match[0].trim()
  const secondSentence = /^[.!?]\s+\p{Lu}$/u.test(match[0])
  const cut = secondSentence ? match.index + 1 : match.index
  const kept = claim
    .slice(0, cut)
    .trim()
    .replace(/[\s,;:—–-]+$/u, '')
  const moved = claim
    .slice(secondSentence ? match.index + 1 : match.index)
    .trim()
    .replace(/[.!?]$/, '')
  const usable = kept.split(/\s+/).length >= 3 && kept.length >= 10
  const next = usable
    ? `keep the scene and replace the claim with exactly: "${kept}${/[.!?]$/.test(kept) ? '' : '.'}"`
    : 'keep the scene and rewrite the claim as one short sentence naming a single proposed action or prediction, with no reason attached'
  return `The claim gives away the reasoning: it contains "${trigger}" in "${claim}". Next draft: ${next}. Move the explanation ("${moved}") to feedback; do not put it in the claim, and do not add a second sentence.`
}

export function playable(q) {
  if (refersToReading(q.q)) return false
  if (q.world === undefined) return true
  const claim = q.claim ?? q.q.split(/(?<=[.!?])\s+/).at(-1)
  return !explainsClaim(claim)
}

const string = 'string',
  boolean = 'boolean'

function nextFormat(book, id, n) {
  const pool = book.pool || []
  const recent = new Set(
    [...pool.slice(-3), ...pool.filter((q) => q.id === id).slice(-5)].map((q) => q.format),
  )
  const names = formatNames
  return names.map((_, i) => names[(n * 7 + i) % names.length]).find((k) => !recent.has(k))
}
export function specify(book, c) {
  const n = book.serial++,
    s = book.states[c.id]
  const level = Math.max(0, book.level - 0.25 * (s?.misses || 0))
  const link = book.concepts[c.links[0]]
  const kind = s?.repair
    ? ['misconception', 'counterexample', 'analogy'][n % 3]
    : link && n % 7 === 6
      ? 'connection'
      : types[n % Math.min(10, 3 + Math.floor(level * 10))]
  return {
    kind,
    level,
    ordinal: n,
    format: nextFormat(book, c.id, n),
    related: kind === 'connection' ? link.rule : undefined,
  }
}
const tokens = (text) =>
  new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N} ]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2),
  )
export function similar(a, b) {
  const x = tokens(a),
    y = tokens(b)
  return a === b || (2 * [...x].filter((w) => y.has(w)).length) / (x.size + y.size) > 0.76
}
export async function verify(source, q, previous, ask) {
  if (refersToReading(q)) throw Error(standalone)
  if (q.length < 12 || q.includes('?') || previous.some((p) => similar(q, p)))
    throw Error('Unclear or repeated claim')
  if (source.toLowerCase().includes(q.toLowerCase())) throw Error('Copied the source')
  // The app supplies and retains the exact passage. Never ask a small model to transcribe it.
  const v = await ask(
    instruction('Verification'),
    { source, claim: q, previous: previous.slice(-4) },
    { answer: boolean, clear: boolean, duplicate: boolean },
  )
  if (!v.clear || v.duplicate) throw Error('Insufficient evidence or duplicate')
  return { answer: v.answer, quote: source }
}
// JavaScript selects a concrete exercise. The writer gets a target, the critic never does.

function revise(session, draft, reason, repeated) {
  const field = repairFor(reason)
  if (
    session.proctored &&
    ['claim', 'scene', 'hint'].includes(field) &&
    !session.repairs?.includes(field) &&
    !repeated
  ) {
    ;(session.repairs ??= []).push(field)
    session.patch = { field, reason }
    session.failures = (session.failures || 0) + 1
    note(
      session,
      'Targeted repair',
      field + ' only · Keeping the reviewed application and other fields. ' + reason,
    )
    return
  }
  if (field === 'evidence') session.expand = true
  const spec = session.spec
  session.failures = (session.failures || 0) + 1
  session.rejected ??= []
  session.rejected.push(draft.scene + ' ' + draft.claim)
  session.rejected = session.rejected.slice(-4)
  delete session.pendingDraft
  delete session.verified
  if (
    repeated ||
    session.failures >= 2 ||
    (session.proctored && (field === 'application' || field === 'evidence')) ||
    session.repairs?.includes(field)
  ) {
    discardPlan(session)
    const previous = spec.kind
    spec.kind = previous === 'application' ? 'counterexample' : 'application'
    if (session.mismatches >= 2) {
      spec.answer = !spec.answer
      session.mismatches = 0
      note(
        session,
        'New target',
        'Two verdict mismatches. Write a new ' +
          (spec.answer ? 'true' : 'false') +
          ' case and verify it independently.',
      )
    }
    delete spec.related
    session.history = []
    session.fresh = true
    note(session, 'New strategy', previous + ' → ' + spec.kind + ' · ' + reason)
  } else {
    session.history = [
      assistantTurn(draft),
      {
        role: 'user',
        content: JSON.stringify({
          objection: reason,
          request: instruction('Draft revision'),
        }),
      },
    ]
    note(session, 'Repair', reason)
  }
}

// The practitioner sees the proctor's objection as a reply. Each review
// starts clean. Keep completed turns so a transport retry resumes in place.
export class ProposalRejected extends Error {}

async function workshop(session, ask, brief) {
  const rounds = (session.rounds ??= [{}])
  while (true) {
    const turn = rounds.at(-1)
    const prior = rounds[0]
    if (!turn.plan) {
      const history =
        turn === prior
          ? []
          : [
              assistantTurn(prior.plan),
              {
                role: 'user',
                content: JSON.stringify({
                  proctor: prior.review.challenge,
                  request: instruction('Proposal revision'),
                }),
              },
            ]
      turn.plan = await ask(
        instruction('Practitioner'),
        brief,
        { decision: string, clue: string, stakes: string },
        true,
        history,
      )
      const { decision, clue, stakes } = turn.plan
      note(session, 'Practitioner', [decision, clue, stakes].join('\n'))
    }
    if (!turn.review) {
      const { decision, clue, stakes } = turn.plan
      if (turn !== prior && similar(decision, prior.plan.decision) && similar(clue, prior.plan.clue)) {
        turn.review = {
          verdict: 'REVISE',
          challenge: 'The revised pitch repeated the same decision and clue. Try a different real use.',
        }
        note(session, 'Application check', turn.review.challenge)
        continue
      }
      turn.review = await ask(
        instruction('Proctor'),
        {
          rule: brief.rule,
          conditions: brief.conditions,
          primary: brief.primary,
          targetQuote: brief.targetQuote,
          support: brief.support,
          proposal: turn.plan,
        },
        {
          verdict: ['READY', 'REVISE'],
          challenge: string,
          inference: string,
          change: string,
        },
      )
      const issue = turn.review.verdict === 'READY' && contractIssue(turn.review)
      if (issue) turn.review = { verdict: 'REVISE', challenge: issue }
      note(session, 'Proctor', turn.review.verdict + ' · ' + turn.review.challenge)
      const faults = []
      if (!/[?？]$/.test(decision.trim())) faults.push('End the decision with a question mark.')
      if (similar(decision, brief.rule)) faults.push('Apply the rule instead of reciting it.')
      if (similar(decision, clue)) faults.push('Give an observed result distinct from the proposed action.')
      if (similar(decision, stakes)) faults.push('Describe a consequence different from the decision.')
      for (const [name, value] of Object.entries({ decision, clue, stakes })) {
        if (value.trim().length < 5) faults.push('Complete the ' + name + ' field.')
        if (refersToReading(value)) faults.push('Remove the reading reference in ' + name + '.')
      }
      if (faults.length) {
        turn.review = {
          verdict: 'REVISE',
          challenge: [turn.review.verdict === 'REVISE' ? turn.review.challenge : '', ...faults]
            .filter(Boolean)
            .join(' '),
        }
        note(session, 'Application check', turn.review.challenge)
      }
    }
    if (turn.review.verdict === 'READY') {
      const { inference, change, challenge } = turn.review
      const evidence = brief.targetQuote
      if (!turn.logged)
        note(
          session,
          'Reasoning contract',
          'Target · ' +
            evidence +
            '\nObservation · ' +
            turn.plan.clue +
            '\nInference · ' +
            inference +
            '\nChanged condition · ' +
            change,
        )
      turn.logged = true
      return { proposal: turn.plan, proctor: challenge, contract: { evidence, inference, change } }
    }
    if (rounds.length === 2) {
      session.expand = true
      session.failures = rounds.length
      throw new ProposalRejected('The proposal needs a different application. ' + turn.review.challenge)
    }
    rounds.push({})
  }
}

// Change the writing task without changing the learner's level or evidence.
function discardPlan(session) {
  const previous = session.rounds?.at(-1)?.plan
  if (previous) session.avoidPlan = previous.decision + ' ' + previous.clue.slice(0, 180)
  delete session.savedFeedback
  delete session.context
  delete session.rounds
  delete session.patch
  session.repairs = []
}

export function reframe(session, reason) {
  const spec = session.spec
  const names = formatNames
  spec.format = names[(names.indexOf(spec.format) + 3) % names.length]
  spec.kind = ['application', 'cause', 'counterexample', 'analogy'][(session.reframes || 0) % 4]
  spec.level = Math.min(spec.level, 0.2)
  delete spec.related
  discardPlan(session)
  delete session.pendingDraft
  delete session.verified
  session.history = []
  session.reframes = (session.reframes || 0) + 1
  session.fresh = true
  session.recovery =
    'Try a different practical use with clear evidence and one decision. Previous objection: ' +
    reason.slice(0, 180)
  note(session, 'Recovery', spec.format + ' · ' + session.recovery)
}

export async function generate(book, c, world, ask, rejection, session = seminar()) {
  const spec = (session.spec ??= specify(book, c))
  const setting = session.setting ?? world
  spec.answer ??= Math.imul(spec.ordinal + 17, 2654435761) >>> 0 < 2147483648
  session.path = (session.proctored ? 'Propose · Review · ' : '') + 'Create · Challenge · Explain'
  const { primary, support, passage: source } = (session.context ??= evidenceFor(book, c, session.expand))
  const targetQuote = c.quote && primary.includes(c.quote) ? c.quote : primary
  const state = book.states[c.id]
  const cases = book.pool.filter((p) => p.id === c.id && playable(p))
  const lastCase =
    (state?.lastCase && !refersToReading(state.lastCase) ? state.lastCase : undefined) ??
    cases.find((p) => p.context === state?.seen.at(-1))?.q
  // Include pending cases: a second job can start before the first answer.
  const avoidCases = [
    ...new Set(
      [
        lastCase,
        ...cases
          .filter((p) => p.world !== undefined)
          .slice(-3)
          .reverse()
          .map((p) => p.q),
      ].filter(Boolean),
    ),
  ]
  const simple = session.proctored && (session.expand || session.reframes || primary.length < 180)
  const strategy = simple ? instruction('Simple task') : instruction('Strategy / ' + spec.kind)
  const beginner = !state || spec.level < 0.4 || state?.misses > 0

  const structure =
    (session.recovery || '') +
    (simple
      ? ' Format and critical lens relaxed.'
      : ' Optional framing: ' +
        instruction('Format / ' + spec.format) +
        ' ' +
        instruction('Lens / ' + (spec.ordinal % lensCount))) +
    (beginner ? ' ' + instruction('Beginner framing') : ' ' + instruction('Advanced framing'))
  if (!session.introduced || session.fresh) {
    note(
      session,
      'Brief',
      c.name +
        ' · ' +
        spec.kind +
        ' · ' +
        (spec.answer ? 'True' : 'False') +
        ' · ' +
        strategy +
        ' ' +
        structure,
    )
    note(session, 'Format', simple ? 'Flexible · follow the evidence' : spec.format)
    note(session, 'Evidence', primary)
    for (const item of support) note(session, 'Supporting passage', item.name + ' · ' + item.quote)
    if (setting) note(session, 'Mythos', setting)
    if (avoidCases.length) note(session, 'Change the scenario', avoidCases.join('\n'))
    for (const [side, style] of Object.entries(session.styles))
      if (style) note(session, side + ' style', style)
    session.introduced = true
    session.fresh = false
  }
  const previousScene =
    world && !simple
      ? book.pool.findLast((p) => p.world === world && playable(p) && p.id !== c.id)?.q
      : undefined
  const guidance = session.proctored
    ? await workshop(session, ask, {
        rule: c.rule,
        conditions: c.conditions,
        related: spec.related,
        task: strategy,
        targetQuote,
        primary,
        support,
        focus: structure,
        length: session.lengthGuide,
        avoid: [
          session.avoidPlan,
          ...new Set(
            [state?.seen?.at(-1), ...cases.slice(-3).map((p) => p.context)].filter(
              (label) => label && label.length <= 80 && !/[.!?]$/.test(label),
            ),
          ),
        ]
          .filter(Boolean)
          .slice(0, 4),
      })
    : undefined
  if (session.patch && session.patch.field !== 'hint') {
    const { field, reason } = session.patch
    const patch = await ask(
      field === 'scene' ? instruction('Scene repair') : instruction('Claim repair'),
      {
        draft: session.pendingDraft,
        reason,
        contract: guidance.contract,
        observation: guidance.proposal.clue,
        answer: spec.answer,
      },
      { [field]: string },
    )
    session.pendingDraft = { ...session.pendingDraft, [field]: patch[field] }
    delete session.patch
  }
  const actions = session.encounters
  const direction = actions ? encounterBrief(spec.ordinal + (session.reframes || 0)) : ''
  const draft = (session.pendingDraft ??= await ask(
    instruction('Writer', {
      plan: guidance ? instruction('Reviewed plan') : instruction('Quick plan'),
      direction: [
        (!guidance || session.failures >= 2) && strategy,
        (!guidance || session.failures >= 2) && structure,
        guidance && !simple && 'Optional: ' + instruction('Format / ' + spec.format),
      ]
        .filter(Boolean)
        .join('\n'),
      length: session.lengthGuide,
      world: setting ? instruction('World adaptation') : '',
      truth: spec.answer ? 'TRUE' : 'plausible FALSE',
    }) + (actions ? '\n' + instruction('Encounter writer') : ''),
    {
      rule: c.rule,
      ...(actions ? { encounter: direction } : {}),
      primary,
      support,
      conditions: c.conditions,
      related: spec.related,
      ...(spec.kind === 'misconception' || state?.repair ? { mistakeToAvoidCopying: c.trap } : {}),
      ...guidance,
      world: setting || undefined,
      previousScene,
      ...(!guidance && avoidCases.length
        ? { avoid: avoidCases, instruction: 'Change the setting, action and decision.' }
        : {}),
      ...(rejection && !session.rejected?.length ? { correction: rejection } : {}),
      writingStyle: session.styles.question || undefined,
    },
    {
      use: string,
      scene: string,
      claim: string,
      context: string,
      ...(actions ? { left: string, right: string } : {}),
    },
    true,
    session.history,
    true,
  ))
  const scene = draft.scene.trim()
  const claim = draft.claim.trim()
  const q = scene + (/[.!?]$/.test(scene) ? ' ' : '. ') + claim
  const context =
    draft.context.length <= 80 && !similar(draft.context, c.rule) ? draft.context : scene.slice(0, 80)
  // A single word or quantity can correct a case. Only skip a genuine repeat within a repair.
  const normalizeDraft = (text) => text.toLowerCase().replace(/\s+/g, ' ').trim()
  const repeated = session.rejected?.some(
    (old) => normalizeDraft(old) === normalizeDraft(scene + ' ' + claim),
  )
  if (!session.verified && draft.use) note(session, 'Real-world use', draft.use)
  if (!session.verified) note(session, session.failures ? 'Revision' : 'Draft', q)
  try {
    if (session.verified) return await explain(session, ask)
    if (refersToReading(q)) throw Error(standalone)
    if (explainsClaim(claim)) throw Error(claimRejection(claim))
    if (repeated) throw Error('Repeated draft. Replace the setting, action and decision.')
    if (draft.use !== undefined && (draft.use.trim().length < 12 || similar(draft.use, c.rule)))
      throw Error('Name a real task and the cost of a wrong decision before writing the scene.')
    if ([scene, claim, context].some((v) => /^(string|yes|no|true|false|none|null|unknown)$/i.test(v)))
      throw Error('Replace the placeholder with concrete case details.')
    if (q.includes('?'))
      throw Error(
        'Give the actor a specific prediction that can be judged true or false. Remove all questions.',
      )
    // Flag transfer cases for an explicit link to the primary evidence.
    const terms = tokens(c.name + ' ' + c.rule + ' ' + (c.quote || primary))
    const generic = new Set(
      'this that they from with have which these those each into will only also same their than when what then where there could would should about more does'.split(
        ' ',
      ),
    )
    const anchors = [...terms].filter((word) => word.length >= 4 && !generic.has(word))
    const words = tokens(q)
    const transfer = anchors.length > 0 && !anchors.some((word) => words.has(word))
    if (
      scene.length < 15 ||
      claim.length < 10 ||
      /true or false|by definition|is defined as/i.test(q) ||
      similar(claim, c.rule) ||
      source.toLowerCase().includes(claim.toLowerCase())
    )
      throw Error(
        'What must someone decide here? Give a concrete obstacle. Make the claim depend on a fact in the scene.',
      )
    // An uncontrolled comparison can invite a guess even if both reviewers agree.
    if (
      /\b(than|compared (to|with))\b/i.test(claim) &&
      /\b(same|equal|identical)\b/i.test(c.rule) &&
      !/\b(same|equal|identical|both|together|simultaneously|matched|unchanged)\b/i.test(q)
    )
      throw Error(
        'What must stay equal for this comparison? Stage both cases together and state the shared conditions from the principle.',
      )
    if (c.trap && similar(claim, c.trap))
      throw Error(
        'You repeated the misconception. What happens to the particular object in this scene? Name it and predict a concrete outcome instead.',
      )
    if (similar(claim.replace(/\b(?:not|never)\b/gi, ''), c.rule.replace(/\b(?:not|never)\b/gi, '')))
      throw Error(
        'Changing the truth of a definition is not an application. Give someone a real decision that turns on the rule.',
      )
    if (setting) {
      if (setting.toLowerCase().includes(scene.toLowerCase()))
        throw Error('The scene repeats the setting. Add a specific constraint that determines the claim.')
      const names = tokens(setting.replace(/\b\w+=/g, ' '))
      if (
        ![...words].some(
          (t) =>
            names.has(t) && !generic.has(t) && !['the', 'and', 'for', 'was', 'are', 'his', 'her'].includes(t),
        )
      )
        throw Error(
          'Which named person, location or object from this world creates the problem? Use its exact name.',
        )
    }
    const label = context.trim().toLowerCase()
    if (
      book.pool
        .slice(-16)
        .some((p) => p.id !== c.id && (similar(p.q, q) || (p.claim && similar(p.claim, claim))))
    )
      throw Error(
        'That recent decision belongs to another concept. Change the action and the evidence, not just names.',
      )
    if (
      cases.some((p) => p.context.toLowerCase() === label || similar(p.q, q)) ||
      state?.seen.includes(label)
    )
      throw Error(
        'That scenario is already in the library. Where else does the principle change a decision? Use a different setting and action.',
      )
    const choices = actions ? { left: draft.left, right: draft.right } : null
    if (actions) note(session, 'Decision', direction + '\n← ' + draft.left + '   /   ' + draft.right + ' →')
    const ratings = ['SUPPORT', 'REJECT', 'UNCLEAR']
    const probe = 'What practical choice does the learner face, and which observation helps them decide?'
    note(session, 'Facilitator', probe)
    const indexed = session.proctored ? observations(scene) : null
    const v = await ask(
      instruction('Blind review', {
        observation: indexed ? instruction('Indexed evidence') : instruction('Quick evidence'),
        beginner: beginner ? instruction('Beginner review') : '',
        transfer: transfer && !indexed ? instruction('Transfer review') : '',
      }) + (actions ? '\n' + instruction('Encounter review') : ''),
      {
        passage: primary,
        ...choices,
        ...(support.length ? { support } : {}),
        ...(indexed ? { scene: indexed, targetQuote } : { scene }),
        claim,
        priorCases: avoidCases.length ? avoidCases : undefined,
      },
      {
        verdict: ['TRUE', 'FALSE', 'MISSING', 'UNSUPPORTED', 'UNCLEAR', 'TRIVIA', 'REPEAT'],
        reason: string,
        ...(actions ? { leftFit: ratings, rightFit: ratings, outcome: string } : {}),
        ...(indexed
          ? { observation: [...Object.keys(indexed), 'NONE'] }
          : { detail: string, decision: string, ...(transfer ? { evidence: string } : {}) }),
      },
    )
    note(session, 'Blind check', v.verdict + ' · ' + v.reason)
    if (!['TRUE', 'FALSE'].includes(v.verdict))
      throw Error(
        v.verdict +
          ' · ' +
          v.reason +
          (v.verdict === 'TRIVIA'
            ? ' Give a beginner an everyday clue and a decision that depends on it.'
            : ''),
      )
    if (indexed) {
      const detail = indexed[v.observation]
      if (!detail || !Object.hasOwn(indexed, v.observation))
        throw Error('MISSING · Reviewer found no decisive observation. Show the actual result.')
      const clean = (text) =>
        text
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .replace(/[.!?]+$/, '')
          .trim()
      if (clean(detail).includes(clean(claim)))
        throw Error('MISSING · The selected observation repeats the claim. Give independent evidence.')
      note(session, 'Practical check', v.observation + ' · ' + detail + ' → ' + claim)
      if (transfer) note(session, 'Transfer', targetQuote + ' ↔ ' + detail)
    } else {
      const quoted = (text, phrase) => phrase?.trim().length >= 3 && text.includes(phrase.trim())
      if (transfer && (!quoted(primary, v.evidence) || v.evidence.trim().length < 6))
        throw Error('No shared topic with the source')
      if (!quoted(scene, v.detail) || !quoted(claim, v.decision) || similar(v.detail, v.decision)) {
        throw Error(
          'Separate the clue from the decision. Show a concrete observation in the scene, then propose a different action or outcome to judge.',
        )
      }
      note(session, 'Practical check', v.detail + ' → ' + v.decision)
      if (transfer) note(session, 'Transfer', v.evidence + ' ↔ ' + v.detail)
    }
    if ((v.verdict === 'TRUE') !== spec.answer) {
      session.mismatches = (session.mismatches || 0) + 1
      throw Error('Verdict mismatch. ' + v.reason)
    }
    const encounter =
      actions &&
      ![draft.left, draft.right, v.outcome].some((t) => refersToReading(t || '')) &&
      verifiedEncounter(draft, v, spec.answer)
    if (actions)
      note(
        session,
        'Option check',
        'Left · ' +
          v.leftFit +
          ' / Right · ' +
          v.rightFit +
          '\n' +
          (encounter ? encounter.outcome : 'Unverified pair discarded. Use the checked report.'),
      )
    session.verified = {
      ...(encounter ? { encounter } : {}),
      id: c.id,
      ...spec,
      q,
      claim,
      context: context.trim().toLowerCase(),
      a: spec.answer,
      quote: source,
      world,
    }
    return await explain(session, ask)
  } catch (error) {
    if (error instanceof ProviderError || error.message === 'Source or configuration changed') throw error
    revise(session, draft, error.message, repeated)
    throw error
  }
}

async function explain(session, ask) {
  const { q, a, quote, encounter } = session.verified
  const feedback =
    session.patch?.field === 'hint'
      ? {
          ...session.savedFeedback,
          ...(await ask(
            instruction('Hint repair'),
            { q, quote, previousHint: session.savedFeedback.hint },
            { hint: string },
            0.3,
          )),
        }
      : await ask(
          instruction('Explanation') + (encounter ? '\n' + instruction('Encounter explanation') : ''),
          {
            q,
            quote,
            ...(encounter ? { encounter } : {}),
            ...(session.styles.answer ? { writingStyle: session.styles.answer } : {}),
          },
          {
            hint: string,
            basics: string,
            why: string,
            takeaway: string,
            supported: boolean,
            ...(encounter ? { consistent: boolean } : {}),
          },
          0.3,
        )
  delete session.patch
  delete session.savedFeedback
  note(session, 'Explanation check', feedback.supported ? 'Supports the claim' : 'Contradicts the claim')
  const explanation = [feedback.basics, feedback.why, feedback.takeaway]
    .map((part) => part.trim())
    .join('\n\n')
  if (feedback.supported !== a) {
    note(session, 'Conflicting explanation', explanation)
    throw Error('The explanation and verdict disagree. Clarify the conditions and remove ambiguity.')
  }
  if (
    similar(feedback.hint, q) ||
    feedback.hint.toLowerCase().includes(session.pendingDraft.claim.toLowerCase())
  ) {
    if (session.proctored) session.savedFeedback = feedback
    throw Error('The hint reveals the claim. Give a clue about the relevant rule instead.')
  }
  if (encounter && feedback.consistent !== true) {
    delete session.verified.encounter
    note(
      session,
      'Option check',
      'Explanation could not confirm the options and outcome. Use the checked report.',
    )
    return explain(session, ask)
  }
  note(session, 'Accepted', explanation)
  return {
    ...session.verified,
    styles: session.styles,
    hint: feedback.hint,
    why: explanation,
    seminar: snapshot(session),
  }
}

// A refill may try each failing concept once. Never change learner evidence to schedule generation.
export function deferCase(book, session) {
  const c = session.concept
  if (!c || !session.failures) return false
  const ids = new Set([...(book.deferred || []), c.id])
  if (!book.concepts.some((item) => !ids.has(item.id))) {
    book.deferred = []
    return false
  }
  book.deferred = [...ids]
  note(session, 'Deferred', c.name + ' · ' + session.failures + ' failed drafts. Trying another concept.')
  return true
}

export async function fill(book, world, ask, feedback, session = seminar()) {
  if (session.concept) return finish(session.concept)
  async function finish(concept) {
    session.concept = concept
    const question = await generate(book, concept, world, ask, feedback, session)
    if (book.deferred?.length) session.recovered = true
    book.deferred = []
    return { ...question, repairFor: session.repairFor }
  }
  const n = book.concepts.length
  const eligible = book.concepts.filter((c) => !book.deferred?.includes(c.id))
  const recovered = eligible.find((c) => book.recovery?.[c.id]?.after <= (book.events?.length || 0))
  const other = eligible.filter((c) => book.recovery?.[c.id]?.after == null)
  const available = recovered ? [recovered] : other.length ? other : eligible
  if (recovered)
    note(session, 'Recovery', 'Revisiting ' + recovered.name + ' after interleaving other topics.')
  if (book.deferred?.length)
    note(session, 'Deferred concepts', book.deferred.map((id) => book.concepts[id]?.name).join(', '))
  const pending = book.pool.filter(
    (p) =>
      p.world === world &&
      matchesStyle(p, session.styles) &&
      playable(p) &&
      !book.states[p.id]?.seen.includes(p.context) &&
      !book.recent?.includes(p.q),
  )
  const queued = new Set(pending.map((q) => q.id))
  const spread = interleave(book, [...queued].reverse())
  const candidates = available.filter((c) => !queued.has(c.id))
  const score = (c) => priority(book, c.id) + spread(c.id)
  let c = candidates.sort((a, b) => score(b) - score(a))[0]
  const repair = available.find((c) => {
    const s = book.states[c.id]
    return s?.repair && !pending.some((q) => q.id === c.id && q.repairFor === s.last)
  })
  if (repair) c = repair
  if (!c && available.length) c = available.sort((a, b) => score(b) - score(a))[0]
  if (!c && n) c = book.concepts[book.serial % n]
  if (!c) throw Error('No material')
  session.repairFor = book.states[c.id]?.last
  note(
    session,
    'Selection',
    c.name +
      ' · ' +
      (repair
        ? 'Revisit after a mistake'
        : recovered
          ? 'Deferred review'
          : book.states[c.id]
            ? 'Review priority and topic spacing'
            : 'New concept and topic spacing'),
  )
  return finish(c)
}
