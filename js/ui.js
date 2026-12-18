import { encounterFor } from './encounters.js'
import { bindDeck } from './deck.js'
import { bindConsole, renderTrace, stageFor } from './console.js'
import { bindIllustrations } from './illustrations.js'
import { bindLoreEditor } from './lore-editor.js'
import { bindFree, autoFree, isFree } from './free.js'
import { prepare, progress, analyzeNext } from './compiler.js'
import { bindTheme } from './theme.js'
import { styles, matchesStyle, bindStyles } from './styles.js'
import { book } from './storage.js'
import { checkpoint, undoAnswer, record, mark, choose, mastery, counts } from './learner.js'
import {
  reframe,
  deferCase,
  ProviderError,
  ProposalRejected,
  compose,
  playable,
  provider,
  openRouter,
  fill,
  rejectionGuidance,
  seminar,
  note,
  snapshot,
} from './engine.js'
import { constellation } from './art.js'
import { report } from './report.js'

const $ = (id) => document.getElementById(id)
const escape = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

function encounterResult(item, given, answer, feedback) {
  const chosen = given ? item.right : item.left
  const best = answer ? item.right : item.left
  const aligned = given === answer
  return (
    '<div class="verdict"><small>Outcome</small><h1>' +
    escape(item.outcome) +
    '</h1></div>' +
    '<div class="choiceResult" data-aligned="' +
    aligned +
    '"><small>' +
    (aligned ? 'Supported' : 'Reconsider') +
    '</small> You chose “' +
    escape(chosen) +
    '”' +
    (aligned ? '' : '. The evidence favors “' + escape(best) + '”') +
    '</div>' +
    (feedback === 'Quiet'
      ? ''
      : '<details class="replay"><summary>Review the situation</summary>' + escape(item.scene) + '</details>')
  )
}

const pages = ['inquiry', 'archive', 'atlas']

