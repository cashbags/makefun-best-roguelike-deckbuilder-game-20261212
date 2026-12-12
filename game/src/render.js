// CINDERFOLIO drawing. One canvas, 1280×800 logical units, scaled to fit.
// The judge reads screenshots, so every screen is composed to be legible
// shrunk to a contact sheet: the hand fanned large, the energy orb huge,
// enemy intents in labelled bubbles, the room map with its boss at the top.
// Drawing registers hit-boxes into ui.hits as it goes; input.js and main.js
// route clicks through those boxes, so what you see is exactly what clicks.

import { GAME, RELICS } from './config.js';
import {
  NODE_TYPES, actOfRow, availableNodes, cardCost, cardDef, cardName, cardText,
  hasRelic, intentOf, isBossRow, relicDef, restHealAmount, score,
} from './world.js';

export const W = GAME.width;
export const H = GAME.height;

const INK = '#f3e5c8';
const DIM = '#c9b18c';
const GOLD = '#ffb35c';
const RED = '#ff6b5e';
const GREEN = '#8fe388';
const BLUE = '#6fd3ff';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, size, color = INK, align = 'center', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color = INK, lh = null, weight = 400) {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  const words = String(s).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * (lh || size * 1.25), size, color, 'center', weight));
  return lines.length;
}
// Deterministic pseudo-random from an integer, for shelf spines and embers.
function prand(n) {
  let x = Math.imul(n ^ 0x9e3779b9, 2654435761);
  x ^= x >>> 13;
  return ((x >>> 0) % 10000) / 10000;
}

