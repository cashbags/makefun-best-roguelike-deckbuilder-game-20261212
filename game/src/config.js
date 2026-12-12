// CINDERFOLIO — the world in one table.
//
// You are the last binder of the Ashen Stacks, a library that burned a
// century ago and never stopped. Every card you carry is a page that is
// still alight: play it fresh, or hold it and let it AGE. An unplayed card
// stays in your hand, gains +3 damage and +3 block per age, and at age 3 it
// FLARES — burning out of your deck for the rest of the fight and scorching
// every enemy. Holding a page is a wager: stronger every turn, gone on the
// third. That wager is the whole game.
//
// This file is pure data: 60 cards, 24 foes (21 of the Stacks + 3 bosses),
// 12 relics, 8 events. Rules live in world.js, drawing in render.js.

export const GAME = {
  title: 'CINDERFOLIO',
  tagline: 'unplayed cards age, flare, and burn out',
  width: 1280,
  height: 800,
  floors: 15,
  acts: [
    { name: 'Act I · The Smouldering Stacks', sky: ['#2a1408', '#4a2110', '#7a3a16'], glow: '#ffb35c' },
    { name: 'Act II · The Ink Flood', sky: ['#07131f', '#0d2a3d', '#14506b'], glow: '#6fd3ff' },
    { name: 'Act III · The White Furnace', sky: ['#1c0a14', '#3d1024', '#6b1d3a'], glow: '#ff7a9c' },
  ],
  ascensions: [
    { name: 'Binder', note: 'the run as written' },
    { name: 'Singe', note: 'foes hit +1' },
    { name: 'Scorch', note: 'foes hit +1, +15% health' },
    { name: 'White Heat', note: 'foes hit +2, +15% health, rest heals less' },
  ],
};

