// CINDERFOLIO — screens, routing, sound and motion. The rules live in
// world.js and the drawing in render.js; this file is the binder between
// them: clicks and keys in, state changes and floating numbers out.
//
// Screens: title → map → (combat → reward | shop | rest | event | treasure)
// → map … → over. A run saves to localStorage after every room, so closing
// the tab mid-climb loses nothing; finished runs join the history.

import { draw, enemyRects, W, H } from './render.js';
import { attachInput } from './input.js';
import { isMuted, setMuted, sfx } from './audio.js';
import { dailySeed, randomSeed, Rng } from './random.js';
import {
  applyEventChoice, cardCost, cardName, deserializeRun, endTurn, enterNode,
  finishCombat, gainRelic, livingEnemies, makeCard, needsTarget, newRun,
  playCard, restHealAmount, score, serializeRun, startCombat, takeRewardCard,
} from './world.js';
import { poseShot } from './shots.js';

const SAVE_KEY = 'cinderfolio-save-v1';
const HISTORY_KEY = 'cinderfolio-history-v1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = Math.round(W * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(H * scale * (window.devicePixelRatio || 1));
  canvas.style.width = `${Math.round(W * scale)}px`;
  canvas.style.height = `${Math.round(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const app = {
  screen: 'title', run: null, t: 0,
  selected: null, targetIdx: 0,
  hoverId: null, hoverRelic: null, hits: [],
  message: null, messageUntil: 0,
  floaters: [], shake: null,
  seedText: randomSeed(new Rng(String(Date.now()))),
  seedEditing: false, ascension: 0,
  deckOpen: false, deckPick: null, helpOpen: false,
  restDone: null, muted: false,
  hasSave: Boolean(localStorage.getItem(SAVE_KEY)),
  history: JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'),
  recorded: false, transitioning: false,
};
window.__cinderfolio = app;

function say(message, seconds = 2.6) {
  app.message = message;
  app.messageUntil = app.t + seconds;
  if (statusEl) statusEl.textContent = message;
}

function save() {
  if (app.run && !app.run.over && app.screen !== 'combat') {
    localStorage.setItem(SAVE_KEY, serializeRun(app.run));
    app.hasSave = true;
  }
}

function recordHistory() {
  if (!app.run || app.recorded) return;
  app.recorded = true;
  app.history.push({
    seed: app.run.seed, asc: app.run.asc, win: app.run.over === 'win',
    floor: app.run.floor, score: score(app.run), when: Date.now(),
  });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(app.history.slice(-50)));
  localStorage.removeItem(SAVE_KEY);
  app.hasSave = false;
}

// Turn world.js fx events into sound, floating numbers and a shake.
function presentFx(fx) {
  const run = app.run;
  if (!run || !run.combat) return;
  const rects = enemyRects(run.combat.enemies.length);
  const posOf = (target) => {
    if (target === 'player') return { x: 190, y: 300 };
    const i = run.combat.enemies.indexOf(target);
    const r = rects[i] || rects[0];
    return { x: r.x + r.w / 2, y: r.y + 120 };
  };
  for (const e of fx) {
    if (e.t === 'play') sfx.play(e.age || 0);
    else if (e.t === 'hit') {
      sfx.hit();
      const p = posOf(e.target);
      app.floaters.push({ text: `-${e.amount}`, x: p.x, y: p.y, color: '#ffd8a8', size: 30, t0: app.t });
      app.shake = { target: e.target, left: 1 };
    } else if (e.t === 'blocked') {
      sfx.blocked();
      const p = posOf(e.target);
      app.floaters.push({ text: 'BLOCKED', x: p.x, y: p.y, color: '#6fd3ff', size: 19, t0: app.t });
    } else if (e.t === 'hurt') {
      sfx.hurt();
      app.floaters.push({ text: `-${e.amount}`, x: 190, y: 300, color: '#ff8a7a', size: 30, t0: app.t });
    } else if (e.t === 'block') {
      sfx.block();
      app.floaters.push({ text: `⛨ +${e.amount}`, x: 190, y: 340, color: '#6fd3ff', size: 22, t0: app.t });
    } else if (e.t === 'heal') {
      sfx.heal();
      app.floaters.push({ text: `+${e.amount} ♥`, x: 190, y: 330, color: '#8fe388', size: 22, t0: app.t });
    } else if (e.t === 'gold') {
      sfx.gold();
      app.floaters.push({ text: `+${e.amount} ◉`, x: 640, y: 120, color: '#ffb35c', size: 22, t0: app.t });
    } else if (e.t === 'flare') {
      sfx.flare();
      app.floaters.push({ text: `${e.name} FLARES! -${e.amount} to all`, x: 640, y: 250, color: '#ff9a3a', size: 30, t0: app.t });
    } else if (e.t === 'age') {
      sfx.age();
    } else if (e.t === 'die') {
      sfx.die();
    } else if (e.t === 'soot') {
      const p = posOf(e.target);
      app.floaters.push({ text: `soot -${e.amount}`, x: p.x, y: p.y - 30, color: '#e88a4a', size: 19, t0: app.t });
    } else if (e.t === 'eheal') {
      const p = posOf(e.target);
      app.floaters.push({ text: `+${e.amount} ♥`, x: p.x, y: p.y, color: '#8fe388', size: 20, t0: app.t });
    } else if (e.t === 'eblock') {
      const p = posOf(e.target);
      app.floaters.push({ text: `⛨ +${e.amount}`, x: p.x, y: p.y, color: '#6fd3ff', size: 20, t0: app.t });
    }
  }
}

function afterCombatCheck() {
  const run = app.run;
  if (!run.combat || !run.combat.over || app.transitioning) return;
  app.transitioning = true;
  app.selected = null;
  if (run.combat.won) {
    sfx.reward();
    say('The way is clear…', 1.2);
    setTimeout(() => {
      const result = finishCombat(run);
      app.transitioning = false;
      if (result && result.victory) {
        sfx.win();
        app.screen = 'over';
        recordHistory();
      } else {
        if (result && result.relic) sfx.relic();
        app.screen = 'reward';
        save();
      }
    }, 1000);
  } else {
    sfx.lose();
    setTimeout(() => {
      app.transitioning = false;
      app.screen = 'over';
      recordHistory();
    }, 1100);
  }
}

function tryPlay(handIdx, targetIdx) {
  const run = app.run;
  const result = playCard(run, handIdx, targetIdx);
  if (result.error) {
    sfx.error();
    say(result.error);
    return false;
  }
  app.selected = null;
  presentFx(result.fx);
  afterCombatCheck();
  return true;
}

function startRun(seed, ascension) {
  app.run = newRun(seed.toUpperCase().trim() || 'CINDERFOLIO', ascension);
  app.screen = 'map';
  app.selected = null;
  app.restDone = null;
  app.recorded = false;
  app.seedEditing = false;
  say(`Seed ${app.run.seed} — choose your first room.`);
  save();
  sfx.draw();
}

function goMap() {
  app.screen = 'map';
  app.restDone = null;
  app.selected = null;
  if (app.run.over) {
    app.screen = 'over';
    recordHistory();
    return;
  }
  save();
}

function onHit(hit) {
  const run = app.run;
  const id = hit.id;
  if (app.helpOpen && id !== 'help-close') return;
  if (app.deckOpen && !id.startsWith('deck-')) return;

  if (id === 'mute') { app.muted = !app.muted; setMuted(app.muted); return; }
  if (id === 'help') { app.helpOpen = true; sfx.click(); return; }
  if (id === 'help-close') { app.helpOpen = false; sfx.click(); return; }
  if (id === 'deck') { app.deckOpen = true; app.deckPick = null; sfx.click(); return; }
  if (id === 'deck-close') { app.deckOpen = false; app.deckPick = null; sfx.click(); return; }
  if (id.startsWith('deck-') && app.deckPick) {
    const idx = run.deck.findIndex((c) => c.uid === hit.data);
    if (idx < 0) return;
    if (app.deckPick === 'remove') {
      run.gold -= run.shop.removePrice;
      run.shop.removed = true;
      say(`${cardName(run.deck[idx])} is eaten by the moths.`);
      run.deck.splice(idx, 1);
      app.screen = 'shop';
    } else if (app.deckPick === 'upgrade') {
      run.deck[idx].up = true;
      app.restDone = `${cardName(run.deck[idx])} is rebound, stronger.`;
      sfx.relic();
    }
    app.deckOpen = false;
    app.deckPick = null;
    save();
    return;
  }
  if (id === 'relic') return;

  if (app.screen === 'title') {
    if (id === 'seed') { app.seedEditing = true; return; }
    app.seedEditing = false;
    if (id === 'seed-random') { app.seedText = randomSeed(new Rng(String(Date.now() + Math.random()))); sfx.click(); }
    else if (id.startsWith('asc-')) { app.ascension = hit.data; sfx.click(); }
    else if (id === 'new-run') startRun(app.seedText, app.ascension);
    else if (id === 'daily') startRun(dailySeed(), app.ascension);
    else if (id === 'continue') {
      const restored = deserializeRun(localStorage.getItem(SAVE_KEY) || '');
      if (restored) {
        app.run = restored;
        app.recorded = false;
        app.screen = restored.reward ? 'reward' : 'map';
        say(`Run resumed — floor ${restored.floor}, seed ${restored.seed}.`);
      } else say('That save could not be read.');
    }
    return;
  }

  if (!run) return;

  if (app.screen === 'map') {
    if (id === 'save-quit') { save(); app.screen = 'title'; app.run = null; sfx.click(); return; }
    if (id.startsWith('node-')) {
      const screen = enterNode(run, hit.data);
      app.screen = screen;
      app.restDone = null;
      app.selected = null;
      if (screen === 'combat') { sfx.draw(); say(run.combat.log[0]); }
      else save();
    }
    return;
  }

  if (app.screen === 'combat') {
    if (app.transitioning) return;
    if (id.startsWith('card-')) {
      const i = hit.data;
      const inst = run.combat.hand[i];
      if (!inst) return;
      if (inst.id === 'soot-page') { sfx.error(); say('The Soot Page cannot be played. Let it age and burn.'); return; }
      if (cardCost(inst) > run.combat.energy) { sfx.error(); say('Not enough energy.'); return; }
      if (needsTarget(inst)) {
        if (app.selected === i) {
          tryPlay(i, app.targetIdx);
        } else {
          app.selected = i;
          const living = livingEnemies(run);
          app.targetIdx = living.length ? run.combat.enemies.indexOf(living[0]) : 0;
          sfx.click();
        }
      } else {
        tryPlay(i, 0);
      }
      return;
    }
    if (id.startsWith('enemy-')) {
      app.targetIdx = hit.data;
      if (app.selected !== null) tryPlay(app.selected, hit.data);
      return;
    }
    if (id === 'end-turn') {
      app.selected = null;
      const { fx } = endTurn(run);
      sfx.turn();
      presentFx(fx);
      afterCombatCheck();
    }
    return;
  }

  if (app.screen === 'reward') {
    if (id.startsWith('reward-') && id !== 'reward-skip') {
      takeRewardCard(run, hit.data);
      sfx.draw();
      goMap();
    } else if (id === 'reward-skip') {
      takeRewardCard(run, null);
      goMap();
    }
    return;
  }

  if (app.screen === 'shop') {
    const shop = run.shop;
    if (id.startsWith('shop-card-')) {
      const item = shop.cards[hit.data];
      if (item && !item.sold && run.gold >= item.price) {
        run.gold -= item.price;
        item.sold = true;
        run.deck.push(makeCard(item.id));
        sfx.gold();
        say(`${cardName({ id: item.id, up: false })} joins your deck.`);
        save();
      }
    } else if (id === 'shop-relic' && shop.relic && run.gold >= shop.relic.price) {
      run.gold -= shop.relic.price;
      shop.relic.sold = true;
      const def = gainRelic(run, shop.relic.id);
      sfx.relic();
      if (def) say(`Relic: ${def[1]}.`);
      save();
    } else if (id === 'shop-remove') {
      app.deckOpen = true;
      app.deckPick = 'remove';
    } else if (id === 'shop-heal' && run.gold >= shop.healPrice) {
      run.gold -= shop.healPrice;
      shop.healed = true;
      run.hp = Math.min(run.maxHp, run.hp + 18);
      sfx.heal();
      save();
    } else if (id === 'leave') goMap();
    return;
  }

  if (app.screen === 'rest') {
    if (id === 'rest-heal') {
      const amount = restHealAmount(run);
      run.hp = Math.min(run.maxHp, run.hp + amount);
      app.restDone = `You rest. Healed ${amount} — ♥ ${run.hp}/${run.maxHp}.`;
      sfx.heal();
      save();
    } else if (id === 'rest-upgrade') {
      app.deckOpen = true;
      app.deckPick = 'upgrade';
    } else if (id === 'leave') goMap();
    return;
  }

  if (app.screen === 'event' || app.screen === 'treasure') {
    if (id.startsWith('event-')) {
      const choice = run.event.def.choices[hit.data];
      const result = applyEventChoice(run, choice);
      if (result.eliteFight) {
        startCombat(run, 'elite', Math.max(0, run.floor - 1));
        app.screen = 'combat';
        say('Something in the ink water objects…');
        sfx.draw();
      } else {
        run.event.done = result.notes.length ? result.notes : ['Nothing happens. The Stacks shrug.'];
        sfx.reward();
        if (run.over) { setTimeout(() => { app.screen = 'over'; recordHistory(); }, 900); }
        save();
      }
    } else if (id === 'leave') goMap();
    return;
  }

  if (app.screen === 'over') {
    if (id === 'to-title') { app.screen = 'title'; app.run = null; }
    else if (id === 'new-run-same') startRun(run.seed, run.asc);
  }
}

function onKey(event) {
  const key = event.key;
  if (app.seedEditing && app.screen === 'title') {
    if (key === 'Enter' || key === 'Escape') { app.seedEditing = false; return; }
    if (key === 'Backspace') { app.seedText = app.seedText.slice(0, -1); event.preventDefault(); return; }
    if (/^[a-zA-Z0-9-]$/.test(key) && app.seedText.length < 18) {
      app.seedText = (app.seedText + key).toUpperCase();
      return;
    }
    return;
  }
  if (key === 'm' || key === 'M') { app.muted = !app.muted; setMuted(app.muted); return; }
  if (key === 'Escape') {
    if (app.helpOpen) app.helpOpen = false;
    else if (app.deckOpen) { app.deckOpen = false; app.deckPick = null; }
    else if (app.selected !== null) app.selected = null;
    return;
  }
  if ((key === 'd' || key === 'D') && app.run && app.screen !== 'title') {
    app.deckOpen = !app.deckOpen;
    if (!app.deckOpen) app.deckPick = null;
    return;
  }
  if (app.screen === 'title' && key === 'Enter') { startRun(app.seedText, app.ascension); return; }
  if (app.screen !== 'combat' || !app.run || !app.run.combat || app.transitioning) return;
  const run = app.run;
  if (/^[1-9]$/.test(key)) {
    const i = Number(key) - 1;
    if (run.combat.hand[i]) onHit({ id: `card-${i}`, data: i });
  } else if (key === ' ' || key === 'e' || key === 'E') {
    event.preventDefault();
    onHit({ id: 'end-turn' });
  } else if (key === 'Enter' && app.selected !== null) {
    tryPlay(app.selected, app.targetIdx);
  } else if (key === 'Tab' || key === 'ArrowRight' || key === 'ArrowLeft') {
    event.preventDefault();
    const living = livingEnemies(run);
    if (!living.length) return;
    const idxs = living.map((e) => run.combat.enemies.indexOf(e));
    const pos = idxs.indexOf(app.targetIdx);
    const step = key === 'ArrowLeft' ? -1 : 1;
    app.targetIdx = idxs[(pos + step + idxs.length) % idxs.length];
    sfx.click();
  }
}

attachInput(canvas, app, {
  onHit,
  onMiss: () => { app.selected = null; app.seedEditing = false; },
  onKey,
});

// Screenshot scenes (?shot=cover|map|reward|boss) pose real run states.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) poseShot(app, shot);

let last = performance.now();
function frame(now) {
  app.t = now / 1000;
  if (app.message && app.t > app.messageUntil) app.message = null;
  if (app.shake) {
    app.shake.left -= 0.06;
    if (app.shake.left <= 0) app.shake = null;
  }
  app.floaters = app.floaters.filter((f) => app.t - f.t0 < 1.3);
  const scaleX = canvas.width / W;
  const scaleY = canvas.height / H;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  draw(ctx, app);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
