// Only these values can cross the theme file boundary.
const palettes = {
  Ivory: ['#f8f5ec', '#24241e', '#a34022', '#db6038'],
  Midnight: ['#141b23', '#f2e8d4', '#ffae81', '#e78054'],
  Ink: ['#ffffff', '#151515', '#464646', '#999999'],
  Moss: ['#edf1e7', '#142e27', '#37634c', '#b8b255'],
  Amethyst: ['#211c2d', '#f7edff', '#ceb2ff', '#ac89db'],
}
const colors = ['paper', 'ink', 'accent', 'sun']
const fonts = {
  Literary: "Georgia, 'Times New Roman', serif",
  Modern: 'system-ui, sans-serif',
  Terminal: 'ui-monospace, monospace',
  Classical: 'Palatino, "Book Antiqua", serif',
}
const schema = {
  paper: ['Paper'],
  ink: ['Text'],
  accent: ['Accent'],
  sun: ['Sun'],
  type: ['Typeface', Object.keys(fonts)],
  art: ['Illustration', ['Landscape', 'Orrery', 'Hidden']],
  align: ['Text alignment', ['Center', 'Left']],
  buttons: ['Answer buttons', ['Outline', 'Solid', 'Minimal']],
  motion: ['Motion', ['Subtle', 'Still']],
  markers: ['Progress marks', ['Bars', 'Dots', 'Hidden']],
  scale: ['Question size', 75, 145, 100],
  width: ['Reading width', 480, 960, 760],
  leading: ['Line height', 105, 165, 118],
  space: ['Spacing', 65, 140, 100],
  size: ['Artwork size', 50, 135, 100],
  radius: ['Corner radius', 0, 40, 6],
}
export function defaults(palette) {
  const values = palettes[palette] ?? palettes.Ivory
  return Object.fromEntries(
    Object.entries(schema).map(([k, [, options, , initial]], i) => [k, initial ?? options?.[0] ?? values[i]]),
  )
}
export function parseTheme(file) {
  if (file?.version !== 1) throw Error('Expected a Lore Rush theme, version 1.')
  const result = {}
  for (const [key, [label, options, max]] of Object.entries(schema)) {
    const v = file.tokens?.[key]
    const ok =
      options === undefined
        ? typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
        : Array.isArray(options)
          ? options.includes(v)
          : Number.isInteger(v) && v >= options && v <= max
    if (!ok) throw Error('Invalid theme field · ' + label)
    result[key] = v
  }
  return result
}
function luminance(hex) {
  return hex
    .slice(1)
    .match(/../g)
    .reduce((total, part, i) => {
      const n = parseInt(part, 16) / 255
      return total + [0.2126, 0.7152, 0.0722][i] * (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
    }, 0)
}
export function bindTheme(data, palette) {
  const el = (id) => document.getElementById(id)
  const root = document.documentElement
  const controls = {}
  let draft
  function apply(t) {
    for (const key of colors) {
      root.style.setProperty('--' + key, t[key])
      el('sample').style.setProperty('--' + key, t[key])
    }
    for (const key of ['size', 'scale', 'leading', 'space']) root.style.setProperty('--' + key, t[key] / 100)
    for (const key of ['width', 'radius']) root.style.setProperty('--' + key, t[key] + 'px')
    for (const key of ['motion', 'buttons', 'art', 'markers', 'align']) root.dataset[key] = t[key]
    root.style.setProperty('--serif', fonts[t.type])
    root.style.colorScheme = luminance(t.paper) < 0.2 ? 'dark' : 'light'
  }
  const stored = () => data.theme ?? defaults(data.settings.palette)
  const revert = () => apply(stored())
  revert()
  for (const name of [...Object.keys(palettes), 'Custom']) palette.add(new Option(name, name))
  function preview() {
    apply(draft)
    const paper = luminance(draft.paper) + 0.05
    const faint = ['ink', 'accent'].filter((k) => {
      const fg = luminance(draft[k]) + 0.05
      return Math.max(fg / paper, paper / fg) < 4.5
    })
    el('themeMessage').textContent = faint.length
      ? 'Low contrast · ' + faint.map((k) => schema[k][0]).join(', ')
      : ''
  }
  function display(t) {
    draft = { ...t }
    for (const [key, input] of Object.entries(controls)) {
      input.value = draft[key]
      if (input.type === 'range')
        input.previousSibling.textContent = draft[key] + (['radius', 'width'].includes(key) ? 'px' : '%')
    }
    preview()
  }
  for (const [key, [name, values, max]] of Object.entries(schema)) {
    const label = document.createElement('label')
    label.textContent = name
    const input = document.createElement(Array.isArray(values) ? 'select' : 'input')
    if (Array.isArray(values)) for (const v of values) input.add(new Option(v, v))
    else if (values !== undefined) {
      Object.assign(input, { type: 'range', min: values, max })
      label.append(document.createElement('output'))
    } else input.type = 'color'
    input.id = 'theme-' + key
    controls[key] = input
    label.append(input)
    el('tokens').append(label)
    input.oninput = () => {
      if (colors.includes(key)) palette.value = 'Custom'
      display({ ...draft, [key]: input.type === 'range' ? input.valueAsNumber : input.value })
    }
  }
  palette.onchange = () => {
    const t = defaults(palette.value)
    if (palette.value !== 'Custom') for (const key of colors) draft[key] = t[key]
    display(draft)
  }
  el('restore').onclick = () => {
    palette.value = 'Ivory'
    display(defaults('Ivory'))
  }
  el('exportTheme').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, tokens: draft }, null, 2)], { type: 'application/json' }),
    )
    a.download = 'lore-rush-theme.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const file = el('themeFile')
  el('loadTheme').onclick = () => file.click()
  file.onchange = async () => {
    const source = file.files[0]
    if (!source) return
    file.value = ''
    try {
      if (source.size > 16384) throw Error('Choose a theme under 16 KB.')
      const imported = parseTheme(JSON.parse(await source.text()))
      if (!file.closest('dialog').open) return
      palette.value = 'Custom'
      display(imported)
    } catch (e) {
      el('themeMessage').textContent = e instanceof SyntaxError ? 'Choose a JSON theme file.' : e.message
    }
  }
  return {
    open: () => display(stored()),
    revert,
    commit: () => {
      data.theme = { ...draft }
    },
  }
}
