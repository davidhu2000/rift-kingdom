'use strict';

// Existing saves, story operations and the tutorial keep their authored rules.
const factionPlay = g => g.options.rulesVersion >= 11 && !g.mission && !g.options.training;
const factionPaths = [
  {
    fortress: {
      name: 'Fortress engineering',
      art: 'bell',
      short: 'Fortress',
      desc: 'Build an enduring front. Energy walls and sentries have double health and last 90 seconds instead of 40.',
    },
    mobile: {
      name: 'Mobile warfare',
      art: 'kite',
      short: 'Mobile',
      desc: 'Extend bridges from 352 to 560. Route armor as well as infantry to a forward grid node.',
    },
  },
  {
    armor: {
      name: 'Heavy mechanized',
      art: 'breaker',
      short: 'Heavy armor',
      desc: 'Refit faster for fewer credits. Armor bays repair nearby chassis and unlock early Ironclad conversions.',
    },
    air: {
      name: 'Air supremacy',
      art: 'bomber',
      short: 'Air power',
      desc: 'Launch bombers before building a Lab. Flight decks train aircraft faster and service them farther from base.',
    },
  },
  {
    guerrilla: {
      name: 'Guerrilla warfare',
      art: 'fox',
      short: 'Guerrilla',
      desc: 'Keep two hideouts. Ambush squads arrive cloaked for 5 seconds. Seize vehicles at up to 60% health.',
    },
    legion: {
      name: 'Mercenary empire',
      art: 'rockbreaker',
      short: 'Mercenaries',
      desc: 'Hire both Wind and Stone clans in one battle. Call in your next crew 35% sooner.',
    },
  },
];

const factionRules = side => [shanhe, meridian, clans][side];
const factionCommands = new Set([
  'path',
  'grid',
  'span',
  'screen',
  'sentry',
  'beacon',
  'fusion',
  'wing',
  'overclock',
  'refit',
  'cancelrefit',
  'camp',
  'contract',
  'hire',
  'copy',
  'board',
  'outpost',
  'ambush',
  'recall',
]);

function factionOrder(g, t, cmd, pos) {
  if (!factionPlay(g) || t.raiders || !factionCommands.has(cmd.action)) return 'Order unavailable';
  if (cmd.action === 'path') {
    const choices = factionPaths[t.side];
    if (t.path) return 'Your path is locked for this battle';
    if (!Object.hasOwn(choices, cmd.type)) return 'Choose a path for your faction';
    t.path = cmd.type;
    g.message(t.id, 'research', choices[t.path].name + ' chosen', t.home);
    return '';
  }
  if (cmd.target != null && !g.visible(g.get(cmd.target), t.id)) return 'Target not visible';
  return factionRules(t.side).order(g, t, cmd, pos);
}

function productionNeeds(g, t, type) {
  const d = types[type];
  if (!factionPlay(g)) return [d.requires, d.source];
  if (type === 'pavilion') return ['loom'];
  if (type === 'skimmer' && !t.side && t.ready.loom) return ['loom'];
  if (type === 'bomber' && t.path === 'air' && t.ready.deck) return ['hangar'];
  if (t.side === 2) return [d.requires, d.source].map(k => (k === 'factory' ? 'market' : k));
  return [d.requires, d.source];
}

function canProduce(g, u, type) {
  const source = types[type].source;
  if (type === 'bomber' && g.teams[u.team].path === 'air' && !g.teams[u.team].ready.lab) return u.wing === 'deck';
  if (source === u.type) return true;
  if (!factionPlay(g)) return false;
  if (u.side === 2 && u.type === 'market') return source === 'factory';
  if (u.side === 1 && u.type === 'factory' && u.wing === 'deck') return source === 'hangar';
  return !u.side && u.type === 'loom' && type === 'skimmer';
}
