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
        'A leaf uses light energy to make sugar. This food-making process is called photosynthesis. Water is one of the ingredients.\n\nIn the cupboard the seedling gets no light. Mira can add more water, but the leaf still lacks the energy it needs to make sugar this way.\n\nThink of a kitchen. Adding more ingredients cannot switch on the stove.',
      ],
      [
        'In a sunny map room, chlorophyll gives a leaf a way to capture light energy.',
        true,
        'Chlorophyll is the green substance in a leaf that catches energy from light.\n\nSunlight reaches the leaf in the map room. Chlorophyll takes in some of that energy, which the plant can use to make sugar.\n\nA plant needs both light and a way to capture its energy.',
      ],
      [
        'If all of a plant’s chlorophyll stops working, extra sunlight alone can keep its usual photosynthesis going.',
        false,
        'Photosynthesis is how a plant uses light to make sugar. Chlorophyll is the part of a leaf that captures light for this process.\n\nIf all the chlorophyll stops working, the leaf cannot collect the light energy it needs. More sunlight still leaves the collector broken.\n\nThink of a broken solar panel. A sunnier day alone cannot fix it.',
      ],
      [
        'Two well-watered plants receive the same air. Covering one with an opaque box can change how much sugar it makes.',
        true,
        'Plants need energy from light to turn water and a gas from the air into sugar. An opaque box blocks light.\n\nThe covered plant still has water and air, but much less light reaches its leaves. With less energy available, it can make less sugar.\n\nWhen comparing two plants, check which ingredients and energy sources reach each one.',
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
        'Air contains a gas called carbon dioxide. Inside that gas are tiny building blocks called carbon atoms.\n\nA leaf takes in carbon dioxide and uses the carbon to make sugar. The tree can then use that sugar to build wood, adding to its mass.\n\nEven a gas you cannot see can supply material for something solid.',
      ],
      [
        'In a sunlit greenhouse, water alone supplies every ingredient a leaf needs to make glucose.',
        false,
        'Glucose is a kind of sugar. Each tiny piece of glucose contains carbon, hydrogen and oxygen.\n\nWater provides hydrogen and oxygen but contains no carbon. The leaf needs another ingredient, carbon dioxide from the air, to supply the missing part.\n\nCheck that every building block in the finished sugar has somewhere to come from.',
      ],
      [
        'A gardener removes carbon dioxide from the air. Brighter light alone can replace that missing carbon.',
        false,
        'To make sugar, a plant needs both energy and building material. Light provides energy. Carbon dioxide is the gas that supplies carbon.\n\nThe gardener removed the source of carbon. A brighter lamp adds energy, but it cannot put carbon back into the air.\n\nA stronger lamp cannot replace missing building blocks, just as a faster worker cannot build a wall without bricks.',
      ],
      [
        'A root can contribute to sugar production even when the root itself is in darkness.',
        true,
        'A plant has different parts that work together. Roots take up water, which travels up the stem to the leaves.\n\nThe leaves use light energy and water to make sugar. A root in dark soil can still send water to a leaf in sunlight.\n\nTrace the path of the water to see how a hidden part helps the whole plant.',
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
        'Photosynthesis is how leaves use light to make food. It produces glucose, a sugar that stores energy, and oxygen, a gas.\n\nThe leaf can keep and use the sugar while oxygen escapes into the air. What leaves as gas is different from the food stored in the plant.\n\nFollow each product separately. One stores energy and the other can become part of a breath.',
      ],
      [
        'A byproduct of a plant making food can become part of an animal’s next breath.',
        true,
        'A byproduct is something made along with the main product. When a leaf uses light to make sugar, it also makes oxygen.\n\nSome oxygen leaves the plant and mixes with the air. An animal breathing nearby can take that oxygen into its body.\n\nThe same oxygen that leaves a plant can help an animal use energy from food.',
      ],
      [
        'An aquatic plant releases oxygen in sunlight. The gas alone proves the plant is making food for nearby fish on purpose.',
        false,
        'A plant in water can use sunlight to make sugar and release oxygen. Fish can use oxygen dissolved in the water.\n\nSeeing the gas tells us what the plant releases. It gives us no evidence that the plant intends to feed a fish. Oxygen also serves a different role from food.\n\nSeparate what happened, who benefited and what you can actually tell about purpose.',
      ],
      [
        'A sealed garden could supply some oxygen to an animal while the leaves produce sugar.',
        true,
        'Leaves can use light to make sugar. As they do this, they also release oxygen into the surrounding air.\n\nIn a sealed garden, some of that oxygen stays inside where an animal can breathe it. The leaves can supply oxygen while making their own food.\n\nTo know whether the animal has enough, compare how much oxygen the leaves release with how much the animal uses.',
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
