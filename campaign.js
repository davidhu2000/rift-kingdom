'use strict';

const cast = [
  ['Hu Chengwei', 'Shanhe founder · Engineer'],
  ['Lin Yue', 'Yunxi water council'],
  ['Shen Bo', 'Free captain'],
  ['Wei Lan', 'Meridian marshal'],
  ['Guo Min', 'Provincial auditor'],
  ['Lu Yan', 'Orbital pilot'],
];

const campaigns = [
  ['The River Oath', 'Three strangers share a cup of river water and promise to answer the next distress call.'],
  ['The Broken Seal', 'Take command of a defecting Meridian fleet. Return the keys to the worlds that built the grid.'],
];

const missions = [
  {
    name: 'A Borrowed Grid',
    map: 'valley',
    kind: 'capture',
    enemy: 'Meridian Recovery',
    voice: 0,
    intro:
      'I’m Hu Chengwei. I built colonies for the Meridian Combine until they cut off a town for missing a payment. Today Yunxi hired my new outfit, Shanhe Works. That’s me and a borrowed tug.',
    task: 'Build a second Power Plant. Repair the north bridge and hold its uplink for 75 seconds.',
    hint: 'Place a Power Plant near your HQ. Select an Engineer and click the broken north bridge. Escort the Engineer across to claim the uplink. Keep two plants and the bridge working. Train replacement Engineers at the Barracks.',
    bonus: 'Keep your first engineer alive',
    start: [1, 'The rice terraces are drying out. Give us one more power plant and I can run the pumps in reverse.'],
    update: [0, 'Hear that? Gravity does half the work. Keep the line open while the upper reservoirs fill.'],
    end: [
      2,
      'Lin poured three cups from the first tap. I pledged my ship, she pledged her crews, and Hu pledged his tug. Then he asked if he could borrow it another week.',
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
      'Engineer Hu, this is Marshal Wei Lan. My orders say the city was empty. I watched a hundred thousand people come up from the stations. My fleet is yours.',
    ],
  },
  {
    name: 'The Second Ledger',
    map: 'basin',
    kind: 'economy',
    enemy: 'Qiao’s collectors',
    voice: 3,
    intro:
      'Hu, your overalls are still hanging in my shipyard. Put them on. The miners of Chisha elected Steward Qiao Yun to guard their wells. Now he sells them their own water by the cup.',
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
