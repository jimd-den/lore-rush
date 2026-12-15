export function report({ books, visits, metrics: m }) {
  const events = books.flatMap((b) => b.events)
  const states = books.flatMap((b) => Object.values(b.states))
  const retained = states.filter((s) => s.retained).length
  const learned = states.filter((s) => s.learned)
  const ratio = (a, b) => (b ? Math.round((100 * a) / b) + '% (' + b + ')' : '—')
  function accuracy(key) {
    const sample = events.filter((e) => e[key])
    return ratio(sample.filter((e) => e.correct && !e.hint).length, sample.length)
  }
  const days = new Set(visits.map((v) => Math.floor(v.start / 86400000)))
  const elapsed = Math.floor(Date.now() / 86400000) - Math.floor(visits[0].start / 86400000)
  const rows = {
    'Concepts explored / compiled': states.length + ' / ' + books.reduce((n, b) => n + b.concepts.length, 0),
    Revisits: events.length - states.length,
    'Return days / days since first visit': ratio(days.size - 1, elapsed),
    'Attempts per visit': (events.length / visits.length).toFixed(1),
    'Delayed accuracy': accuracy('delayed'),
    'New context accuracy': accuracy('novel'),
    'Repeat errors / errors': ratio(
      events.filter((e) => e.recurrence).length,
      events.filter((e) => !e.correct).length,
    ),
    'Mean hours to full evidence': learned.length
      ? (learned.reduce((n, s) => n + s.learned - s.start, 0) / 3600000 / learned.length).toFixed(1)
      : '—',
    'Mean generation time': m.valid ? Math.round(m.latency / m.valid) + ' ms' : '—',
    'Rejected attempts': ratio(m.invalid, m.attempts),
    'Cost per retained concept':
      retained && m.calls && m.priced === m.calls ? '$' + (m.cost / retained).toFixed(5) : '—',
  }
  return (
    '<details><summary>Learning measures · all sources</summary><dl>' +
    Object.entries(rows)
      .map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>')
      .join('') +
    '</dl></details>'
  )
}
