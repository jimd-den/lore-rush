import { families, generators, applyDisplay } from './display.js'
// Only these values can cross the theme file boundary.
const palettes = {
  Nostromo: ['#08120f', '#ebfff0', '#7bf590', '#f4ce75'],
  Voyager: ['#081623', '#eff7ff', '#78ddff', '#ff9c48'],
  Obsidian: ['#090909', '#fafafa', '#cccccc', '#fefefe'],
  Occult: ['#19151c', '#fff6e3', '#e8c080', '#cb9aff'],
  Paper: ['#f8f5ec', '#24241e', '#923723', '#d25b3b'],
  Mainframe: ['#0a1011', '#edf6f2', '#70ffcf', '#ffb668'],
  Plasma: ['#140e20', '#fff5ff', '#e6a5ff', '#ff815c'],
  Amber: ['#16120c', '#fff1d9', '#ffbf57', '#fff7ab'],
  Ivory: ['#f8f5ec', '#24241e', '#a34022', '#db6038'],
  Midnight: ['#141b23', '#f2e8d4', '#ffae81', '#e78054'],
  Ink: ['#ffffff', '#151515', '#464646', '#999999'],
  Moss: ['#edf1e7', '#142e27', '#37634c', '#b8b255'],
  Amethyst: ['#211c2d', '#f7edff', '#ceb2ff', '#ac89db'],
}
const colors = ['paper', 'ink', 'accent', 'sun']
const fonts = {
  Literary: "Georgia, 'Times New Roman', serif",
  Rounded: 'ui-rounded, "Trebuchet MS", system-ui, sans-serif',
  Slab: 'Rockwell, "Courier New", monospace',
  Modern: 'system-ui, sans-serif',
  Terminal: 'ui-monospace, monospace',
  Classical: 'Palatino, "Book Antiqua", serif',
}
const schema = {
  paper: ['Paper'],
  ink: ['Text'],
  accent: ['Accent'],
  sun: ['Sun'],
  type: ['Typeface', [...Object.keys(fonts), 'Shuffle']],
  interface: ['Interface type', ['Terminal', 'Modern', 'Slab', 'Rounded']],
  emphasis: ['Decision type', ['Match', ...Object.keys(fonts), 'Shuffle']],
  texture: ['Screen', ['Clear', 'Scanlines']],
  art: ['Illustration', ['Landscape', ...generators, 'Orrery', 'Rotate', 'Hidden']],
  align: ['Text alignment', ['Center', 'Left']],
  buttons: ['Answer buttons', ['Outline', 'Solid', 'Minimal']],
  motion: ['Motion', ['Subtle', 'Still']],
  feedback: ['Feedback', ['Direct', 'Varied', 'Quiet']],
  touch: ['Touch target', 44, 60, 48],
  markers: ['Progress marks', ['Bars', 'Dots', 'Hidden']],
  scale: ['Question size', 75, 145, 100],
  width: ['Reading width', 480, 960, 760],
  leading: ['Line height', 105, 165, 118],
  space: ['Spacing', 65, 140, 100],
  size: ['Artwork size', 50, 135, 100],
  radius: ['Corner radius', 0, 40, 6],
  layout: ['Composition', ['Procedural', 'Selected', 'Fixed']],
  family: ['Base layout', families],
  variation: ['Variation', ['Full', 'Calm']],
  ornaments: ['Ornaments', ['On', 'Off']],
  complexity: ['Line density', 50, 135, 100],
  speed: ['Motion duration', 50, 175, 100],
  ambient: ['Ambient motion', ['On', 'Off']],
  edge: ['Border contrast', 40, 160, 100],
  reveal: ['Answer reveal', ['Rotate', 'stamp', 'line', 'beam', 'plain']],
}
export function defaults(palette) {
  const values = palettes[palette] ?? palettes.Ivory
  const tokens = Object.fromEntries(
    Object.entries(schema).map(([k, [, options, , initial]], i) => [k, initial ?? options?.[0] ?? values[i]]),
  )
  tokens.families = []
  if (palette === 'Occult') Object.assign(tokens, { type: 'Classical', art: 'Geometry' })
  if (palette === 'Voyager') Object.assign(tokens, { type: 'Modern', art: 'Radar' })
  if (palette === 'Nostromo') Object.assign(tokens, { type: 'Terminal', art: 'Signal', texture: 'Scanlines' })
  if (palette === 'Plasma') Object.assign(tokens, { type: 'Rounded', art: 'Lissajous' })
  if (palette === 'Obsidian') Object.assign(tokens, { type: 'Modern', art: 'Hidden' })
  if (palette === 'Amber') Object.assign(tokens, { type: 'Terminal', art: 'Interference' })
  if (palette === 'Mainframe')
    Object.assign(tokens, {
      type: 'Shuffle',
      emphasis: 'Shuffle',
      art: 'Rotate',
      radius: 2,
      feedback: 'Varied',
    })
  return tokens
}
export function parseTheme(file) {
  if (file?.version !== 1) throw Error('Expected a Lore Rush theme, version 1.')
  const result = {}
  for (const [key, [label, options, max]] of Object.entries(schema)) {
    const v =
      file.tokens?.[key] ??
      ([
        'touch',
        'feedback',
        'interface',
        'emphasis',
        'texture',
        'layout',
        'family',
        'variation',
        'ornaments',
        'complexity',
        'speed',
        'ambient',
        'edge',
        'reveal',
      ].includes(key)
        ? defaults('Ivory')[key]
        : undefined)
    const ok =
      options === undefined
        ? typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
        : Array.isArray(options)
          ? options.includes(v)
          : Number.isInteger(v) && v >= options && v <= max
    if (!ok) throw Error('Invalid theme field · ' + label)
    result[key] = v
  }
  const list = file.tokens?.families ?? []
  if (!Array.isArray(list) || list.length > families.length || !list.every((v) => families.includes(v)))
    throw Error('Invalid layout selection')
  result.families = [...new Set(list)]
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
    for (const key of ['width', 'radius', 'touch']) root.style.setProperty('--' + key, t[key] + 'px')
    for (const key of ['motion', 'buttons', 'art', 'markers', 'align', 'texture']) root.dataset[key] = t[key]
    root.dataset.ambient = t.ambient
    root.style.setProperty('--speed', t.speed * 1.8 + 'ms')
    root.style.setProperty('--period', t.speed * 0.12 + 's')
    root.style.setProperty('--borderMix', t.edge * 0.42 + '%')
    root.style.setProperty('--mono', fonts[t.interface])
    root.style.setProperty('--serif', fonts[t.type] ?? fonts.Modern)
    const brightness = [t.paper, t.ink].map((v) => luminance(v) + 0.05)
    root.dataset.contrast = Math.max(...brightness) / Math.min(...brightness) < 4.5 ? 'low' : 'normal'
    root.style.colorScheme = luminance(t.paper) < 0.2 ? 'dark' : 'light'
  }
  const stored = () => ({ ...defaults(data.settings.palette), ...data.theme })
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
        input.previousSibling.textContent =
          draft[key] + (['radius', 'width', 'touch'].includes(key) ? 'px' : '%')
    }
    el('layouts').hidden = t.layout !== 'Selected'
    for (const check of el('layouts').querySelectorAll('input'))
      check.checked = draft.families.includes(check.value)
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
    el(
      [
        'type',
        'interface',
        'emphasis',
        'scale',
        'leading',
        'motion',
        'ambient',
        'speed',
        'reveal',
        'feedback',
      ].includes(key)
        ? 'typeTokens'
        : 'tokens',
    ).append(label)
    input.oninput = () => {
      if (colors.includes(key)) palette.value = 'Custom'
      display({ ...draft, [key]: input.type === 'range' ? input.valueAsNumber : input.value })
    }
  }
  for (const family of families) {
    const label = document.createElement('label'),
      check = document.createElement('input')
    check.type = 'checkbox'
    check.value = family
    check.onchange = () => {
      draft.families = [...el('layouts').querySelectorAll(':checked')].map((c) => c.value)
    }
    label.append(check, family)
    el('layouts').append(label)
  }
  palette.onchange = () => {
    const t = defaults(palette.value)
    if (palette.value !== 'Custom')
      Object.assign(draft, { ...t, touch: draft.touch, scale: draft.scale, motion: draft.motion })
    display(draft)
  }
  el('restore').onclick = () => {
    palette.value = 'Mainframe'
    display(defaults('Mainframe'))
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
    question(q) {
      const t = stored()
      return { feedback: t.feedback, draw: q ? applyDisplay(data, q, t, fonts) : () => '' }
    },
    open: () => display(stored()),
    revert,
    commit: () => {
      data.theme = { ...draft }
    },
  }
}