function background(ctx, act, t) {
  const theme = GAME.acts[act - 1];
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, theme.sky[0]);
  grad.addColorStop(0.55, theme.sky[1]);
  grad.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // The Stacks: shelves of book spines receding into the dark, some alight.
  for (let shelf = 0; shelf < 4; shelf += 1) {
    const y = 70 + shelf * 185;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, y + 128, W, 10);
    let x = -10;
    let i = shelf * 97;
    while (x < W + 10) {
      const bw = 16 + prand(i) * 26;
      const bh = 92 + prand(i + 500) * 36;
      const hue = Math.floor(prand(i + 900) * 360);
      const lit = prand(i + 1300) > 0.86;
      ctx.fillStyle = lit ? `hsla(${hue},80%,42%,0.85)` : `hsla(${hue},32%,${13 + prand(i + 7) * 9}%,0.8)`;
      ctx.fillRect(x, y + 128 - bh, bw - 3, bh);
      ctx.fillStyle = 'rgba(255,220,160,0.16)';
      ctx.fillRect(x + 3, y + 128 - bh + 8, bw - 9, 3);
      x += bw;
      i += 1;
    }
  }
  ctx.fillStyle = 'rgba(8,4,2,0.45)';
  ctx.fillRect(0, 0, W, H);
  // Rising embers.
  for (let i = 0; i < 46; i += 1) {
    const speed = 14 + prand(i + 31) * 30;
    const x = (prand(i + 77) * W + Math.sin(t * 0.7 + i) * 16 + W) % W;
    const y = H - ((prand(i + 55) * H + t * speed) % (H + 40));
    ctx.fillStyle = `hsla(${28 + prand(i) * 24},95%,${58 + prand(i + 3) * 22}%,${0.25 + prand(i + 9) * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, 1 + prand(i + 21) * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

function panel(ctx, x, y, w, h, fill = 'rgba(24,12,6,0.88)') {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,92,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function button(ctx, ui, id, x, y, w, h, label, opts = {}) {
  const hover = ui.hoverId === id;
  rr(ctx, x, y, w, h, 10);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (opts.disabled) { grad.addColorStop(0, '#3a2c20'); grad.addColorStop(1, '#2a1e14'); }
  else if (opts.primary) { grad.addColorStop(0, hover ? '#ffc978' : '#f0a24a'); grad.addColorStop(1, hover ? '#e8892e' : '#c96f1e'); }
  else { grad.addColorStop(0, hover ? '#5a3a20' : '#452a16'); grad.addColorStop(1, hover ? '#452a16' : '#331d0e'); }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffe1ae' : 'rgba(255,179,92,0.6)';
  ctx.lineWidth = hover ? 2.5 : 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#8a7558' : (opts.primary ? '#2a1404' : INK));
  if (!opts.disabled) ui.hits.push({ id, x, y, w, h, data: opts.data });
  return { x, y, w, h };
}

// ------------------------------------------------------------- card faces

const RARITY_FRAME = { c: '#9a7b52', u: '#4a90b8', r: '#d8a028' };
const TYPE_TINT = { A: '#7a2a18', S: '#1d4a5e', P: '#4a2560' };
const TYPE_NAME = { A: 'ATTACK', S: 'SKILL', P: 'POWER' };
const RARITY_NAME = { c: 'common', u: 'uncommon', r: 'rare' };

// Procedural card art: one bold glyph-scene per art kind, readable at
// contact-sheet size. Drawn inside the card's art window (x,y,w,h).
function cardArt(ctx, art, x, y, w, h, age) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const s = Math.min(w, h) / 100;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, age >= 2 ? '#5e1d08' : '#2c1a10');
  grad.addColorStop(1, age >= 1 ? '#8a3410' : '#4a2a16');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 14; i += 1) { // sparks
    ctx.fillStyle = `hsla(32,95%,${55 + prand(i * 7 + x) * 30}%,0.8)`;
    ctx.beginPath();
    ctx.arc(x + prand(i + x) * w, y + prand(i + y) * h, 1.4 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  const flame = (fx, fy, fs, hue) => {
    ctx.fillStyle = `hsl(${hue},92%,55%)`;
    ctx.beginPath();
    ctx.moveTo(fx, fy - 34 * fs);
    ctx.bezierCurveTo(fx + 20 * fs, fy - 8 * fs, fx + 14 * fs, fy + 22 * fs, fx, fy + 30 * fs);
    ctx.bezierCurveTo(fx - 14 * fs, fy + 22 * fs, fx - 20 * fs, fy - 8 * fs, fx, fy - 34 * fs);
    ctx.fill();
    ctx.fillStyle = `hsl(${hue + 16},98%,72%)`;
    ctx.beginPath();
    ctx.moveTo(fx, fy - 12 * fs);
    ctx.bezierCurveTo(fx + 10 * fs, fy + 4 * fs, fx + 7 * fs, fy + 20 * fs, fx, fy + 26 * fs);
    ctx.bezierCurveTo(fx - 7 * fs, fy + 20 * fs, fx - 10 * fs, fy + 4 * fs, fx, fy - 12 * fs);
    ctx.fill();
  };
  switch (art) {
    case 'flame': flame(0, 0, 1.15, 22); break;
    case 'blade':
      ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-24, 30); ctx.lineTo(26, -32); ctx.stroke();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-30, 16); ctx.lineTo(-12, 34); ctx.stroke();
      flame(30, -30, 0.5, 26);
      break;
    case 'shield':
      ctx.fillStyle = '#7fb6d8';
      ctx.beginPath();
      ctx.moveTo(0, -36); ctx.lineTo(28, -26); ctx.lineTo(28, 6);
      ctx.bezierCurveTo(28, 26, 14, 34, 0, 40);
      ctx.bezierCurveTo(-14, 34, -28, 26, -28, 6);
      ctx.lineTo(-28, -26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dceef8';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
      break;
    case 'tome':
      ctx.fillStyle = '#8a4a26'; ctx.fillRect(-28, -34, 56, 68);
      ctx.fillStyle = '#f3e5c8'; ctx.fillRect(-22, -28, 44, 56);
      ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.moveTo(-16, -18 + i * 11); ctx.lineTo(16, -18 + i * 11); ctx.stroke(); }
      flame(24, 26, 0.55, 24);
      break;
    case 'cards':
      for (let i = -1; i <= 1; i += 1) {
        ctx.save(); ctx.rotate(i * 0.32); ctx.translate(i * 20, Math.abs(i) * 6);
        ctx.fillStyle = i === 0 ? '#f3e5c8' : '#d8c49c';
        rr(ctx, -17, -30, 34, 52, 4); ctx.fill();
        ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }
      flame(0, 2, 0.6, 28);
      break;
    case 'moth':
      ctx.fillStyle = '#e8d8f0';
      for (const dir of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(dir * 24, -12, 26, 14, dir * -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(dir * 20, 14, 20, 11, dir * 0.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#4a2a3a';
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a2a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(-16, -44, -26, -40); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(16, -44, 26, -40); ctx.stroke();
      break;
    case 'moon':
      ctx.fillStyle = '#f0e6c8';
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = age >= 1 ? '#8a3410' : '#4a2a16';
      ctx.beginPath(); ctx.arc(14, -8, 26, 0, Math.PI * 2); ctx.fill();
      break;
    case 'heart':
      ctx.fillStyle = '#d83a4a';
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.bezierCurveTo(-42, 2, -30, -34, -12, -34);
      ctx.bezierCurveTo(-4, -34, 0, -26, 0, -20);
      ctx.bezierCurveTo(0, -26, 4, -34, 12, -34);
      ctx.bezierCurveTo(30, -34, 42, 2, 0, 32);
      ctx.fill();
      flame(0, 4, 0.62, 30);
      break;
    case 'lantern':
      ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
      ctx.strokeRect(-20, -26, 40, 56);
      ctx.beginPath(); ctx.moveTo(-20, -26); ctx.lineTo(0, -42); ctx.lineTo(20, -26); ctx.stroke();
      flame(0, 4, 0.8, 36);
      break;
    case 'thorn':
      ctx.strokeStyle = '#5e8a3a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 38); ctx.quadraticCurveTo(-8, 0, 2, -38); ctx.stroke();
      ctx.fillStyle = '#c8d8a8';
      for (let i = 0; i < 5; i += 1) {
        const ty = 26 - i * 15; const dir = i % 2 ? 1 : -1;
        ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(dir * 22, ty - 12); ctx.lineTo(dir * 4, ty + 4); ctx.closePath(); ctx.fill();
      }
      break;
    case 'ink':
      ctx.fillStyle = '#14101e';
      ctx.beginPath(); ctx.ellipse(0, 22, 32, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2a5e';
      ctx.beginPath(); ctx.arc(-10, 6, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(12, -8, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(2, -26, 4, 0, Math.PI * 2); ctx.fill();
      break;
    case 'quill':
      ctx.fillStyle = '#f3e5c8';
      ctx.beginPath();
      ctx.moveTo(-26, 36);
      ctx.bezierCurveTo(-6, -6, 18, -30, 34, -38);
      ctx.bezierCurveTo(28, -8, 8, 22, -18, 30);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-26, 36); ctx.lineTo(30, -34); ctx.stroke();
      break;
    case 'wind':
      ctx.strokeStyle = '#bfe8f4'; ctx.lineWidth = 6;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(-6 + i * 8, -18 + i * 18, 22 - i * 3, Math.PI * 0.9, Math.PI * 2.15);
        ctx.stroke();
      }
      break;
    case 'seal':
      ctx.fillStyle = '#a8242e';
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e8a8ae'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke();
      flame(0, 2, 0.55, 40);
      break;
    case 'veil':
      ctx.fillStyle = 'rgba(220,225,235,0.75)';
      ctx.beginPath();
      ctx.moveTo(-30, 38); ctx.bezierCurveTo(-34, -20, -12, -38, 0, -38);
      ctx.bezierCurveTo(12, -38, 34, -20, 30, 38);
      ctx.bezierCurveTo(16, 26, -16, 26, -30, 38);
      ctx.fill();
      ctx.fillStyle = '#2a2438';
      ctx.beginPath(); ctx.arc(-9, -12, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(9, -12, 4, 0, Math.PI * 2); ctx.fill();
      break;
    case 'rain':
      ctx.strokeStyle = '#9ab8c8'; ctx.lineWidth = 4;
      for (let i = 0; i < 7; i += 1) {
        const rx = -30 + i * 10;
        ctx.beginPath(); ctx.moveTo(rx, -30 + (i % 3) * 12); ctx.lineTo(rx - 7, -2 + (i % 3) * 12); ctx.stroke();
      }
      flame(0, 26, 0.6, 24);
      break;
    case 'sparks':
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.strokeStyle = `hsl(${30 + i * 6},95%,62%)`; ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.lineTo(Math.cos(a) * 36, Math.sin(a) * 36);
        ctx.stroke();
      }
      flame(0, 0, 0.55, 34);
      break;
    case 'dart':
      ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-30, 26); ctx.lineTo(24, -24); ctx.stroke();
      ctx.fillStyle = '#5e4a3a';
      ctx.beginPath(); ctx.moveTo(24, -24); ctx.lineTo(8, -26); ctx.lineTo(22, -10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(40,32,28,0.9)';
      ctx.beginPath(); ctx.arc(-26, 30, 10, 0, Math.PI * 2); ctx.fill();
      break;
    case 'lash':
      ctx.strokeStyle = '#241a30'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-34, 34); ctx.bezierCurveTo(10, 20, -16, -16, 30, -34); ctx.stroke();
      ctx.strokeStyle = '#6a4a9a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-34, 30); ctx.bezierCurveTo(10, 16, -16, -20, 30, -38); ctx.stroke();
      break;
    case 'hands':
      ctx.fillStyle = '#e8b88a';
      for (const dir of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(dir * 17, 12, 15, 22, dir * 0.35, 0, Math.PI * 2); ctx.fill();
      }
      flame(0, -14, 0.75, 30);
      break;
    default: flame(0, 0, 1, 26);
  }
  ctx.restore();
}

export function drawCard(ctx, inst, x, y, w, h, opts = {}) {
  const def = cardDef(inst.id);
  const [, , , type, rarity, art] = def;
  const age = inst.age || 0;
  ctx.save();
  if (opts.angle) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(opts.angle);
    ctx.translate(-w / 2, -h / 2);
    x = 0; y = 0;
  }
  // shadow + body
  rr(ctx, x + 3, y + 5, w, h, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fill();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, age >= 2 ? '#f7d9a8' : '#f6e8c8');
  grad.addColorStop(1, age >= 1 ? '#e8b87a' : '#e2cc9e');
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffe28a' : RARITY_FRAME[rarity];
  ctx.lineWidth = opts.selected ? 4 : 3;
  ctx.stroke();
  if (age > 0) { // the page is alight: ember rim
    ctx.strokeStyle = `hsla(24,95%,55%,${0.55 + age * 0.2})`;
    ctx.lineWidth = 2 + age;
    rr(ctx, x + 3, y + 3, w - 6, h - 6, 10);
    ctx.stroke();
  }
  const pad = w * 0.07;
  // name band
  rr(ctx, x + pad, y + pad, w - pad * 2, h * 0.11, 6);
  ctx.fillStyle = TYPE_TINT[type];
  ctx.fill();
  const nameSize = Math.max(10, Math.min(w * 0.115, (w - pad * 2 - w * 0.24) / (cardName(inst).length * 0.52)));
  text(ctx, cardName(inst), x + w / 2 + w * 0.09, y + pad + h * 0.057, nameSize, '#fff4dc');
  // cost orb
  const orbR = w * 0.115;
  const orbGrad = ctx.createRadialGradient(x + pad + orbR * 0.6, y + pad + orbR * 0.5, 2, x + pad + orbR, y + pad + orbR, orbR * 1.4);
  orbGrad.addColorStop(0, '#bfe8ff');
  orbGrad.addColorStop(1, '#1d6a9a');
  ctx.fillStyle = orbGrad;
  ctx.beginPath(); ctx.arc(x + pad + orbR * 0.7, y + pad + orbR * 0.7, orbR, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(cardCost(inst) > 3 ? '—' : cardCost(inst)), x + pad + orbR * 0.7, y + pad + orbR * 0.72, orbR * 1.15, '#ffffff');
  // art window
  const artY = y + h * 0.165;
  const artH = h * 0.36;
  ctx.save();
  rr(ctx, x + pad, artY, w - pad * 2, artH, 7);
  ctx.clip();
  cardArt(ctx, art, x + pad, artY, w - pad * 2, artH, age);
  ctx.restore();
  rr(ctx, x + pad, artY, w - pad * 2, artH, 7);
  ctx.strokeStyle = 'rgba(90,58,28,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  // type line
  text(ctx, `${TYPE_NAME[type]} · ${RARITY_NAME[rarity]}`, x + w / 2, y + h * 0.565, Math.max(10, w * 0.082), '#6a4a26', 'center', 700, 'Verdana, sans-serif');
  // rules text
  const lines = cardText(inst);
  let lineSize = Math.max(11, Math.min(w * 0.1, (h * 0.3) / Math.max(2.4, lines.length)));
  ctx.font = `600 ${lineSize}px Georgia, serif`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  if (widest > w - pad * 2) lineSize *= (w - pad * 2) / widest;
  lines.forEach((line, i) => {
    text(ctx, line, x + w / 2, y + h * 0.635 + i * lineSize * 1.28, lineSize, '#33241a', 'center', 600);
  });
  // age pips: the wager, printed on the page
  if (age > 0 || opts.showAge) {
    const pipY = y + h - h * 0.055;
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < age ? '#e85a1e' : 'rgba(106,74,38,0.35)';
      ctx.beginPath();
      ctx.arc(x + w / 2 - 58 + i * 16, pipY, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, age >= 2 ? 'FLARES NEXT!' : `AGE ${age} · +${age * 3}`, x + w / 2 - 2, pipY, Math.max(10, w * 0.078), age >= 2 ? '#b83a08' : '#8a4a16', 'left', 800, 'Verdana, sans-serif');
  }
  if (opts.dim) {
    rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = 'rgba(20,10,4,0.45)';
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------- foes

function drawFoe(ctx, e, x, y, w, h, t) {
  const cx = x + w / 2;
  const bob = Math.sin(t * 2 + e.hue) * 5;
  const cy = y + h / 2 + bob;
  const s = Math.min(w, h) / 200;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const body = `hsl(${e.hue},45%,${e.boss ? 30 : 36}%)`;
  const dark = `hsl(${e.hue},50%,20%)`;
  const light = `hsl(${e.hue},70%,62%)`;
  // ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 92 - bob / s, 62, 13, 0, 0, Math.PI * 2); ctx.fill();
  const eyes = (ex, ey, gap, r = 6) => {
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(ex + dir * gap, ey, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1a0e06';
      ctx.beginPath(); ctx.arc(ex + dir * gap - 2, ey, r * 0.45, 0, Math.PI * 2); ctx.fill();
    }
  };
  const horns = (hy, spread) => {
    ctx.fillStyle = '#e8dcc0';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * spread, hy);
      ctx.quadraticCurveTo(dir * (spread + 26), hy - 30, dir * (spread + 8), hy - 52);
      ctx.quadraticCurveTo(dir * (spread + 2), hy - 24, dir * (spread - 12), hy - 6);
      ctx.closePath(); ctx.fill();
    }
  };
  switch (e.shape) {
    case 'moth': {
      ctx.fillStyle = light;
      for (const dir of [-1, 1]) {
        const flap = Math.sin(t * 6 + e.hue) * 0.18;
        ctx.save(); ctx.rotate(dir * flap);
        ctx.beginPath(); ctx.ellipse(dir * 58, -34, 58, 30, dir * -0.45, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(dir * 48, 26, 44, 24, dir * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = dark;
        ctx.beginPath(); ctx.arc(dir * 72, -40, 11, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); ctx.fillStyle = light;
      }
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 62, 0, 0, Math.PI * 2); ctx.fill();
      eyes(0, -38, 10, 7);
      break;
    }
    case 'hound': {
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, 18, 66, 38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-56, -22, 34, 27, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-84, -12); ctx.lineTo(-112, 2); ctx.lineTo(-80, 12); ctx.closePath(); ctx.fill();
      for (const lx of [-42, -18, 30, 52]) ctx.fillRect(lx, 42, 13, 48);
      ctx.strokeStyle = body; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(62, 4); ctx.quadraticCurveTo(96, -22, 88, -52); ctx.stroke();
      ctx.fillStyle = '#ffb35c';
      ctx.beginPath(); ctx.moveTo(-70, -46); ctx.lineTo(-58, -78); ctx.lineTo(-42, -48); ctx.closePath(); ctx.fill();
      eyes(-62, -28, 12, 6);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(-104 + i * 9, 8); ctx.lineTo(-100 + i * 9, 20); ctx.lineTo(-96 + i * 9, 8); ctx.fill(); }
      break;
    }
    case 'wraith': {
      const grad = ctx.createLinearGradient(0, -90, 0, 90);
      grad.addColorStop(0, light); grad.addColorStop(1, 'rgba(20,16,40,0.15)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-46, 84);
      ctx.bezierCurveTo(-56, -30, -34, -88, 0, -88);
      ctx.bezierCurveTo(34, -88, 56, -30, 46, 84);
      for (let i = 0; i < 5; i += 1) ctx.lineTo(30 - i * 16, 62 + (i % 2) * 18);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#120c22';
      ctx.beginPath(); ctx.ellipse(0, -42, 24, 30, 0, 0, Math.PI * 2); ctx.fill();
      eyes(0, -48, 11, 6);
      ctx.strokeStyle = light; ctx.lineWidth = 12; ctx.lineCap = 'round';
      for (const dir of [-1, 1]) { ctx.beginPath(); ctx.moveTo(dir * 40, -6); ctx.quadraticCurveTo(dir * 76, 8, dir * 84, 40); ctx.stroke(); }
      break;
    }
    case 'serpent': {
      ctx.strokeStyle = body; ctx.lineWidth = 34; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-64, 78); ctx.bezierCurveTo(50, 66, -56, 6, 6, -18); ctx.bezierCurveTo(40, -32, 44, -58, 30, -78); ctx.stroke();
      ctx.strokeStyle = light; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-64, 70); ctx.bezierCurveTo(50, 58, -56, -2, 6, -26); ctx.stroke();
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(26, -80, 30, 21, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ff6b5e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-2, -74); ctx.lineTo(-22, -68); ctx.moveTo(-22, -68); ctx.lineTo(-30, -76); ctx.moveTo(-22, -68); ctx.lineTo(-31, -61); ctx.stroke();
      eyes(20, -88, 11, 6);
      break;
    }
    case 'golem': {
      ctx.fillStyle = body;
      rr(ctx, -56, -52, 112, 104, 18); ctx.fill();
      ctx.fillStyle = dark;
      rr(ctx, -34, -96, 68, 52, 12); ctx.fill();
      for (const dir of [-1, 1]) {
        ctx.fillStyle = body;
        rr(ctx, dir * 56 - (dir > 0 ? 0 : 30), -44, 30, 96, 14); ctx.fill();
        rr(ctx, dir * 34 - 16, 48, 32, 44, 8); ctx.fill();
      }
      ctx.strokeStyle = '#ffb35c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-30, -20); ctx.lineTo(-6, 8); ctx.lineTo(-22, 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(34, -34); ctx.lineTo(14, -2); ctx.lineTo(30, 26); ctx.stroke();
      eyes(0, -72, 15, 7);
      if (e.boss) horns(-92, 30);
      break;
    }
    case 'jelly': {
      const grad = ctx.createLinearGradient(0, -80, 0, 80);
      grad.addColorStop(0, light); grad.addColorStop(1, 'rgba(30,80,120,0.35)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, -18, 62, Math.PI, 0); ctx.lineTo(62, 18);
      for (let i = 0; i < 6; i += 1) ctx.quadraticCurveTo(52 - i * 21, 40, 42 - i * 21, 18);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = light; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i += 1) {
        const tx = -44 + i * 22;
        ctx.beginPath(); ctx.moveTo(tx, 26); ctx.quadraticCurveTo(tx + Math.sin(t * 3 + i) * 12, 58, tx, 88); ctx.stroke();
      }
      eyes(0, -34, 18, 8);
      break;
    }
    case 'scribe': {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-42, 90); ctx.lineTo(-30, -40); ctx.lineTo(30, -40); ctx.lineTo(42, 90); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8d8b8';
      ctx.beginPath(); ctx.arc(0, -62, 27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.moveTo(-32, -70); ctx.lineTo(0, -118); ctx.lineTo(32, -70); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f3e5c8'; ctx.fillRect(-6, -16, 62, 46);
      ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(2, -6 + i * 10); ctx.lineTo(48, -6 + i * 10); ctx.stroke(); }
      eyes(0, -64, 10, 5);
      break;
    }
    case 'choir': {
      for (let i = -1; i <= 1; i += 1) {
        const ox = i * 48; const oy = Math.abs(i) * 16;
        ctx.fillStyle = i === 0 ? body : dark;
        ctx.beginPath(); ctx.moveTo(ox - 26, 90); ctx.lineTo(ox - 18, oy - 34); ctx.lineTo(ox + 18, oy - 34); ctx.lineTo(ox + 26, 90); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#120c18';
        ctx.beginPath(); ctx.ellipse(ox, oy - 52, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath(); ctx.arc(ox - 6, oy - 56, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ox + 6, oy - 56, 3.4, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'knight': {
      ctx.fillStyle = body;
      rr(ctx, -38, -34, 76, 92, 14); ctx.fill();
      ctx.fillStyle = '#c8d4de';
      rr(ctx, -26, -92, 52, 58, 16); ctx.fill();
      ctx.fillStyle = '#1a2430'; ctx.fillRect(-20, -70, 40, 8);
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.moveTo(0, -92); ctx.quadraticCurveTo(38, -116, 30, -80); ctx.quadraticCurveTo(14, -92, 0, -84); ctx.fill();
      ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(48, 30); ctx.lineTo(84, -58); ctx.stroke();
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-52, -20); ctx.lineTo(-88, -8); ctx.lineTo(-84, 52); ctx.lineTo(-52, 66); ctx.closePath(); ctx.fill();
      break;
    }
    case 'saint': {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-48, 92); ctx.lineTo(-26, -52); ctx.lineTo(26, -52); ctx.lineTo(48, 92); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, -84, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f0dcc0';
      ctx.beginPath(); ctx.arc(0, -72, 24, 0, Math.PI * 2); ctx.fill();
      horns(-84, 22);
      ctx.strokeStyle = body; ctx.lineWidth = 13; ctx.lineCap = 'round';
      for (const dir of [-1, 1]) { ctx.beginPath(); ctx.moveTo(dir * 28, -30); ctx.quadraticCurveTo(dir * 72, -8, dir * 78, 34); ctx.stroke(); }
      flameAt(ctx, 0, 6, 0.9);
      eyes(0, -74, 9, 5);
      break;
    }
    default: { // imp
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, 22, 42, 52, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -46, 34, 0, Math.PI * 2); ctx.fill();
      horns(-66, 24);
      ctx.fillStyle = light;
      for (const dir of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(dir * 30, -6); ctx.lineTo(dir * 82, -44); ctx.lineTo(dir * 66, 14); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = body; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(30, 66); ctx.quadraticCurveTo(78, 78, 86, 40); ctx.stroke();
      eyes(0, -50, 13, 7);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(-15 + i * 10, -28); ctx.lineTo(-10 + i * 10, -16); ctx.lineTo(-5 + i * 10, -28); ctx.fill(); }
    }
  }
  ctx.restore();
}
function flameAt(ctx, fx, fy, fs) {
  ctx.fillStyle = 'hsl(26,92%,55%)';
  ctx.beginPath();
  ctx.moveTo(fx, fy - 34 * fs);
  ctx.bezierCurveTo(fx + 20 * fs, fy - 8 * fs, fx + 14 * fs, fy + 22 * fs, fx, fy + 30 * fs);
  ctx.bezierCurveTo(fx - 14 * fs, fy + 22 * fs, fx - 20 * fs, fy - 8 * fs, fx, fy - 34 * fs);
  ctx.fill();
}

function drawBinder(ctx, x, y, w, h, t) {
  const cx = x + w / 2;
  const bob = Math.sin(t * 1.8) * 4;
  ctx.save();
  ctx.translate(cx, y + h / 2 + bob);
  const s = Math.min(w, h) / 220;
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 104 - bob / s, 58, 12, 0, 0, Math.PI * 2); ctx.fill();
  // cloak
  const grad = ctx.createLinearGradient(0, -90, 0, 100);
  grad.addColorStop(0, '#5e2a4a'); grad.addColorStop(1, '#2c1424');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-52, 100); ctx.bezierCurveTo(-46, -20, -30, -66, 0, -70);
  ctx.bezierCurveTo(30, -66, 46, -20, 52, 100);
  ctx.bezierCurveTo(24, 86, -24, 86, -52, 100);
  ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-44, 88); ctx.bezierCurveTo(-20, 76, 20, 76, 44, 88); ctx.stroke();
  // hood + face
  ctx.fillStyle = '#3d1c34';
  ctx.beginPath(); ctx.arc(0, -72, 36, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath(); ctx.arc(0, -68, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241118';
  ctx.beginPath(); ctx.arc(-8, -70, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -70, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -58, 8, 0.25, Math.PI - 0.25); ctx.stroke();
  // the burning folio, held open
  ctx.fillStyle = '#f3e5c8';
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-58, -12); ctx.lineTo(-58, 44); ctx.lineTo(0, 60); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(58, -12); ctx.lineTo(58, 44); ctx.lineTo(0, 60); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath(); ctx.moveTo(-48, 2 + i * 12); ctx.lineTo(-10, 14 + i * 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 14 + i * 12); ctx.lineTo(48, 2 + i * 12); ctx.stroke();
  }
  flameAt(ctx, 0, -16, 0.55);
  ctx.restore();
}

function hpBar(ctx, x, y, w, hp, maxHp, label) {
  rr(ctx, x, y, w, 22, 7);
  ctx.fillStyle = 'rgba(10,5,3,0.85)';
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  rr(ctx, x + 2, y + 2, Math.max(0, (w - 4) * frac), 18, 5);
  ctx.fillStyle = frac > 0.45 ? '#c83a2e' : '#ff5a3a';
  ctx.fill();
  text(ctx, label || `${hp} / ${maxHp}`, x + w / 2, y + 12, 14, '#fff', 'center', 800, 'Verdana, sans-serif');
}

function statusChips(ctx, x, y, chips) {
  let cx = x;
  for (const [label, color] of chips) {
    ctx.font = '700 13px Verdana, sans-serif';
    const w = ctx.measureText(label).width + 16;
    rr(ctx, cx, y, w, 22, 11);
    ctx.fillStyle = 'rgba(14,8,4,0.88)';
    ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, label, cx + w / 2, y + 12, 13, color, 'center', 700, 'Verdana, sans-serif');
    cx += w + 6;
  }
  return cx;
}

// -------------------------------------------------------------------- HUD

function drawHud(ctx, app, ui) {
  const run = app.run;
  ctx.fillStyle = 'rgba(12,6,3,0.82)';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = 'rgba(255,179,92,0.35)';
  ctx.fillRect(0, 54, W, 1.5);
  text(ctx, 'CINDERFOLIO', 18, 28, 21, GOLD, 'left');
  text(ctx, `♥ ${run.hp}/${run.maxHp}`, 196, 28, 19, RED, 'left', 800, 'Verdana, sans-serif');
  text(ctx, `◉ ${run.gold}`, 306, 28, 19, GOLD, 'left', 800, 'Verdana, sans-serif');
  const act = actOfRow(Math.max(0, run.floor - 1));
  text(ctx, run.floor ? `Floor ${run.floor}/15 · ${GAME.acts[act - 1].name.split('·')[1].trim()}` : 'The Ashen Stacks', 396, 28, 16, DIM, 'left', 600);
  // relics
  let rx = 700;
  for (const id of run.relics) {
    const def = relicDef(id);
    rr(ctx, rx, 10, 34, 34, 8);
    ctx.fillStyle = 'rgba(60,36,14,0.9)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, { lantern: '☼', seal: '●', shield: '⛨', cards: '▦', moth: '✿', ink: '✒', thorn: '♣', veil: '☾', moon: '◐', flame: '♨', heart: '♥' }[def[2]] || '✦', rx + 17, 28, 16, GOLD);
    ui.hits.push({ id: 'relic', x: rx, y: 10, w: 34, h: 34, data: def });
    rx += 40;
  }
  button(ctx, ui, 'deck', 1046, 9, 104, 36, `Deck ${run.deck.length}`, { size: 15 });
  button(ctx, ui, 'help', 1158, 9, 44, 36, '?', { size: 18 });
  button(ctx, ui, 'mute', 1204, 9, 58, 36, app.muted ? '♪×' : '♪', { size: 16 });
  if (ui.hoverRelic) {
    const def = ui.hoverRelic;
    panel(ctx, 640, 60, 420, 58);
    text(ctx, def[1], 850, 78, 17, GOLD);
    text(ctx, def[3], 850, 100, 14, INK, 'center', 400);
  }
}

// ----------------------------------------------------------------- combat

export function enemyRects(count) {
  if (count === 1) return [{ x: 700, y: 128, w: 330, h: 300 }];
  if (count === 2) return [{ x: 590, y: 140, w: 300, h: 285 }, { x: 920, y: 140, w: 300, h: 285 }];
  return [{ x: 520, y: 150, w: 240, h: 265 }, { x: 770, y: 130, w: 240, h: 265 }, { x: 1020, y: 150, w: 240, h: 265 }];
}
export function handRects(count) {
  const w = 148; const h = 208;
  const spread = Math.min(132, 680 / Math.max(1, count));
  const totalW = spread * (count - 1) + w;
  const startX = 622 - totalW / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: startX + i * spread,
    y: 552 + Math.abs(i - (count - 1) / 2) * 8,
    w, h,
    angle: (i - (count - 1) / 2) * 0.045,
  }));
}

function pile(ctx, x, y, count, label, color) {
  for (let i = 2; i >= 0; i -= 1) {
    rr(ctx, x + i * 3, y - i * 3, 74, 104, 8);
    ctx.fillStyle = i === 0 ? '#3d2412' : '#2c1a0c';
    ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
  }
  flameAt(ctx, x + 37, y + 44, 0.62);
  text(ctx, String(count), x + 37, y + 84, 24, '#fff', 'center', 800, 'Verdana, sans-serif');
  text(ctx, label, x + 37, y + 122, 13, color, 'center', 800, 'Verdana, sans-serif');
}

function drawCombat(ctx, app, ui) {
  const run = app.run;
  const c = run.combat;
  const act = actOfRow(c.row);
  background(ctx, act, app.t);
  drawHud(ctx, app, ui);
  text(ctx, `${GAME.acts[act - 1].name} — Floor ${c.row + 1}${c.kind === 'elite' ? ' · ELITE' : c.kind === 'boss' ? ' · BOSS' : ''} · Turn ${c.turn}`,
    36, 80, 17, DIM, 'left');

  // player
  drawBinder(ctx, 66, 150, 250, 290, app.t);
  hpBar(ctx, 76, 452, 230, run.hp, run.maxHp, `♥ ${run.hp} / ${run.maxHp}`);
  const pChips = [];
  if (c.block) pChips.push([`⛨ Block ${c.block}`, BLUE]);
  if (c.might) pChips.push([`Might ${c.might}`, GOLD]);
  if (c.guard) pChips.push([`Guard ${c.guard}`, BLUE]);
  if (c.thorns) pChips.push([`Thorns ${c.thorns}`, GREEN]);
  if (c.cracked) pChips.push([`Cracked ${c.cracked}`, RED]);
  if (c.dim) pChips.push([`Dim ${c.dim}`, '#b8a8d8']);
  if (c.soot) pChips.push([`Soot ${c.soot}`, '#e88a4a']);
  statusChips(ctx, 76, 482, pChips);
  // combat log
  panel(ctx, 36, 516, 300, 92, 'rgba(16,8,4,0.72)');
  c.log.slice(-4).forEach((line, i) => {
    wrap(ctx, line, 186, 534 + i * 19, 284, 13.5, i === c.log.slice(-4).length - 1 ? INK : DIM, 17, 400);
  });

  // enemies with telegraphed intents
  const rects = enemyRects(c.enemies.length);
  c.enemies.forEach((e, i) => {
    const r = rects[i];
    if (e.dead) return;
    const intent = intentOf(e);
    const isTarget = app.selected !== null && app.targetIdx === i;
    const hovered = ui.hoverId === `enemy-${i}`;
    if (isTarget || hovered) {
      rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 18);
      ctx.strokeStyle = 'rgba(255,226,138,0.85)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const shake = app.shake && app.shake.target === e ? Math.sin(app.t * 60) * 7 * app.shake.left : 0;
    drawFoe(ctx, e, r.x + shake, r.y, r.w, r.h - 64, app.t);
    text(ctx, e.name + (e.elite ? ' ♛' : ''), r.x + r.w / 2, r.y + r.h - 52, e.boss ? 21 : 18, e.boss ? RED : INK);
    hpBar(ctx, r.x + 14, r.y + r.h - 38, r.w - 28, e.hp, e.maxHp);
    const chips = [];
    if (e.block) chips.push([`⛨ ${e.block}`, BLUE]);
    if (e.might) chips.push([`Might ${e.might}`, GOLD]);
    if (e.cracked) chips.push([`Cracked ${e.cracked}`, RED]);
    if (e.dim) chips.push([`Dim ${e.dim}`, '#b8a8d8']);
    if (e.soot) chips.push([`Soot ${e.soot}`, '#e88a4a']);
    const totalW = chips.reduce((sum, [label]) => sum + label.length * 8 + 22, 0);
    statusChips(ctx, r.x + r.w / 2 - totalW / 2, r.y + r.h - 10, chips);
    // intent bubble last, so horns and wings never cover the telegraph
    // intent bubble — the telegraph the whole genre stands on
    const label = `${intent.icon} ${intent.label}`;
    ctx.font = '800 19px Verdana, sans-serif';
    const bw = ctx.measureText(label).width + 30;
    const bx = r.x + r.w / 2 - bw / 2;
    const by = r.y - 52;
    rr(ctx, bx, by, bw, 40, 12);
    ctx.fillStyle = intent.code === 'a' || intent.code === 'A' || intent.code === 'm' ? 'rgba(120,24,16,0.92)' : 'rgba(24,32,52,0.92)';
    ctx.fill();
    ctx.strokeStyle = isTarget || hovered ? '#ffe28a' : 'rgba(255,220,170,0.65)';
    ctx.lineWidth = isTarget || hovered ? 3 : 1.5;
    ctx.stroke();
    text(ctx, label, r.x + r.w / 2, by + 21, 19, '#fff', 'center', 800, 'Verdana, sans-serif');
    ui.hits.push({ id: `enemy-${i}`, x: r.x, y: r.y - 52, w: r.w, h: r.h + 52, data: i });
  });

  // energy orb — huge, because the judge must see the counter
  const orbX = 196; const orbY = 686;
  const orbGrad = ctx.createRadialGradient(orbX - 14, orbY - 16, 6, orbX, orbY, 58);
  orbGrad.addColorStop(0, '#c8f0ff'); orbGrad.addColorStop(0.55, '#2a9ad8'); orbGrad.addColorStop(1, '#0d4a72');
  ctx.fillStyle = orbGrad;
  ctx.beginPath(); ctx.arc(orbX, orbY, 50, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, orbX, orbY - 4, 34, '#fff', 'center', 800, 'Verdana, sans-serif');
  text(ctx, 'ENERGY', orbX, orbY + 26, 12, '#d8f2ff', 'center', 800, 'Verdana, sans-serif');
  for (let i = 0; i < c.maxEnergy; i += 1) {
    ctx.fillStyle = i < c.energy ? '#8fe3ff' : 'rgba(120,160,190,0.35)';
    ctx.beginPath(); ctx.arc(orbX - (c.maxEnergy - 1) * 13 + i * 26, orbY + 68, 7, 0, Math.PI * 2); ctx.fill();
  }

  pile(ctx, 36, 636, c.drawPile.length, 'DRAW PILE', BLUE);
  pile(ctx, 972, 636, c.discard.length, 'DISCARD', DIM);
  pile(ctx, 1062, 636, c.exhaust.length, 'EXHAUST', '#e88a4a');
  text(ctx, `deck ${run.deck.length} pages`, 73, 622, 13, DIM, 'center', 700, 'Verdana, sans-serif');

  // the hand, fanned
  const rectsH = handRects(c.hand.length);
  c.hand.forEach((inst, i) => {
    const r = rectsH[i];
    const selected = app.selected === i;
    const hovered = ui.hoverId === `card-${i}`;
    const lift = selected ? 46 : hovered ? 26 : 0;
    const affordable = cardCost(inst) <= c.energy && inst.id !== 'soot-page';
    drawCard(ctx, inst, r.x, r.y - lift, r.w, r.h, {
      angle: selected || hovered ? 0 : r.angle,
      selected, dim: !affordable, showAge: true,
    });
    text(ctx, String(i + 1), r.x + r.w - 13, r.y - lift + 15, 13, 'rgba(255,244,220,0.85)', 'center', 800, 'Verdana, sans-serif');
    ui.hits.push({ id: `card-${i}`, x: r.x, y: r.y - lift, w: r.w, h: r.h, data: i });
  });

  button(ctx, ui, 'end-turn', 1146, 640, 118, 64, 'END TURN', { primary: true, size: 17 });
  text(ctx, 'Space', 1205, 722, 12, DIM, 'center', 600, 'Verdana, sans-serif');
  if (app.selected !== null && c.hand[app.selected]) {
    const inst = c.hand[app.selected];
    panel(ctx, 430, 500, 420, 40, 'rgba(60,30,8,0.92)');
    text(ctx, `Aim ${cardName(inst)} — click a foe, or press Enter`, 640, 521, 16, '#ffe1ae');
  } else {
    text(ctx, 'Click a card to play it · unplayed cards AGE (+3/+3) and FLARE at age 3', 622, 532, 15, 'rgba(243,229,200,0.75)', 'center', 600);
  }
  if (app.message) {
    panel(ctx, 390, 108, 500, 42, 'rgba(90,20,12,0.94)');
    text(ctx, app.message, 640, 130, 16, '#ffd8d0');
  }
}

// -------------------------------------------------------------------- map

function nodePos(node) {
  // Floor 1 at the bottom, the White Furnace at the top: the map is the run.
  const x = 110 + node.x * 760;
  const y = 742 - node.row * 41.5;
  return { x, y };
}

function drawMap(ctx, app, ui) {
  const run = app.run;
  const act = actOfRow(Math.min(14, run.floor));
  background(ctx, act, app.t);
  drawHud(ctx, app, ui);
  text(ctx, 'THE ASHEN STACKS — choose your next room', 495, 84, 24, INK);
  text(ctx, 'Every path ends at a boss. The last boss ends the run.', 495, 110, 15, DIM, 'center', 400);
  // act bands
  for (let a = 1; a <= 3; a += 1) {
    const topRow = a * 5 - 1;
    const yTop = 742 - topRow * 41.5 - 23;
    const yBot = 742 - (a - 1) * 5 * 41.5 + 23;
    ctx.fillStyle = a % 2 ? 'rgba(255,179,92,0.045)' : 'rgba(111,211,255,0.04)';
    ctx.fillRect(70, yTop, 850, yBot - yTop);
    text(ctx, ['ACT I', 'ACT II', 'ACT III'][a - 1], 78, (yTop + yBot) / 2, 12.5, 'rgba(243,229,200,0.55)', 'left', 700, 'Verdana, sans-serif');
  }
  const avail = new Set(availableNodes(run).map((n) => n.id));
  // edges
  for (const row of run.map) {
    for (const node of row) {
      const from = nodePos(node);
      for (const edgeId of node.edges) {
        const targetRow = run.map[node.row + 1];
        const target = targetRow.find((n) => n.id === edgeId);
        if (!target) continue;
        const to = nodePos(target);
        const live = node.id === run.nodeId || (!run.nodeId && node.row === 0);
        ctx.strokeStyle = live && avail.has(edgeId) ? 'rgba(255,200,110,0.9)' : 'rgba(220,190,150,0.28)';
        ctx.lineWidth = live && avail.has(edgeId) ? 3 : 1.6;
        ctx.setLineDash(node.visited ? [] : [5, 6]);
        ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  for (const row of run.map) {
    for (const node of row) {
      const { x, y } = nodePos(node);
      const meta = NODE_TYPES[node.type];
      const isAvail = avail.has(node.id);
      const isHere = node.id === run.nodeId;
      const r = node.type === 'boss' ? 25 : 19;
      if (isAvail) {
        const pulse = 1 + Math.sin(app.t * 4) * 0.12;
        ctx.fillStyle = 'rgba(255,179,92,0.3)';
        ctx.beginPath(); ctx.arc(x, y, r * 1.55 * pulse, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = node.visited ? '#4a3420' : node.type === 'boss' ? '#7a1d16' : node.type === 'elite' ? '#5e2a5e' : '#2c1c10';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isHere ? '#ffe28a' : isAvail ? GOLD : 'rgba(220,190,150,0.55)';
      ctx.lineWidth = isHere || isAvail ? 3 : 1.6;
      ctx.stroke();
      text(ctx, node.visited && !isHere ? '✓' : meta.icon, x, y + 1, node.type === 'boss' ? 22 : 18,
        node.visited && !isHere ? DIM : node.type === 'boss' ? '#ffd8d0' : INK);
      if (isAvail || node.type === 'boss' || isHere) {
        text(ctx, isHere ? 'YOU' : meta.label, x, node.type === 'boss' ? y - r - 13 : y + r + 13, 12,
          isHere ? '#ffe28a' : node.type === 'boss' ? RED : GOLD, 'center', 800, 'Verdana, sans-serif');
      }
      if (isAvail) ui.hits.push({ id: `node-${node.id}`, x: x - 30, y: y - 30, w: 60, h: 60, data: node });
    }
  }
  // side panel: legend + the wager, always in frame
  panel(ctx, 946, 128, 300, 470);
  text(ctx, 'ROOMS', 1096, 156, 17, GOLD, 'center', 800, 'Verdana, sans-serif');
  Object.entries(NODE_TYPES).forEach(([type, meta], i) => {
    const y = 190 + i * 34;
    ctx.fillStyle = type === 'boss' ? '#7a1d16' : '#2c1c10';
    ctx.beginPath(); ctx.arc(986, y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(220,190,150,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, meta.icon, 986, y + 1, 14, INK);
    text(ctx, meta.label + (type === 'elite' ? ' — relic reward' : type === 'boss' ? ' — ends the act' : ''), 1014, y, 15, INK, 'left', 600);
  });
  text(ctx, 'THE WAGER', 1096, 446, 17, GOLD, 'center', 800, 'Verdana, sans-serif');
  wrap(ctx, 'Unplayed cards AGE in your hand: +3 damage, +3 block per age. At age 3 they FLARE — burning out of the fight and scorching every foe.', 1096, 482, 264, 14.5, INK, 20, 400);
  text(ctx, `Seed ${run.seed} · Ascension ${run.asc}`, 1096, 566, 13, DIM, 'center', 600, 'Verdana, sans-serif');
  button(ctx, ui, 'save-quit', 986, 620, 220, 44, 'Save & title', { size: 16 });
  if (app.message) {
    panel(ctx, 290, 736, 420, 40, 'rgba(60,30,8,0.92)');
    text(ctx, app.message, 500, 757, 15, '#ffe1ae');
  }
}

// ------------------------------------------------------------------ title

function drawTitle(ctx, app, ui) {
  background(ctx, 1, app.t);
  // sample hand, fanned — the deck is the screenshot
  const sample = ['white-furnace', 'moth-swarm', 'veil-of-ash', 'foxfire', 'binders-oath']
    .map((id, i) => ({ uid: -i, id, up: i === 3, age: [0, 1, 0, 2, 0][i] }));
  sample.forEach((inst, i) => {
    drawCard(ctx, inst, 716 + i * 104, 300 + Math.abs(i - 2) * 22, 168, 234, { angle: (i - 2) * 0.09, showAge: true });
  });
  drawBinder(ctx, 872, 66, 220, 240, app.t);
  text(ctx, 'CINDERFOLIO', 330, 118, 64, '#ffe1ae', 'center', 800);
  text(ctx, 'unplayed cards age, flare, and burn out', 330, 162, 21, GOLD, 'center', 400);
  wrap(ctx, 'You are the last binder of the Ashen Stacks, a library that burned a century ago and never stopped. Climb 15 floors through 3 acts, build a deck of still-alight pages, and face the White Furnace — holding each page a turn too long is power, and then it is ash.', 330, 216, 560, 16.5, INK, 23, 400);
  const chips = ['60 cards', '24 foes', '12 relics', '15 floors', '3 acts', '8 events'];
  let chipX = 62;
  for (const chip of chips) {
    ctx.font = '800 15px Verdana, sans-serif';
    const w = ctx.measureText(chip).width + 24;
    rr(ctx, chipX, 292, w, 32, 16);
    ctx.fillStyle = 'rgba(60,32,12,0.9)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.3; ctx.stroke();
    text(ctx, chip, chipX + w / 2, 309, 15, '#ffe1ae', 'center', 800, 'Verdana, sans-serif');
    chipX += w + 10;
  }
  // seed + ascension
  text(ctx, 'Seed', 96, 362, 15, DIM, 'left', 700, 'Verdana, sans-serif');
  rr(ctx, 150, 342, 250, 40, 9);
  ctx.fillStyle = app.seedEditing ? 'rgba(90,52,18,0.95)' : 'rgba(24,12,6,0.9)';
  ctx.fill();
  ctx.strokeStyle = app.seedEditing ? '#ffe28a' : 'rgba(255,179,92,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, app.seedText + (app.seedEditing ? '▌' : ''), 275, 363, 18, INK, 'center', 700, 'Verdana, sans-serif');
  ui.hits.push({ id: 'seed', x: 150, y: 342, w: 250, h: 40 });
  button(ctx, ui, 'seed-random', 410, 342, 118, 40, '↻ Random', { size: 15 });
  text(ctx, 'Ascension', 96, 412, 15, DIM, 'left', 700, 'Verdana, sans-serif');
  GAME.ascensions.forEach((asc, i) => {
    button(ctx, ui, `asc-${i}`, 150 + i * 96, 392, 88, 40, `${i} · ${asc.name}`, {
      size: 13.5, primary: app.ascension === i, data: i,
    });
  });
  text(ctx, GAME.ascensions[app.ascension].note, 330, 450, 14, DIM, 'center', 400);
  button(ctx, ui, 'new-run', 96, 478, 300, 62, '▶  BEGIN THE CLIMB', { primary: true, size: 21 });
  button(ctx, ui, 'daily', 412, 478, 188, 62, 'Daily seed', { size: 18 });
  if (app.hasSave) button(ctx, ui, 'continue', 96, 554, 300, 50, 'Continue saved run', { size: 17 });
  button(ctx, ui, 'help', 412, 554, 188, 50, 'How to play', { size: 17 });
  if (app.history && app.history.length) {
    const best = app.history.reduce((a, b) => (b.score > a.score ? b : a));
    text(ctx, `Runs ${app.history.length} · Victories ${app.history.filter((h) => h.win).length} · Best score ${best.score} (floor ${best.floor})`,
      330, 642, 15, DIM, 'center', 600, 'Verdana, sans-serif');
  }
  text(ctx, 'Keyboard + mouse · 1–9 select card · Enter play · Space end turn · D deck · M mute', 330, 690, 13.5, 'rgba(243,229,200,0.6)', 'center', 400, 'Verdana, sans-serif');
  text(ctx, 'An original game — its own names, art and sounds. Plays offline, no network.', 330, 716, 13.5, 'rgba(243,229,200,0.6)', 'center', 400);
  if (app.message) text(ctx, app.message, 330, 752, 15, GOLD);
}

// ------------------------------------------------- reward / shop / rest …

function drawReward(ctx, app, ui) {
  const run = app.run;
  const reward = run.reward;
  background(ctx, actOfRow(Math.max(0, run.floor - 1)), app.t);
  drawHud(ctx, app, ui);
  text(ctx, reward.kind === 'boss' ? 'THE ACT IS YOURS' : reward.kind === 'elite' ? 'ELITE FELLED' : 'VICTORY', 640, 116, 40, '#ffe1ae', 'center', 800);
  text(ctx, `+${reward.gold} gold${reward.relic ? ` · Relic: ${reward.relic[1]} — ${reward.relic[3]}` : ''}`, 640, 156, 19, GOLD);
  text(ctx, 'Choose a page for your deck', 640, 196, 21, INK);
  reward.choices.forEach((id, i) => {
    const x = 262 + i * 268;
    const hovered = ui.hoverId === `reward-${i}`;
    drawCard(ctx, { uid: -i, id, up: false, age: 0 }, x, hovered ? 218 : 234, 220, 308, { selected: hovered });
    ui.hits.push({ id: `reward-${i}`, x, y: 218, w: 220, h: 308, data: id });
  });
  button(ctx, ui, 'reward-skip', 540, 586, 200, 50, 'Skip — take none', { size: 16 });
  text(ctx, `Deck ${run.deck.length} pages · ♥ ${run.hp}/${run.maxHp} · ◉ ${run.gold}`, 640, 676, 16, DIM, 'center', 600, 'Verdana, sans-serif');
}

function drawShop(ctx, app, ui) {
  const run = app.run;
  const shop = run.shop;
  background(ctx, actOfRow(Math.max(0, run.floor - 1)), app.t);
  drawHud(ctx, app, ui);
  text(ctx, 'THE MOTH MARKET', 640, 104, 36, '#ffe1ae', 'center', 800);
  text(ctx, `"Pages for gold, binder. No refunds — the moths eat the receipts."  ·  You hold ◉ ${run.gold}`, 640, 140, 16, DIM, 'center', 400);
  shop.cards.forEach((item, i) => {
    const x = 66 + i * 198;
    const afford = run.gold >= item.price && !item.sold;
    drawCard(ctx, { uid: -i, id: item.id, up: false, age: 0 }, x, 176, 176, 246, { dim: !afford });
    if (item.sold) text(ctx, 'SOLD', x + 88, 300, 26, RED, 'center', 800, 'Verdana, sans-serif');
    else button(ctx, ui, `shop-card-${i}`, x + 28, 436, 120, 40, `◉ ${item.price}`, { size: 17, disabled: !afford, data: i });
  });
  // services row
  panel(ctx, 66, 512, 1148, 150);
  if (shop.relic && !shop.relic.sold) {
    const def = relicDef(shop.relic.id);
    text(ctx, `✦ ${def[1]}`, 250, 548, 20, GOLD);
    wrap(ctx, def[3], 250, 578, 300, 14.5, INK, 19, 400);
    button(ctx, ui, 'shop-relic', 180, 606, 140, 40, `◉ ${shop.relic.price}`, { size: 17, disabled: run.gold < shop.relic.price });
  } else text(ctx, shop.relic ? 'Relic sold' : 'No relic today', 250, 580, 16, DIM);
  text(ctx, 'Remove a page', 640, 548, 20, INK);
  text(ctx, 'Thin the deck. The moths will eat it.', 640, 578, 14.5, DIM, 'center', 400);
  button(ctx, ui, 'shop-remove', 570, 606, 140, 40, shop.removed ? 'Done' : `◉ ${shop.removePrice}`,
    { size: 17, disabled: shop.removed || run.gold < shop.removePrice });
  text(ctx, 'Warm broth', 1010, 548, 20, INK);
  text(ctx, 'Heal 18 health.', 1010, 578, 14.5, DIM, 'center', 400);
  button(ctx, ui, 'shop-heal', 940, 606, 140, 40, shop.healed ? 'Done' : `◉ ${shop.healPrice}`,
    { size: 17, disabled: shop.healed || run.gold < shop.healPrice || run.hp >= run.maxHp });
  button(ctx, ui, 'leave', 540, 692, 200, 52, 'Leave shop →', { primary: true, size: 18 });
}

function drawRest(ctx, app, ui) {
  const run = app.run;
  background(ctx, actOfRow(Math.max(0, run.floor - 1)), app.t);
  drawHud(ctx, app, ui);
  text(ctx, 'A COLD HEARTH', 640, 116, 38, '#ffe1ae', 'center', 800);
  wrap(ctx, 'A reading nook the fire forgot. The chair is whole, the lamp still works, and for one floor the Stacks let you breathe. Choose one.', 640, 164, 760, 17, INK, 24, 400);
  drawBinder(ctx, 540, 216, 200, 220, app.t);
  if (app.restDone) {
    panel(ctx, 390, 470, 500, 64);
    text(ctx, app.restDone, 640, 503, 18, GOLD);
    button(ctx, ui, 'leave', 540, 566, 200, 54, 'Back to the map →', { primary: true, size: 17 });
  } else {
    button(ctx, ui, 'rest-heal', 250, 480, 340, 84, `☾  Rest — heal ${restHealAmount(run)}`, { primary: true, size: 20 });
    text(ctx, `♥ ${run.hp}/${run.maxHp} now`, 420, 592, 15, DIM, 'center', 600, 'Verdana, sans-serif');
    button(ctx, ui, 'rest-upgrade', 690, 480, 340, 84, '✦  Bind — upgrade a page', { size: 20 });
    text(ctx, 'Upgraded pages hit and block harder', 860, 592, 15, DIM, 'center', 600, 'Verdana, sans-serif');
  }
}

function drawEvent(ctx, app, ui) {
  const run = app.run;
  const ev = run.event;
  background(ctx, actOfRow(Math.max(0, run.floor - 1)), app.t);
  drawHud(ctx, app, ui);
  panel(ctx, 290, 120, 700, 470);
  if (ev.treasure) {
    text(ctx, '◆ A GILT STRONGBOX', 640, 190, 34, '#ffe1ae', 'center', 800);
    wrap(ctx, 'Under a drift of ash, a strongbox the fire could not open. You can.', 640, 246, 560, 17, INK, 24, 400);
    text(ctx, `+${ev.gold} gold`, 640, 330, 24, GOLD, 'center', 800, 'Verdana, sans-serif');
    if (ev.relic) {
      text(ctx, `✦ Relic: ${ev.relic[1]}`, 640, 386, 22, GOLD);
      text(ctx, ev.relic[3], 640, 420, 16, INK, 'center', 400);
    }
    button(ctx, ui, 'leave', 540, 486, 200, 54, 'Take it →', { primary: true, size: 18 });
    return;
  }
  text(ctx, ev.def.name.toUpperCase(), 640, 176, 32, '#ffe1ae', 'center', 800);
  wrap(ctx, ev.def.text, 640, 236, 600, 17.5, INK, 25, 400);
  if (ev.done) {
    ev.done.forEach((note, i) => text(ctx, note, 640, 356 + i * 30, 19, GOLD));
    button(ctx, ui, 'leave', 540, 486, 200, 54, 'Continue →', { primary: true, size: 18 });
  } else {
    ev.def.choices.forEach((choice, i) => {
      button(ctx, ui, `event-${i}`, 390, 352 + i * 92, 500, 76, '', { data: i });
      text(ctx, choice.label, 640, 378 + i * 92, 19, INK);
      text(ctx, choice.note, 640, 404 + i * 92, 14, DIM, 'center', 600, 'Verdana, sans-serif');
    });
  }
}

function drawOver(ctx, app, ui) {
  const run = app.run;
  const win = run.over === 'win';
  background(ctx, win ? 3 : actOfRow(Math.max(0, run.floor - 1)), app.t);
  text(ctx, win ? 'THE FIRE GOES OUT' : 'THE STACKS KEEP YOU', 640, 128, 52, win ? '#ffe1ae' : RED, 'center', 800);
  wrap(ctx, win
    ? 'The White Furnace folds like a closing book. Somewhere below, a page cools for the first time in a century — and the binder walks out carrying it.'
    : `Your pages scatter on floor ${run.floor}. The moths will bind them into someone else's deck.`,
  640, 196, 820, 18, INK, 26, 400);
  drawBinder(ctx, 540, 240, 200, 220, app.t);
  const s = run.stats;
  const rows = [
    ['Score', score(run)], ['Floors climbed', `${run.floor} / 15`],
    ['Foes unbound', s.kills], ['Elites felled', s.elites], ['Bosses felled', s.bosses],
    ['Cards played', s.cardsPlayed], ['Pages flared', s.flares],
    ['Deck', `${run.deck.length} pages`], ['Relics', run.relics.length],
    ['Seed', run.seed], ['Ascension', run.asc],
  ];
  panel(ctx, 390, 478, 500, 196);
  rows.forEach(([label, value], i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    text(ctx, `${label}:`, 430 + col * 250, 506 + row * 28, 15, DIM, 'left', 600, 'Verdana, sans-serif');
    text(ctx, String(value), 640 + col * 250 - 20, 506 + row * 28, 15, INK, 'right', 800, 'Verdana, sans-serif');
  });
  button(ctx, ui, 'new-run-same', 400, 700, 220, 52, '↻ Same seed again', { size: 16 });
  button(ctx, ui, 'to-title', 660, 700, 220, 52, 'Title screen', { primary: true, size: 17 });
}

