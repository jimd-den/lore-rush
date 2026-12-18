import { templates, configurePrompts, validatePrompt } from './prompts.js'

const byId = (id) => document.getElementById(id)
export function stageFor(shape) {
  if (shape.stakes) return 'Practitioner'
  if (shape.challenge) return 'Proctor'
  if (shape.use) return 'Writer'
  if (shape.verdict) return 'Blind review'
  if (shape.basics) return 'Explanation'
  if (shape.scene) return 'Scene repair'
  if (shape.claim) return 'Claim repair'
  return 'Hint repair'
}

export function bindConsole(data, save) {
  const editor = byId('program'),
    select = byId('role'),
    input = byId('instructions'),
    status = byId('programStatus')
  configurePrompts(data.prompts)
  const names = Object.keys(templates).sort((a, b) => Number(a.includes('/')) - Number(b.includes('/')))
  let drafts = {}
  function read() {
    const key = select.value
    input.value = drafts[key] ?? templates[key]
    byId('variables').textContent = templates[key].match(/{{\w+}}/g)?.join('  ') || 'Plain text'
    status.textContent = ''
  }
  function open(stage) {
    drafts = { ...data.prompts }
    select.replaceChildren(
      ...names.map((key, i) => new Option(String(i + 1).padStart(2, '0') + ' / ' + key, key)),
    )
    select.value = names.includes(stage) ? stage : 'Writer'
    read()
    editor.showModal()
  }
  input.oninput = () => {
    drafts[select.value] = input.value
    status.textContent = 'Unsaved changes'
  }
  select.onchange = read
  byId('restorePrompt').onclick = () => {
    delete drafts[select.value]
    read()
    status.textContent = 'Default restored · Save to apply'
  }
  byId('cancelProgram').onclick = () => editor.close()
  byId('saveProgram').onclick = () => {
    const next = {}
    for (const key of names) {
      if (drafts[key] == null || drafts[key] === templates[key]) continue
      try {
        validatePrompt(key, drafts[key])
      } catch (e) {
        select.value = key
        read()
        status.textContent = e.message
        input.focus()
        return
      }
      next[key] = drafts[key].trim()
    }
    data.prompts = next
    configurePrompts(next)
    save()
    editor.close()
  }
  byId('editPrompts').onclick = byId('programSettings').onclick = () => open()
  byId('editStage').onclick = () => open(byId('stageFilter').value)
  return (state, label) => {
    const link = byId('uplink')
    link.dataset.state = state
    link.querySelector('span').textContent = label
  }
}

function filterStages(calls, inspecting) {
  const select = byId('stageFilter')
  select.hidden = !inspecting || !calls.length
  byId('editStage').hidden = true
  if (select.hidden) return ''
  const stages = [...new Set(calls.map((c) => c.stage).filter(Boolean))]
  if (select.dataset.list !== JSON.stringify(stages)) {
    const previous = select.value
    select.replaceChildren(new Option('All stages', ''), ...stages.map((s) => new Option(s, s)))
    select.dataset.list = JSON.stringify(stages)
    if (stages.includes(previous)) select.value = previous
  }
  byId('editStage').hidden = !Object.hasOwn(templates, select.value)
  return select.value
}

