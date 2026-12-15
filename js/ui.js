import { book } from './storage.js'
import { record, mark, choose, mastery } from './learner.js'
import { compose, provider, fill, rejectionGuidance } from './engine.js'
import { engraving, constellation } from './art.js'
import { report } from './report.js'

const $ = (id) => document.getElementById(id)
const escape = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const fields = [
  'Name',
  'Characters',
  'Locations',
  'Institutions',
  'Assumptions',
  'Tone',
  'Conflicts',
  'Vocabulary',
  'Aesthetic',
]
const nav = [...document.querySelectorAll('nav button')]
const pages = ['inquiry', 'archive', 'atlas']
const openRouter = 'https://openrouter.ai/api/v1/chat/completions'

export function mount({ data, save }) {
  let b = data.books[data.active],
    page = 0,
    timer,
    busy = false,
    epoch = 0,
    failure = '',
    stage = '',
    attemptNo = 0
  const m = data.metrics,
    cfg = data.settings,
    form = $('config').elements
  const key = () =>
    sessionStorage.getItem('lr-url') === cfg.url
      ? sessionStorage.getItem('lr-key')
      : cfg.url === openRouter
        ? localStorage.getItem('lorerush:key')
        : ''
  const ready = () => cfg.enabled && cfg.model && (cfg.url !== openRouter || key())
  const pool = () => {
    const world = compose(data.worlds)
    return b.pool.filter((q) => q.world === undefined || q.world === world)
  }
  const visit = () => {
    const now = Date.now(),
      last = data.visits.at(-1)
    if (!last || now - last.time > 1800000) data.visits.push({ time: now, start: now, count: 0 })
    else last.time = now
    return data.visits.at(-1)
  }
  visit()
  function render() {
    document.documentElement.dataset.theme = cfg.palette
    pages.forEach((name, i) => {
      $(name).hidden = i !== page
      nav[i].setAttribute('aria-current', String(i === page))
    })
    if (page === 0) inquiry()
    if (page === 1) archive()
    if (page === 2) atlas()
    save()
  }
  function go(i) {
    page = i
    render()
    window.scrollTo(0, 0)
    if (!page) prefetch()
  }
  nav.forEach((el, i) => (el.onclick = () => go(i)))

  // The generation pipeline, named as it runs, so a pause is never a mystery.
  const stageOf = (task) =>
    task.startsWith('Extract')
      ? 'extracting a principle from the passage'
      : task.startsWith('Give one likely')
        ? 'finding the misconception'
        : task.startsWith('Invent')
          ? 'writing the claim'
          : task.startsWith('Is the claim')
            ? 'judging the claim against the passage'
            : 'writing the hint and explanation'
  function showStatus() {
    const el = $('status')
    if (failure) {
      el.innerHTML =
        escape(failure) +
        ' · ' +
        pool().length +
        ' ready <button id="status-retry">Retry</button>'
      $('status-retry').onclick = () => {
        failure = ''
        showStatus()
        prefetch()
      }
    } else if (busy)
      el.textContent =
        'Generating — ' + stage + ' · attempt ' + attemptNo + ' of 3 · ' + pool().length + ' ready'
    else el.textContent = ''
  }

  async function prefetch(budget = 3) {
    if (busy || failure || !ready() || page) return
    const world = compose(data.worlds)
    // Bound spending even if the model reuses context labels or questions are skipped.
    const fresh = pool().filter(
      (q) => q.world === world && !b.states[q.id]?.seen.includes(q.context) && !b.recent.includes(q.q),
    )
    const needsRepair = b.concepts.some(({ id }) => {
      const s = b.states[id]
      return s?.repair && !fresh.some((q) => q.id === id && q.repairFor === s.last)
    })
    if (fresh.length >= 3 && !needsRepair) return
    busy = true
    const version = epoch,
      current = b
    let retry = true,
      feedback = ''
    for (let attempt = 0; attempt < 3 && version === epoch; attempt++) {
      m.attempts++
      attemptNo = attempt + 1
      stage = 'starting'
      showStatus()
      const start = Date.now()
      try {
        const ask = provider(cfg, key(), m)
        const q = await fill(
          current,
          world,
          (...args) => {
            if (version !== epoch) throw Error('Source or configuration changed')
            stage = stageOf(args[0])
            showStatus()
            return ask(...args)
          },
          feedback,
        )
        current.pool.push(q)
        m.latency = (m.latency || 0) + Date.now() - start
        m.valid = (m.valid || 0) + 1
        failure = ''
        break
      } catch (e) {
        m.invalid++
        console.warn(e)
        // Feed the rejection back: the next attempt hears why this one failed.
        feedback = rejectionGuidance(e.message)
        if (attempt === 2 || e.message.includes('HTTP')) {
          // Name the real reason: a quality reject (verdict mismatch, unclear
          // claim) is not a dead model, and questions already pooled still work.
          failure = 'Generation paused: ' + e.message + '.'
          retry = false
          break
        }
      }
    }
    busy = false
    save()
    if (version !== epoch) {
      failure = ''
      prefetch()
      return
    }
    if (!page && !b.current) render()
    showStatus()
    if (retry && budget > 1 && fresh.length < 2) prefetch(budget - 1)
  }
  function advance() {
    // A paused generation must not latch forever: moving on retries it.
    failure = ''
    showStatus()
    b.current = null
    b.response = null
    b.hint = false
    b.draft = ''
    b.reflected = false
    b.peeked = false
    go(0)
  }
  function answer(given) {
    if (!b.current || b.response != null) return
    visit().count++
    record(b, b.current, given, b.hint, Date.now(), cfg.target)
    b.response = given
    if (cfg.vibrate) navigator.vibrate?.(given === b.current.a ? 20 : [12, 45, 12])
    render()
    window.scrollTo(0, 0)
    prefetch()
  }
  function inquiry() {
    const scene = $('scene'),
      actions = $('actions')
    if (!b.current) {
      const available = pool()
      if (available.length > 1 || available[0]?.q !== b.recent[0]) b.current = choose(b, available)
      if (b.current) b.recent = [b.current.q, ...b.recent].slice(0, 24)
    }
    const q = b.current
    $('skip').hidden = !q || b.response != null
    $('skip').onclick = advance
    $('progress').textContent = b.title
    if (!q) {
      scene.innerHTML =
        engraving(0) +
        '<h2>' +
        escape(b.title) +
        '</h2><p>' +
        (!ready()
          ? 'Connect a model in Settings to generate inquiries from this source.'
          : failure || 'Preparing a verified inquiry…') +
        '</p>'
      actions.innerHTML =
        '<button id="setup" class="solid">Settings</button> <button id="back">Archive</button>' +
        (failure ? '<button id="retry">Retry</button>' : '')
      $('setup').onclick = () => $('settings').click()
      $('back').onclick = () => go(1)
      if ($('retry'))
        $('retry').onclick = () => {
          failure = ''
          render()
          prefetch()
        }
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
      escape(c.name)
    $('progress').title = failure
    const label =
      '<small>' +
      escape(b.title) +
      ' &nbsp; / &nbsp; Inquiry ' +
      String(b.events.length + (b.response == null ? 1 : 0)).padStart(2, '0') +
      '</small>'
    if (b.response == null) {
      scene.innerHTML =
        engraving(b.events.length) +
        label +
        '<h1>' +
        escape(q.q) +
        '</h1>' +
        (b.hint ? '<p>' + escape(q.hint) + '</p>' : '<button id="hint">◇ &nbsp; Reveal hint</button>')
      if ($('hint'))
        $('hint').onclick = () => {
          b.hint = true
          render()
        }
      actions.innerHTML =
        '<div class="row"><button class="choice" id="false"><kbd>←</kbd> False</button><button class="choice" id="true">True <kbd>→</kbd></button></div>'
      $('false').onclick = () => answer(false)
      $('true').onclick = () => answer(true)
    } else {
      const recall = b.events.at(-1).prompt
      scene.innerHTML =
        label +
        '<h3>' +
        escape(q.q) +
        '</h3><div class="verdict"><h1 class="accent">' +
        (b.response === q.a ? 'Correct' : 'Reconsider') +
        ' · ' +
        (q.a ? 'True' : 'False') +
        '</h1></div>' +
        (recall
          ? '<label>Why? Try explaining it before you look (optional).<textarea id="draft"></textarea></label>'
          : '') +
        '<details id="feedback" ' +
        (!recall || b.reflected ? 'open' : '') +
        '><summary>Explanation</summary><p>' +
        escape(q.why) +
        '</p>' +
        (recall && !b.reflected
          ? '<button id="reflect" disabled>My explanation covered the principle</button>'
          : '') +
        '<details><summary>Source passage</summary>' +
        escape(q.quote) +
        '</details></details>'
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
      actions.innerHTML = '<button class="solid" id="next">Next inquiry &nbsp; ↑</button>'
      $('next').onclick = advance
    }
  }
  function archive() {
    $('sources').innerHTML = data.books
      .map(
        (item, i) => `<article><div class="row"><h3>${escape(item.title)}</h3>
      <button data-index="${i}" class="accent">${b === item ? 'Resume' : 'Study'} ↗</button></div>
      <details><summary>Read source</summary><div style="white-space:pre-wrap">${escape(item.text)}</div></details></article>`,
      )
      .join('')
    $('sources')
      .querySelectorAll('button')
      .forEach((btn) => (btn.onclick = () => select(+btn.dataset.index)))
    $('worlds').innerHTML = data.worlds
      .map(
        (w) => `<label><input type="checkbox" ${w.active ? 'checked' : ''}> ${escape(w.name)}</label>
      <details><summary>World notes</summary>${escape(
        Object.values(w)
          .filter((x) => typeof x === 'string')
          .join(' · '),
      )}</details>`,
      )
      .join('')
    $('worlds')
      .querySelectorAll('input')
      .forEach(
        (el, i) =>
          (el.onchange = () => {
            failure = ''
            data.worlds[i].active = el.checked
            epoch++
            save()
          }),
      )
  }
  function select(i) {
    epoch++
    failure = ''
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
  $('world').innerHTML =
    fields
      .map((name, i) => `<label>${name}<input name="${name.toLowerCase()}" ${i ? '' : 'required'}></label>`)
      .join('') + '<button class="solid">Save & activate</button>'
  $('world').onsubmit = (e) => {
    e.preventDefault()
    failure = ''
    data.worlds.push({ ...Object.fromEntries(new FormData(e.target)), active: true })
    epoch++
    e.target.reset()
    render()
  }
  function atlas() {
    $('map').innerHTML =
      '<small>' +
      escape(b.title) +
      '</small>' +
      constellation(b, escape) +
      (b.concepts.length ? '' : '<p>Start an inquiry to map this source.</p>') +
      b.concepts
        .map((c) => {
          const s = b.states[c.id]
          return `<article id="concept-${c.id}"><h3>${c.id + 1} · ${escape(c.name)}</h3>
        <div class="evidence" role="meter" aria-label="Learning evidence" aria-valuenow="${Math.round(mastery(s) * 100)}"><span style="width:${mastery(s) * 100}%"></span></div>
        <p>${s ? `${s.contexts.length} contexts · ${s.recalled ? 'explained' : 'retrieval pending'} · ${s.retained ? 'retained' : 'retention pending'} · ${s.due <= Date.now() ? 'Due now' : 'Review ' + new Date(s.due).toLocaleString()}` : 'Unexplored'}</p>
        ${s?.misses ? '<p class="accent">Revisit this assumption — ' + escape(c.trap) + '</p>' : ''}
        ${c.links.map((i) => '↔ ' + escape(b.concepts[i].name)).join(' &nbsp; ')}
        <details><summary>Principle & evidence</summary>${escape(c.rule)}<p>${escape(c.conditions || '')}</p><blockquote>${escape(c.quote)}</blockquote></details></article>`
        })
        .join('') +
      report(data)
  }
  $('map').onclick = (e) => {
    const node = e.target.closest('a')
    if (!node) return
    e.preventDefault()
    const article = $(node.getAttribute('href').slice(1))
    article.querySelector('details').open = true
    article.scrollIntoView()
  }
  const dialog = document.querySelector('dialog')
  $('settings').onclick = () => {
    for (const [k, v] of Object.entries(cfg)) {
      if (form[k].type === 'checkbox') form[k].checked = v
      else form[k].value = v
    }
    form.key.value = key() || ''
    $('problem').textContent = failure
    $('advanced').open = !b.pool.length
    dialog.showModal()
  }
  form.url.oninput = () => {
    form.key.value = ''
  }
  $('close').onclick = () => dialog.close()
  $('config').onsubmit = (e) => {
    e.preventDefault()
    for (const el of form) {
      if (!el.name || el.name === 'key') continue
      cfg[el.name] =
        el.type === 'checkbox' ? el.checked : el.type === 'number' ? el.valueAsNumber : el.value.trim()
    }
    sessionStorage.setItem('lr-url', cfg.url)
    sessionStorage.setItem('lr-key', form.key.value.trim())
    epoch++
    failure = ''
    dialog.close()
    go(page)
  }
  document.onkeydown = (e) => {
    if (
      page ||
      dialog.open ||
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
    if (e.key === 'h') $('hint')?.click()
    if (e.key === 'ArrowUp' || (e.key === 'Enter' && e.target === document.body)) $('next')?.click()
  }
  let start
  $('inquiry').ontouchstart = (e) => {
    start = e.target.closest('textarea,button') ? null : e.touches[0]
  }
  $('inquiry').ontouchend = (e) => {
    if (!start) return
    const dx = e.changedTouches[0].clientX - start.clientX,
      dy = e.changedTouches[0].clientY - start.clientY
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) answer(dx > 0)
    else if (dy < -70 && innerHeight + scrollY >= document.body.scrollHeight - 2) $('next')?.click()
    start = null
  }
  go(0)
}