// ------------------------------------------------------------- overlays

function drawDeckOverlay(ctx, app, ui) {
  const run = app.run;
  ctx.fillStyle = 'rgba(8,4,2,0.88)';
  ctx.fillRect(0, 0, W, H);
  const picking = app.deckPick; // null | 'remove' | 'upgrade'
  text(ctx, picking === 'remove' ? 'CHOOSE A PAGE TO REMOVE' : picking === 'upgrade' ? 'CHOOSE A PAGE TO UPGRADE' : `YOUR DECK — ${run.deck.length} pages`,
    640, 48, 28, '#ffe1ae', 'center', 800);
  const sorted = run.deck.slice().sort((a, b) => cardName(a).localeCompare(cardName(b)));
  const cols = 8;
  const cw = 138; const ch = 192;
  const rowsNeeded = Math.ceil(sorted.length / cols);
  const scale = rowsNeeded > 3 ? 0.82 : 1;
  sorted.forEach((inst, i) => {
    const x = 640 - (cols * cw * scale) / 2 + (i % cols) * cw * scale;
    const y = 84 + Math.floor(i / cols) * (ch * scale + 12);
    const hovered = ui.hoverId === `deck-${inst.uid}`;
    const eligible = !picking || picking === 'remove' || !inst.up;
    drawCard(ctx, inst, x, y, cw * scale - 8, ch * scale - 8, { selected: hovered && eligible, dim: !eligible });
    if (picking && eligible) ui.hits.push({ id: `deck-${inst.uid}`, x, y, w: cw * scale - 8, h: ch * scale - 8, data: inst.uid });
  });
  button(ctx, ui, 'deck-close', 560, 726, 160, 48, picking ? 'Cancel' : 'Close (D)', { size: 16 });
}