export function mount({ data, save }) {
  let b = data.books[data.active],
    page = 0,
    activeJob,
    busy = false,
    epoch = 0,
    failure = '',
    pausedJob,
    stage = '',
    attemptNo = 0
  const m = data.metrics,
    cfg = data.settings,
    form = $('config').elements
  const syncFree = bindFree(form)
  let inquiryController = new AbortController()
  function invalidate() {
    epoch += 1
    inquiryController.abort()
    inquiryController = new AbortController()
    $('inquiryLimit').textContent = ''
  }
  const statusLight = bindConsole(data, save)
  const theme = bindTheme(data, form.palette)
  const refreshStyles = bindStyles($('styleFields'))
  const key = () =>
    sessionStorage.getItem('lr-url') === cfg.url
      ? sessionStorage.getItem('lr-key')
      : cfg.url === openRouter
        ? localStorage.getItem('lorerush:key')
        : ''
  const illustrations = bindIllustrations(form, cfg, key, m, save)
  const ready = () => cfg.enabled && cfg.model && (cfg.url !== openRouter || key())
  const pool = () => {
    const world = compose(data.worlds)
    const style = styles(cfg)
    const cases = b.focus
      ? b.pool
          .slice(ready() ? b.focus.start : 0)
          .filter((q) => q.id === b.focus.id && q.q !== b.suspended?.current.q)
      : b.pool
    return cases.filter(
      (q) =>
        playable(q) && (q.world === undefined || (q.world === world && (!ready() || matchesStyle(q, style)))),
    )
  }
  const visit = () => {
    const now = Date.now(),
      last = data.visits.at(-1)
    if (!last || now - last.time > 1800000) data.visits.push({ time: now, start: now, count: 0 })
    else last.time = now
    return data.visits.at(-1)
  }
  visit()
  function render(autoImage = false, preserve = false) {
    pages.forEach((name, i) => {
      $(name).hidden = i !== 0 && i !== page
    })
    if (!page && (!preserve || !b.current || (b.hint && $('hint')))) {
      illustrations.cancel()
      inquiry(autoImage)
    }
    if (page === 1) archive()
    if (page === 2) atlas()
    save()
  }
  let analysisJob
  function showAnalysis() {
    const box = $(['inquiryAnalysis', 'archiveAnalysis', 'atlasAnalysis'][page])
    const a = b.analysis
    const { done, total, percent, failed } = progress(b)
    if (!a) {
      box.onclick = null
      box.textContent = page === 2 ? 'Bundled source · ' + quantity(b.concepts.length, 'concept') : ''
      return
    }
    const pending = done < total || a.retry?.length
    const status = a.error
      ? 'Paused · ' + escape(a.error)
      : a.paused
        ? 'Paused'
        : !pending
          ? 'Scan complete'
          : !ready()
            ? 'Waiting for model'
            : a.retry?.length
              ? 'Rechecking passages'
              : 'Scanning'
    if (!page && !pending && !failed) {
      box.replaceChildren()
      return
    }
    box.innerHTML =
      '<div>Source analysis · ' +
      percent +
      '% · ' +
      status +
      '</div>' +
      '<progress aria-label="Source analysis" value="' +
      done +
      '" max="' +
      Math.max(1, total) +
      '"></progress>' +
      '<span>' +
      done +
      ' / ' +
      total +
      ' text units · ' +
      quantity(b.concepts.length, 'concept') +
      ' discovered</span>' +
      (failed ? ' · ' + failed + (failed === 1 ? ' batch' : ' batches') + ' to review' : '') +
      (pending && ready()
        ? '<button data-scan="toggle">' +
          (a.paused || a.error ? 'Resume analysis' : 'Pause analysis') +
          '</button>'
        : '') +
      (failed && ready() && !a.retry?.length
        ? '<button data-scan="retry">Retry flagged passages</button>'
        : '')
    box.onclick = (e) => {
      const action = e.target.dataset.scan
      if (!action) return
      if (action === 'retry') {
        a.retry = a.failed.splice(0)
        a.paused = false
      } else a.paused = !(a.error || a.paused)
      delete a.error
      stopAnalysis()
      save()
      if (!page && !b.concepts.length) inquiry()
      scan()
    }
  }
  function stopAnalysis() {
    $('analysisLimit').textContent = ''
    analysisJob?.abort()
    analysisJob = undefined
  }
  async function scan() {
    const current = b,
      a = prepare(current)
    showAnalysis()
    if (
      !a ||
      !ready() ||
      a.paused ||
      a.error ||
      analysisJob ||
      (!a.retry?.length && !a.remaining?.length && a.cursor >= a.units.length)
    )
      return
    const job = (analysisJob = new AbortController())
    const active = () => analysisJob === job && b === current
    const ask = provider(cfg, key(), m, fetch, undefined, {
      signal: job.signal,
      notice: (text) => {
        if (active()) $('analysisLimit').textContent = text ? 'Analysis · ' + text : ''
      },
    })
    try {
      while (active()) {
        const first = !current.concepts.length
        const result = await analyzeNext(current, ask, cfg.batchSize, active)
        if (!result || !active()) break
        save()
        showAnalysis()
        if (page === 2 && result.added) atlas()
        if (page === 1)
          $('sources').querySelector('[data-count="' + data.active + '"]').textContent = quantity(
            b.concepts.length,
            'concept',
          )
        if (first && result.added && !page) {
          inquiry()
          prefetch()
        }
        if (result.added && pausedJob?.waitingForConcept) {
          current.deferred = [pausedJob.session.concept.id]
          pausedJob = undefined
          failure = ''
          showStatus()
          prefetch()
        }
      }
    } catch (error) {
      if (active()) a.error = error.message
    } finally {
      if (active()) {
        analysisJob = undefined
        save()
        showAnalysis()
        if (!page && !current.concepts.length) inquiry()
      }
    }
  }
  function go(i, preserve = false) {
    if (i !== 1) {
      $('records').open = false
      $('dataset').selectedIndex = 0
    }
    deck.page(i)
    page = i
    prepare(b)
    render(false, preserve)
    showStatus()
    if (!page && !preserve) $('viewport').scrollTop = 0
    if (!page) prefetch()
    scan()
  }
  const deck = bindDeck(go)

  const panel = $('seminar')
  let inspecting = false
  let latest = false,
    pinned
  const newest = () => (activeJob?.book === b ? activeJob.session : b.latest)
  function discussion() {
    if (!panel.open) return
    const trace = latest ? (pinned?.turns === b.latest?.turns ? b.latest : pinned) : b.current?.seminar
    const running = trace && trace === activeJob?.session
    $('latestCase').textContent =
      latest && trace?.turns !== newest()?.turns ? 'New discussion ↗' : 'Latest generation'
    $('currentCase').setAttribute('aria-pressed', String(!latest))
    $('latestCase').setAttribute('aria-pressed', String(latest))
    $('activity').textContent = [
      trace?.model,
      trace?.path,
      latest && running ? 'Round ' + attemptNo + ' of ' + (cfg.roundLimit || 5) + ' · ' + stage : '',
      latest && trace?.turns === newest()?.turns ? failure : '',
    ]
      .filter(Boolean)
      .join(' · ')
    const stepButton = $('retryStep')
    stepButton.hidden = !(failure && pausedJob && !busy)
    stepButton.onclick = () => {
      panel.close()
      continueGeneration()
    }
    // Reading the seminar can expose the intended verdict. Count that exposure
    // as assistance on the next answer, including for a prefetched case.
    if (
      trace &&
      trace.turns.some((t) => t.speaker === 'Brief') &&
      !(b.response != null && trace.turns === b.current?.seminar?.turns)
    ) {
      if (!trace.previewed) {
        trace.previewed = true
        save()
      }
      $('activity').textContent += ' · Includes spoilers. This attempt counts as assisted.'
    }
    renderTrace({ trace, inspecting, latest, current: b.current, escape, stageOf })
  }
  function openDiscussion(live) {
    inspecting = false
    $('stageFilter').value = ''
    latest = live
    pinned = live ? newest() : undefined
    if (!panel.open) panel.showModal()
    discussion()
  }
  $('stageFilter').onchange = () => {
    discussion()
    $('transcript').scrollTop = 0
  }
  $('uplink').onclick = () => openDiscussion(true)
  $('stages').onclick = (e) => {
    const btn = e.target.closest('button')
    if (!btn) return
    inspecting = true
    discussion()
    $('stageFilter').value = btn.dataset.stage
    $('stageFilter').onchange()
    btn.scrollIntoView({ inline: 'center', block: 'nearest' })
    const item = $('transcript').querySelector('details:last-child')
    if (item) item.open = true
  }
  $('inspect').onclick = () => {
    inspecting = !inspecting
    discussion()
    $('transcript').scrollTop = 0
  }
  $('currentCase').onclick = () => openDiscussion(false)
  $('latestCase').onclick = () => openDiscussion(true)
  $('discuss').onclick = () => openDiscussion(!b.current?.seminar && !!newest())
  $('dismiss').onclick = () => panel.close()

  // The generation pipeline, named as it runs, so a pause is never a mystery.
  const stages = [
    ['Repair:', 'repairing one field'],
    ['Practitioner:', 'proposing a practical decision'],
    ['Proctor:', 'reviewing the proposal'],
    ['How do people', 'writing the case'],
    ['Invent', 'creating the case'],
    ['Challenge', 'checking evidence and novelty'],
  ]
  const stageOf = (task) =>
    stages.find(([prefix]) => task.startsWith(prefix))?.[1] ?? 'writing the hint and explanation'
  function continueGeneration() {
    if (busy || !failure) return
    const resume = pausedJob
    if (resume?.session.blocked) {
      reframe(resume.session, resume.feedback || failure)
      resume.session.blocked = false
    }
    if (resume) note(resume.session, 'Continue', 'New refill budget · ' + (cfg.callLimit || 24) + ' calls')
    pausedJob = undefined
    failure = ''
    if (!b.current) render()
    showStatus()
    prefetch(undefined, resume)
  }
  function showStatus() {
    statusLight(failure ? 'paused' : busy ? 'busy' : 'idle', failure ? 'Paused' : busy ? stage : 'AI console')
    discussion()
    const el = $('status')
    if (failure) {
      el.innerHTML =
        '<button id="continueGeneration" class="solid">Continue</button> ' +
        escape(failure.slice(0, 180)) +
        ' <button id="status-retry">Start over</button>'
      $('continueGeneration').onclick = continueGeneration
      $('status-retry').onclick = () => {
        pausedJob = undefined
        failure = ''
        showStatus()
        prefetch()
      }
    } else if (busy)
      el.textContent =
        'Generating — ' +
        stage +
        ' · attempt ' +
        attemptNo +
        ' of ' +
        (cfg.roundLimit || 5) +
        ' · ' +
        pool().length +
        ' ready'
    else el.textContent = ''
    if (busy || failure) {
      const inspect = document.createElement('button')
      inspect.textContent = 'View seminar'
      inspect.onclick = () => openDiscussion(true)
      el.append(inspect)
    }
  }

  async function prefetch(
    budget = cfg.queueSize || 3,
    resume,
    allowance = { remaining: cfg.callLimit || 24, limit: cfg.costLimit, spent: 0 },
  ) {
    if (!b.concepts.length || busy || failure || !ready() || page) return
    if (b.focus && b.current) return
    if (b.focus) budget = 1
    const world = compose(data.worlds)
    // Bound spending even if the model reuses context labels or questions are skipped.
    const fresh = pool().filter(
      (q) =>
        q.seminar &&
        q.world === world &&
        !b.states[q.id]?.seen.includes(q.context) &&
        !b.recent.includes(q.q),
    )
    const needsRepair = b.concepts.some(({ id }) => {
      const s = b.states[id]
      return s?.repair && !fresh.some((q) => q.id === id && q.repairFor === s.last)
    })
    if (!resume && fresh.length >= (cfg.queueSize || 3) && !needsRepair) return
    busy = true
    const version = epoch,
      current = b
    const session = resume?.session ?? seminar(cfg.model, styles(cfg), cfg.proctored !== false)
    session.encounters ??= !cfg.classic
    session.lengthGuide ??=
      cfg.caseLength === 'Quick'
        ? 'Prefer a brief scene that fits in a few lines.'
        : cfg.caseLength === 'Detailed'
          ? 'Use a short case study with several clues and a plausible competing interpretation.'
          : 'Use as much context as needed to make the decision fair. Keep simple situations brief.'
    session.setting ??= compose(data.worlds, b.serial)
    if (b.focus && !resume) {
      session.concept = b.concepts[b.focus.id]
      note(session, 'Selection', session.concept.name + ' · Focused practice')
      session.repairFor = b.states[b.focus.id]?.last
    }
    let accepted,
      waitingForConcept = false,
      deferred = false
    activeJob = { book: current, session }
    let retry = true,
      feedback = resume?.feedback || ''
    const rounds = cfg.roundLimit || 5
    let replacements = 0
    session.refill = (session.refill || 0) + 1
    note(
      session,
      'Refill ' + session.refill,
      allowance.remaining +
        ' calls remaining in shared budget · ' +
        session.exchanges.length +
        ' prior calls on this case',
    )
    for (let attempt = 0; attempt < rounds && version === epoch; attempt++) {
      m.attempts++
      attemptNo = attempt + 1
      stage = 'starting'
      note(
        session,
        resume && attempt === 0 ? 'Retry step' : 'Round ' + attemptNo,
        feedback || 'Preparing the case',
      )
      showStatus()

      try {
        const ask = provider({ ...cfg, model: session.model }, key(), m, fetch, session, {
          signal: inquiryController.signal,
          allowance,
          notice: (text) => {
            if (version === epoch) $('inquiryLimit').textContent = text ? 'Inquiry · ' + text : ''
          },
        })
        const q = await fill(
          current,
          world,
          (...args) => {
            if (version !== epoch) throw Error('Source or configuration changed')
            stage = stageFor(args[2])
            session.stage = stage
            const pending = ask(...args)
            showStatus()
            return pending.then((result) => {
              if (version !== epoch) throw Error('Source or configuration changed')
              return result
            })
          },
          feedback,
          session,
        )
        if (version !== epoch) break
        accepted = q.seminar
        current.pool.push(q)
        if (current.recovery?.[q.id]) delete current.recovery[q.id].after
        const stats = (m.models ??= {})
        const model = (stats[session.model] ??= { accepted: 0, rejected: 0 })
        model.accepted++
        m.latency = (m.latency || 0) + Date.now() - session.started
        m.valid = (m.valid || 0) + 1
        failure = ''
        break
      } catch (e) {
        if (version !== epoch) break
        const providerFailure = e instanceof ProviderError
        const rejected = e instanceof ProposalRejected
        const replace = rejected || (!providerFailure && !session.patch && session.fresh)
        const capped = replace && ++replacements > 2
        const exhausted = capped || attempt + 1 >= rounds
        if (capped) note(session, 'Recovery limit', 'Two new applications tried in this refill.')
        const recoverable =
          providerFailure &&
          /Malformed model output|Missing model output|Invalid JSON response|ran out of output budget/.test(
            e.message,
          )
        const pause = exhausted || (providerFailure && !recoverable)
        const stats = (current.recovery ??= {})
        const entry = (stats[session.concept?.id ?? 'unknown'] ??= { failures: 0 })
        entry.failures++
        entry.reason = e.message
        entry.stage = stage
        entry.time = Date.now()
        if (!providerFailure || recoverable) {
          const models = (m.models ??= {})
          const result = (models[session.model] ??= { accepted: 0, rejected: 0 })
          result.rejected++
          const fallback = models[autoFree]
          if (
            cfg.qualitySwitch &&
            cfg.url === openRouter &&
            isFree(session.model) &&
            session.model !== autoFree &&
            attempt >= 1 &&
            (!fallback ||
              (fallback.accepted + 1) / (fallback.rejected + 1) >=
                (result.accepted + 1) / (result.rejected + 1))
          ) {
            note(session, 'Recovery', 'Trying Auto free after repeated failures on ' + session.model)
            session.model = autoFree
          }
        }
        if (!providerFailure && exhausted) {
          entry.after = current.events.length + 2
          session.blocked = !session.patch
          if (budget > 1 && deferCase(current, session)) {
            m.invalid++
            deferred = true
            break
          }
        }
        if (!pause && (rejected || (!session.proctored && !providerFailure && attempt === 2))) {
          reframe(session, e.message)
          session.setting = compose(data.worlds, b.serial + attempt)
        }
        note(session, pause ? 'Paused' : 'Needs revision', e.message)
        m.invalid++
        console.warn(e)
        // Feed the rejection back: the next attempt hears why this one failed.
        feedback = e instanceof ProviderError ? '' : rejectionGuidance(e.message)
        if (pause) {
          // Name the real reason: a quality reject (verdict mismatch, unclear
          // claim) is not a dead model, and questions already pooled still work.
          waitingForConcept = !providerFailure && budget > 1 && current.concepts.length === 1
          failure = 'Paused while ' + stage + ' — ' + e.message.replace(/\.$/, '') + '.'
          retry = false
          break
        }
      }
    }
    busy = false
    activeJob = undefined
    pausedJob =
      failure && version === epoch ? { book: current, session, feedback, waitingForConcept } : undefined
    if (version === epoch) current.latest = accepted ?? snapshot(session)
    save()
    if (version !== epoch) {
      failure = ''
      showStatus()
      prefetch()
      return
    }
    if (!page && !b.current) render()
    showStatus()
    if (
      retry &&
      budget > 1 &&
      (deferred || (allowance.remaining > 0 && fresh.length + 1 < (cfg.queueSize || 3)))
    )
      prefetch(budget - 1, undefined, allowance)
  }
  function switchMode(id) {
    invalidate()
    failure = ''
    pausedJob = undefined
    delete b.skipped
    if (id != null) {
      if (!b.focus && b.current && b.response == null)
        b.suspended = { current: b.current, hint: b.hint, draft: b.draft, peeked: b.peeked }
      b.focus = { id, start: b.pool.length }
    } else delete b.focus
    clearCase()
    if (!b.focus && b.suspended) {
      Object.assign(b, b.suspended)
      delete b.suspended
    }
    go(0)
  }
  function advance() {
    if (b.focus) return switchMode()
    if (b.response == null && b.current) b.skipped = { current: b.current, hint: b.hint }
    else delete b.skipped
    // A paused generation must not latch forever: moving on retries it.
    failure = ''
    showStatus()
    clearCase()
    go(0)
  }
  function clearCase() {
    delete b.undo
    b.current = null
    b.response = null
    b.hint = false
    b.draft = ''
    b.reflected = false
    b.peeked = false
  }
  function answer(given) {
    if (!b.current || b.response != null) return
    delete b.skipped
    const session = visit()
    checkpoint(b, session)
    session.count++
    b.phrase = Math.floor(Math.random() * 3)
    record(b, b.current, given, b.hint || !!b.current.seminar?.previewed, Date.now(), cfg.target)
    if (b.current.seminar) b.current.seminar.previewed = false
    b.response = given
    if (cfg.vibrate) navigator.vibrate?.(given === b.current.a ? 20 : [12, 45, 12])
    render(b.events.length % 4 === 0)
    $('viewport').scrollTop = 0
    prefetch()
  }
  function inquiry(autoImage = false) {
    const scene = $('scene'),
      actions = $('actions')
    if (b.response == null && b.current && !playable(b.current)) clearCase()
    if (!b.current) {
      const available = pool().filter(
        (item) => !ready() || (!b.states[item.id]?.seen.includes(item.context) && !b.recent.includes(item.q)),
      )
      if (available.length > 1 || available[0]?.q !== b.recent[0]) b.current = choose(b, available)
      if (b.current) delete b.current.display
      if (b.current) b.recent = [b.current.q, ...b.recent].slice(0, 24)
    }
    const q = b.current
    const encounter = q && !cfg.classic ? encounterFor(q) : null
    const text = encounter?.scene || q?.q || ''
    scene.classList.toggle('longCase', text.length > 280)
    scene.classList.toggle('encounter', !!encounter)
    actions.classList.toggle('decisions', !!encounter)
    const { feedback, draw } = theme.question(q)
    const mode = $('mode')
    mode.hidden = !b.focus && !b.skipped
    mode.replaceChildren()
    if (!mode.hidden) {
      mode.innerHTML = '<small></small><button></button>'
      mode.firstChild.textContent = b.focus ? 'Focus / ' + b.concepts[b.focus.id].name : 'Skipped inquiry'
      mode.lastChild.textContent = b.focus ? 'Exit focus ×' : 'Undo skip'
      mode.lastChild.onclick = () => {
        if (b.focus) return switchMode()
        Object.assign(b, b.skipped)
        delete b.skipped
        go(0)
      }
    }
    scene.classList.toggle('answered', b.response != null)
    $('skip').hidden = !!b.focus || !q || b.response != null
    $('skip').onclick = advance
    $('progress').textContent = b.title
    if (!q) {
      $('progress').onclick = () => go(2)
      $('progress').title = 'Open Atlas'
      scene.innerHTML =
        '<div class="loader" aria-hidden="true">◇</div>' +
        '<h2>' +
        escape(b.title) +
        '</h2><p>' +
        (!ready()
          ? b.focus
            ? 'No different case available. Enable generation for a fresh scenario.'
            : 'Connect a model in Settings to generate inquiries from this source.'
          : !b.concepts.length
            ? b.analysis?.error || b.analysis?.paused
              ? 'Source analysis paused.'
              : b.analysis?.cursor === b.analysis?.units.length
                ? 'No supported concepts found. Retry flagged passages or check the source.'
                : 'Looking for the first supported concept…'
            : failure
              ? 'Generation paused. See the seminar for details.'
              : 'Preparing a verified inquiry…') +
        '</p>'
      actions.innerHTML = '<button id="setup">Settings</button> <button id="back">Archive</button>'
      $('setup').onclick = () => $('settings').click()
      $('back').onclick = () => go(1)
      return
    }
    const c = b.concepts[q.id],
      s = b.states[q.id]
    $('progress').innerHTML =
      Array.from(
        { length: 5 },
        (_, i) => '<i class="' + (i < Math.round(mastery(s) * 5) ? 'on' : '') + '"></i>',
      ).join('') +
      ' ' +
      (b.response == null ? 'View concept' : escape(c.name))
    $('progress').title = 'Open concept in Atlas'
    $('progress').onclick = () => {
      resetFilters()
      go(2)
      revealConcept($('concept-' + c.id))
    }
    const visits = counts(b).attempts.get(q.id) || 0
    const revisit = visits - (b.response == null ? 0 : 1)
    const label =
      '<small class="folio">' +
      escape(b.title) +
      ' &nbsp; / &nbsp; ' +
      String(b.events.length + (b.response == null ? 1 : 0)).padStart(2, '0') +
      (revisit > 0 ? ' &nbsp; · &nbsp; Revisit ' + revisit : '') +
      '</small>'
    if (b.response == null) {
      const heading = encounter?.title || q.format
      const last = text.split(/(?<=[.!?])\s+/).at(-1)
      const emphasis = encounter
        ? last !== text && last.length < 112 && text.length <= 280
          ? last
          : null
        : q.claim
      scene.innerHTML =
        draw() +
        (heading ? '<small class="caseFormat">' + escape(heading) + '</small>' : '') +
        label +
        '<h1>' +
        (emphasis && text.endsWith(emphasis)
          ? escape(text.slice(0, -emphasis.length)) + '<span class="decision">' + escape(emphasis) + '</span>'
          : escape(text)) +
        '</h1>' +
        (b.hint
          ? (b.peeked ? '<small>Assisted retry</small>' : '') + '<p>' + escape(q.hint) + '</p>'
          : '<button id="hint">◇ &nbsp; Reveal hint</button>')
      if ($('hint'))
        $('hint').onclick = () => {
          b.hint = true
          render()
        }
      actions.innerHTML =
        '<div class="row"><button class="choice" id="false"><kbd aria-hidden="true">←</kbd><span>' +
        escape(encounter?.left || 'False') +
        '</span></button><button class="choice" id="true"><span>' +
        escape(encounter?.right || 'True') +
        '</span><kbd aria-hidden="true">→</kbd></button></div>'
      $('false').onclick = () => answer(false)
      $('true').onclick = () => answer(true)
    } else {
      const recall = b.events.at(-1).prompt
      const result = encounter
        ? encounterResult(encounter, b.response, q.a, feedback)
        : '<h3>' +
          escape(q.q) +
          '</h3><div class="verdict"><h1 class="accent">' +
          (feedback === 'Quiet'
            ? ''
            : (b.response === q.a
                ? ['Correct', 'Confirmed', 'That follows']
                : ['Reconsider', 'Check the premise', 'Look again'])[
                feedback === 'Varied' ? b.phrase || 0 : 0
              ] + ' · ') +
          (q.a ? 'True' : 'False') +
          '</h1></div>'
      scene.innerHTML =
        label +
        result +
        (recall
          ? '<label>Why? Try explaining it before you look (optional).<textarea id="draft"></textarea></label>'
          : '') +
        '<details id="feedback" ' +
        (!recall || b.reflected ? 'open' : '') +
        '><summary>Explanation</summary><small class="principle">' +
        escape(c.name) +
        '</small>' +
        q.why
          .split(/\n\n+/)
          .map(
            (part, i) =>
              '<p>' +
              (i === 1
                ? '<small>In this case</small>'
                : i === 2
                  ? '<small>In everyday life</small>'
                  : '<small>The principle</small>') +
              escape(part) +
              '</p>',
          )
          .join('') +
        (recall && !b.reflected
          ? '<button id="reflect" disabled>My explanation covered the principle</button>'
          : '') +
        '<details><summary>Source passage</summary>' +
        escape(q.quote) +
        '</details><div id="illustration"></div></details>'
      illustrations.show($('illustration'), q, autoImage)
      if (recall) {
        $('draft').value = b.draft || ''
        const reflect = $('reflect')
        if (reflect) reflect.hidden = !!b.peeked
        if (reflect) {
          const update = () => {
            b.draft = $('draft').value
            reflect.disabled = b.draft.trim().length < 8 || b.peeked
            save()
          }
          $('draft').oninput = update
          $('feedback').ontoggle = () => {
            if ($('feedback')?.open && (b.draft || '').trim().length < 8) {
              b.peeked = true
              reflect.hidden = true
              update()
            }
          }
          reflect.onclick = () => {
            s.recalled = true
            mark(s)
            b.reflected = true
            render()
          }
          update()
        }
      }
      actions.innerHTML =
        (b.undo ? '<button id="undo" title="Retry as assisted">Undo answer</button> ' : '') +
        '<button class="solid" id="next">' +
        (b.focus ? 'Resume stream' : encounter ? 'Next encounter' : 'Next inquiry') +
        ' &nbsp; ↑</button>'
      if ($('undo'))
        $('undo').onclick = () => {
          if (undoAnswer(b, data.visits)) {
            invalidate()
            pausedJob = undefined
            failure = ''
            go(0)
          }
        }
      $('next').onclick = advance
    }
  }
  function inspectData() {
    const { url, key: secret, ...settings } = cfg
    const views = {
      Concepts: b.concepts,
      'Learning state': b.states,
      Attempts: b.events,
      'Generation failures': b.recovery || {},
      Cases: b.pool,
      Analysis: b.analysis ?? {},
      'Latest seminar': b.latest ?? {},
      Visits: data.visits,
      Metrics: m,
      Worlds: data.worlds,
      Preferences: { settings, theme: data.theme, prompts: data.prompts },
      'Whole library': { ...data, settings },
    }
    const selector = $('dataset')
    if (!selector.length) for (const label of Object.keys(views)) selector.add(new Option(label, label))
    if (['Cases', 'Whole library', 'Latest seminar'].includes(selector.value)) {
      for (const item of selector.value === 'Whole library' ? data.books : [b]) {
        if (item.current && item.response == null) item.hint = true
        if (item.suspended) item.suspended.hint = true
        if (item.skipped) item.skipped.hint = true
      }
      save()
    }
    $('raw').textContent = JSON.stringify(views[selector.value], null, 2)
  }
  $('dataset').onchange = inspectData
  $('records').ontoggle = () => {
    if ($('records').open) inspectData()
    else $('raw').textContent = ''
  }
  $('download').onclick = () => {
    inspectData()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([$('raw').textContent], { type: 'application/json' }))
    link.download = 'lore-rush-' + $('dataset').value + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  function archive() {
    if ($('records').open) inspectData()
    $('sources').innerHTML = data.books
      .map(
        (item, i) => `<article><div class="row"><h3>${escape(item.title)}</h3>
      <button data-index="${i}" aria-current="${b === item}" class="accent">${b === item ? 'Resume' : 'Study'} ↗</button></div>
      <small><span data-count="${i}">${quantity(item.concepts.length, 'concept')}</span> · ${quantity(counts(item).revisits, 'revisit')}</small><details><summary>Read source</summary><div style="white-space:pre-wrap">${escape(item.text)}</div></details></article>`,
      )
      .join('')
    $('sources')
      .querySelectorAll('button')
      .forEach((btn) => (btn.onclick = () => select(+btn.dataset.index)))
    $('worlds').innerHTML = data.worlds
      .map(
        (w) => `<label><input type="checkbox" ${w.active ? 'checked' : ''}> ${escape(w.name)}</label>
      <details><summary>World notes</summary>${Object.entries(w)
        .filter(([, v]) => typeof v === 'string' && v)
        .map(([key, value]) => '<small>' + escape(key) + '</small><p>' + escape(value) + '</p>')
        .join('')}</details>`,
      )
      .join('')
    $('worlds')
      .querySelectorAll('input')
      .forEach(
        (el, i) =>
          (el.onchange = () => {
            failure = ''
            data.worlds[i].active = el.checked
            invalidate()
            pausedJob = undefined
            save()
          }),
      )
  }
  function select(i) {
    invalidate()
    pausedJob = undefined
    failure = ''
    stopAnalysis()
    resetFilters()
    data.active = i
    b = data.books[i]
    go(0)
  }
  const add = $('add')
  add.querySelector('[type=file]').onchange = async (e) => {
    const file = e.target.files[0]
    if (file) {
      add.elements.body.value = await file.text()
      add.elements.title.value = file.name
    }
  }
  add.onsubmit = (e) => {
    e.preventDefault()
    const { title, body } = add.elements
    if (!body.value.trim() || !title.value.trim()) return
    data.books.push(book(title.value, body.value.trim()))
    add.reset()
    select(data.books.length - 1)
  }
  const cancelLore = bindLoreEditor({
    data,
    save,
    key,
    ready,
    onActivate() {
      invalidate()
      failure = ''
      pausedJob = undefined
      render()
    },
  })
  const quantity = (n, unit) => n + ' ' + unit + (n === 1 ? '' : 's')
  function atlas() {
    const term = $('search').value.trim().toLowerCase()
    const filter = $('filter').value
    const visible = b.concepts.filter((c) => {
      const state = b.states[c.id]
      return (
        [c.name, c.rule, c.quote, c.trap].join(' ').toLowerCase().includes(term) &&
        (filter === 'All' ||
          (filter === 'Due' ? state?.due <= Date.now() : filter === 'Missed' ? state?.misses : !state))
      )
    })
    const open = [...$('map').querySelectorAll('article details[open]')].map((d) => d.closest('article').id)
    const { attempts, explored, revisits } = counts(b)
    const due = Object.values(b.states).filter((s) => s.due <= Date.now()).length
    $('map').innerHTML =
      '<small>' +
      escape(b.title) +
      '</small>' +
      `<p>${explored} of ${quantity(b.concepts.length, 'concept')} explored · ${quantity(revisits, 'revisit')} · ${due} due for review</p>` +
      (term || filter !== 'All'
        ? '<small>' + visible.length + ' found' + '</small>'
        : constellation(b, escape)) +
      visible
        .map((c) => {
          const s = b.states[c.id]
          const n = attempts.get(c.id) || 0
          return `<article id="concept-${c.id}"><div class="row"><h3>${c.id + 1} · ${escape(c.name)}</h3><button class="practice" data-practice="${c.id}">${ready() ? 'Generate' : 'Practice'} ↗</button></div>
        <div class="evidence" role="meter" aria-label="Learning evidence" aria-valuenow="${Math.round(mastery(s) * 100)}"><span style="width:${mastery(s) * 100}%"></span></div>
        <p>${s ? `${quantity(n, 'attempt')} · ${quantity(n - 1, 'revisit')} · ${quantity(s.seen.length, 'scenario')} · ${s.contexts.length} solved unaided · ${s.recalled ? 'explained' : 'retrieval pending'} · ${s.retained ? 'retained' : 'retention pending'} · ${s.due <= Date.now() ? 'Due now' : 'Review ' + new Date(s.due).toLocaleString()}` : 'Unexplored'}</p>
        ${s?.misses && c.trap ? '<p class="accent">Revisit this assumption — ' + escape(c.trap) + '</p>' : ''}
        ${c.links.map((i) => `<a href="#concept-${i}">${c.prerequisites?.includes(i) ? 'Requires' : '↔'} ${escape(b.concepts[i].name)}</a>`).join(' &nbsp; ')}
        <details><summary>Principle & evidence</summary>${escape(c.rule)}${c.trap ? '<p>Misconception · ' + escape(c.trap) + '</p>' : ''}<p>${escape(c.conditions === '-' ? '' : c.conditions || '')}</p><blockquote>${escape(c.quote)}</blockquote></details></article>`
        })
        .join('') +
      report(data)
    for (const id of open) if ($(id)) $(id).querySelector('details').open = true
  }
  $('search').oninput = atlas
  $('filter').onchange = atlas
  function resetFilters() {
    $('search').value = ''
    $('filter').selectedIndex = 0
  }
  $('map').onclick = (e) => {
    const btn = e.target.closest('[data-practice]')
    if (btn) return switchMode(+btn.dataset.practice)
    const node = e.target.closest('a')
    if (!node) return
    e.preventDefault()
    resetFilters()
    atlas()
    revealConcept($(node.getAttribute('href').slice(1)))
  }
  function revealConcept(article) {
    article.querySelector('summary').focus({ preventScroll: true })
    article.querySelector('details').open = true
    article.scrollIntoView({ block: 'center' })
  }
  const dialog = $('preferences')
  let previousConfig
  const configValues = () =>
    JSON.stringify(
      Array.from(form)
        .filter((el) => el.name && !['palette', 'vibrate', 'classic'].includes(el.name))
        .map((el) => [el.name, el.type === 'checkbox' ? el.checked : el.value]),
    )
  $('settings').onclick = () => {
    $('config').reset()
    for (const group of document.querySelectorAll('#config > details')) group.open = false
    for (const [k, v] of Object.entries(cfg)) {
      if (form[k].type === 'checkbox') form[k].checked = v
      else form[k].value = v
    }
    syncRouter()
    theme.open()
    refreshStyles()
    form.key.value = key() || ''
    previousConfig = configValues()
    $('problem').textContent = failure
    $('advanced').open = !b.pool.length
    dialog.showModal()
    dialog.scrollTop = 0
  }
  $('config').addEventListener(
    'invalid',
    (e) => {
      const group = e.target.closest('details')
      if (group) group.open = true
    },
    true,
  )
  function syncRouter() {
    syncFree()
    $('routerOptions').hidden = form.url.value.trim() !== openRouter
  }
  form.url.oninput = () => {
    syncRouter()
    form.key.value = ''
  }
  dialog.onclose = theme.revert
  $('close').onclick = () => dialog.close()
  $('config').onsubmit = (e) => {
    e.preventDefault()
    if (configValues() === previousConfig) {
      const changed = !!cfg.classic !== form.classic.checked
      cfg.classic = form.classic.checked
      cfg.palette = form.palette.value
      cfg.vibrate = form.vibrate.checked
      theme.commit()
      dialog.close()
      if (changed && b.current) {
        render()
        $('viewport').scrollTop = 0
        return
      }
      if (b.current) {
        const offset = $('viewport').scrollTop
        const { draw } = theme.question(b.current)
        if (b.response == null) {
          $('scene').querySelector('.art')?.remove()
          $('scene').insertAdjacentHTML('afterbegin', draw())
        }
        $('viewport').scrollTop = offset
      }
      save()
      return
    }
    for (const el of form) {
      if (!el.name || el.name === 'key') continue
      cfg[el.name] =
        el.type === 'checkbox' ? el.checked : el.type === 'number' ? el.valueAsNumber : el.value.trim()
    }
    stopAnalysis()
    if (b.analysis) delete b.analysis.error
    cancelLore()
    theme.commit()
    sessionStorage.setItem('lr-url', cfg.url)
    sessionStorage.setItem('lr-key', form.key.value.trim())
    invalidate()
    pausedJob = undefined
    failure = ''
    dialog.close()
    const offset = $('viewport').scrollTop
    go(page)
    $('viewport').scrollTop = offset
  }
  document.onkeydown = (e) => {
    if (
      page ||
      document.querySelector('dialog[open]') ||
      e.repeat ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.matches('textarea,input')
    )
      return
    if (['ArrowLeft', 'f'].includes(e.key)) answer(false)
    if (['ArrowRight', 't'].includes(e.key)) answer(true)
    if (e.key === 's' && !$('skip').hidden) advance()
    if (e.key === 'm') $('discuss').click()
    if (e.key === 'h') $('hint')?.click()
    if (e.key === 'ArrowUp' || (e.key === 'Enter' && e.target === document.body)) $('next')?.click()
  }
  let start
  $('inquiry').ontouchstart = (e) => {
    start = e.target.closest('textarea,button,summary,input,#dock') ? null : e.touches[0]
  }
  const resetDrag = () => {
    $('scene').style.removeProperty('--drag')
  }
  $('inquiry').ontouchmove = (e) => {
    if (!start || b.response != null) return
    const dx = e.touches[0].clientX - start.clientX
    if (Math.abs(dx) > Math.abs(e.touches[0].clientY - start.clientY))
      $('scene').style.setProperty('--drag', Math.max(-18, Math.min(18, dx / 6)) + 'px')
  }
  $('inquiry').ontouchcancel = () => {
    start = null
    resetDrag()
  }
  $('inquiry').ontouchend = (e) => {
    resetDrag()
    if (!start) return
    const dx = e.changedTouches[0].clientX - start.clientX,
      dy = e.changedTouches[0].clientY - start.clientY
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) answer(dx > 0)
    else if (
      dy < -70 &&
      $('viewport').clientHeight + $('viewport').scrollTop >= $('viewport').scrollHeight - 2
    )
      $('next')?.click()
    start = null
  }
  go(0)
}
