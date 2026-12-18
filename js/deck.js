const $ = (id) => document.getElementById(id)
const paths = {
  add: 'M12 2v20M2 12h20',
  library: 'M3 3v18M8 3v18M13 3v18M16 4l5 16',
  concepts: 'M4 17l7-13 9 13H4Zm0 0 10-5 6 5M11 4l3 8',
  mythos: 'M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2ZM3 4h5M5.5 1v6',
  console: 'M2 9v6M7 5v14M12 2v20M17 6v12M22 9v6',
  settings: 'M2 6h9m4 0h7M11 4h4v4h-4zM2 17h4m4 0h12M6 15h4v4H6z',
}
const names = {
  add: 'Add source',
  library: 'Library',
  concepts: 'Concepts',
  mythos: 'Mythos',
  console: 'AI console',
  settings: 'Settings',
  data: 'Data & diagnostics',
}
function icon(key) {
  return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="${paths[key]}"/></svg>`
}
export function bindDeck(go) {
  const center = $('center'),
    workspace = $('workspace'),
    viewport = $('viewport')
  let previous = 0,
    target = 'library'
  const menu = () => center.showModal()
  $('options').innerHTML = Object.keys(paths)
    .map(
      (key) =>
        `<button id="${key === 'settings' ? key : 'open-' + key}" data-open="${key}">${icon(key)}<span>${names[key]}</span></button>`,
    )
    .join('')
  $('menu').onclick = $('topMenu').onclick = menu
  $('dismissMenu').onclick = $('resumeMenu').onclick = () => center.close()
  $('options').addEventListener(
    'click',
    (e) => {
      const key = e.target.closest('button')?.dataset.open
      if (!key) return
      center.close()
      if (key === 'settings') return
      if (key === 'console') return $('uplink').click()
      target = key
      go(key === 'concepts' ? 2 : 1)
    },
    true,
  )
  $('diagnostics').onclick = () => {
    target = 'data'
    go(1)
  }
  const resume = () => {
    go(0, true)
    viewport.scrollTop = previous
  }
  $('resume').onclick = resume
  $('toMenu').onclick = () => {
    resume()
    if (!$('preferences').open) menu()
  }
  workspace.oncancel = (e) => {
    e.preventDefault()
    resume()
  }
  const groups = [...document.querySelectorAll('#config > details')]
  groups.forEach((d, i) => {
    d.name = 'category'
    d.querySelector('summary').insertAdjacentHTML(
      'afterbegin',
      icon(['mythos', 'console', 'library', 'concepts', 'settings'][i]),
    )
    d.ontoggle = () => {
      if (d.open) {
        for (const sibling of groups) if (sibling !== d) sibling.open = false
        $('preferences').scrollTop = 0
      }
    }
  })
  $('preferences').oncancel = (e) => {
    const group = groups.find((g) => g.open)
    if (group) {
      e.preventDefault()
      group.open = false
      group.querySelector('summary').focus()
    }
  }
  $('diagnostics').insertAdjacentHTML('afterbegin', icon('add'))
  return {
    page(i) {
      if (!i) {
        if (workspace.open) workspace.close()
        target = 'library'
        return
      }
      if (!workspace.open) previous = viewport.scrollTop
      const key = i === 2 ? 'concepts' : target
      $('workspaceTitle').textContent = names[key]
      $('toMenu').textContent = key === 'data' ? '← Settings' : '← Menu'
      $('archiveTitle').textContent = names[key]
      for (const [id, view] of Object.entries({
        sources: 'library',
        archiveAnalysis: 'library',
        add: 'add',
        mythos: 'mythos',
        records: 'data',
      }))
        $(id).hidden = view !== key
      $('records').open = key === 'data'
      if (!workspace.open) workspace.showModal()
      workspace.scrollTop = 0
    },
  }
}
document.addEventListener('visibilitychange', () =>
  document.documentElement.toggleAttribute('data-paused', document.hidden),
)
