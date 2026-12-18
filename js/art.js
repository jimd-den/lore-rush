// A line engraving, seeded by the inquiry so resuming preserves the landscape.
export function engraving(seed) {
  let s = seed + 41
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const ridge = (level, peaks) => {
    let noise = 0
    const edge = Array.from({ length: 361 }, (_, i) => {
      const x = (i / 360) * (peaks.length - 1),
        j = Math.floor(x)
      noise = noise * 0.84 + (random() - 0.5) * 5
      return level + peaks[j] + ((peaks[j + 1] ?? 0) - peaks[j]) * (x - j) + noise
    })
    return `<path fill="var(--paper)" d="M60 222 ${edge.map((y, i) => 'L' + (60 + i) + ' ' + y.toFixed(1)).join('')} L420 222Z"/>
    ${repeat(355, (i) => `<path opacity="${0.26 + random() * 0.7}" d="M${60 + i} ${edge[i]}l${(edge[i + 5] - edge[i]) * 0.55 + random() * 5} ${random() * 26 + 2}"/>`)}`
  }
  return `<svg class="art" aria-hidden="true" viewBox="0 0 480 250" stroke="currentColor" stroke-width=".8" fill="none">
  <defs><clipPath id="land"><ellipse cx="240" cy="134" rx="180" ry="89"/></clipPath></defs>
  <g class="dial" transform="translate(240 125)">
  ${repeat(72, (i) => `<path transform="rotate(${i * 5})" d="M0 -110v${i % 6 ? 3 : 8}" opacity="${i % 6 ? 0.48 : 0.9}"/>`)}
  </g>
  <circle cx="240" cy="125" r="110"/><circle cx="240" cy="125" r="101" stroke-dasharray="1 4"/>
  <ellipse cx="240" cy="125" rx="207" ry="56" transform="rotate(-15 240 125)"/>
  <path d="M240 0V250M20 125H460" stroke-dasharray="2 4"/>
  <g fill="currentColor">${repeat(46, () => `<circle cx="${45 + 390 * random()}" cy="${38 + random() * 129}" r="${random() * 0.8}"/>`)}
  <circle cx="240" cy="15" r="4"/><g class="satellite"><circle cx="414" cy="57" r="9" stroke="var(--paper)" stroke-width="2"/><circle cx="414" cy="57" r="13" fill="none"/></g>
  ${[
    [112, 67],
    [367, 100],
    [190, 38],
    [55, 149],
  ]
    .map(
      ([x, y]) => `<path transform="translate(${x} ${y})" d="M0 -10Q0 0 6 0Q0 0 0 10Q0 0 -6 0Q0 0 0 -10"/>`,
    )
    .join('')}</g>
  <circle cx="240" cy="121" r="58" fill="var(--sun)" stroke="none"/>
  <g class="orrery"><ellipse cx="240" cy="125" rx="154" ry="32" transform="rotate(18 240 125)"/><circle cx="240" cy="125" r="78" stroke-dasharray="2 4"/><circle cx="166" cy="101" r="10" fill="var(--ink)"/></g>
  <g class="landscape" clip-path="url(#land)">${ridge(165, [12, -6, -34, -13, -26, -7, -17, -46, -22, -27, 9])}
  ${ridge(179, [3, -21, -30, -13, -8, 3, -7, -11, -20, -9, 4])}
  ${ridge(208, [4, -23, -13, -8, -16, -31, -15, 0])}</g>
  <path d="M120 224H360M210 229H270"/>
  <path d="M15 125l5 -5 5 5 -5 5Z M455 125l5 -5 5 5 -5 5Z" fill="var(--accent)" stroke="none"/><circle cx="240" cy="242" r="3" fill="currentColor"/></svg>`
}

// Compact, keyboard-accessible links between the most recently studied concepts.
export function constellation(book, escape) {
  const nodes = book.concepts
    .slice()
    .sort((a, b) => (book.states[b.id]?.last ?? -1) - (book.states[a.id]?.last ?? -1))
    .slice(0, 8)
  if (nodes.length < 2) return ''
  const coords = new Map(
    nodes.map(({ id }, i) => {
      const angle = (Math.PI * 2 * i) / nodes.length - Math.PI / 2
      return [id, [160 + 105 * Math.cos(angle), 95 + 65 * Math.sin(angle)]]
    }),
  )
  const edges = nodes
    .flatMap((c) =>
      c.links
        .filter((id) => coords.has(id))
        .map((id) => `<path d="M${coords.get(c.id)}L${coords.get(id)}"/>`),
    )
    .join('')
  const labels = nodes
    .map((c) => {
      const [x, y] = coords.get(c.id),
        state = book.states[c.id]
      const fill = state ? 'var(--accent)' : 'var(--paper)'
      const name = escape(c.name)
      return `<a href="#concept-${c.id}" aria-label="${name}"><title>${name}</title>
      <circle cx="${x}" cy="${y}" r="23" fill="transparent"/><circle cx="${x}" cy="${y}" r="14" fill="${fill}" stroke="currentColor"/>
      ${state?.due <= Date.now() ? `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="var(--accent)"/>` : ''}
      <text x="${x}" y="${y + 4}" text-anchor="middle" font-family="monospace" font-size="11" fill="${state ? 'var(--paper)' : 'currentColor'}">${c.id + 1}</text></a>`
    })
    .join('')
  return `<svg viewBox="0 0 320 190" class="network" aria-label="Recent concepts"><ellipse cx="160" cy="95" rx="105" ry="65" stroke="currentColor" stroke-dasharray="1 5" fill="none"/><g stroke="currentColor" opacity=".55">${edges}</g>${labels}</svg>
    <p>Select a concept · filled means studied, ringed means due.</p>`
}

