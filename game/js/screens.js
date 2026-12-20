// screens.js — title, mission cards, pause, results and the crash report.
// One job: every full-screen moment that is not the flying itself.

import { roundRect } from './aircraft.js';

const INK = '#fff6dd';
const GOLD = '#ffcf4d';
const TEAL = '#5ee1dc';

function text(ctx, str, x, y, size, colour = INK, align = 'center', weight = 700) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function shade(ctx, W, H, alpha = 0.42) {
  ctx.fillStyle = `rgba(16,12,34,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

export function drawMenu(ctx, W, H, missions, selected, time) {
  shade(ctx, W, H, 0.34);
  // Title block with a brass rule.
  text(ctx, 'SAFFRON SKIES', W / 2, 92, 76, GOLD, 'center', 800);
  text(ctx, 'R I N G   C O U R I E R   O F   T H E   E M B E R   V A L E', W / 2, 148, 21, TEAL);
  ctx.fillStyle = GOLD;
  ctx.fillRect(W / 2 - 330, 172, 660, 3);
  text(ctx, 'Fly the mail through every brass ring, mind the fuel, and bring her home to runway 36.',
    W / 2, 202, 19, INK);

  // Three sortie cards; the chosen one glows.
  const cardW = 372, cardH = 196, gap = 26;
  const x0 = W / 2 - (cardW * 3 + gap * 2) / 2;
  missions.forEach((m, i) => {
    const x = x0 + i * (cardW + gap), y = 244;
    const active = i === selected;
    ctx.fillStyle = active ? 'rgba(15,85,96,0.92)' : 'rgba(18,24,38,0.82)';
    roundRect(ctx, x, y, cardW, cardH, 16); ctx.fill();
    ctx.strokeStyle = active ? GOLD : 'rgba(255,246,221,0.35)';
    ctx.lineWidth = active ? 3.4 : 1.6;
    roundRect(ctx, x, y, cardW, cardH, 16); ctx.stroke();
    // Mini sky swatch in the sortie's own palette.
    const grad = ctx.createLinearGradient(0, y + 16, 0, y + 74);
    grad.addColorStop(0, m.palette.skyTop);
    grad.addColorStop(1, m.palette.skyLow);
    ctx.fillStyle = grad;
    roundRect(ctx, x + 18, y + 16, cardW - 36, 56, 10); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x + cardW / 2, y + 44, 19, 0, Math.PI * 2); ctx.stroke();
    text(ctx, m.name, x + cardW / 2, y + 98, 25, active ? GOLD : INK, 'center', 800);
    wrapText(ctx, m.brief, x + cardW / 2, y + 128, cardW - 44, 16, INK);
    text(ctx, `${m.rings.length} rings · fuel ${m.fuel} · par ${Math.floor(m.par / 60)}:${String(m.par % 60).padStart(2, '0')}`,
      x + cardW / 2, y + cardH - 20, 14, TEAL);
  });

  // Controls, two honest columns.
  const cy = 492;
  ctx.fillStyle = 'rgba(18,24,38,0.82)';
  roundRect(ctx, W / 2 - 560, cy, 1120, 168, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,77,0.45)'; ctx.lineWidth = 1.6;
  roundRect(ctx, W / 2 - 560, cy, 1120, 168, 16); ctx.stroke();
  const left = [
    ['W / S or wheel', 'throttle up / down'],
    ['↑ ↓ ← → or A D', 'pitch and bank (hold mouse to steer)'],
    ['Q / E', 'rudder left / right'],
    ['B or Space', 'brake · air brake'],
  ];
  const right = [
    ['G · F', 'gear · flaps (slower, steadier landing)'],
    ['C', 'chase / cockpit camera'],
    ['P · R · M', 'pause · restart sortie · mute'],
    ['1 2 3 · Enter', 'pick a sortie · take off'],
  ];
  left.forEach(([k, v], i) => {
    text(ctx, k, W / 2 - 520, cy + 34 + i * 36, 17, GOLD, 'left', 800);
    text(ctx, v, W / 2 - 330, cy + 34 + i * 36, 16, INK, 'left', 400);
  });
  right.forEach(([k, v], i) => {
    text(ctx, k, W / 2 + 40, cy + 34 + i * 36, 17, GOLD, 'left', 800);
    text(ctx, v, W / 2 + 230, cy + 34 + i * 36, 16, INK, 'left', 400);
  });
  const pulse = 0.72 + 0.28 * Math.sin(time * 3.4);
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click a sortie to fly', W / 2, 706, 24, GOLD, 'center', 800);
  ctx.globalAlpha = 1;
  text(ctx, 'Take off north on runway 36 · thread the gold ring · land slow, gear down, into the wind',
    W / 2, 744, 15, '#cdb8e8');
}

function wrapText(ctx, str, cx, y, maxWidth, size, colour) {
  ctx.font = `400 ${size}px "Trebuchet MS", sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      lines.push(line); line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, cx, y + i * (size + 5), size, colour, 'center', 400));
}

