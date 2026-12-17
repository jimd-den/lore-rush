import { buildLore, loreFields } from './lore.js'
import { provider } from './provider.js'
const $ = (id) => document.getElementById(id)

export function bindLoreEditor({ data, save, key, ready, onActivate }) {
  const editor = $('world')
  const fieldLabel = (k) => (k === 'text' ? 'Raw lore or premise' : k[0].toUpperCase() + k.slice(1))
  editor.innerHTML =
    loreFields
      .map(
        (k) =>
          '<label>' +
          fieldLabel(k) +
          (k === 'name'
            ? '<input name="name" required>'
            : '<textarea rows="2" name="' + k + '"></textarea>') +
          '</label>',
      )
      .join('') +
    '<label>Import lore file<input type="file" accept=".txt,.md"></label><button class="solid">Save & activate</button>'
  const draft = () => Object.fromEntries(new FormData(editor))
  const persist = () => {
    data.loreDraft = draft()
    save()
  }
  function showDraft(values) {
    for (const k of loreFields) editor.elements[k].value = values[k] || ''
    $('loreEditor').open = true
  }
  if (data.loreDraft) showDraft(data.loreDraft)
  editor.oninput = persist
  let loreJob, previousDraft
  const loreStatus = $('loreStatus')
  $('undoLore').onclick = () => {
    showDraft(previousDraft)
    persist()
    $('undoLore').hidden = true
    loreStatus.textContent = 'Previous draft restored.'
  }
  function replaceDraft(values) {
    previousDraft = draft()
    $('undoLore').hidden = false
    showDraft(values)
    persist()
  }
  $('seedForm').onsubmit = async (e) => {
    e.preventDefault()
    if (loreJob) {
      loreJob.abort()
      return
    }
    if (!ready()) {
      loreStatus.textContent = 'Enable generation and configure a model, then try again.'
      $('settings').click()
      $('advanced').open = true
      return
    }
    const job = (loreJob = new AbortController())
    const before = JSON.stringify(draft())
    $('build').textContent = 'Cancel'
    $('seed').readOnly = true
    loreStatus.textContent = 'Building lorebook…'
    try {
      const ask = provider(data.settings, key(), data.metrics, fetch, undefined, {
        signal: job.signal,
        notice: (t) => {
          loreStatus.textContent = t || 'Building lorebook…'
        },
      })
      const result = await buildLore($('seed').value, ask)
      job.signal.throwIfAborted()
      if (before !== JSON.stringify(draft()))
        throw Error('Draft changed while building. Your edits are safe. Try again.')
      replaceDraft(result)
      loreStatus.textContent = 'Draft ready. Check the details below, then save to activate.'
    } catch (error) {
      loreStatus.textContent = job.signal.aborted ? 'Cancelled. Your draft is unchanged.' : error.message
    } finally {
      $('seed').readOnly = false
      $('build').textContent = 'Build lorebook ↗'
      loreJob = undefined
      save()
    }
  }
  editor.querySelector('[type=file]').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const text = await file.text()
      replaceDraft({ ...draft(), text, name: editor.elements.name.value || file.name })
      loreStatus.textContent = 'File loaded. Review and save to activate.'
    } catch {
      loreStatus.textContent = 'Could not read the file. Try pasting the text.'
    }
    e.target.value = ''
  }
  editor.onsubmit = (e) => {
    e.preventDefault()
    loreJob?.abort()
    data.worlds.push({ ...draft(), active: true })
    editor.reset()
    delete data.loreDraft
    $('loreEditor').open = false
    $('undoLore').hidden = true
    $('seed').value = ''
    loreStatus.textContent = 'World saved and active for new cases.'
    onActivate()
  }
  return () => loreJob?.abort()
}
