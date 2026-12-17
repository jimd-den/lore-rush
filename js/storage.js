import { SAMPLES, plants } from './demo.js'
import { installRevisits } from './revisits.js'
import { lunar } from './starter.js'
export function book(title, text) {
  return { title, text, concepts: [], states: {}, pool: [], events: [], recent: [], level: 0.05, serial: 0 }
}
export function initial(legacy) {
  let library = []
  try {
    library = JSON.parse(legacy.getItem('lorerush:library')) || []
  } catch {}
  library = Array.isArray(library) ? library.filter((t) => typeof t === 'string') : []
  const books = [
    Object.assign(book('Lunar physics', lunar.text), structuredClone(lunar)),
    Object.assign(book('Photosynthesis', plants.text), structuredClone(plants)),
  ]
  for (const b of books) b.bundled = true
  installRevisits(books)
  return {
    books,
    worlds: [...new Set([...library, ...Object.values(SAMPLES)])].map((text) => ({
      name: text.slice(0, 42),
      text,
    })),
    active: 0,
    visits: [],
    metrics: { calls: 0, ms: 0, cost: 0, priced: 0, invalid: 0, attempts: 0 },
    settings: {
      enabled: false,
      schema: false,
      thinking: false,
      webSearch: false,
      vibrate: false,
      palette: 'Mainframe',
      model: legacy.getItem('lorerush:model') || 'qwen/qwen3-14b',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      temperature: 0.65,
      target: 80,
      batchSize: 3,
    },
  }
}
export async function openStore() {
  const db = await new Promise((resolve, reject) => {
    const r = indexedDB.open('lore-rush-v2', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('library')
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
  const data = await new Promise((resolve, reject) => {
    const r = db.transaction('library').objectStore('library').get('state')
    r.onsuccess = () => {
      const data = r.result ?? initial(localStorage)
      if (r.result) installRevisits(data.books)
      data.settings.batchSize ??= 3
      for (const [i, fixture] of [lunar, plants].entries()) {
        if (data.books[i]?.text === fixture.text) data.books[i].bundled = true
      }
      // The shipped default named a model OpenRouter does not carry.
      if (data.settings.model === 'qwen/qwen3-4b') data.settings.model = 'qwen/qwen3-14b'
      resolve(data)
    }
    r.onerror = () => reject(r.error)
  })
  return {
    data,
    save() {
      const tx = db.transaction('library', 'readwrite')
      tx.objectStore('library').put(data, 'state')
      tx.onabort = () => alert('Storage unavailable. Changes could not be saved.')
    },
  }
}