// Card row: [id, name, cost, type, rarity, art, effects]
// type: A attack · S skill · P power. rarity: c common · u uncommon · r rare.
// effects keys: dmg hits block draw energy cracked dim soot heal might guard
// thorns gold hpLoss aoe exhaust auraSoot auraHeal. Rules text is generated
// from the effects in world.js, so the card face can never lie about the card.
export const CARDS = [
  // ---- the starter deck's three pages (also in the reward pool) ----
  ['ember-cut', 'Ember Cut', 1, 'A', 'c', 'blade', { dmg: 6 }],
  ['ash-guard', 'Ash Guard', 1, 'S', 'c', 'shield', { block: 5 }],
  ['kindle', 'Kindle', 1, 'A', 'c', 'flame', { dmg: 3, draw: 1 }],
  // ---- common ----
  ['soot-dart', 'Soot Dart', 0, 'A', 'c', 'dart', { dmg: 3, soot: 2 }],
  ['twin-sparks', 'Twin Sparks', 1, 'A', 'c', 'sparks', { dmg: 4, hits: 2 }],
  ['heavy-tome', 'Heavy Tome', 2, 'A', 'c', 'tome', { dmg: 14 }],
  ['paper-shield', 'Paper Shield', 1, 'S', 'c', 'shield', { block: 7 }],
  ['margin-note', 'Margin Note', 0, 'S', 'c', 'quill', { block: 3, draw: 1 }],
  ['ink-lash', 'Ink Lash', 1, 'A', 'c', 'lash', { dmg: 5, cracked: 2 }],
  ['dimming-verse', 'Dimming Verse', 1, 'S', 'c', 'moon', { dim: 2, block: 4 }],
  ['foxfire', 'Foxfire', 1, 'A', 'c', 'flame', { dmg: 7, soot: 3 }],
  ['bound-iron', 'Bound in Iron', 2, 'S', 'c', 'shield', { block: 14 }],
  ['quick-index', 'Quick Index', 1, 'S', 'c', 'cards', { draw: 2 }],
  ['second-wind', 'Second Wind', 1, 'S', 'c', 'wind', { heal: 4, exhaust: 1 }],
  ['thorn-binding', 'Thorn Binding', 1, 'S', 'c', 'thorn', { thorns: 3, block: 4 }],
  ['wax-seal', 'Wax Seal', 1, 'S', 'c', 'seal', { block: 9, dim: 1 }],
  ['gilded-edge', 'Gilded Edge', 1, 'A', 'c', 'blade', { dmg: 8, gold: 6 }],
  ['hungry-flame', 'Hungry Flame', 1, 'A', 'c', 'flame', { dmg: 11, exhaust: 1 }],
  ['ash-rain', 'Ash Rain', 1, 'A', 'c', 'rain', { dmg: 4, soot: 2, aoe: 1 }],
  ['spine-crack', 'Spine Crack', 2, 'A', 'c', 'tome', { dmg: 10, cracked: 3 }],
  ['moth-swarm', 'Moth Swarm', 2, 'A', 'c', 'moth', { dmg: 3, hits: 4 }],
  ['veil-of-ash', 'Veil of Ash', 2, 'S', 'c', 'veil', { block: 12, draw: 1 }],
  ['shard-quill', 'Shard Quill', 2, 'A', 'c', 'quill', { dmg: 16, exhaust: 1 }],
  ['warm-hands', 'Warm Hands', 0, 'S', 'c', 'hands', { block: 4 }],
  // ---- uncommon ----
  ['cinder-step', 'Cinder Step', 1, 'S', 'u', 'wind', { block: 6, energy: 1 }],
  ['might-ink', 'Might Ink', 1, 'P', 'u', 'ink', { might: 2 }],
  ['guard-ink', 'Guard Ink', 1, 'P', 'u', 'ink', { guard: 2 }],
  ['flare-up', 'Flare Up', 2, 'A', 'u', 'flame', { dmg: 9, aoe: 1 }],
  ['bright-margin', 'Bright Margin', 0, 'S', 'u', 'quill', { energy: 1, exhaust: 1 }],
  ['deep-breath', 'Deep Breath', 0, 'S', 'u', 'wind', { draw: 2, exhaust: 1 }],
  ['blood-ink', 'Blood Ink', 0, 'S', 'u', 'ink', { draw: 2, hpLoss: 2 }],
  ['slow-burn', 'Slow Burn', 1, 'P', 'u', 'flame', { auraSoot: 2 }],
  ['ember-heart', 'Ember Heart', 2, 'P', 'u', 'heart', { auraHeal: 2 }],
  ['recite-aloud', 'Recite Aloud', 2, 'S', 'u', 'cards', { block: 5, draw: 2 }],
  ['iron-bookmark', 'Iron Bookmark', 1, 'S', 'u', 'seal', { block: 8, thorns: 2 }],
  ['searing-index', 'Searing Index', 1, 'A', 'u', 'cards', { dmg: 6, draw: 1 }],
  ['glossolalia', 'Glossolalia', 2, 'A', 'u', 'moon', { dmg: 5, hits: 3, dim: 1 }],
  ['pale-lantern', 'Pale Lantern', 1, 'S', 'u', 'lantern', { block: 6, cracked: 2, aoe: 1 }],
  ['torn-page', 'Torn Page', 0, 'A', 'u', 'cards', { dmg: 5, exhaust: 1 }],
  ['steady-hand', 'Steady Hand', 1, 'S', 'u', 'hands', { block: 5, energy: 1, exhaust: 1 }],
  ['widows-ink', "Widow's Ink", 2, 'A', 'u', 'ink', { dmg: 12, soot: 5 }],
  ['cold-hearth', 'Cold Hearth', 2, 'S', 'u', 'heart', { block: 10, heal: 3 }],
  ['spark-choir', 'Spark Choir', 3, 'A', 'u', 'sparks', { dmg: 7, hits: 3 }],
  ['marginalia', 'Marginalia', 1, 'S', 'u', 'quill', { draw: 1, energy: 1, exhaust: 1 }],
  ['ashen-ward', 'Ashen Ward', 2, 'P', 'u', 'shield', { guard: 1, thorns: 2 }],
  ['pyre-dance', 'Pyre Dance', 2, 'A', 'u', 'flame', { dmg: 8, block: 8 }],
  ['footnote', 'Footnote', 0, 'S', 'u', 'quill', { cracked: 2, exhaust: 1 }],
  ['bellows', 'Bellows', 1, 'S', 'u', 'wind', { energy: 2, exhaust: 1 }],
  // ---- rare ----
  ['white-furnace', 'White Furnace', 3, 'A', 'r', 'flame', { dmg: 16, aoe: 1, soot: 3 }],
  ['last-edition', 'The Last Edition', 2, 'P', 'r', 'tome', { might: 3, guard: 1 }],
  ['phoenix-margin', 'Phoenix Margin', 2, 'S', 'r', 'moth', { heal: 8, draw: 1, exhaust: 1 }],
  ['grand-index', 'Grand Index', 2, 'S', 'r', 'cards', { draw: 4 }],
  ['executioners-colophon', "Executioner's Colophon", 3, 'A', 'r', 'blade', { dmg: 26 }],
  ['unburnt-page', 'The Unburnt Page', 2, 'S', 'r', 'veil', { block: 20 }],
  ['choir-of-moths', 'Choir of Moths', 3, 'A', 'r', 'moth', { dmg: 4, hits: 6 }],
  ['heart-of-coals', 'Heart of Coals', 2, 'P', 'r', 'heart', { auraHeal: 3, thorns: 2 }],
  ['ink-of-ages', 'Ink of Ages', 1, 'P', 'r', 'ink', { might: 1, guard: 1, auraSoot: 1 }],
  ['final-proof', 'Final Proof', 2, 'A', 'r', 'seal', { dmg: 13, cracked: 2, draw: 1 }],
  ['open-flame', 'Open Flame', 1, 'A', 'r', 'flame', { dmg: 9, energy: 1 }],
  ['binders-oath', "Binder's Oath", 2, 'S', 'r', 'hands', { block: 12, might: 1, heal: 2 }],
];