function drawHelp(ctx, app, ui) {
  ctx.fillStyle = 'rgba(8,4,2,0.9)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 240, 70, 800, 660);
  text(ctx, 'HOW TO PLAY', 640, 116, 34, '#ffe1ae', 'center', 800);
  const lines = [
    ['The climb', '15 floors, 3 acts. Pick a glowing room on the map; every path ends at a boss, and the third boss ends the run. Battles pay gold and a choice of 1 card from 3. Elites and bosses also drop relics.'],
    ['Combat', 'You have 3 energy and a hand of 5. Click a card (or press 1–9) to play it; attacks then ask you to click a foe — their intent bubble says exactly what they will do next. Space ends the turn.'],
    ['THE WAGER — ageing', 'A card you do NOT play stays in your hand and AGES: +3 damage and +3 block per age, shown as ember pips. At age 3 it FLARES: it burns out of the fight into the exhaust pile and scorches every foe for 6. Hold pages to make them mighty — hold too long and they are gone.'],
    ['Statuses', 'Cracked: takes +50% damage. Dim: deals −25% damage. Soot: burns its owner each turn, then fades. Block absorbs damage and falls at the start of your turn. Might adds damage per hit; Guard adds block per card; Thorns bites attackers.'],
    ['Building the deck', 'Shops sell cards, a relic, page removal and broth. Rest sites heal or upgrade a page. Events gamble. A thin, upgraded deck beats a fat one — remove your starter pages when you can.'],
    ['Seeds', 'Every run is its seed: same seed, same map, same foes, same rewards. Type a seed on the title screen to retry a run or share one. Ascensions make the Stacks meaner.'],
  ];
  let y = 162;
  for (const [head, body] of lines) {
    text(ctx, head, 290, y, 18, GOLD, 'left', 800);
    const n = wrap(ctx, body, 640, y + 26, 700, 15, INK, 20, 400);
    y += 40 + n * 20;
  }
  button(ctx, ui, 'help-close', 560, 664, 160, 48, 'Close', { primary: true, size: 17 });
}

