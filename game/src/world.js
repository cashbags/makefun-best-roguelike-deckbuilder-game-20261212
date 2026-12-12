// CINDERFOLIO rules — pure logic, no drawing, no DOM. Everything a run is
// lives in one plain object, so a run saves to localStorage as JSON and a
// seeded run replays identically. render.js only reads this state; main.js
// only routes clicks and keys into these functions.
//
// The signature rule, once more because everything hangs on it: a card you
// do not play AGES. It stays in your hand, +3 damage and +3 block per age.
// At age 3 it FLARES: it burns out of the fight into the exhaust pile and
// scorches every enemy. Fresh pages are safe; old pages are strong; pages
// held too long are gone. The deck, the hand, the energy counter, the enemy
// intents and the room map are all built around that one wager.

import { CARDS, CURSE, EVENTS, FOES, GAME, RELICS, STARTER_DECK } from './config.js';
import { Rng } from './random.js';

const CARD_BY_ID = new Map([...CARDS, CURSE].map((c) => [c[0], c]));
export const cardDef = (id) => CARD_BY_ID.get(id);
export const relicDef = (id) => RELICS.find((r) => r[0] === id);
export const actOfRow = (row) => Math.min(3, Math.floor(row / 5) + 1);
export const isBossRow = (row) => row === 4 || row === 9 || row === 14;

let uidCounter = 1;
export function makeCard(id, up = false) {
  return { uid: uidCounter++, id, up, age: 0 };
}

// What a card actually does right now: printed effects, +upgrade, +age.
// Age feeds damage and block only — the page burns hotter, not cleverer.
export function effectiveFx(inst) {
  const def = cardDef(inst.id);
  const fx = { ...def[6] };
  if (inst.up) {
    if (fx.dmg) fx.dmg += 3;
    if (fx.block) fx.block += 3;
    if (fx.heal) fx.heal += 2;
    if (fx.soot) fx.soot += 1;
    if (fx.cracked) fx.cracked += 1;
    if (fx.dim) fx.dim += 1;
    if (fx.might) fx.might += 1;
    if (fx.guard) fx.guard += 1;
    if (fx.thorns) fx.thorns += 1;
  }
  if (inst.age > 0) {
    if (fx.dmg) fx.dmg += 3 * inst.age;
    if (fx.block) fx.block += 3 * inst.age;
  }
  return fx;
}

export function cardCost(inst) {
  return cardDef(inst.id)[2];
}
export function cardName(inst) {
  return cardDef(inst.id)[1] + (inst.up ? '+' : '');
}
export function needsTarget(inst) {
  const def = cardDef(inst.id);
  const fx = def[6];
  if (fx.aoe) return false;
  return Boolean(fx.dmg || fx.cracked || fx.dim || fx.soot) && def[3] !== 'P';
}

// Rules text generated from the numbers, so face and function never drift.
export function cardText(inst) {
  const fx = effectiveFx(inst);
  if (fx.curse) return ['Unplayable.', 'It ages like any page —', 'at age 3 it burns away.'];
  const lines = [];
  if (fx.dmg) lines.push(`Deal ${fx.dmg}${fx.hits ? ` × ${fx.hits}` : ''} damage${fx.aoe ? ' to ALL foes' : ''}.`);
  if (fx.block) lines.push(`Gain ${fx.block} Block.`);
  if (fx.cracked) lines.push(`Apply ${fx.cracked} Cracked${fx.aoe ? ' to ALL foes' : ''}.`);
  if (fx.dim) lines.push(`Apply ${fx.dim} Dim${fx.aoe ? ' to ALL foes' : ''}.`);
  if (fx.soot) lines.push(`Apply ${fx.soot} Soot${fx.aoe ? ' to ALL foes' : ''}.`);
  if (fx.draw) lines.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.energy) lines.push(`Gain ${fx.energy} energy.`);
  if (fx.heal) lines.push(`Heal ${fx.heal}.`);
  if (fx.might) lines.push(`Gain ${fx.might} Might.`);
  if (fx.guard) lines.push(`Gain ${fx.guard} Guard.`);
  if (fx.thorns) lines.push(`Gain ${fx.thorns} Thorns.`);
  if (fx.auraSoot) lines.push(`Each turn, ALL foes gain ${fx.auraSoot} Soot.`);
  if (fx.auraHeal) lines.push(`Heal ${fx.auraHeal} each turn.`);
  if (fx.gold) lines.push(`Gain ${fx.gold} gold.`);
  if (fx.hpLoss) lines.push(`Lose ${fx.hpLoss} health.`);
  if (fx.exhaust) lines.push('Exhaust.');
  return lines;
}