export const STARTER_DECK = [
  'ember-cut', 'ember-cut', 'ember-cut', 'ember-cut', 'ember-cut',
  'ash-guard', 'ash-guard', 'ash-guard', 'ash-guard', 'kindle',
];

// Foe row: [name, act, hp, dmg, shape, hue, moves]
// moves cycle: a strike · A heavy · m flurry (3 small) · b block ·
// u stoke (gain Might) · d dim you · v crack you · s soot you · h mend.
export const FOES = [
  ['Soot Imp', 1, 22, 6, 'imp', 24, 'aabd'],
  ['Page Moth', 1, 18, 5, 'moth', 42, 'maab'],
  ['Cinder Hound', 1, 28, 7, 'hound', 12, 'aaA'],
  ['Dust Wraith', 1, 24, 6, 'wraith', 268, 'avab'],
  ['Bookmark Serpent', 1, 26, 6, 'serpent', 96, 'asab'],
  ['Ash Golem', 1, 38, 8, 'golem', 30, 'bAa'],
  ['Lantern Thief', 1, 24, 7, 'imp', 52, 'maad'],
  ['Ink Jelly', 2, 34, 8, 'jelly', 205, 'aavb'],
  ['Flood Scribe', 2, 36, 8, 'scribe', 190, 'adab'],
  ['Drowned Choir', 2, 42, 9, 'choir', 220, 'mabu'],
  ['Paper Leviathan', 2, 54, 10, 'serpent', 175, 'Aab'],
  ['Silt Knight', 2, 48, 9, 'knight', 150, 'baA'],
  ['Mirror Moth', 2, 30, 8, 'moth', 285, 'mav'],
  ['Tide Revenant', 2, 44, 10, 'wraith', 200, 'aAs'],
  ['Furnace Saint', 3, 56, 11, 'saint', 350, 'aubA'],
  ['White Moth Matriarch', 3, 48, 10, 'moth', 320, 'mau'],
  ['Coal Colossus', 3, 74, 12, 'golem', 8, 'bAA'],
  ['The Proofreader', 3, 52, 11, 'scribe', 265, 'avda'],
  ['Ember Wyrm', 3, 66, 12, 'serpent', 18, 'Aams'],
  ['Glass Choir', 3, 50, 11, 'choir', 300, 'mabv'],
  ['Hearth Revenant', 3, 60, 12, 'wraith', 0, 'aAh'],
  // bosses — one ends each act; the third ends the run
  ['THE FIRST BINDER', 1, 82, 10, 'saint', 36, 'aubAm'],
  ['THE DROWNED EDITOR', 2, 112, 12, 'scribe', 210, 'avdAmu'],
  ['THE WHITE FURNACE', 3, 150, 14, 'golem', 340, 'AubmAv'],
];

export const RELICS = [
  ['brass-lamp', 'Brass Lamp', 'lantern', 'Draw 1 extra card on turn 1.'],
  ['ember-bell', 'Ember Bell', 'seal', 'Gain 1 energy on turn 1.'],
  ['iron-cover', 'Iron Cover', 'shield', 'Start each fight with 8 Block.'],
  ['soot-pocket', 'Soot Pocket', 'cards', 'Gain 12 extra gold after each fight.'],
  ['moth-charm', 'Moth Charm', 'moth', 'Heal 3 after each fight.'],
  ['whetstone-ink', 'Whetstone Ink', 'ink', 'Start each fight with 1 Might.'],
  ['thorn-spine', 'Thorn Spine', 'thorn', 'Start each fight with 2 Thorns.'],
  ['gilded-ribbon', 'Gilded Ribbon', 'seal', 'Shop prices are 25% lower.'],
  ['warm-blanket', 'Warm Blanket', 'veil', 'Rest sites heal 12 more.'],
  ['cracked-lens', 'Cracked Lens', 'moon', 'Foes start each fight Cracked 1.'],
  ['phoenix-feather', 'Phoenix Feather', 'flame', 'Flare burn-outs deal +4 damage.'],
  ['binders-heart', "Binder's Heart", 'heart', '+12 max health, heal 12 now.'],
];

