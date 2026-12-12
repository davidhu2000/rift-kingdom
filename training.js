'use strict';

const lessons = [
  ['Move your scout', 'Select the blue Skimmer. Send it to the gold marker below your base.'],
  [
    'Power the grid',
    'Choose Sunwell in Construction. Place it on clear land near your headquarters.',
    'base',
    'sunwell',
  ],
  [
    'Start mining',
    'Build a Refinery near the crystals. Its harvester will collect and deliver your first load.',
    'base',
    'refinery',
  ],
  [
    'Set up a Barracks',
    'Build a Barracks. It trains personnel and increases the number of troops you can support.',
    'base',
    'barracks',
  ],
  ['Claim the pump', 'Select the engineer with the yellow helmet. Order it onto the marked pump to earn more credits.'],
  [
    'Build a Factory',
    'Place a Factory near your base. Keep enough power online for fast production.',
    'base',
    'factory',
  ],
  [
    'Train two Vanguards',
    'Open Vehicles and order two Vanguards. They will roll out of your Factory one at a time.',
    'motor',
    'vanguard',
  ],
  [
    'Clear the outpost',
    'Select your army. Use Attack move and choose the marked tower. The squad will engage on the way.',
  ],
];
function startLesson(g) {
  const s = g.story;
  s.kind = 'training';
  s.lesson = 0;
  s.beacon = { x: 891, y: 1194 };
  s.pump = closest(g.teams[0].home, g.list(-1, 'pump')).id;
  g.teams[1].raiders = true;
}
function teach(g) {
  const s = g.story,
    t = g.teams[0];
  const complete = [
    () => g.list(0).some(u => !u.building && near(u, s.beacon, 73)),
    () => t.ready.sunwell,
    () => t.mined >= 300,
    () => t.ready.barracks,
    () => g.get(s.pump).team === 0,
    () => t.ready.factory,
    () => g.list(0, 'vanguard').length >= 2,
    () => !g.get(s.outpost) || g.get(s.outpost).team === 0,
  ];
  if (!complete[s.lesson]()) return;
  s.lesson++;
  if (s.lesson === lessons.length) {
    g.finish(0, 'Training complete. Your command is ready for the campaign.');
    return;
  }
  if (s.lesson === 7) {
    const tower = station(g, 1, 'tower', { x: 1269, y: 546 }, { title: 'Training outpost', hp: 620, max: 620 });
    station(g, 1, 'plant', { x: 1174, y: 401 });
    reinforce(g, 1, ['ranger'], { x: 1118, y: 568 });
    s.targets = [tower.id];
    s.outpost = tower.id;
    g.rebuild();
    g.recount();
  }
  g.emit({ kind: 'lesson', step: s.lesson });
}
function lessonPlan(g) {
  const s = g.story,
    t = g.teams[0],
    i = Math.min(lessons.length - 1, s.lesson);
  const [label, text, category, type] = lessons[i];
  const target = i === 0 ? s.beacon : i === 4 ? g.get(s.pump) : i === 7 ? g.get(s.outpost) : t.home;
  const units = g.list(0),
    unfinished = units.find(u => u.type === type && !active(u));
  const plan = {
    name: 'Training · ' + (i + 1) + ' / ' + lessons.length,
    label,
    text,
    category,
    type,
    target,
    marks: target && [0, 4, 7].includes(i) ? [target] : [],
  };
  if (i === 0) plan.unit = units.find(u => u.type === 'skimmer') || units.find(isFighter);
  if (i === 4) {
    plan.unit = units.find(u => u.type === 'engineer' && !u.inside);
    if (!plan.unit)
      Object.assign(plan, {
        category: 'infantry',
        type: 'engineer',
        text: 'Train an engineer at the Barracks, then order it onto the marked pump.',
      });
  }
  if (i === 7 && !units.some(isFighter)) {
    Object.assign(plan, {
      category: 'motor',
      type: 'vanguard',
      text: 'Train two replacement Vanguards. Select them together and order them to the outpost.',
    });
  }
  if (unfinished) {
    plan.text = 'Construction in progress. Select a building to see its status.';
    plan.target = unfinished;
    plan.type = null;
  } else if (i === 2 && t.ready.refinery) {
    const miner = g.list(0, 'harvester')[0];
    plan.text = 'Your harvester is working. Watch for the credit delivery at your Refinery.';
    plan.target = miner || t.home;
    plan.type = null;
  } else if (i === 6) {
    const count = g.list(0, 'vanguard').length;
    const queued = g.list(0, 'factory').reduce((n, b) => n + b.queue.filter(u => u.type === 'vanguard').length, 0);
    plan.label = 'Train Vanguards · ' + count + ' / 2';
    if (queued + count >= 2) {
      plan.type = null;
      plan.text = 'Both orders are in. Watch the production bar while your crew finishes assembly.';
      plan.target = g.list(0, 'factory')[0];
    }
  }
  return plan;
}
