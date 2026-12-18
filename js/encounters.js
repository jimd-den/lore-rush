// Left and right map to the existing false/true keys. Match by original text,
// never by pool order: older libraries can contain a mix of cases.
const rows = [
  [
    'On the Moon, a hammer',
    0,
    'Photo finish',
    'The lunar broadcast cuts out. A hammer and a feather have just dropped side by side from the same height. You have one line to send the commentator.',
    'Call a tie',
    'Hammer first',
    'Both hit the dust together. The slow-motion replay shows a dead heat.',
  ],
  [
    'A coin and a brick',
    1,
    'Stunt rehearsal',
    'A film crew drops a coin and a brick together in a vacuum chamber. They land together. For take two, the prop team doubles the brick’s mass and changes nothing else.',
    'Brick wins',
    'Still a tie',
    'The heavier prop still lands alongside the coin.',
  ],
  [
    'In an airless shaft',
    0,
    'Cargo control',
    'A light parcel slips down an airless shaft. One second later a heavy capsule drops from the same spot. Both started at rest. You’re monitoring for a collision.',
    'Gap widens',
    'They collide',
    'The parcel keeps its head start in speed. The gap grows.',
  ],
  [
    'Two identical balls',
    0,
    'Cue the lights',
    'Two identical balls drop from rest at the same instant in a vacuum. One starts twice as high. Each impact lights a lamp.',
    'Lower lights first',
    'Both at once',
    'The lower ball reaches the floor while the other is still falling.',
  ],
  [
    'A probe drops',
    1,
    'Sample audit',
    'A probe drops two samples from rest at the same height in a vacuum. Both hit together. The manifest has a blank for mass.',
    'Log equal mass',
    'Leave unknown',
    'The timer settles the race. It gives you no way to weigh the samples.',
  ],
  [
    'On Earth, crumpling',
    1,
    'Stage trick',
    'An actor needs a paper message to fall faster through still air. The script forbids adding weight.',
    'Spread it flat',
    'Crumple it',
    'The compact message slips through the air with less resistance.',
  ],
  [
    'A parachute can',
    0,
    'Landing burn',
    'Your lunar lander is descending too fast. You have working braking rockets and a parachute designed to catch air.',
    'Fire rockets',
    'Open chute',
    'There is almost no air to fill the chute. The rockets can slow the descent.',
  ],
  [
    'A flat page falls',
    0,
    'Replay booth',
    'A flat page drifts behind an equally heavy paper ball. A presenter blames weaker gravity on the page. You control the replay caption.',
    'Air resistance',
    'Weaker gravity',
    'The page meets more resistance. The two pieces of paper have the same weight.',
  ],
  [
    'In still air, a ball',
    1,
    'Motion capture',
    'A ball is heading straight up through still air. The animator needs an arrow showing which way air resistance acts right now.',
    'Point up',
    'Point down',
    'The ball is climbing. Drag pushes against its upward motion.',
  ],
  [
    'A wind tunnel',
    1,
    'Tunnel test',
    'A model car is bolted to the floor. The wind tunnel starts. The mount has a sensor for horizontal force.',
    'No drag',
    'Expect drag',
    'The mount feels a force as air rushes past the stationary car.',
  ],
  [
    'An astronaut carries',
    1,
    'Rock delivery',
    'An astronaut brings a rock from Earth to the Moon. The rock is intact. You compare its weight on the two worlds.',
    'Same weight',
    'Less on Moon',
    'The lunar scale reads less even though every bit of rock arrived.',
  ],
  [
    'A hammer released',
    0,
    'Tool recovery',
    'A mechanic lets go of a hammer just above lunar soil. No tether, no push, almost no air. You aim the recovery camera.',
    'Track down',
    'Hold steady',
    'The hammer falls into the dust. Lunar gravity is still pulling.',
  ],
  [
    'A sealed 6 kg',
    0,
    'Customs desk',
    'A sealed 6 kg sample reaches the Moon intact. The cargo database asks for its mass in kilograms.',
    'Enter 6 kg',
    'Enter 1 kg',
    'The manifest stays at 6 kg. The gravitational pull has changed.',
  ],
  [
    'A spring scale',
    1,
    'Equipment check',
    'A spring scale measures a backpack in newtons on Earth. You repeat the measurement on the Moon with the same pack.',
    'Same reading',
    'Lower reading',
    'The spring stretches less under the weaker pull.',
  ],
  [
    'Equal drop times',
    0,
    'Timer setup',
    'Two rocks land together in a lunar drop test. You repeat the same drop height in an Earth vacuum chamber. Set the expected time relative to the Moon.',
    'Shorter',
    'Same time',
    'The Earth trial finishes sooner. The rocks still land together.',
  ],
  [
    'A footprint on',
    1,
    'Museum acquisition',
    'A curator has a worn-out lunar boot. The museum wants to find the footprint it left on a sheltered stretch of lunar soil years ago.',
    'Must be gone',
    'Could remain',
    'The boot can wear out while its print stays sharp in undisturbed dust.',
  ],
  [
    'No rain falls',
    0,
    'Heritage site',
    'A lunar archive wants a permanent record of a footprint. The team says no rain will ever wash it away.',
    'Photograph it',
    'Lasts forever',
    'An impact could erase the print. A photograph preserves a separate record.',
  ],
  [
    'A sharp lunar',
    0,
    'Cold trail',
    'A rover finds a crisp boot print in lunar dust. The rescue team needs to know when it was made. This is the only evidence.',
    'Age unknown',
    'Recent arrival',
    'Even an old print can look fresh. The search team needs another time clue.',
  ],
  [
    'A crater could',
    1,
    'Route survey',
    'A new impact crater cuts through the route of an old lunar expedition. You update the map of visible tracks.',
    'All preserved',
    'Possible gap',
    'The impact can destroy tracks despite the absence of rain or wind.',
  ],
  [
    'A council finds',
    0,
    'Land hearing',
    'A council presents the oldest tracks in a valley as its only evidence of the right to bar visitors. No ownership rule is supplied.',
    'Request the rule',
    'Grant exclusion',
    'The tracks show earlier presence. They cannot settle who has authority to exclude others.',
  ],
  [
    'A warehouse sorts',
    0,
    'Warehouse audit',
    'A warehouse drops parcels from rest through the same height in an evacuated shaft. The sorter needs to identify heavier parcels.',
    'Install a scale',
    'Time the falls',
    'Different masses can arrive together. The timer cannot sort this shipment by mass.',
  ],
  [
    'A cyclist has',
    1,
    'Final descent',
    'A cyclist must coast as far as possible on a straight road in still air. Nothing can be removed from the bicycle.',
    'Posture is irrelevant',
    'Tuck low',
    'A lower profile can reduce drag and help the cyclist coast farther.',
  ],
  [
    'A lunar market',
    1,
    'Spice market',
    'A lunar trader has an equal-arm balance and a 100 g reference mass from Earth. She needs to portion 100 g of spice.',
    'Replace the mass',
    'Balance as usual',
    'The same lunar gravity acts on both pans. A balanced portion still has a mass of 100 g.',
  ],
  [
    'Archivists find',
    0,
    'Photo archive',
    'An old lunar photograph shows a rover trail. A new photo shows the same trail intact. You must date the journey using the first photograph.',
    'On or before',
    'That exact day',
    'The trail already existed when the first picture was taken. It could be older.',
  ],
  [
    'A seedling in',
    0,
    'Night shift',
    'A watered seedling has been shut in a dark cupboard. Mira needs it to start making sugar by photosynthesis again.',
    'Restore light',
    'Double water',
    'More water leaves the cupboard dark. Light supplies energy the seedling needs.',
  ],
  [
    'In a sunny map',
    1,
    'Solar workshop',
    'A sunbeam strikes a green leaf in a map room. An illustrator needs to show what chlorophyll captures.',
    'Water',
    'Light energy',
    'Chlorophyll absorbs light, supplying energy for sugar production.',
  ],
  [
    'If all of a plant',
    0,
    'Greenhouse alarm',
    'All of a plant’s chlorophyll has stopped functioning. The grower wants to restore normal photosynthesis with brighter lamps alone.',
    'Check pigment',
    'Boost lamps',
    'Brighter lamps cannot replace the failed light-capturing pigment.',
  ],
  [
    'Two well-watered',
    1,
    'Growth trial',
    'Two watered plants share the same air and sunlight. One is covered with a lightproof box. You’re tracking their sugar production.',
    'No change',
    'Expect a change',
    'The covered plant loses access to the light needed to make sugar.',
  ],
  [
    'A tree can',
    1,
    'Forest inventory',
    'A tree gains mass over a decade. You trace the carbon in its new wood back to an input.',
    'Water alone',
    'Gas from air',
    'Carbon dioxide from the air supplied carbon that became part of the tree.',
  ],
  [
    'In a sunlit greenhouse',
    0,
    'Supply order',
    'A greenhouse has water and sunlight. The grower must supply the carbon needed to build glucose.',
    'Supply CO₂',
    'Water suffices',
    'Water contains no carbon. The leaves need a carbon source.',
  ],
  [
    'A gardener removes',
    0,
    'Air scrubber',
    'An air scrubber removes all carbon dioxide from a lit greenhouse. Sugar production stalls. You can make one adjustment.',
    'Restore CO₂',
    'Add light',
    'Light supplies energy. The missing carbon has to come back too.',
  ],
  [
    'A root can',
    1,
    'Underground team',
    'The leaves are in sunlight but the roots are buried in darkness. You’re tracing how water reaches the leaves for sugar production.',
    'Exclude roots',
    'Include roots',
    'Roots can supply water to the lit leaves while staying underground.',
  ],
  [
    'The oxygen a leaf',
    0,
    'Sample labels',
    'A lab collects oxygen released by a leaf in sunlight. Two labels are waiting for the sample.',
    'Oxygen gas',
    'Stored sugar',
    'The collected gas is separate from the sugar the plant makes.',
  ],
  [
    'A byproduct of',
    1,
    'Habitat design',
    'An animal breathes air from a shared habitat. Sunlit plants release a gas while making food. You trace where that gas could go.',
    'Only into roots',
    'Into a breath',
    'Oxygen released by a leaf can become part of an animal’s next breath.',
  ],
  [
    'An aquatic plant',
    0,
    'Documentary cut',
    'A camera captures oxygen bubbles coming from a sunlit aquatic plant beside a fish. You have no other evidence. Choose a caption the footage supports.',
    'Gas released',
    'Intent to feed',
    'The bubbles reveal a process. They cannot establish the plant’s intention.',
  ],
  [
    'A sealed garden',
    1,
    'Closed habitat',
    'A sealed garden has light, water and carbon dioxide. An animal shares its air. You’re tracing possible oxygen supplies.',
    'No plant supply',
    'Leaves can help',
    'Photosynthesis can contribute oxygen. The amount still needs measuring.',
  ],
  [
    'An algae farm',
    0,
    'Tunnel farm',
    'Algae tanks move into a pitch-dark tunnel. They have water and plenty of carbon dioxide. You need photosynthesis to resume.',
    'Install lights',
    'Add more CO₂',
    'Carbon dioxide cannot supply the missing light energy.',
  ],
  [
    'A grower can',
    1,
    'Carbon shortage',
    'The roots are moist. The lamps are on. A grower removes every trace of carbon dioxide from a sealed greenhouse. Predict what happens to new glucose production by photosynthesis.',
    'Continues normally',
    'Can stop',
    'Without incoming carbon, the plants cannot keep building new glucose by photosynthesis.',
  ],
  [
    'A designer wants',
    0,
    'Aquarium expansion',
    'A few oxygen bubbles rise from a sunlit plant. The aquarium designer needs to know if the plant can supply an entire tank of extra fish.',
    'Measure demand',
    'Approve expansion',
    'The bubbles show oxygen production. The amount may fall short of what the fish need.',
  ],
]