export const EVENTS = [
  {
    id: 'smouldering-altar', name: 'The Smouldering Altar',
    text: 'A page burns on a stone altar, and does not finish. The flame leans toward you, patient as a creditor.',
    choices: [
      { label: 'Press your palm to the page', note: 'Lose 6 health · gain a relic', fx: { hpLoss: 6, relic: 1 } },
      { label: 'Warm your hands and leave', note: 'Heal 8', fx: { heal: 8 } },
    ],
  },
  {
    id: 'moth-oracle', name: 'The Moth Oracle',
    text: 'A moth the size of a psalter lands on your deck and taps two pages with its antennae. It is offering a trade.',
    choices: [
      { label: 'Accept the trade', note: 'Remove a random card · gain a rare card', fx: { removeRandom: 1, rareCard: 1 } },
      { label: 'Shoo it gently away', note: 'Gain 30 gold', fx: { gold: 30 } },
    ],
  },
  {
    id: 'ink-well', name: 'The Ink Well',
    text: 'Black water, perfectly still, perfectly reflective. Your reflection is holding a card you do not own. Yet.',
    choices: [
      { label: 'Reach in', note: 'Gain a random uncommon card', fx: { uncommonCard: 1 } },
      { label: 'Drink', note: 'Heal 10 · gain 1 Soot page (a curse in all but name)', fx: { heal: 10, curse: 1 } },
    ],
  },
  {
    id: 'collapsed-shelf', name: 'The Collapsed Shelf',
    text: 'A shelf has fallen across the aisle. Something gilt glints under three hundredweight of atlases.',
    choices: [
      { label: 'Dig it out', note: 'Lose 5 health · gain 70 gold', fx: { hpLoss: 5, gold: 70 } },
      { label: 'Climb over, carefully', note: 'Nothing happens', fx: {} },
    ],
  },
  {
    id: 'binders-ghost', name: "The Binder's Ghost",
    text: 'She is still stitching. She looks at your deck the way a surgeon looks at a wound. "One page," she says. "I will make it sing."',
    choices: [
      { label: 'Let her stitch', note: 'Upgrade a random card', fx: { upgradeRandom: 1 } },
      { label: 'Ask for her tools instead', note: 'Gain 45 gold', fx: { gold: 45 } },
    ],
  },
  {
    id: 'flooded-vault', name: 'The Flooded Vault',
    text: 'Ink up to your knees, and a strongbox chained to the floor, and something moving in the dark water.',
    choices: [
      { label: 'Wade in and force it', note: 'Fight an elite · its relic is yours', fx: { eliteFight: 1 } },
      { label: 'Leave the water to its tenant', note: 'Heal 5', fx: { heal: 5 } },
    ],
  },
  {
    id: 'choir-practice', name: 'Choir Practice',
    text: 'Empty robes stand in rows, singing a scale that goes up and up and does not come down. The last note is missing. It might be yours.',
    choices: [
      { label: 'Sing the last note', note: 'Gain a rare card · lose 4 health', fx: { rareCard: 1, hpLoss: 4 } },
      { label: 'Hum along from the door', note: 'Heal 6', fx: { heal: 6 } },
    ],
  },
  {
    id: 'cold-reading-room', name: 'The Cold Reading Room',
    text: 'One chair, one lamp, one book open to a page about you. The margin notes are in your handwriting. You do not remember writing them.',
    choices: [
      { label: 'Read to the end', note: 'Upgrade 2 random cards', fx: { upgradeRandom: 2 } },
      { label: 'Close the book', note: 'Gain 25 gold · heal 4', fx: { gold: 25, heal: 4 } },
    ],
  },
];

// The Soot Page: the one curse, dealt by events. Unplayable, ages like any
// page — hold it three turns and it burns out of the fight, or pay to remove it.
export const CURSE = ['soot-page', 'Soot Page', 9, 'S', 'c', 'rain', { curse: 1 }];