export function drawPause(ctx, W, H) {
  shade(ctx, W, H, 0.5);
  text(ctx, 'PAUSED', W / 2, H / 2 - 70, 58, GOLD, 'center', 800);
  text(ctx, 'The mail waits. The wind, politely, does too.', W / 2, H / 2 - 18, 19, INK);
  text(ctx, 'P resume · R restart sortie · Esc back to the hangar', W / 2, H / 2 + 34, 18, TEAL);
}

export function drawResults(ctx, W, H, r) {
  shade(ctx, W, H, 0.46);
  const w = 640, h = 470, x = W / 2 - w / 2, y = H / 2 - h / 2;
  ctx.fillStyle = 'rgba(18,24,38,0.94)';
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 20); ctx.stroke();
  text(ctx, r.title, W / 2, y + 56, 40, GOLD, 'center', 800);
  text(ctx, r.subtitle, W / 2, y + 100, 18, INK);
  const rows = [
    ['Rings threaded', `${r.ringsDone} / ${r.ringsTotal}`, r.ringPoints],
    ['Centre-of-ring bonuses', `${r.centres}`, r.centrePoints],
    ['Landing', r.landingText, r.landingPoints],
    ['Time against par', r.timeText, r.timePoints],
    ['Fuel to spare', `${Math.round(r.fuelLeft)}`, r.fuelPoints],
    ['Damage', `${Math.round(r.damage)}%`, -r.damagePoints],
  ];
  rows.forEach(([name, value, pts], i) => {
    const ry = y + 150 + i * 40;
    text(ctx, name, x + 48, ry, 18, INK, 'left', 400);
    text(ctx, value, x + w - 170, ry, 18, TEAL, 'right');
    text(ctx, `${pts >= 0 ? '+' : ''}${pts}`, x + w - 48, ry, 18, pts >= 0 ? GOLD : '#ff7a6e', 'right', 800);
  });
  ctx.fillStyle = GOLD;
  ctx.fillRect(x + 48, y + 150 + rows.length * 40 - 14, w - 96, 2.5);
  text(ctx, 'TOTAL', x + 48, y + 150 + rows.length * 40 + 22, 22, INK, 'left', 800);
  text(ctx, String(r.total), x + w - 48, y + 150 + rows.length * 40 + 22, 34, GOLD, 'right', 800);
  text(ctx, r.medal, W / 2, y + h - 62, 21, TEAL, 'center', 800);
  text(ctx, 'Enter fly again · Esc hangar', W / 2, y + h - 28, 16, '#cdb8e8');
}

export function drawCrash(ctx, W, H, reason, ringsDone, ringsTotal) {
  shade(ctx, W, H, 0.52);
  text(ctx, 'THE VALE CLAIMS ANOTHER', W / 2, H / 2 - 96, 44, '#ff9a7a', 'center', 800);
  text(ctx, reason, W / 2, H / 2 - 44, 20, INK);
  text(ctx, `Rings threaded before the end: ${ringsDone} / ${ringsTotal}`, W / 2, H / 2 + 2, 18, TEAL);
  text(ctx, 'The mail, miraculously, is fine. The plane needs a week and a hammer.',
    W / 2, H / 2 + 40, 16, '#cdb8e8');
  text(ctx, 'Enter try the sortie again · Esc hangar', W / 2, H / 2 + 92, 19, GOLD, 'center', 800);
}
