import { planet, signal, engraving } from './art.js'

export const families = [
  'Observatory',
  'Transmission',
  'Field report',
  'Black box',
  'Blueprint',
  'Monolith',
  'Radar',
  'Spectrogram',
  'Manuscript',
  'Mission briefing',
  'Constellation',
  'Oscilloscope',
  'Artifact',
  'Cipher',
  'Eclipse',
  'Minimal',
]
export const generators = [
  'Orbit',
  'Signal',
  'Terrain',
  'Lissajous',
  'Particles',
  'Geometry',
  'Radar',
  'Pendulum',
  'Spirograph',
  'Eclipse',
  'Sculpture',
  'Interference',
]
const pairs = [
  ['Modern', 'Literary'],
  ['Rounded', 'Slab'],
  ['Literary', 'Modern'],
  ['Modern', 'Terminal'],
  ['Classical', 'Rounded'],
  ['Slab', 'Modern'],
  ['Rounded', 'Classical'],
  ['Terminal', 'Literary'],
]
function randomFor(seed) {
  let value = seed || 1
  return () => (value = (Math.imul(1664525, value) + 1013904223) >>> 0) / 4294967296
}
export function composeDisplay(text, history, theme) {
  const seed = Array.from(text).reduce(
    (h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0,
    history.at(-1)?.seed || 2166136261,
  )
  const random = randomFor(seed)
  const pick = (items, key, count) => {
    if (items.length === 1) return items[0]
    const avoid = history.slice(-Math.min(count, Math.max(0, items.length - 1))).map((v) => v[key])
    const options = items.filter((x) => !avoid.includes(x))
    return options[Math.floor(random() * options.length)]
  }
  const compact = text.length > 280 || theme.scale > 125
  const allowed =
    theme.layout === 'Fixed'
      ? [theme.family]
      : theme.layout === 'Selected'
        ? [theme.family, ...(theme.families || [])]
        : families.filter((f) => !compact || !['Monolith', 'Eclipse', 'Artifact', 'Radar'].includes(f))
  const family = history.length ? pick([...new Set(allowed)], 'family', 6) : allowed[0]
  const art = theme.art === 'Rotate' ? (history.length ? pick(generators, 'art', 4) : 'Orbit') : theme.art
  const pair = history.length
    ? pick(
        pairs.map((_, i) => i),
        'pair',
        3,
      )
    : 0
  const base = { seed, art, family, pair }
  const last = new Set(history.slice(-100).map((v) => v.key))
  const start = Math.floor(random() * 144)
  for (let i = 0; i < 144; i++) {
    const variant = (start + i) % 144
    const key = [art, family, pair, variant].join('/')
    if (!last.has(key)) return { ...base, key, variant }
  }
}
const series = (n, draw) => Array.from({ length: n }, (_, i) => draw(i, (i * 2 * Math.PI) / n)).join('')
const path = (fn, n = 160) =>
  '<path d="M' +
  series(
    n,
    (_, a) =>
      fn(a)
        .map((x) => x.toFixed(1))
        .join(' ') + ' ',
  ) +
  '"/>'
const circle = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`
export function instrument({ art, seed }, complexity = 100) {
  if (art === 'Hidden') return ''
  if (art === 'Orbit') return planet(seed)
  if (art === 'Signal') return signal(seed)
  if (art === 'Landscape' || art === 'Orrery') return engraving(seed)
  const rnd = randomFor(seed),
    phase = rnd() * 6,
    n = Math.round(complexity * 0.16)
  const wave = (i, a) => [
    (a - Math.PI) * 59,
    Math.sin(a * 3 + i * 0.2 + phase) * 62 * Math.sin(a / 2) + i * 1.7 - n * 0.8,
  ]
  const draw = {
    Terrain: () =>
      series(n * 2, (i) =>
        path((a) => [
          (a - Math.PI) * (42 + i * 0.42),
          i * 4 - n * 2 - 40 * Math.sin(a / 2) ** 4 * (1 + Math.cos(4 * a + phase + i * 0.14)),
        ]),
      ),
    Lissajous: () =>
      series(n, (i) => path((a) => [144 * Math.sin(3 * a + phase + i * 0.045), 77 * Math.cos(2 * a)])),
    Particles: () =>
      series(n * 21, () => {
        const r = rnd() * 96,
          a = r * 0.058 + phase + Math.floor(rnd() * 3) * 2.094 + rnd() * 0.7
        return circle(1.6 * r * Math.cos(a), r * Math.sin(a), 0.6 + rnd() * 1.3)
      }),
    Geometry: () => series(n, (_, a) => circle(48 * Math.sin(a), 48 * Math.cos(a), 51)) + circle(0, 0, 99),
    Radar: () =>
      series(5, (i) => circle(0, 0, 20 + i * 19)) +
      series(n, () => circle(rnd() * 136 - 68, rnd() * 120 - 60, 2)) +
      '<g class="sweep"><path d="M0 0V-97L32 -90Z" fill="currentColor" fill-opacity=".24"/></g>',
    Pendulum: () =>
      series(
        n,
        (i, a) =>
          `<g class="swing" style="animation-delay:-${i * 0.11}s"><path d="M0 -85L${123 * Math.sin(a + phase)} ${65 * Math.cos(a) + 20}"/>${circle(123 * Math.sin(a + phase), 65 * Math.cos(a) + 20, 6)}</g>`,
      ),
    Spirograph: () =>
      series(n, (i) =>
        path((a) => [
          73 * Math.cos(a) + 26 * Math.sin(7 * a + i * 0.13 + phase),
          73 * Math.sin(a) + 26 * Math.cos(7 * a + i * 0.13 + phase),
        ]),
      ),
    Eclipse: () =>
      `<circle r="82" fill="var(--sun)" stroke="none"/>${series(n, (i) => circle(0, 0, 84 + i))}<circle r="78" cx="${22 + 14 * Math.sin(phase)}" cy="-8" fill="var(--paper)"/>`,
    Sculpture: () =>
      series(
        n * 2,
        (i) =>
          `<rect transform="rotate(${phase * 12 + i * 3})" x="-66" y="-66" width="132" height="132" rx="${i}"/>`,
      ),
    Interference: () => series(n, (i) => path((a) => wave(i, a))),
  }
  return `<svg class="art signal scope" viewBox="-220 -115 440 230" aria-hidden="true" stroke="currentColor" stroke-width=".85" fill="none"><path d="M-210 0H210 M0 -110V110" opacity=".35" stroke-dasharray="2 5"/><g opacity=".52">${series(2, (i) => `<path transform="scale(${i ? -1 : 1} 1)" d="M177 -82h20v20M177 82h20v-20"/>`)}</g><g class="plot">${draw[art]()}</g><path stroke="var(--sun)" stroke-width="3" d="M-205 0h8 M197 0h8"/></svg>`
}
export function applyDisplay(data, q, theme, fonts) {
  const el = document.getElementById('scene')
  const history = (data.displays ??= [])
  if (!q.display) {
    q.display = composeDisplay(q.q, history, theme)
    history.push(q.display)
    if (history.length > 100) history.splice(0, history.length - 100)
  }
  const d = q.display
  const family =
    theme.layout === 'Fixed' ||
    (theme.layout === 'Selected' && ![theme.family, ...theme.families].includes(d.family))
      ? theme.family
      : d.family
  const art =
    theme.art === 'Rotate'
      ? generators.includes(d.art)
        ? d.art
        : generators[d.seed % generators.length]
      : theme.art
  el.dataset.family = family
  el.dataset.accent = theme.variation === 'Full' && d.seed % 3 === 1 ? 'solar' : 'signal'
  el.dataset.effect = ['rise', 'focus', 'slide'][d.variant % 3]
  el.dataset.trim =
    theme.ornaments === 'Off' ? 'off' : ['line', 'dots', 'cross', 'bracket'][Math.floor(d.variant / 3) % 4]
  el.dataset.variant = theme.variation === 'Calm' ? '0' : String(Math.floor(d.variant / 12) % 3)
  el.dataset.reveal =
    theme.reveal === 'Rotate' ? ['line', 'stamp', 'beam', 'plain'][Math.floor(d.variant / 36)] : theme.reveal
  const [reading, decision] = pairs[d.pair]
  el.style.setProperty('--face', fonts[theme.type === 'Shuffle' ? reading : theme.type])
  el.style.setProperty(
    '--emphasis',
    fonts[theme.emphasis === 'Shuffle' ? decision : theme.emphasis] || 'var(--face)',
  )
  return () => instrument({ ...d, art }, theme.complexity)
}