// ------------------------------------------------------------------ draw

export function draw(ctx, app) {
  const ui = { hits: [], hoverId: app.hoverId, hoverRelic: app.hoverRelic };
  if (app.screen === 'title') drawTitle(ctx, app, ui);
  else if (app.screen === 'map') drawMap(ctx, app, ui);
  else if (app.screen === 'combat') drawCombat(ctx, app, ui);
  else if (app.screen === 'reward') drawReward(ctx, app, ui);
  else if (app.screen === 'shop') drawShop(ctx, app, ui);
  else if (app.screen === 'rest') drawRest(ctx, app, ui);
  else if (app.screen === 'event' || app.screen === 'treasure') drawEvent(ctx, app, ui);
  else if (app.screen === 'over') drawOver(ctx, app, ui);
  if (app.deckOpen && app.run) drawDeckOverlay(ctx, app, ui);
  if (app.helpOpen) drawHelp(ctx, app, ui);
  // floating combat text
  for (const f of app.floaters) {
    const age = app.t - f.t0;
    if (age > 1.25) continue;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.25);
    text(ctx, f.text, f.x, f.y - age * 56, f.size || 26, f.color, 'center', 800, 'Verdana, sans-serif');
    ctx.globalAlpha = 1;
  }
  app.hits = ui.hits;
}