export function offlineEncounter(item) {
  const row = rows.find(([prefix, a]) => item.q.startsWith(prefix) && Number(item.a) === a)
  if (!row) return
  const [, , title, scene, left, right, outcome] = row
  return { title, scene, left, right, outcome }
}

const roles = [
  'Decide between two ways to do the job.',
  'Predict the next observable event.',
  'Diagnose which explanation fits the clues.',
  'Interpret a measurement or a surprising report.',
  'Challenge an unsupported assumption or uphold an inference.',
  'Choose an intervention that changes the outcome.',
  'Pick a design that meets a stated constraint.',
  'Discover what a pair of clues has in common.',
  'Reconsider a plan after a condition changes.',
]
export const encounterBrief = (n) => roles[n % roles.length]

export function verifiedEncounter(draft, review, answer) {
  const { left, right, scene } = draft
  const { outcome, leftFit, rightFit } = review
  const norm = (s) =>
    s
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}+-]/gu, '')
  if (
    [left, right].some(
      (s) =>
        !s?.trim() ||
        s.trim().length > 28 ||
        !norm(s) ||
        /^(true|false|yes|no|agree|disagree|correct|incorrect|option[ab12]|left|right)$/.test(norm(s)),
    )
  )
    return
  if (norm(left) === norm(right) || !outcome?.trim() || outcome.trim().length > 220) return
  if (leftFit !== (answer ? 'REJECT' : 'SUPPORT') || rightFit !== (answer ? 'SUPPORT' : 'REJECT')) return
  return { scene: scene.trim(), left: left.trim(), right: right.trim(), outcome: outcome.trim() }
}

// Older cases and rejected action pairs can still be evaluated as signed reports.
export function encounterFor(q) {
  if (q.encounter) return q.encounter
  return {
    title: 'Review the report',
    scene: q.q,
    left: 'Challenge it',
    right: 'Back it',
    outcome: q.a ? 'The evidence supports the report.' : 'The report conflicts with the evidence.',
  }
}
