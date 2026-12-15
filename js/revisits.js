// Offline transfer cases change the decision, not just the objects in a question.
// Keep these separate from the labeled fixtures used by the model benchmark.
import { lunar } from './starter.js'
import { plants } from './demo.js'

const scenarios = new Map([
  [
    lunar,
    [
      [
        'Cargo sorting',
        false,
        'A warehouse sorts parcels by timing their fall from rest through an evacuated shaft. From the same height, a shorter fall time reliably identifies a heavier parcel.',
        'The clock cannot sort these parcels. Without drag, each has the same acceleration and the same distance to travel.',
      ],
      [
        'Cycling tactics',
        true,
        'A cyclist has to coast as far as possible down a straight road in still air. Tucking low could help even if the bicycle weighs exactly the same.',
        'A smaller profile can reduce the air pushing back. Less energy lost to drag means a longer coast.',
      ],
      [
        'Market scales',
        true,
        'A lunar market weighs spices on an equal-arm balance. A seller can still measure 100 grams using the same 100-gram reference mass she used on Earth.',
        'Both sides feel the same weaker gravity. Their forces still match when their masses match.',
      ],
      [
        'Archaeological dating',
        false,
        'Archivists find an old rover photo and a fresh image showing the same unbroken lunar track. They can date the original journey to the day the first photo was taken.',
        'The first image tells us the track was already there. It could have survived long before anyone took a photograph.',
      ],
    ],
  ],
  [
    plants,
    [
      [
        'Underwater farming',
        false,
        'An algae farm moves its tanks into a sealed tunnel with no light. Adding more carbon dioxide alone can keep the algae photosynthesizing.',
        'Extra carbon supplies material but no light energy. A lamp could restore what the tunnel removed.',
      ],
      [
        'Flooded greenhouse',
        true,
        'A grower can keep roots moist but seals the greenhouse and removes all carbon dioxide. This can stop the plants making new glucose by photosynthesis.',
        'Even wet roots cannot supply the missing carbon. The leaves normally draw that ingredient from the air.',
      ],
      [
        'Aquarium design',
        false,
        'A designer wants an aquarium to support more fish. Seeing a few bubbles of oxygen from a sunlit plant proves it can meet the entire tank’s oxygen demand.',
        'Oxygen production is only half the calculation. The designer also needs the rate at which the fish use it.',
      ],
    ],
  ],
])

export function installRevisits(books) {
  for (const [source, rows] of scenarios) {
    const book = books.find((b) => b.text === source.text && b.concepts.length === source.concepts.length)
    if (!book) continue
    rows.forEach(([context, a, q, why], id) => {
      if (book.pool.some((p) => p.transfer && p.id === id)) return
      const example = source.pool.find((p) => p.id === id)
      book.pool.push({
        id,
        context,
        a,
        q,
        why,
        level: 0.35,
        transfer: true,
        hint: example.hint,
        quote: example.quote,
      })
    })
  }
}
