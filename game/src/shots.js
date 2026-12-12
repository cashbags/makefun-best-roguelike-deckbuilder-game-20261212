// Screenshot scenes behind ?shot=cover|map|reward|boss. Each one builds a
// real run through the real rules (newRun, gainRelic, startCombat) and then
// poses the moment a player would actually reach mid-climb — an aged hand
// against telegraphed intents, a half-climbed map, an elite's reward, the
// final boss. Same seed, same frame, every time.

import { FOES } from './config.js';
import { gainRelic, makeCard, newRun, startCombat } from './world.js';

function foeNamed(name) {
  return FOES.find((f) => f[0] === name);
}

// Walk a plausible path up the map so visited rooms and the current floor
// tell the truth in the frame.
function climbTo(run, row) {
  let node = run.map[0][1];
  node.visited = true;
  for (let r = 1; r <= row; r += 1) {
    const nextId = node.edges[Math.min(1, node.edges.length - 1)];
    node = run.map[r].find((n) => n.id === nextId) || run.map[r][0];
    node.visited = true;
  }
  run.nodeId = node.id;
  run.floor = row + 1;
  return node;
}

function enrich(run) {
  for (const id of ['foxfire', 'veil-of-ash', 'twin-sparks', 'ink-lash', 'quick-index', 'moth-swarm', 'cinder-step', 'wax-seal']) {
    run.deck.push(makeCard(id));
  }
  run.deck[0].up = true;
  run.deck[5].up = true;
  gainRelic(run, 'ember-bell');
  gainRelic(run, 'moth-charm');
  gainRelic(run, 'cracked-lens');
}

function poseHand(run, specs) {
  const c = run.combat;
  c.hand = specs.map(([id, age, up]) => ({ ...makeCard(id, Boolean(up)), age }));
}

export function poseShot(app, shot) {
  const run = newRun('EMBER-4217', 0);
  enrich(run);
  app.run = run;
  app.recorded = true;

  if (shot === 'map') {
    climbTo(run, 6);
    run.hp = 54; run.gold = 168;
    app.screen = 'map';
    app.message = 'Floor 7 — the Ink Flood. Choose your next room.';
    app.messageUntil = 1e9;
    return;
  }

  if (shot === 'reward') {
    climbTo(run, 6);
    run.hp = 49; run.gold = 214;
    run.reward = {
      gold: 62, kind: 'elite',
      choices: ['white-furnace', 'pyre-dance', 'grand-index'],
      relic: gainRelic(run, 'phoenix-feather'),
    };
    app.screen = 'reward';
    return;
  }

  if (shot === 'boss') {
    climbTo(run, 14);
    run.hp = 49; run.gold = 96;
    gainRelic(run, 'binders-heart');
    gainRelic(run, 'phoenix-feather');
    for (const id of ['executioners-colophon', 'choir-of-moths', 'unburnt-page', 'open-flame']) run.deck.push(makeCard(id));
    startCombat(run, 'boss', 14, [foeNamed('THE WHITE FURNACE'), foeNamed('Ember Wyrm')]);
    const c = run.combat;
    c.turn = 4;
    c.enemies[0].hp = 96; c.enemies[0].soot = 4; c.enemies[0].cracked = 2; c.enemies[0].moveIdx = 0;
    c.enemies[1].hp = 37; c.enemies[1].dim = 1; c.enemies[1].moveIdx = 1;
    c.energy = 3; c.block = 14; c.might = 2; c.thorns = 2;
    poseHand(run, [
      ['executioners-colophon', 2, true], ['unburnt-page', 1], ['open-flame', 0],
      ['choir-of-moths', 1], ['ember-cut', 0, true],
    ]);
    c.discard = [makeCard('ash-guard'), makeCard('kindle'), makeCard('foxfire'), makeCard('ink-lash'), makeCard('quick-index')];
    c.exhaust = [makeCard('hungry-flame'), makeCard('bright-margin')];
    c.log = ['THE WHITE FURNACE bars the way.', 'You play Foxfire (age 1).', 'Executioner\'s Colophon is age 2 — it FLARES next turn!'];
    app.screen = 'combat';
    return;
  }

  // cover: mid-combat in Act II, the wager on full display
  climbTo(run, 5);
  run.hp = 58; run.gold = 132;
  startCombat(run, 'battle', 5, [foeNamed('Ink Jelly'), foeNamed('Flood Scribe')]);
  const c = run.combat;
  c.turn = 3;
  c.enemies[0].hp = 21; c.enemies[0].soot = 3; c.enemies[0].cracked = 1; c.enemies[0].moveIdx = 0;
  c.enemies[1].hp = 29; c.enemies[1].block = 10; c.enemies[1].moveIdx = 1;
  c.energy = 2; c.block = 8; c.might = 1;
  poseHand(run, [
    ['foxfire', 2, true], ['veil-of-ash', 1], ['twin-sparks', 0],
    ['moth-swarm', 1], ['ash-guard', 0],
  ]);
  c.discard = [makeCard('ember-cut'), makeCard('kindle'), makeCard('ash-guard'), makeCard('ink-lash')];
  c.exhaust = [makeCard('second-wind')];
  c.log = ['Ink Jelly and Flood Scribe bar the way.', 'You play Ink Lash.', 'Foxfire is age 2 — play it now, or it FLARES.'];
  app.screen = 'combat';
}
