import { offlineEncounter } from './encounters.js'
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
        'An evacuated shaft is a passage with the air removed. Without air pushing back, gravity makes each parcel gain speed at the same rate.\n\nEach parcel starts from rest and falls the same distance. Even a parcel full of books can arrive at the same time as one full of pillows.\n\nThe warehouse needs a scale or balance to sort by weight. The clock measures a tie.',
      ],
      [
        'Cycling tactics',
        true,
        'A cyclist has to coast as far as possible down a straight road in still air. Tucking low could help even if the bicycle weighs exactly the same.',
        'Coasting means rolling without pedaling. As the cyclist moves forward, air pushes back and slows the bicycle.\n\nTucking down puts less of the rider in the path of the air. A smaller push against the rider can let the bike roll farther before stopping.\n\nThe rider changed shape while keeping the same weight. That is enough to change how much air gets in the way.',
      ],
      [
        'Market scales',
        true,
        'A lunar market weighs spices on an equal-arm balance. A seller can still measure 100 grams using the same 100-gram reference mass she used on Earth.',
        'A balance is like a seesaw with two equal arms. It stays level when the downward pulls on the two sides match.\n\nThe Moon pulls less strongly on both the spices and the reference mass. Both pulls shrink by the same fraction, so 100 grams still balances 100 grams.\n\nA balance compares two pulls in the same place. Both sides experience the same change.',
      ],
      [
        'Archaeological dating',
        false,
        'Archivists find an old rover photo and a fresh image showing the same unbroken lunar track. They can date the original journey to the day the first photo was taken.',
        'A photograph shows what was there when the shutter opened. The object in the picture may already have been there for years.\n\nThe track appears in the first photo, so the rover passed through by that day. With no wind or rain to erase the track, it may have passed much earlier.\n\nThe oldest photo gives a latest possible date for the journey. It cannot give the exact day.',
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
        'Algae are living things that can use light to make sugar. Carbon dioxide supplies some of the material for that sugar.\n\nThe tunnel cuts off the light that powers this process. Adding gas gives the algae more material, but they still have no light energy.\n\nA suitable lamp could supply the missing light. Extra gas cannot do that job.',
      ],
      [
        'Flooded greenhouse',
        true,
        'A grower can keep roots moist but seals the greenhouse and removes all carbon dioxide. This can stop the plants making new glucose by photosynthesis.',
        'Glucose is a sugar that contains carbon. A plant normally gets that carbon from carbon dioxide, a gas its leaves take in.\n\nThe wet roots still provide water. Once the carbon dioxide is gone, the plant can run out of the carbon it needs to make new sugar.\n\nLook for the missing ingredient even when everything else seems plentiful.',
      ],
      [
        'Aquarium design',
        false,
        'A designer wants an aquarium to support more fish. Seeing a few bubbles of oxygen from a sunlit plant proves it can meet the entire tank’s oxygen demand.',
        'Fish use oxygen from the water. A plant in sunlight can add oxygen to that water as it makes sugar.\n\nA few bubbles show that oxygen is being produced. The fish might still use it faster than the plant can replace it.\n\nCompare oxygen added and oxygen used over the same amount of time. Check what happens after dark too.',
      ],
    ],
  ],
])

export function installRevisits(books) {
  for (const [source, rows] of scenarios) {
    const book = books.find((b) => b.text === source.text && b.concepts.length === source.concepts.length)
    if (!book) continue
    // Refresh reviewed copy in existing libraries, including saved mid-question sessions.
    const explanations = new Map(source.pool.map((p) => [p.q, p.why]))
    for (const [, , q, why] of rows) explanations.set(q, why)
    for (const item of [...book.pool, book.current, book.suspended?.current, book.skipped?.current]) {
      if (item && item.world === undefined && explanations.has(item.q)) item.why = explanations.get(item.q)
    }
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
    for (const item of [...book.pool, book.current, book.suspended?.current, book.skipped?.current]) {
      if (item && item.world === undefined && explanations.has(item.q))
        item.encounter = offlineEncounter(item)
    }
  }
}