// Tilted cross sections around a deformed ring, with a fixed instrument scale.
export function signal(seed) {
  const series = (n, draw) => Array.from({ length: n }, (_, i) => draw(i, (2 * Math.PI * i) / n)).join('')
  const tilt = -18 + 6 * Math.sin(seed)
  return `<svg class="art signal" viewBox="-240 -114 480 228" aria-hidden="true" fill="none" stroke="currentColor">
  <g opacity=".44" stroke-width=".7">
  <path d="M-224 0H224 M0 -108V108" stroke-dasharray="2 5"/>
  ${series(
    2,
    (
      i,
    ) => `<g transform="scale(${i ? -1 : 1} 1)"><path d="M176 -76h12v12 M176 76h12v-12 M205 -5v10m-5 -5h10"/>
  ${series(11, (j) => `<path d="M155 ${(j - 5) * 7}h${j % 5 ? 3 : 9}"/>`)}</g>`,
  )}
  ${series(120, (i) => `<path transform="rotate(${i * 3})" d="M0 -106v${i % 10 ? 2 : 7}"/>`)}
  </g>
  <g transform="rotate(${tilt})">
  <ellipse rx="160" ry="42" stroke-width=".7" opacity=".6"/>
  <circle cx="160" r="4" fill="var(--sun)" stroke="none"/>
  <g class="coil">${series(96, (i, a) => {
    const r = 78 + 10 * Math.sin(3 * a + seed)
    return `<ellipse transform="translate(${(r * Math.cos(a)).toFixed(2)} ${(r * 0.62 * Math.sin(a)).toFixed(2)}) rotate(${i * 3.75 + seed * 12})" rx="${30 + 6 * Math.cos(4 * a + seed)}" ry="40" stroke-width=".85" opacity="${0.52 + 0.38 * Math.cos(a)}"/>`
  })}</g></g>
  <path fill="var(--sun)" stroke="none" d="M0 -15Q1 0 12 0Q1 0 0 15Q-1 0 -12 0Q-1 0 0 -15"/>
  </svg>`
}

// Project the visible latitude and longitude grid onto the near hemisphere.
export function planet(seed) {
  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
  const angle = -21 + Math.sin(seed) * 11
  let n = seed + 25
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647
  const band = (i) => `<ellipse rx="${148 + i * 2}" ry="${32 + i * 0.64}" opacity="${i % 4 ? 0.42 : 0.95}" />`
  return `<svg class="art signal planet" viewBox="-235 -118 470 236" fill="none" stroke="currentColor" stroke-width=".8" aria-hidden="true">
 <g opacity=".55">${seq(80, () => `<circle cx="${random() * 420 - 210}" cy="${random() * 190 - 95}" r="${random() * 0.8}" fill="currentColor" stroke="none"/>`)}
 <path stroke-dasharray="2 5" d="M-224 0H224 M0 -118V118"/>
 ${seq(
   2,
   (i) => `<g transform="scale(${i ? -1 : 1} 1)"><path d="M185 -86h14v14 M185 86h14v-14 M207 0h12m-6 -6v12"/>
 ${seq(17, (j) => `<path d="M190 ${(j - 8) * 6}h${j % 4 ? 3 : 8}"/>`)}</g>`,
 )}
 </g>
 <g transform="rotate(${angle})">
 <circle cx="83" cy="-39" r="30" fill="var(--sun)" stroke="none"/>
 <circle cx="83" cy="-39" r="35" stroke="var(--sun)" stroke-dasharray="1 3"/>
 <g class="orbit">${seq(90, (i) => `<path transform="rotate(${i * 4})" d="M0 -106v${i % 5 ? 2 : 6}" opacity=".5"/>`)}
 <circle cy="-103" r="3" fill="currentColor"/></g>
 ${seq(12, band)}
 <circle r="85" fill="var(--paper)" stroke-width="1.6"/>
 ${seq(25, (i) => `<ellipse rx="${85 * Math.sin(((i + 1) * Math.PI) / 52)}" ry="85" opacity=".64"/>`)}
 ${seq(35, (i) => {
   const a = ((i - 17) * Math.PI) / 36,
     x = 85 * Math.cos(a),
     y = 85 * Math.sin(a)
   return `<path d="M${-x} ${y}Q0 ${y + 26 * Math.cos(a) ** 2} ${x} ${y}" opacity=".75"/>`
 })}
 <path d="M-89 29Q0 43 89 29" stroke="var(--paper)" stroke-width="12"/>
 ${seq(12, (i) => `<path d="M${-148 - i * 2} 0a${148 + i * 2} ${32 + i * 0.64} 0 0 0 ${296 + i * 4} 0" opacity="${i % 4 ? 0.52 : 1}"/>`)}
 <circle cx="-170" r="4" fill="var(--sun)" stroke="none"/>
 </g></svg>`
}
