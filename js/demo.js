export const SAMPLES = {
  cat: `Mira the library cat sleeps on the atlas stand every afternoon, guarding the map room from pigeons. She once chased a runaway bookmark across three floors and was promoted to Head of Shushing. The librarians leave her a saucer of milk by the globe, but never near the rare books, because last spring she knocked over an ink pot onto a first edition.`,
  moon: `In 1969, a crew of three flew to the Moon in a capsule smaller than a minivan. They left footprints that are still there because the Moon has no wind or rain to wash them away. One astronaut dropped a hammer and a feather together, and both hit the ground at the same time, because there is almost no air to slow the feather down.`,
  soup: `Chef Bao's soup wizard simmers broth for exactly 100 minutes, never 99, never 101. He stirs counterclockwise on Tuesdays and claims the noodles listen better that way. His secret ingredient is not magic at all, just toasted garlic, patience, and a pot older than the restaurant itself.`,
}

export const DEMO_PARAGRAPH = `Photosynthesis is how plants make their own food. Leaves capture sunlight with chlorophyll, take in carbon dioxide from the air, and absorb water through their roots. The plant turns these into glucose for energy and releases oxygen as a byproduct. That oxygen is the same gas animals need to breathe.`

// Adapt the original material into a second self-contained offline sequence.
const plantTopics = [
  [
    'Light capture',
    'Leaves capture sunlight with chlorophyll',
    'Water can replace light.',
    'Which input supplies energy?',
    [
      [
        'A seedling in a dark cupboard can make up for the missing light if Mira doubles its water.',
        false,
        'Water supplies material. It cannot supply the light energy the leaf needs to build sugar.',
      ],
      [
        'In a sunny map room, chlorophyll gives a leaf a way to capture light energy.',
        true,
        'The green pigment absorbs light. The leaf can use that energy to build sugar.',
      ],
      [
        'If all of a plant’s chlorophyll stops working, extra sunlight alone can keep its usual photosynthesis going.',
        false,
        'More light cannot fix the loss of the machinery that captures it.',
      ],
      [
        'Two well-watered plants receive the same air. Covering one with an opaque box can change how much sugar it makes.',
        true,
        'The box removes light while leaving the ingredients available. A missing energy source can limit the whole reaction.',
      ],
    ],
  ],
  [
    'Carbon and water',
    'take in carbon dioxide from the air, and absorb water through their roots',
    'A plant gets its food ready-made from the soil.',
    'Follow the material into the leaf.',
    [
      [
        'A tree can build some of its mass from a gas in the air.',
        true,
        'The carbon in carbon dioxide becomes part of the sugar the tree makes. Air can become wood.',
      ],
      [
        'In a sunlit greenhouse, water alone supplies every ingredient a leaf needs to make glucose.',
        false,
        'Water contains no carbon. The plant also needs carbon dioxide.',
      ],
      [
        'A gardener removes carbon dioxide from the air. Brighter light alone can replace that missing carbon.',
        false,
        'Light supplies energy, while carbon dioxide supplies matter. Those roles cannot be exchanged.',
      ],
      [
        'A root can contribute to sugar production even when the root itself is in darkness.',
        true,
        'Roots supply water to leaves. Different parts of the plant do different jobs.',
      ],
    ],
  ],
  [
    'Products of photosynthesis',
    'The plant turns these into glucose for energy and releases oxygen as a byproduct.',
    'Oxygen is the food the plant makes.',
    'Separate the stored product from what escapes.',
    [
      [
        'The oxygen a leaf releases during photosynthesis is the sugar it has made.',
        false,
        'Sugar and oxygen are different products. Glucose stores chemical energy.',
      ],
      [
        'A byproduct of a plant making food can become part of an animal’s next breath.',
        true,
        'Photosynthesis releases oxygen. Animals use that oxygen in respiration.',
      ],
      [
        'An aquatic plant releases oxygen in sunlight. The gas alone proves the plant is making food for nearby fish on purpose.',
        false,
        'A benefit to another organism is evidence of an effect. It cannot establish intent.',
      ],
      [
        'A sealed garden could supply some oxygen to an animal while the leaves produce sugar.',
        true,
        'The two products arise together. Whether the supply is enough is a separate question.',
      ],
    ],
  ],
]
export const plants = {
  text: DEMO_PARAGRAPH,
  concepts: plantTopics.map(([name, quote, trap], id) => ({
    name,
    id,
    quote,
    trap,
    source: DEMO_PARAGRAPH,
    rule: [
      'Chlorophyll absorbs light energy for photosynthesis.',
      'Plants take carbon dioxide from the air and absorb water through roots.',
      'Photosynthesis produces glucose and releases oxygen.',
    ][id],
    links: [(id + 1) % 3],
  })),
  pool: plantTopics.flatMap(([, quote, , hint, items], id) =>
    items.map(([q, a, why], i) => ({ id, q, a, why, hint, quote, level: i * 0.3, context: q })),
  ),
}
