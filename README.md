# CINDERFOLIO — unplayed cards age, flare, and burn out

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/cashbags/makefun-best-roguelike-deckbuilder-game-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/cashbags/makefun-best-roguelike-deckbuilder-game-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

**60 cards, 24 foes, 12 relics, 15 floors, 3 acts, 8 events — and every unplayed card ages in your hand, growing stronger until it flares and burns out of the fight.**

You are the last binder of the Ashen Stacks, a library that burned a century ago and never stopped. Your deck is a folio of still-alight pages. Play a page fresh, or hold it: an unplayed card stays in your hand, gains +3 damage and +3 block per age, and at age 3 it **flares** — burning into the exhaust pile and scorching every enemy. Holding a page is a wager: stronger every turn, gone on the third. Climb the branching map of rooms — battles, elites, shops, rest sites, events, treasure — through the Smouldering Stacks, the Ink Flood and the White Furnace, and face the boss that ends each act. The last one ends the run.

## Play it

Open `game/index.html` in desktop Chrome — no build step, no network request, works offline.

- **Mouse:** click a glowing room to enter it; click a card to play it, then click a foe to aim; click every button
- **Keyboard:** `1`–`9` select a card, `Enter` plays it, `Tab`/`←`/`→` switch target, `Space` ends the turn, `D` deck, `M` mute, `Esc` cancel/close

## What is in the game

- **The signature mechanic — ageing:** unplayed cards are retained and age (+3/+3 per age, ember pips on the card face, rules text that updates with the numbers). Age 3 flares: the page burns out of the fight and deals 6 to all foes. Even the Soot Page curse ages — hold it three turns and it burns itself away.
- **A complete run loop:** a seeded branching map of 15 floors in 3 acts (battle / elite / shop / rest / event / treasure / boss rooms, rest floor before every boss), HP and deck carried between rooms, win and lose screens with a full score breakdown.
- **Combat with telegraphed intents:** every foe wears an intent bubble — Attack 9, Heavy 16, Flurry 5×3, Block, Stoke, Dim, Crack, Soot, Mend — so every turn is a decision, not a surprise. Energy counter, draw/discard/exhaust piles with counts, block, and the Cracked / Dim / Soot / Might / Guard / Thorns statuses.
- **60 cards** (24 common, 24 uncommon, 12 rare) with generated rules text that can never lie about the numbers, rarity frames, cost orbs and procedural art; card rewards are pick-1-of-3, elites and bosses drop **12 relics**, shops sell cards, a relic, page removal and broth, rest sites heal or upgrade a page.
- **24 foes** across three acts — Soot Imps and Page Moths, Ink Jellies and Silt Knights, Furnace Saints and the Ember Wyrm — ending in three bosses: the First Binder, the Drowned Editor, the White Furnace.
- **Seeded runs:** the same seed deals the same map, foes and rewards; type any seed, take the daily seed, or climb 4 ascensions. Runs save mid-climb in `localStorage`; history keeps your best scores.
- **Synthesised sound:** WebAudio page-snaps, flare whooshes, gold chimes. No audio files.
- **Structure:** `config.js` names the world (every card, foe, relic and event as data), `world.js` is the pure deterministic rules, `render.js` draws and registers hit-boxes, `input.js` listens, `audio.js` burns, `shots.js` poses the four `?shot=` screenshots from real run states, `main.js` runs the screens.

## Entry

Built for the [make.fun best roguelike deckbuilder game competition](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) — an original game with its own names, art and sounds, never a copy of a commercial game. MIT licensed (see `LICENSE`).

New to make.fun? Join with my referral: https://make.fun/r/qrg7fvky