// ---------------------------------------------------------------- the map
// 15 floors, 3 acts of 5. Each act ends in a boss room; the floor before a
// boss is rest sites, so the map itself tells the story of a run: climb,
// choose, mend, face the thing at the top. Edges only ever go one floor up.

const NODE_TYPES = {
  battle: { icon: '⚔', label: 'Battle' },
  elite: { icon: '♛', label: 'Elite' },
  shop: { icon: '◉', label: 'Shop' },
  rest: { icon: '☾', label: 'Rest' },
  event: { icon: '?', label: 'Event' },
  treasure: { icon: '◆', label: 'Treasure' },
  boss: { icon: '☠', label: 'BOSS' },
};
export { NODE_TYPES };

function buildMap(rng) {
  const rows = [];
  for (let row = 0; row < GAME.floors; row += 1) {
    const count = isBossRow(row) ? 1 : rng.int(3, 4);
    const nodes = [];
    for (let col = 0; col < count; col += 1) {
      nodes.push({
        id: `${row}-${col}`, row, col,
        x: count === 1 ? 0.5 : 0.14 + (0.72 * col) / (count - 1) + rng.int(-3, 3) / 100,
        type: 'battle', edges: [], visited: false,
      });
    }
    rows.push(nodes);
  }
  // Types. Guarantees first (a shop and a treasure the player can plan
  // around), then weighted chance, so every map reads differently but no
  // map is a corridor of identical fights.
  for (let row = 0; row < GAME.floors; row += 1) {
    for (const node of rows[row]) {
      if (isBossRow(row)) node.type = 'boss';
      else if (row === 3 || row === 8 || row === 13) node.type = 'rest';
      else if (row === 0) node.type = 'battle';
      else {
        node.type = rng.weighted([
          ['battle', 52], ['event', 16], ['elite', row >= 2 ? 13 : 0],
          ['shop', 10], ['rest', 9],
        ]);
      }
    }
  }
  const force = (row, type) => { rng.pick(rows[row]).type = type; };
  force(2, 'event'); force(6, 'shop'); force(7, 'treasure');
  force(11, 'elite'); force(12, 'shop');
  // Edges: each node reaches the 1–2 nearest rooms above; then any orphan
  // above adopts its nearest room below, so every room is reachable.
  for (let row = 0; row < GAME.floors - 1; row += 1) {
    for (const node of rows[row]) {
      const above = rows[row + 1].slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.edges = above.slice(0, rng.chance(0.55) ? 2 : 1).map((n) => n.id).sort();
    }
    for (const up of rows[row + 1]) {
      if (!rows[row].some((n) => n.edges.includes(up.id))) {
        const near = rows[row].slice().sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        near.edges.push(up.id);
        near.edges.sort();
      }
    }
  }
  return rows;
}

export function nodeById(run, id) {
  for (const row of run.map) for (const n of row) if (n.id === id) return n;
  return null;
}

export function availableNodes(run) {
  if (!run.nodeId) return run.map[0];
  const here = nodeById(run, run.nodeId);
  if (!here || here.row >= GAME.floors - 1) return [];
  return here.edges.map((id) => nodeById(run, id));
}

// ------------------------------------------------------------------- runs

export function newRun(seed, ascension = 0) {
  const rng = new Rng(seed);
  const run = {
    seed, asc: ascension, rng,
    hp: 80, maxHp: 80, gold: 60,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], map: buildMap(rng), nodeId: null, floor: 0,
    combat: null, reward: null, shop: null, event: null, over: null,
    stats: { kills: 0, elites: 0, bosses: 0, cardsPlayed: 0, flares: 0, goldEarned: 0, turns: 0 },
  };
  return run;
}

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function gainRelic(run, id) {
  if (!id || hasRelic(run, id)) return null;
  run.relics.push(id);
  if (id === 'binders-heart') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  return relicDef(id);
}

