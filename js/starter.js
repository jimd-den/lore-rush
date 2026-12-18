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
      'Gravity is the pull that makes things fall. On Earth, a feather spreads out and catches air, which slows it down.\n\nThe Moon has almost no air. The hammer and feather start together and gain speed at the same rate, so they land together.\n\nImagine dropping a flat page and a paper ball. Much of the difference you see on Earth comes from the air.',
      'The hammer lands first.',
    ],
    [
      'A coin and a brick fall side by side in a vacuum. Doubling the brick’s mass alone leaves the race a tie.',
      true,
      'A vacuum is a space with no air to slow things down. Mass tells us how hard it is to change an object’s speed.\n\nDoubling the brick’s mass doubles the pull of gravity on it. It also takes twice as much pull to speed it up by the same amount. These effects balance.\n\nIf the coin and brick start side by side at the same speed, the heavier brick gains no lead.',
    ],
    [
      'In an airless shaft, a heavy capsule can catch a lighter one released a second earlier from the same spot. Both start at rest.',
      false,
      'Gravity keeps adding speed as something falls. A head start gives a falling object time to build up speed.\n\nWhen the second capsule starts, the first is already moving down. Both gain the same extra speed each second. The first stays faster and keeps pulling away.\n\nTo catch up, the second capsule would need a boost. Extra mass alone cannot do that.',
    ],
    [
      'Two identical balls dropped from different heights in a vacuum must land together because gravity treats them equally.',
      false,
      'Gravity makes both balls gain the same amount of speed each second. That tells us how they move, but we also need to know how far they must go.\n\nBy the time the lower ball hits the floor, the higher one has fallen the same distance. It still has the extra gap below it.\n\nAlways compare starting heights as well as starting times.',
    ],
    [
      'A probe drops two samples together in a vacuum. They start at rest at equal heights and land together. Their masses could still differ.',
      true,
      'Mass describes how much matter an object contains. A vacuum has no air to push back against falling objects.\n\nThe samples start together with the same distance to fall. Gravity makes them gain speed equally, even if one contains more matter. That gives them the same landing time.\n\nA timer tells you how long the fall took. You would need a different test, such as a balance, to compare masses.',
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
      'Air pushes back against a moving object. That push is called air resistance, or drag.\n\nA flat page meets a lot of air at once. Crumpling it makes a smaller target for the air to push against. The same paper can now fall faster.\n\nTry dropping a flat sheet and a crumpled sheet together. Changing shape can change the fall without changing how much paper you have.',
    ],
    [
      'A parachute can slow a falling lunar lander by catching the Moon’s air.',
      false,
      'A parachute is a wide sheet that spreads out as it falls. Air pushing up against the sheet slows the load underneath.\n\nThere is almost no air around the Moon. Even a wide parachute has too little air to push against, so it cannot slow the lander enough to matter.\n\nBefore relying on a parachute, check whether there is air for it to catch.',
    ],
    [
      'A flat page falls more slowly than a paper ball. This proves gravity pulls less on the flat page.',
      false,
      'Gravity pulls the paper down. Air pushes back as the paper falls. Both pushes affect how fast the paper moves.\n\nA flat page catches more air than a tight paper ball. That extra upward push can explain the slower fall even if gravity pulls equally on both.\n\nTo test the role of air, compare the same pieces of paper in a space with the air removed.',
    ],
    [
      'In still air, a ball thrown straight up feels drag pointing down on its way up.',
      true,
      'Drag is the push you feel when you move through air. It acts against the direction you move through that air.\n\nThe ball is moving up through still air. Air pushes down against that motion, so drag and gravity both point down on the way up.\n\nOnce the ball starts falling, drag points up. Gravity still points down.',
    ],
    [
      'A wind tunnel can exert drag on a model bolted to the floor.',
      true,
      'Drag happens when air and an object move past each other. Either one can be moving.\n\nA wind tunnel blows air past the model. The air pushes on the model even though the bolts hold it in place.\n\nThink of standing still on a windy day. You can feel the wind pushing without taking a step.',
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
      'Mass tells us how much matter a rock contains. Weight is the strength of gravity’s pull on that rock.\n\nThe astronaut brings the whole rock along. The Moon pulls on it about one sixth as strongly as Earth does, so it weighs less there.\n\nThe rock is easier to lift on the Moon even though no part of it was lost.',
    ],
    [
      'A hammer released just above lunar soil will hover because there is no air.',
      false,
      'Gravity is a pull between objects. It works across empty space. Air can slow a fall, but it does not create the pull.\n\nThe Moon pulls the hammer toward its surface. Once the hand lets go, nothing holds the hammer up. It falls to the soil.\n\nAn airless place can still have gravity.',
    ],
    [
      'A sealed 6 kg sample becomes a 1 kg sample on the Moon.',
      false,
      'A kilogram measures mass, or how much matter is in the sample. Weight measures how hard gravity pulls on that matter.\n\nThe sealed container loses nothing on the trip. Its contents still have a mass of 6 kg. Only the pull on them drops to about one sixth of its Earth value.\n\nAsk what changed during the trip. The sample stayed whole and the local gravity changed.',
    ],
    [
      'A spring scale calibrated in newtons reads less on the Moon for the same backpack.',
      true,
      'A spring scale works by stretching a spring. A stronger pull stretches it farther. A newton is a unit for measuring that pull.\n\nThe Moon pulls the backpack down less strongly than Earth does. The spring stretches less and the number on the scale goes down.\n\nThe same backpack can give different readings when you measure the pull on it in different places.',
    ],
    [
      'Equal drop times for two rocks on the Moon prove they would take just as long to fall the same distance on Earth in a vacuum.',
      false,
      'A tie tells us that two objects took the same time in one race. It says nothing about how fast a second race will be.\n\nEarth pulls more strongly than the Moon. Without air, the rocks tie in each place, but they gain speed faster on Earth and finish the same drop sooner.\n\nCompare the actual times across places before concluding the races were equally fast.',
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
      'A footprint is a dent left when a boot presses loose dust down. Wind and rain can move dust back into the dent.\n\nThe Moon has no wind or rain to smooth the print away. Meanwhile, the boot can keep getting used until it wears out.\n\nA mark can survive longer than the object that made it if the two face different conditions.',
    ],
    [
      'No rain falls on the Moon. A footprint there must last forever.',
      false,
      'A footprint lasts only while the dust keeps its shape. Rain is one way that dust could move.\n\nA rock hitting the Moon could scatter the dust and erase the print. That can happen even if it never rains.\n\nWhen someone says something will last forever, look for just one way it could be destroyed.',
    ],
    [
      'A sharp lunar footprint alone proves a visitor arrived recently.',
      false,
      'A sharp edge tells us how little a footprint has changed. To tell its age, we also need to know how quickly edges wear away.\n\nOn the Moon, no wind or rain smooths the dust. An old print can still have sharp edges, just like a new one.\n\nA fresh appearance alone cannot tell you when the boot touched the ground.',
    ],
    [
      'A crater could destroy a lunar trail even in the absence of weather.',
      true,
      'A crater is a hollow that can form when a rock hits the ground hard enough to throw soil aside.\n\nThe trail is a pattern in that soil. A direct hit can dig it up, and dust thrown out by the hit can bury nearby tracks.\n\nWeather is only one of the ways a surface can change.',
    ],
    [
      'A council finds the oldest tracks in a valley. The tracks alone establish its right to exclude other visitors.',
      false,
      'Tracks can tell us someone was there. A right to keep people out depends on a rule about who controls the land.\n\nEven if the council made the earliest tracks, the tracks cannot tell us whether arriving first gives anyone control over the valley.\n\nAsk who made the ownership rule, who accepted it and whose interests it serves.',
    ],
  ],
]
const concepts = topics.map(([name, rule, trap, links], id) => ({ id, name, rule, trap, links, quote: rule }))
const pool = topics.flatMap(([, rule, , , ...rows], id) =>
  rows.map(([q, a, why, claim], i) => ({
    id,
    ...(claim ? { claim } : {}),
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
