'use strict';

const cast = [
  ['Shen Zhao', 'Shanhe founder · Engineer'],
  ['Lin Yue', 'Yunxi water council'],
  ['Shen Bo', 'Free captain'],
  ['Wei Lan', 'Meridian marshal'],
  ['Guo Min', 'Provincial auditor'],
  ['Lu Yan', 'Orbital pilot'],
  ['Meng Qi', 'Breakyard chief'],
  ['Bai Ning', 'Smuggler queen'],
  ['Du Heng', 'Admiral of the Nine'],
];

const campaigns = [
  ['The River Oath', 'An engineer, a councilwoman and a free captain swear to answer the next distress call.'],
  ['The Broken Seal', 'Take command of a defecting Meridian fleet. Return the keys to the worlds that built the grid.'],
];

const missions = [
  {
    name: 'The Dying Sun',
    map: 'valley',
    kind: 'dawn',
    enemy: 'Meridian Recovery',
    voice: 0,
    intro:
      'I’m Shen Zhao. I built colonies for Meridian until they cut off a town over a debt. This morning they turned Yunxi’s orbital mirrors away from the sun. I still know how to catch the light.',
    task: 'Keep a Sun Kite connected and heat two districts for 40 seconds before the freeze.',
    hint: 'Build a Sunwell near the Lantern at HQ and a Sky Loom. Research Silk Mirrors, then send a Sun Kite to each district you want to heat. Leave the Kites in place. If a line breaks, build a Lantern between the two ends.',
    bonus: 'Finish with all three districts warm',
    start: [
      1,
      'Frost on the clinic windows, Zhao. Build a Sunwell near your workshop. We can still reach two districts before the pipes freeze.',
    ],
    update: [
      0,
      'The first district is warm. Leave that line in place. Send another Sun Kite while I keep Meridian busy.',
    ],
    end: [
      2,
      'Lin melted the frost on a peach blossom and let it fall into our cups. The three of us made a promise. Whoever calls next, we go.',
    ],
  },
  {
    name: 'The Salt Road',
    map: 'frost',
    kind: 'convoy',
    enemy: 'Nine Banners',
    voice: 1,
    intro:
      'A call from Beichen. Their heat exchangers froze solid during the eclipse. The salt miners built replacements, but the Nine Banners have been stripping freight off the ice road.',
    task: 'Escort at least two heat exchangers to the eastern depot.',
    hint: 'The crawlers follow the ice road automatically. Use Hold convoy or Resume convoy. Send scouts ahead and keep Wisp repair drones beside the crawlers. You have no base on Beichen.',
    bonus: 'Deliver all three crawlers',
    start: [0, 'We’ll travel on the dark side of the ridge. Hold the convoy until the pass is clear.'],
    update: [2, 'Banners on the ridge. I know that captain. He’ll go straight for the freight.'],
    end: [1, 'The miners sent us a recording. Twenty seconds of a kettle coming to a boil. I’ve played it six times.'],
  },
  {
    name: 'A Tide of Sails',
    map: 'sound',
    kind: 'landing',
    enemy: 'Nine Banners',
    voice: 2,
    intro:
      'I sailed with the Nine Banners when we were dockhands without a charter. Now two captains charge the islanders for every litre of their own water. I know where they berth.',
    task: 'Destroy both blockade shipyards and secure the eastern uplink.',
    hint: 'Your Tempest cruiser can reach the piers. Order an Engineer into a Hover ferry or Pelican, cross the strait and unload on the eastern shore. Select the Engineer and click the marked uplink.',
    bonus: 'Keep your starting shipyard afloat',
    start: [0, 'Those islands share a buried cable. Once the yards are down, one engineer can reopen every lock.'],
    update: [2, 'The yards are clear. Get someone to that eastern uplink. The ferries are waiting.'],
    end: [
      0,
      'There’s a Meridian payment on the cable. The Combine hired the captains to starve these islands, then offered to buy the empty land.',
    ],
  },
  {
    name: 'The Empty City',
    map: 'junction',
    kind: 'countdown',
    enemy: 'Meridian Recovery',
    voice: 0,
    intro:
      'The Jade Mandate decides who can draw power on every settled world. At dawn, two spires will transfer Tianjin Gate to Meridian. I wrote their vacancy checks. Let’s show them an empty city.',
    task: 'Destroy both seizure spires within 12 minutes. Take the central uplink for a decoy.',
    hint: 'An engineer at the middle uplink can trick both enemy grids into a 90-second shutdown. Your ally holds the south. The spires stand northeast and southeast. Only the spires need to fall.',
    bonus: 'Finish with three minutes to spare',
    start: [2, 'Our crews are below the railways. I’ll take the south road. Give me a signal when the lights go out.'],
    update: [0, 'One spire down. The other can still stamp the deed on its own.'],
    end: [
      3,
      'Engineer Shen, this is Marshal Wei Lan. My orders say the city was empty. I watched a hundred thousand people come up from the stations. My fleet is yours.',
    ],
  },
  {
    name: 'The Second Ledger',
    map: 'basin',
    kind: 'economy',
    enemy: 'Qiao’s collectors',
    voice: 3,
    intro:
      'Zhao, your overalls are still hanging in my shipyard. Put them on. The miners of Chisha elected Steward Qiao Yun to guard their wells. Now he sells them their own water by the cup.',
    task: 'Run two Refineries, mine 6,000 credits and control a pump station.',
    hint: 'Build another Refinery near a crystal field. Each comes with a Collector. Send a Mechanic to either marked pump. Only crystal deliveries count toward the mining target. Spend the proceeds as you go.',
    bonus: 'Control both pump stations at handover',
    start: [0, 'We’ll run one refinery for the wells and one for the town. Keep the receipts from both.'],
    update: [
      4,
      'Three thousand on our scales. Half that in the public ledger. Someone is signing twice for every load.',
    ],
    end: [
      4,
      'The missing ore pays for those raids. Every transfer bears the steward’s seal. The original is at Tianjin Gate.',
    ],
  },
  {
    name: 'The Vermilion Seal',
    map: 'junction',
    kind: 'theft',
    enemy: 'Qiao’s private guard',
    voice: 4,
    intro:
      'Qiao kept a copy of every ration order in his laboratory. The council needs the originals to revoke his seal. Show them the records and they can try him under their own law.',
    task: 'Infiltrate the records lab and escort the data courier back to your HQ.',
    hint: 'Order a Shade into the marked lab. Avoid scouts, towers and relays that reveal hidden units. The Shade becomes a visible courier carrying the records. Bring the courier close to your HQ.',
    bonus: 'Leave the laboratory standing',
    start: [0, 'Look for the freight entrance. Every lab I built had a quiet way in for the night shift.'],
    update: [4, 'I have the orders. Our courier is visible now. Bring them home.'],
    end: [
      3,
      'The council stripped Qiao of his seal. He sold one last thing before they took him. The coordinates of the Beichen heat depot.',
    ],
  },
  {
    name: 'Lanterns in Snow',
    map: 'frost',
    kind: 'defense',
    enemy: 'Nine Banners',
    voice: 5,
    intro:
      'The Nine Banners are coming for the depot. I’ve got the families aboard, but the runway is a sheet of ice. Every window in the valley has a lantern in it. They’re guiding us out.',
    task: 'Power three plants for 45 seconds to thaw the runway. Defend the Hangar through six waves.',
    hint: 'Build a third Power Plant. Heat progress pauses during power shortages. Protect the marked Hangar with Skyguards and use automatic repairs to keep it standing.',
    bonus: 'Finish with at least 70% Hangar health',
    start: [0, 'Remember those heat exchangers? Run the return pipes under the runway. I’ll get you the extra power.'],
    update: [5, 'Three waves down. I see more coming over the ridge. Keep the air defenses running.'],
    end: [
      5,
      'Everyone’s aboard. The miners drew you a new circuit on the back of a meal ticket. They think it could split the Mandate.',
    ],
  },
  {
    name: 'A Thousand Keys',
    map: 'caldera',
    kind: 'collapse',
    enemy: 'Meridian Combine',
    voice: 0,
    intro:
      'Meridian offered me the governor’s seal if I repair the Jade Mandate at Mount Kunlun. I’ve seen what one person can do with that much power. The miners’ circuit gives every world its own key.',
    task: 'Secure both rim uplinks and cast Sunfall into the crater. Power two Relays for the handover.',
    hint: 'Build a Lab, a Nexus and another Relay. Add power for Sunfall to charge. Capture both uplinks with Mechanics, then aim Sunfall at the crater. Allied uplinks count. Once the seal breaks, keep two local Relays online for 30 seconds.',
    bonus: 'Preserve both starting Refineries',
    start: [3, 'My crews have the southern approach. Your engineer can take a dropship to the north rim.'],
    update: [
      0,
      'Both channels are open. Send Sunfall into the crater. Then keep the relays running while the keys go out.',
    ],
    end: [
      0,
      'Yunxi voted to open the floodgates this morning. Nobody had to ask me. There’s a message from a little moon beyond the pass. They need a bridge. I’d better pack.',
    ],
  },
];
