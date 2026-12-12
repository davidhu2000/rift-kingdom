'use strict';

const cast = [
  ['Kessa Vale', 'Union command'],
  ['Toma Chen', 'Chief engineer'],
  ['Pip', 'Archive intelligence'],
  ['Oran Voss', 'Directorate marshal'],
  ['Dr. Lena Roe', 'Rift research'],
  ['Mira Sen', 'Flight command'],
];

const campaigns = [
  ['The Long Signal', 'Carry the voices of a drowned city back to the surface.'],
  ['A Debt of Fire', 'Go behind the blackout and decide who gets to remember.'],
];

const missions = [
  {
    name: 'Dead Air',
    map: 'valley',
    kind: 'capture',
    voice: 0,
    intro:
      'Six hours ago, the sea took Port Lumen. We got every last family out. Now the bridge relay is picking up a voice from underneath the city. It knows my name.',
    task: 'Capture the far uplink with an engineer. Hold it for 75 seconds.',
    hint: 'Select your yellow-helmeted engineer, then click the gold uplink across the north bridge. Send your rovers ahead to clear the way. Train more engineers at the Barracks.',
    bonus: 'Keep your first engineer alive',
    start: [1, 'I marked the uplink past the north bridge. Get my engineer across in one piece.'],
    update: [2, 'Oh! A connection. Please stay on the line. I have seven million messages to deliver.'],
    end: [
      0,
      'A city archive. A record of every home, every name, every last goodbye. We promised those people we would bring it back.',
    ],
  },
  {
    name: 'Frost Freight',
    map: 'frost',
    kind: 'convoy',
    voice: 1,
    intro:
      'I split the archive across three crawlers. Lose one and I can patch the holes. Lose two, and half the city goes missing. The ice road is our only way through.',
    task: 'Escort at least two archive crawlers to the eastern depot.',
    hint: 'The convoy follows the road automatically. Use the convoy control to hold or resume it. Scout the pass with fast vehicles. Keep your repair drones close. There is no base on this operation.',
    bonus: 'Deliver all three crawlers',
    start: [0, 'We have a short lead. Clear the high road before those crawlers round the bend.'],
    update: [1, 'Contact on the ice! Hold the convoy if you need time. The drones can patch up the damage.'],
    end: [
      2,
      'I have been listening to their kitchens. Spoons, kettles, a little boy singing. It was a very loud city.',
    ],
  },
  {
    name: 'Salt Circuit',
    map: 'sound',
    kind: 'landing',
    voice: 0,
    intro:
      'The Directorate has closed the strait. Their two shipyards are feeding a blockade. Break it, then get an engineer to the island cable. We need a way to transmit the archive.',
    task: 'Destroy both hostile shipyards and secure the eastern uplink.',
    hint: 'Cruisers can reach the piers. Load an engineer into a hover carrier or dropship by ordering the engineer onto it. Cross the water and unload on land. Aircraft can scout for the fleet.',
    bonus: 'Keep your starting shipyard afloat',
    start: [1, 'The carrier takes six passengers. I call a window seat.'],
    update: [2, 'Both yards are offline. The uplink is just past the far beach. I can almost hear home.'],
    end: [
      1,
      'I found the source of the surge. Two transmitters at Meridian are trying to recreate the city, right on top of another one.',
    ],
  },
  {
    name: 'Second Sunrise',
    map: 'junction',
    kind: 'countdown',
    voice: 0,
    intro:
      'At dawn, the Meridian array will turn an echo of Port Lumen into solid matter. A million people still live under that sky. Take both spires down before the array fires.',
    task: 'Destroy both resonance spires before the 12-minute surge.',
    hint: 'Your ally holds the south. Attack the northeast and southeast spires. Use scouts or a scan to reveal them, then bring siege vehicles or strike aircraft. Cutting enemy power will silence their defenses.',
    bonus: 'Finish with three minutes to spare',
    start: [2, 'I made you a map. I even marked the places where I would prefer not to be standing.'],
    update: [0, 'One spire left. Keep pushing. The city crews are still clearing the railway.'],
    end: [
      2,
      'The archive is safe. This morning, for the first time in seven years, the people of Port Lumen heard their old station clock strike six.',
    ],
  },
  {
    name: 'Ash Dividend',
    map: 'basin',
    kind: 'economy',
    voice: 3,
    intro:
      'While the Union counts the dead, we have thirty thousand people in unheated shelters. The generators are running on dust. Open the basin. Get that convoy rolling again.',
    task: 'Mine 6,000 credits and control a pump station.',
    hint: 'Build a second refinery or queue harvesters at your factory. Send an engineer to capture either gold pump. Only crystal deliveries count toward the mining target.',
    bonus: 'Control both pump stations at extraction',
    start: [5, 'My pilots are standing by. When those hoppers fill, we fly.'],
    update: [4, 'We have half the shipment. Marshal, someone is diverting the rest to a lab at Meridian.'],
    end: [3, 'The manifests carry my signature. I never signed them. Find out who did, and do it quietly.'],
  },
  {
    name: 'A Borrowed Face',
    map: 'junction',
    kind: 'theft',
    voice: 4,
    intro:
      'The Meridian laboratory is using a copy of the marshal to issue orders. Take an infiltrator inside. I want its memory core intact. That thing may be the only witness we have.',
    task: 'Infiltrate the marked lab and bring its data courier home.',
    hint: 'Order a cloaked infiltrator onto the lab. Stay clear of enemy scouts, towers and relays that reveal cloaked units. Once the courier emerges, escort it to your headquarters. Keep the lab standing until the theft.',
    bonus: 'Leave the laboratory standing',
    start: [3, 'Do not trust a single order that comes over the public channel. Even if it sounds like me.'],
    update: [4, 'I have the core! Our courier is exposed. Bring it back to headquarters.'],
    end: [
      4,
      'The copy thought it was rescuing the city. It has been rebuilding the last hour of Port Lumen, over and over, inside the ice.',
    ],
  },
  {
    name: 'Whiteout',
    map: 'frost',
    kind: 'defense',
    voice: 5,
    intro:
      'Every time the loop restarts, another wave of machines wakes up. My last flights are full of families. Keep the airfield open until we get them all off the ice.',
    task: 'Defend the evacuation hangar through six waves.',
    hint: 'The marked hangar must survive. Build towers along the ice road and add air defenses around the hangar. Repair damaged buildings from the selection panel. Watch for the final heavy wave.',
    bonus: 'Finish with at least 70% hangar health',
    start: [4, 'They are getting faster with each cycle. We can hold the road, but watch the sky.'],
    update: [5, 'Half the flights are clear. The next group is coming over the water.'],
    end: [
      5,
      'Last one is away. Marshal, the signal leads straight into the crater. Whatever you plan to do, make it count.',
    ],
  },
  {
    name: 'Into the Furnace',
    map: 'caldera',
    kind: 'collapse',
    voice: 3,
    intro:
      'The machines at the crater answer to a man who sounds like me. They are obeying the last order I gave before the flood. Bring everyone home. It is time to let them stop.',
    task: 'Control both rim uplinks, then cast Sunfall into the crater.',
    hint: 'Use engineers to secure both marked uplinks. Your ally’s uplinks count too. Build a Relay, a Lab and a Nexus to charge Sunfall. With both uplinks connected, target the glowing crater using Sunfall. Keep your grid online.',
    bonus: 'Preserve both starting refineries',
    start: [5, 'Two uplinks, one on each side of the vent. I can fly a team over their lines.'],
    update: [4, 'Both channels are open. Use Sunfall on the heart of the crater. I will hold the link.'],
    end: [
      3,
      'The voice on the other end said thank you. Then the line went quiet. For the first time since the flood, we can hear the sea.',
    ],
  },
];