export function randomRelic(run) {
  const pool = RELICS.map((r) => r[0]).filter((id) => !hasRelic(run, id));
  return pool.length ? run.rng.pick(pool) : null;
}

export function randomCardId(run, rarityBias = 0) {
  const roll = run.rng.next() + rarityBias;
  const rarity = roll > 0.97 ? 'r' : roll > 0.68 ? 'u' : 'c';
  const pool = CARDS.filter((c) => c[4] === rarity);
  return run.rng.pick(pool)[0];
}

export function score(run) {
  const s = run.stats;
  return run.floor * 100 + s.kills * 25 + s.elites * 150 + s.bosses * 500
    + run.deck.length * 10 + run.relics.length * 75 + run.gold
    + (run.over === 'win' ? 2000 + run.hp * 10 : 0);
}

// --------------------------------------------------------------- entering

export function enterNode(run, node) {
  node.visited = true;
  run.nodeId = node.id;
  run.floor = node.row + 1;
  run.reward = null; run.shop = null; run.event = null;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type, node.row);
    return 'combat';
  }
  if (node.type === 'shop') { run.shop = makeShop(run); return 'shop'; }
  if (node.type === 'event') { run.event = { def: run.rng.pick(EVENTS), done: null }; return 'event'; }
  if (node.type === 'treasure') {
    const relic = gainRelic(run, randomRelic(run));
    const gold = run.rng.int(35, 60);
    run.gold += gold; run.stats.goldEarned += gold;
    run.event = { treasure: true, relic, gold, done: 'taken' };
    return 'treasure';
  }
  return 'rest';
}

function makeShop(run) {
  const discount = hasRelic(run, 'gilded-ribbon') ? 0.75 : 1;
  const cards = [];
  const seen = new Set();
  while (cards.length < 5) {
    const id = randomCardId(run, 0.08);
    if (seen.has(id)) continue;
    seen.add(id);
    const base = { c: 50, u: 85, r: 160 }[cardDef(id)[4]];
    cards.push({ id, price: Math.round((base + run.rng.int(-8, 12)) * discount), sold: false });
  }
  const relicId = randomRelic(run);
  return {
    cards,
    relic: relicId ? { id: relicId, price: Math.round(150 * discount), sold: false } : null,
    removePrice: Math.round(75 * discount), removed: false,
    healPrice: Math.round(40 * discount), healed: false,
  };
}

// ----------------------------------------------------------------- combat

function foePool(act) {
  return FOES.filter((f) => f[1] === act && !f[0].startsWith('THE'));
}
function bossOf(act) {
  return FOES.find((f) => f[1] === act && f[0].startsWith('THE'));
}

function makeEnemy(run, def, row, kind) {
  const ascHp = run.asc >= 2 ? 1.15 : 1;
  const eliteHp = kind === 'elite' ? 1.5 : 1;
  const rowScale = kind === 'boss' ? 1 : 1 + (row % 5) * 0.04;
  const hp = Math.round(def[2] * rowScale * ascHp * eliteHp * run.rng.int(92, 108) / 100);
  return {
    name: def[0], shape: def[4], hue: def[5], moves: def[6],
    hp, maxHp: hp, baseDmg: def[3] + (run.asc >= 1 ? 1 : 0) + (run.asc >= 3 ? 1 : 0)
      + (kind === 'elite' ? 2 : 0),
    block: 0, might: 0, cracked: hasRelic(run, 'cracked-lens') ? 1 : 0,
    dim: 0, soot: 0, moveIdx: run.rng.int(0, def[6].length - 1),
    elite: kind === 'elite', boss: kind === 'boss', dead: false, intent: null,
  };
}