export function renderTrace({ trace, inspecting, latest, current, escape, stageOf }) {
  const $ = byId
  const log = $('transcript')
  const calls = trace?.exchanges || []
  const selected = filterStages(calls, inspecting)
  $('telemetry').hidden = !calls.length
  $('inspect').textContent = inspecting ? 'Discussion' : 'Inspect calls'
  $('inspect').setAttribute('aria-pressed', String(inspecting))
  const stages = $('stages')
  const results = new Map(calls.filter((c) => c.stage).map((c) => [c.stage, c]))
  const summary = [...results].map(([name, c]) => [
    name,
    c.error
      ? '!'
      : c.ms == null
        ? '…'
        : c.reply?.verdict === 'REVISE'
          ? '↻'
          : c.reply?.verdict &&
              ['MISSING', 'UNSUPPORTED', 'UNCLEAR', 'REPEAT', 'TRIVIA'].includes(c.reply.verdict)
            ? '!'
            : '✓',
  ])
  const signature = JSON.stringify(summary)
  if (stages.dataset.signature !== signature) {
    stages.dataset.signature = signature
    stages.replaceChildren(
      ...summary.map(([stage, icon]) => {
        const button = document.createElement('button')
        button.dataset.stage = stage
        button.dataset.error = String(icon === '!')
        button.textContent = icon + ' ' + stage
        return button
      }),
    )
    if (!inspecting) stages.scrollLeft = stages.scrollWidth
  }
  for (const chip of stages.children) {
    chip.setAttribute('aria-pressed', String(chip.dataset.stage === selected))
  }
  if (calls.length) {
    const ms = trace.elapsed ?? Date.now() - trace.started
    const cost = calls.every((call) => call.cost != null)
      ? '$' + calls.reduce((n, c) => n + c.cost, 0).toFixed(5)
      : 'Cost unknown'
    const groups = new Map()
    for (const call of calls) {
      const label = call.stage || stageOf(call.messages[0].content)
      const item = groups.get(label) || { count: 0, ms: 0, cost: 0 }
      item.count++
      item.ms += call.ms || 0
      item.cost = item.cost == null || call.cost == null ? null : item.cost + call.cost
      groups.set(label, item)
    }
    const last = calls.at(-1).refill
    const subtotal = last ? ' · ' + calls.filter((c) => c.refill === last).length + ' in refill ' + last : ''
    $('stats').textContent = calls.length + ' calls · ' + (ms / 1000).toFixed(1) + ' s · ' + cost + subtotal
    if (inspecting)
      $('stats').textContent +=
        ' · ' +
        [...groups]
          .map(
            ([label, g]) =>
              label +
              ' ×' +
              g.count +
              ' (' +
              (g.ms / 1000).toFixed(1) +
              's' +
              (g.cost == null ? '' : ', $' + g.cost.toFixed(5)) +
              ')',
          )
          .join(' · ')
  }
  if (!trace) {
    log.textContent = latest
      ? 'No discussion recorded for this source yet. Enable generation in Settings to start.'
      : !current
        ? 'No current inquiry.'
        : current.world === undefined
          ? 'This is a bundled case. No model was involved.'
          : 'This case predates seminar records.'
    return
  }
  if (inspecting && calls.length) {
    const opened = new Set([...log.querySelectorAll('details[open]')].map((d) => d.dataset.index))
    log.innerHTML = calls
      .map((call, i) => {
        const time = call.ms == null ? 'pending' : call.ms + ' ms'
        if (selected && call.stage !== selected) return ''
        const title = call.stage || stageOf(call.messages[0].content)
        const message = call.messages
          .map((m) => '<small>' + escape(m.role) + '</small>' + escape(m.content))
          .join('\n\n')
        const reply =
          call.error || (call.reply ? JSON.stringify(call.reply, null, 2) : 'Waiting for response…')
        return (
          '<details data-index="' +
          i +
          '" ' +
          (opened.has(String(i)) ? 'open' : '') +
          '><summary>' +
          (i + 1) +
          ' · ' +
          escape(title) +
          '</summary><small>' +
          time +
          ' · Temperature ' +
          call.heat +
          (call.model
            ? ' · ' +
              escape(call.model) +
              (call.servedBy && call.servedBy !== call.model ? ' → ' + escape(call.servedBy) : '')
            : '') +
          (call.thinking == null
            ? ''
            : ' · Thinking requested ' +
              (call.thinking ? 'on' : 'off') +
              ' · Web search ' +
              (call.search ? 'requested' : 'off')) +
          '</small>' +
          message +
          '\n\n<small>Response</small>' +
          escape(reply) +
          (call.sources?.length ? '<small>Web sources</small>' + escape(call.sources.join('\n')) : '') +
          '</details>'
        )
      })
      .join('')
    return
  }
  const follow = log.scrollHeight - log.clientHeight - log.scrollTop < 32
  log.innerHTML = trace.turns
    .map(
      (t) =>
        '<article><small>' +
        escape(t.speaker) +
        ' · ' +
        (t.ms / 1000).toFixed(1) +
        's</small><div>' +
        escape(t.text) +
        '</div></article>',
    )
    .join('')
  if (follow) log.scrollTop = log.scrollHeight
}
