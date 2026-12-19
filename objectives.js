'use strict';

// Derive checks from the battle so restoring a save or rewinding a replay also
// restores the checklist. Campaign goals always belong to the player at seat 0.
function objectiveSteps(g, team = 0) {
  const s = g.story;
  const t = g.teams[g.mission || g.options.training ? 0 : team];
  const step = (label, done, progress) => ({ label, done: !!done, progress });
  const count = (label, value, goal, suffix = '') =>
    step(label, value >= goal, Math.min(goal, Math.floor(value || 0)) + '/' + goal + suffix);
  const powered = (label, value, goal) => (t.online ? count(label, value, goal) : step(label, false, 'Offline'));
  const bonus = (label, failed = false, progress) => ({
    ...step(label, operationBonus(g), progress),
    bonus: true,
    failed,
  });
  const held = () => s.targets.filter(id => g.allied(0, g.get(id)?.team)).length;
  const lost = ids => ids.filter(id => !g.get(id)).length;
  const defend = () =>
    step(
      'Keep an allied HQ',
      g.actors.some(u => isHeadquarters(u) && u.team !== 1 && active(u))
    );
  const waves = () => {
    const last = s.wave === s.maxWaves;
    const left = last && g.list(1).filter(isFighter).length;
    return step('Repel ' + s.maxWaves + ' waves', last && !left, left ? left + ' left' : s.wave + '/' + s.maxWaves);
  };
  switch (s.kind) {
    case 'training':
      return lessons.map(([label], i) => step(label, i < s.lesson));
    case 'dawn': {
      const kites = g.list(0, 'kite');
      const warm = s.targets.filter(id => g.get(id)?.linked).length;
      return [
        step(t.ready.sunwell && !t.online ? 'Restore grid power' : 'Build a Sunwell', t.ready.sunwell && t.online),
        step('Build a Sky Loom', t.ready.loom || kites.length),
        step('Research Silk Mirrors', t.tech.mirrors),
        step(
          'Train & link a Sun Kite',
          kites.some(u => u.linked)
        ),
        count('Heat two districts', warm, 2),
        count('Keep both warm', s.held, s.holdTime, 's'),
        bonus('Finish with all 3 warm'),
      ];
    }
    case 'convoy': {
      const survivors = s.targets.length - lost(s.targets);
      return [
        step('Keep 2 crawlers alive', survivors >= 2),
        step('Escort to eastern depot', survivors >= 2 && s.arrived === survivors, s.arrived + '/' + survivors),
        bonus('Deliver all 3 crawlers', survivors < 3),
      ];
    }
    case 'landing':
      return [
        count('Destroy shipyards', lost(s.ports), s.ports.length),
        step('Claim eastern uplink', held()),
        bonus('Keep original shipyard', !g.get(s.port)),
      ];
    case 'countdown': {
      const spare = s.deadline - g.time - 180;
      return [
        step('Destroy northeast spire', !g.get(s.targets[1])),
        step('Destroy southeast spire', !g.get(s.targets[0])),
        {
          ...bonus('Finish with 3 min left', spare < 0, timing(Math.max(0, Math.ceil(spare)))),
          done: spare >= 0 && lost(s.targets) === s.targets.length,
        },
      ];
    }
    case 'economy':
      return [
        count('Run two Refineries', t.ready.refinery, 2),
        step('Mine 6,000 credits', t.mined >= 6000, currency(Math.min(t.mined, 6000))),
        step('Control a pump', held()),
        bonus('Control both pumps'),
      ];
    case 'theft': {
      const courier = g.get(s.courier);
      return [
        step('Send Shade into lab', s.theft),
        step('Escort courier to HQ', courier && !courier.inside && g.list(0, 'hq').some(u => near(courier, u, 170))),
        bonus('Keep records lab intact', !g.get(s.lab)),
      ];
    }
    case 'defense': {
      const hangar = g.get(s.targets[0]);
      const hp = hangar ? Math.floor((100 * hangar.hp) / hangar.max) : 0;
      return [
        s.thaw >= 45 ? step('Power 3 plants', true) : powered('Power 3 plants', t.ready.plant, 3),
        count('Thaw the runway', s.thaw, 45, 's'),
        step('Defend the Hangar', hangar, hp + '%'),
        waves(),
        bonus('Finish at 70%+ Hangar HP', !hangar),
      ];
    }
    case 'collapse': {
      // Sunfall consumes the uplink authorization when cast. The local handover
      // can continue even if an uplink or the original Nexus falls afterward.
      const cast = s.collapsed || g.hazards.some(h => h.linked);
      const charge = Math.ceil(powers.strike.cooldown - (t.powers.strike || 0));
      return [
        count('Hold rim uplinks', cast ? 2 : held(), 2),
        step('Build a Lab', t.ready.lab || t.ready.nexus || cast),
        step('Build a Nexus', t.ready.nexus || cast),
        step('Cast Sunfall at crater', cast, !cast && t.ready.nexus && charge ? timing(charge) : ''),
        powered('Power two Relays', t.ready.relay, 2),
        count('Transmit keys', s.keys, 30, 's'),
        bonus('Keep original Refineries', lost(s.refineries) > 0),
      ];
    }
    case 'siege': {
      const { need, project } = g.options.province;
      const steps = [waves(), defend()];
      if (need) steps.unshift(powered(project, t.ready[need] || 0, 2));
      return steps;
    }
    case 'survival':
      if (s.cleared != null) {
        const attackers = g.list(1).filter(isFighter);
        const left = attackers.length,
          active = attackers[0]?.wave ?? s.wave;
        const wave = !s.wave
          ? 'Prepare for wave 1'
          : attackers.some(u => u.wave !== active)
            ? 'Repel all attackers'
            : 'Repel wave ' + active;
        return [step(wave, s.wave > 0 && !left, left ? left + ' left' : ''), defend()];
      }
      return [waves(), defend()];
    case 'raid': {
      const boss = g.get(s.boss);
      return [
        count('Destroy shield pylons', lost(s.targets), s.targets.length),
        step('Defeat ' + raidName(g.arena), !boss, boss ? Math.ceil((100 * boss.hp) / boss.max) + '%' : ''),
        defend(),
      ];
    }
    case 'control':
      return [
        step(
          'Hold an uplink',
          g.teams.some(a => g.allied(team, a.id) && a.ready.uplink)
        ),
        count('Earn signal points', signal(g, t.alliance), 300),
        step('Keep your HQ', !t.out),
      ];
    default: {
      const enemies = g.teams.filter(a => g.hostile(team, a.id));
      const annihilation = s.kind === 'elimination';
      // Count defeated armies, never expose hidden enemy buildings or constructors.
      return [
        count(
          annihilation ? 'Clear bases and builders' : 'Destroy enemy HQs',
          enemies.filter(a => a.out).length,
          enemies.length
        ),
        step(annihilation ? 'Keep a base or builder' : 'Keep your HQ', !t.out),
      ];
    }
  }
}