export function intentOf(enemy) {
  const code = enemy.moves[enemy.moveIdx % enemy.moves.length];
  const dmg = Math.max(1, Math.round((enemy.baseDmg + enemy.might) * (enemy.dim > 0 ? 0.75 : 1)));
  const table = {
    a: { icon: '⚔', label: `Attack ${dmg}`, amount: dmg },
    A: { icon: '⚔⚔', label: `Heavy ${dmg + 5}`, amount: dmg + 5 },
    m: { icon: '⚔×3', label: `Flurry ${Math.max(2, Math.round(dmg * 0.55))}×3`, amount: Math.max(2, Math.round(dmg * 0.55)) },
    b: { icon: '⛨', label: 'Block 10', amount: 10 },
    u: { icon: '↑', label: 'Stoke +2 Might', amount: 2 },
    d: { icon: '◐', label: 'Dim you', amount: 2 },
    v: { icon: '✦', label: 'Crack you', amount: 2 },
    s: { icon: '♨', label: 'Soot you', amount: 3 },
    h: { icon: '✚', label: 'Mend 10', amount: 10 },
  };
  return { code, ...table[code] };
}

export function startCombat(run, kind, row, foeDefs = null) {
  const act = actOfRow(row);
  let enemies;
  if (foeDefs) {
    enemies = foeDefs.map((d) => makeEnemy(run, d, row, kind));
  } else if (kind === 'boss') {
    enemies = [makeEnemy(run, bossOf(act), row, kind)];
    if (act === 3) enemies.push(makeEnemy(run, run.rng.pick(foePool(3)), row, 'battle'));
  } else if (kind === 'elite') {
    enemies = [makeEnemy(run, run.rng.pick(foePool(act)), row, kind)];
    if (run.rng.chance(0.5)) enemies.push(makeEnemy(run, run.rng.pick(foePool(act)), row, 'battle'));
  } else {
    const count = row === 0 ? 1 : run.rng.weighted([[1, 30], [2, 55], [3, 15]]);
    enemies = Array.from({ length: count }, () => makeEnemy(run, run.rng.pick(foePool(act)), row, kind));
  }
  for (const e of enemies) e.intent = intentOf(e);
  const combat = {
    kind, row, enemies, turn: 1,
    hand: [], drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c, age: 0 }))),
    discard: [], exhaust: [],
    energy: 3 + (hasRelic(run, 'ember-bell') ? 1 : 0), maxEnergy: 3,
    block: hasRelic(run, 'iron-cover') ? 8 : 0,
    might: hasRelic(run, 'whetstone-ink') ? 1 : 0,
    guard: 0, thorns: hasRelic(run, 'thorn-spine') ? 2 : 0,
    auraSoot: 0, auraHeal: 0, cracked: 0, dim: 0, soot: 0,
    log: [`${enemies.map((e) => e.name).join(' and ')} ${enemies.length > 1 ? 'bar' : 'bars'} the way.`],
    over: false, won: false,
  };
  run.combat = combat;
  drawCards(run, 5 + (hasRelic(run, 'brass-lamp') ? 1 : 0));
  return combat;
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i += 1) {
    if (c.hand.length >= 10) break;
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
      c.log.push('The discard is shuffled back into the deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

function log(run, line) {
  const c = run.combat;
  c.log.push(line);
  if (c.log.length > 6) c.log.shift();
}

function damageEnemy(run, enemy, raw, fx) {
  if (enemy.dead) return 0;
  let amount = raw;
  if (enemy.cracked > 0) amount = Math.round(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  fx.push({ t: blocked && !dealt ? 'blocked' : 'hit', target: enemy, amount: dealt, blocked });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0;
    run.stats.kills += 1;
    fx.push({ t: 'die', target: enemy, name: enemy.name });
    log(run, `${enemy.name} comes apart into loose pages.`);
  }
  return dealt;
}

function damagePlayer(run, raw, source, fx) {
  const c = run.combat;
  let amount = raw;
  if (c.cracked > 0) amount = Math.round(amount * 1.5);
  const blocked = Math.min(c.block, amount);
  c.block -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  fx.push({ t: dealt ? 'hurt' : 'blocked', target: 'player', amount: dealt, blocked, source });
  if (source && c.thorns > 0 && !source.dead) damageEnemy(run, source, c.thorns, fx);
  if (run.hp <= 0) {
    run.hp = 0;
    c.over = true; c.won = false;
    run.over = 'lose';
  }
  return dealt;
}

export function livingEnemies(run) {
  return run.combat.enemies.filter((e) => !e.dead);
}

function checkWin(run) {
  const c = run.combat;
  if (!c.over && livingEnemies(run).length === 0) {
    c.over = true; c.won = true;
  }
  return c.over && c.won;
}

// Play hand[handIdx] at enemies[targetIdx] (ignored for untargeted cards).
// Returns { fx } or { error } — the UI turns fx into sound and motion.
export function playCard(run, handIdx, targetIdx = 0) {
  const c = run.combat;
  const inst = c.hand[handIdx];
  if (!inst || c.over) return { error: 'nothing to play' };
  const def = cardDef(inst.id);
  const fxDef = effectiveFx(inst);
  if (fxDef.curse) return { error: 'The Soot Page cannot be played. Let it age and burn.' };
  if (cardCost(inst) > c.energy) return { error: 'Not enough energy.' };
  const target = needsTarget(inst)
    ? (c.enemies[targetIdx] && !c.enemies[targetIdx].dead ? c.enemies[targetIdx] : livingEnemies(run)[0])
    : null;
  if (needsTarget(inst) && !target) return { error: 'No foe to aim at.' };

  c.energy -= cardCost(inst);
  c.hand.splice(handIdx, 1);
  run.stats.cardsPlayed += 1;
  const fx = [{ t: 'play', name: cardName(inst), age: inst.age }];
  const targets = fxDef.aoe ? livingEnemies(run) : (target ? [target] : []);

  if (fxDef.dmg) {
    const per = fxDef.dmg + c.might;
    const dimmed = c.dim > 0 ? Math.max(1, Math.round(per * 0.75)) : per;
    for (const t of targets) {
      for (let h = 0; h < (fxDef.hits || 1); h += 1) damageEnemy(run, t, dimmed, fx);
    }
  }
  for (const t of targets) {
    if (fxDef.cracked) t.cracked += fxDef.cracked;
    if (fxDef.dim) t.dim += fxDef.dim;
    if (fxDef.soot) t.soot += fxDef.soot;
  }
  if (fxDef.block) { c.block += fxDef.block + c.guard; fx.push({ t: 'block', amount: fxDef.block + c.guard }); }
  if (fxDef.draw) drawCards(run, fxDef.draw);
  if (fxDef.energy) c.energy += fxDef.energy;
  if (fxDef.heal) { run.hp = Math.min(run.maxHp, run.hp + fxDef.heal); fx.push({ t: 'heal', amount: fxDef.heal }); }
  if (fxDef.might) c.might += fxDef.might;
  if (fxDef.guard) c.guard += fxDef.guard;
  if (fxDef.thorns) c.thorns += fxDef.thorns;
  if (fxDef.auraSoot) c.auraSoot += fxDef.auraSoot;
  if (fxDef.auraHeal) c.auraHeal += fxDef.auraHeal;
  if (fxDef.gold) { run.gold += fxDef.gold; run.stats.goldEarned += fxDef.gold; fx.push({ t: 'gold', amount: fxDef.gold }); }
  if (fxDef.hpLoss) { run.hp -= fxDef.hpLoss; fx.push({ t: 'hurt', target: 'player', amount: fxDef.hpLoss }); if (run.hp <= 0) { run.hp = 0; c.over = true; run.over = 'lose'; } }

  if (def[3] === 'P' || fxDef.exhaust) c.exhaust.push({ ...inst, age: 0 });
  else c.discard.push({ ...inst, age: 0 });
  log(run, `You play ${cardName(inst)}${inst.age ? ` (age ${inst.age})` : ''}.`);
  checkWin(run);
  return { fx };
}

// End the turn: foes act on their telegraphed intents, statuses tick, then
// the signature — every unplayed page ages, and age-3 pages flare and burn
// out of the fight, scorching all foes. Then draw back up to a full hand.
export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return { fx: [] };
  const fx = [];
  run.stats.turns += 1;

  // Soot burns its owner at the start of the owner's turn; the foes' turn
  // begins now.
  for (const e of livingEnemies(run)) {
    if (e.soot > 0) {
      fx.push({ t: 'soot', target: e, amount: e.soot });
      e.hp -= e.soot;
      e.soot -= 1;
      if (e.hp <= 0 && !e.dead) {
        e.dead = true; e.hp = 0; run.stats.kills += 1;
        fx.push({ t: 'die', target: e, name: e.name });
        log(run, `${e.name} smoulders out.`);
      }
    }
  }
  if (checkWin(run)) return { fx };

  for (const e of livingEnemies(run)) {
    const intent = intentOf(e); // recomputed: Dim applied this turn already bites
    e.block = 0;
    if (intent.code === 'a' || intent.code === 'A') {
      log(run, `${e.name} strikes for ${intent.amount}.`);
      damagePlayer(run, intent.amount, e, fx);
    } else if (intent.code === 'm') {
      log(run, `${e.name} flurries ${intent.amount}×3.`);
      for (let i = 0; i < 3 && run.hp > 0; i += 1) damagePlayer(run, intent.amount, e, fx);
    } else if (intent.code === 'b') { e.block += intent.amount; fx.push({ t: 'eblock', target: e, amount: intent.amount }); }
    else if (intent.code === 'u') { e.might += intent.amount; log(run, `${e.name} stokes itself (+2 Might).`); }
    else if (intent.code === 'd') { c.dim += intent.amount; log(run, `${e.name} dims your pages.`); }
    else if (intent.code === 'v') { c.cracked += intent.amount; log(run, `${e.name} cracks your binding.`); }
    else if (intent.code === 's') { c.soot += intent.amount; log(run, `${e.name} soots you.`); }
    else if (intent.code === 'h') { e.hp = Math.min(e.maxHp, e.hp + intent.amount); fx.push({ t: 'eheal', target: e, amount: intent.amount }); }
    e.moveIdx += 1;
    if (e.cracked > 0) e.cracked -= 1;
    if (e.dim > 0) e.dim -= 1;
    if (run.hp <= 0) return { fx };
  }
  if (checkWin(run)) return { fx };

  // Your turn begins: block falls, soot bites, auras breathe.
  c.turn += 1;
  c.block = 0;
  c.energy = c.maxEnergy;
  if (c.soot > 0) {
    run.hp -= c.soot;
    fx.push({ t: 'soot', target: 'player', amount: c.soot });
    c.soot -= 1;
    if (run.hp <= 0) { run.hp = 0; c.over = true; run.over = 'lose'; return { fx }; }
  }
  if (c.auraHeal) { run.hp = Math.min(run.maxHp, run.hp + c.auraHeal); fx.push({ t: 'heal', amount: c.auraHeal }); }
  if (c.auraSoot) for (const e of livingEnemies(run)) e.soot += c.auraSoot;
  if (c.cracked > 0) c.cracked -= 1;
  if (c.dim > 0) c.dim -= 1;

  // THE AGEING. Unplayed pages stay, grow stronger, and at age 3 flare.
  const kept = [];
  for (const inst of c.hand) {
    inst.age += 1;
    if (inst.age >= 3) {
      const burn = 6 + (hasRelic(run, 'phoenix-feather') ? 4 : 0);
      run.stats.flares += 1;
      fx.push({ t: 'flare', name: cardName(inst), amount: burn });
      log(run, `${cardName(inst)} FLARES and burns out — ${burn} to all foes!`);
      c.exhaust.push({ ...inst, age: 0 });
      for (const e of livingEnemies(run)) damageEnemy(run, e, burn, fx);
    } else {
      kept.push(inst);
      fx.push({ t: 'age', name: cardName(inst), age: inst.age });
    }
  }
  c.hand = kept;
  if (checkWin(run)) return { fx };
  drawCards(run, Math.max(0, 5 - c.hand.length));
  for (const e of c.enemies) if (!e.dead) e.intent = intentOf(e);
  return { fx };
}

// After a won fight: gold, a pick-1-of-3, and a relic for elites and bosses.
// The final boss ends the run in victory instead of a reward screen.
export function finishCombat(run) {
  const c = run.combat;
  if (!c || !c.won) return null;
  if (c.kind === 'elite') run.stats.elites += 1;
  if (c.kind === 'boss') run.stats.bosses += 1;
  if (hasRelic(run, 'moth-charm')) run.hp = Math.min(run.maxHp, run.hp + 3);
  if (c.kind === 'boss') run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
  if (c.kind === 'boss' && c.row === GAME.floors - 1) {
    run.over = 'win';
    run.combat = null;
    return { victory: true };
  }
  const gold = run.rng.int(18, 30) + c.row * 2 + (c.kind === 'elite' ? 30 : 0)
    + (c.kind === 'boss' ? 60 : 0) + (hasRelic(run, 'soot-pocket') ? 12 : 0);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const bias = c.kind === 'boss' ? 0.3 : c.kind === 'elite' ? 0.15 : c.row * 0.008;
  const choices = [];
  const seen = new Set();
  while (choices.length < 3) {
    const id = randomCardId(run, bias);
    if (seen.has(id)) continue;
    seen.add(id);
    choices.push(id);
  }
  const relic = (c.kind === 'elite' || c.kind === 'boss') ? gainRelic(run, randomRelic(run)) : null;
  run.reward = { gold, choices, relic, kind: c.kind };
  run.combat = null;
  return run.reward;
}

export function takeRewardCard(run, id) {
  if (id) run.deck.push(makeCard(id));
  run.reward = null;
}

// ------------------------------------------------------- shop/rest/events

export function restHealAmount(run) {
  const base = Math.round(run.maxHp * (run.asc >= 3 ? 0.25 : 0.35));
  return base + (hasRelic(run, 'warm-blanket') ? 12 : 0);
}

export function applyEventChoice(run, choice) {
  const fx = choice.fx || {};
  const notes = [];
  if (fx.hpLoss) { run.hp -= fx.hpLoss; notes.push(`Lost ${fx.hpLoss} health.`); }
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); notes.push(`Healed ${fx.heal}.`); }
  if (fx.gold) { run.gold += fx.gold; run.stats.goldEarned += fx.gold; notes.push(`Gained ${fx.gold} gold.`); }
  if (fx.relic) { const r = gainRelic(run, randomRelic(run)); if (r) notes.push(`Relic: ${r[1]}.`); }
  if (fx.rareCard || fx.uncommonCard) {
    const pool = CARDS.filter((c) => c[4] === (fx.rareCard ? 'r' : 'u'));
    const id = run.rng.pick(pool)[0];
    run.deck.push(makeCard(id));
    notes.push(`Card added: ${cardDef(id)[1]}.`);
  }
  if (fx.removeRandom && run.deck.length > 5) {
    const i = run.rng.int(0, run.deck.length - 1);
    notes.push(`Removed ${cardName(run.deck[i])}.`);
    run.deck.splice(i, 1);
  }
  if (fx.upgradeRandom) {
    for (let i = 0; i < fx.upgradeRandom; i += 1) {
      const pool = run.deck.filter((c) => !c.up && c.id !== 'soot-page');
      if (!pool.length) break;
      const card = run.rng.pick(pool);
      card.up = true;
      notes.push(`Upgraded ${cardName(card)}.`);
    }
  }
  if (fx.curse) { run.deck.push(makeCard('soot-page')); notes.push('A Soot Page joins your deck.'); }
  if (run.hp <= 0) { run.hp = 0; run.over = 'lose'; }
  return { notes, eliteFight: Boolean(fx.eliteFight) };
}

// ------------------------------------------------------------ persistence

export function serializeRun(run) {
  const { rng, ...rest } = run;
  return JSON.stringify({ ...rest, rngState: rng.state, uidCounter });
}

export function deserializeRun(text) {
  try {
    const data = JSON.parse(text);
    const rng = new Rng(data.seed);
    rng.state = data.rngState >>> 0;
    if (data.uidCounter) uidCounter = Math.max(uidCounter, data.uidCounter);
    const { rngState, uidCounter: _u, ...rest } = data;
    return { ...rest, rng };
  } catch {
    return null;
  }
}
