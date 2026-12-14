// Reviewed examples double as offline inquiries and verification fixtures.
const topics = [
  [
    'Free fall',
    'In a vacuum, objects released together from rest at the same height in the same uniform gravitational field land together regardless of mass.',
    'More mass means faster fall.',
    [1, 2],
    [
      'On the Moon, a hammer and a feather are dropped together from the same height. The hammer lands first.',
      false,
      'With virtually no air to slow the feather, gravity accelerates both equally. It was the air that made the race look uneven on Earth.',
    ],
    [
      'A coin and a brick fall side by side in a vacuum. Doubling the brick’s mass alone leaves the race a tie.',
      true,
      'The extra pull on the brick comes with equally greater resistance to acceleration.',
    ],
    [
      'In an airless shaft, a heavy capsule can catch a lighter one released a second earlier from the same spot. Both start at rest.',
      false,
      'Equal acceleration preserves the first capsule’s speed advantage.',
    ],
    [
      'Two identical balls dropped from different heights in a vacuum must land together because gravity treats them equally.',
      false,
      'Equal acceleration does not remove the extra distance.',
    ],
    [
      'A probe drops two samples together in a vacuum. They start at rest at equal heights and land together. Their masses could still differ.',
      true,
      'Timing alone cannot weigh the samples.',
    ],
  ],
  [
    'Air resistance',
    'Air resistance opposes motion through air and depends on speed and shape. It disappears in a vacuum.',
    'Shape changes gravity itself.',
    [0, 3],
    [
      'On Earth, crumpling a sheet of paper can make it fall faster without adding any mass.',
      true,
      'A smaller profile can reduce drag. Try it with two pages from the same notebook.',
    ],
    [
      'A parachute can slow a falling lunar lander by catching the Moon’s air.',
      false,
      'The Moon has virtually no atmosphere. There is too little gas to push against the canopy.',
    ],
    [
      'A flat page falls more slowly than a paper ball. This proves gravity pulls less on the flat page.',
      false,
      'Air pushes back differently. Remove the air before drawing a conclusion about gravity.',
    ],
    [
      'In still air, a ball thrown straight up feels drag pointing down on its way up.',
      true,
      'Drag opposes relative motion. It can point in the same direction as gravity.',
    ],
    [
      'A wind tunnel can exert drag on a model bolted to the floor.',
      true,
      'Motion relative to the air matters even when the model stays still.',
    ],
  ],
  [
    'Lunar gravity',
    'The Moon has about one sixth of Earth’s surface gravity. Weight is gravitational force. Mass stays the same during transport.',
    'An airless world has no gravity.',
    [0],
    [
      'An astronaut carries a rock from Earth to the Moon. It weighs less there.',
      true,
      'The Moon pulls less strongly on the same amount of matter.',
    ],
    [
      'A hammer released just above lunar soil will hover because there is no air.',
      false,
      'Gravity acts across empty space. Air is optional.',
    ],
    [
      'A sealed 6 kg sample becomes a 1 kg sample on the Moon.',
      false,
      'Its weight falls to about one sixth. Its mass stays at 6 kg.',
    ],
    [
      'A spring scale calibrated in newtons reads less on the Moon for the same backpack.',
      true,
      'The spring responds to force, so it stretches less.',
    ],
    [
      'Equal drop times for two rocks on the Moon prove they would take just as long to fall the same distance on Earth in a vacuum.',
      false,
      'Each pair ties locally. Earth’s stronger gravity makes its entire race faster.',
    ],
  ],
  [
    'Evidence and inference',
    'Without wind or rain lunar tracks can persist, but impacts can erase them. Persistence alone does not establish age or ownership.',
    'Survival proves permanence.',
    [1],
    [
      'A footprint on the Moon can outlast the boot that made it.',
      true,
      'No wind or rain sweeps away the impression. The boot can wear out elsewhere.',
    ],
    [
      'No rain falls on the Moon. A footprint there must last forever.',
      false,
      'A later impact could scatter the dust. Removing one cause of erosion leaves others.',
    ],
    [
      'A sharp lunar footprint alone proves a visitor arrived recently.',
      false,
      'A slow rate of erosion allows old marks to look fresh.',
    ],
    [
      'A crater could destroy a lunar trail even in the absence of weather.',
      true,
      'An impact moves the soil directly, without help from air.',
    ],
    [
      'A council finds the oldest tracks in a valley. The tracks alone establish its right to exclude other visitors.',
      false,
      'Evidence of presence cannot supply a rule about ownership. Whose authority would make that rule binding?',
    ],
  ],
]
const concepts = topics.map(([name, rule, trap, links], id) => ({ id, name, rule, trap, links, quote: rule }))
const pool = topics.flatMap(([, rule, , , ...rows], id) =>
  rows.map(([q, a, why], i) => ({
    id,
    q,
    a,
    why,
    hint: [
      'Compare the starting conditions and the forces.',
      'What does the object push against?',
      'Separate the amount of matter from the pull on it.',
      'What other explanation fits the observation?',
    ][id],
    context: q,
    level: i * 0.22,
    quote: rule,
  })),
)
export const lunar = { concepts, pool, text: concepts.map((c) => c.rule).join('\n\n') }
