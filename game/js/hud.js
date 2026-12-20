// hud.js — instruments that look flown: tapes, compass, gauges, minimap.
// One job: everything the pilot reads, plus menu / pause / results screens.

import { headingDeg, stallSpeed, wrapAngle } from './flight.js';
import { roundRect } from './aircraft.js';
import { RUNWAY, TOWN } from './world.js';

const INK = '#fff6dd';
const PANEL = 'rgba(18,24,38,0.72)';
const GOLD = '#ffcf4d';
const TEAL = '#5ee1dc';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,77,0.5)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, r); ctx.stroke();
}

function label(ctx, text, x, y, size = 13, colour = '#cdb8e8', align = 'center') {
  ctx.fillStyle = colour;
  ctx.font = `700 ${size}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function bigValue(ctx, text, x, y, size = 30, colour = INK) {
  ctx.fillStyle = colour;
  ctx.font = `800 ${size}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

// Vertical tape (airspeed knots / altitude feet) with a moving ladder.
function tape(ctx, x, y, w, h, value, step, title, unit, dangerBelow = null) {
  panel(ctx, x, y, w, h);
  label(ctx, title, x + w / 2, y + 16, 12, GOLD);
  const midY = y + h / 2 + 8;
  const pxPer = h / (step * 6);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 4, y + 26, w - 8, h - 62); ctx.clip();
  const first = Math.floor((value - step * 3.4) / step) * step;
  for (let v = first; v < value + step * 3.6; v += step) {
    if (v < 0) continue;
    const ty = midY - (v - value) * pxPer;
    ctx.strokeStyle = dangerBelow !== null && v < dangerBelow ? '#ff7a6e' : 'rgba(255,246,221,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + w - 20, ty); ctx.lineTo(x + w - 8, ty); ctx.stroke();
    label(ctx, String(Math.round(v)), x + w / 2 - 8, ty, 14, INK);
  }
  ctx.restore();
  // Current-value window with a pointer.
  ctx.fillStyle = '#0f5560';
  roundRect(ctx, x + 6, midY - 17, w - 12, 34, 7); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
  roundRect(ctx, x + 6, midY - 17, w - 12, 34, 7); ctx.stroke();
  bigValue(ctx, String(Math.round(value)), x + w / 2, midY + 1, 24);
  label(ctx, unit, x + w / 2, y + h - 14, 11, TEAL);
}

function compass(ctx, W, plane) {
  const w = 430, x = W / 2 - w / 2, y = 14, h = 46;
  panel(ctx, x, y, w, h);
  const hdg = headingDeg(plane);
  const pxPerDeg = w / 110;
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 6, y + 4, w - 12, h - 8); ctx.clip();
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = Math.floor((hdg - 60) / 15) * 15; d < hdg + 62; d += 15) {
    const norm = ((d % 360) + 360) % 360;
    const tx = W / 2 + (d - hdg) * pxPerDeg;
    ctx.strokeStyle = 'rgba(255,246,221,0.8)';
    ctx.lineWidth = norm % 45 === 0 ? 3 : 1.6;
    ctx.beginPath(); ctx.moveTo(tx, y + h - 16); ctx.lineTo(tx, y + h - 7); ctx.stroke();
    if (names[norm]) label(ctx, names[norm], tx, y + 17, 17, norm === 0 ? GOLD : INK);
    else if (norm % 30 === 0) label(ctx, String(norm / 10).padStart(2, '0'), tx, y + 16, 12, '#cdb8e8');
  }
  ctx.restore();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, y + h - 2); ctx.lineTo(W / 2 + 8, y + h - 2); ctx.lineTo(W / 2, y + h - 13);
  ctx.closePath(); ctx.fill();
  bigValue(ctx, `${String(Math.round(hdg) % 360).padStart(3, '0')}°`, W / 2, y + h + 20, 20, GOLD);
}

function gauge(ctx, cx, cy, r, frac, title, valueText, colour) {
  ctx.fillStyle = '#141c2c';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,77,0.65)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i >= 8 ? '#ff7a6e' : 'rgba(255,246,221,0.8)';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
    ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * r * 0.18, cy - Math.sin(na) * r * 0.18);
  ctx.lineTo(cx + Math.cos(na) * (r - 12), cy + Math.sin(na) * (r - 12));
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
  label(ctx, title, cx, cy + r * 0.52, 11, TEAL);
  label(ctx, valueText, cx, cy - r * 0.42, 14, INK);
}

function artificialHorizon(ctx, cx, cy, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.roll);
  const pitchPx = plane.pitch * r * 1.5;
  ctx.fillStyle = '#4d84a8';
  ctx.fillRect(-r * 1.6, -r * 1.6 + pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(-r * 1.6, pitchPx, r * 3.2, r * 1.6);
  ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-r * 1.6, pitchPx); ctx.lineTo(r * 1.6, pitchPx); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,221,0.65)'; ctx.lineWidth = 1.6;
  for (const d of [-2, -1, 1, 2]) {
    const wHalf = d % 2 === 0 ? r * 0.42 : r * 0.26;
    ctx.beginPath();
    ctx.moveTo(-wHalf, pitchPx + d * r * 0.26);
    ctx.lineTo(wHalf, pitchPx + d * r * 0.26);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,207,77,0.8)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  // Fixed aircraft symbol.
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy); ctx.lineTo(cx - r * 0.22, cy);
  ctx.lineTo(cx - r * 0.22, cy + r * 0.14);
  ctx.moveTo(cx + r * 0.62, cy); ctx.lineTo(cx + r * 0.22, cy);
  ctx.lineTo(cx + r * 0.22, cy + r * 0.14);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
}

function bar(ctx, x, y, w, frac, colour, title, valueText) {
  label(ctx, title, x, y, 12, TEAL, 'left');
  label(ctx, valueText, x + w, y, 12, INK, 'right');
  ctx.fillStyle = 'rgba(255,246,221,0.16)';
  roundRect(ctx, x, y + 9, w, 11, 5); ctx.fill();
  ctx.fillStyle = colour;
  if (frac > 0.01) { roundRect(ctx, x, y + 9, Math.max(11, w * Math.min(1, frac)), 11, 5); ctx.fill(); }
}

function minimap(ctx, x, y, size, plane, rings, nextIndex) {
  panel(ctx, x, y, size, size);
  const toMap = (wx, wz) => [
    x + size / 2 + (wx / 2600) * size,
    y + size / 2 - ((wz - 500) / 2600) * size,
  ];
  ctx.save();
  roundRect(ctx, x + 3, y + 3, size - 6, size - 6, 10); ctx.clip();
  ctx.fillStyle = 'rgba(70,120,80,0.55)';
  ctx.fillRect(x, y, size, size);
  const [lx, ly] = toMap(-720, 1150);
  ctx.fillStyle = 'rgba(64,140,196,0.85)';
  ctx.beginPath(); ctx.ellipse(lx, ly, size * 0.16, size * 0.11, 0, 0, Math.PI * 2); ctx.fill();
  const [tx, ty] = toMap(TOWN.x, TOWN.z);
  ctx.fillStyle = 'rgba(240,220,180,0.9)';
  ctx.fillRect(tx - 7, ty - 7, 14, 14);
  label(ctx, 'TOWN', tx, ty - 15, 9, INK);
  const [r0x, r0y] = toMap(RUNWAY.x, RUNWAY.z0);
  const [r1x, r1y] = toMap(RUNWAY.x, RUNWAY.z1);
  ctx.strokeStyle = '#f4f1e6'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(r0x, r0y); ctx.lineTo(r1x, r1y); ctx.stroke();
  label(ctx, 'RWY 36', r1x + 26, r1y, 9, INK);
  rings.forEach((r, i) => {
    const [rx, ry] = toMap(r.x, r.z);
    ctx.strokeStyle = r.done ? '#7ee69a' : i === nextIndex ? GOLD : TEAL;
    ctx.lineWidth = i === nextIndex ? 3.4 : 2.2;
    ctx.beginPath(); ctx.arc(rx, ry, i === nextIndex ? 8 : 6, 0, Math.PI * 2); ctx.stroke();
    label(ctx, String(i + 1), rx, ry + 1, 10, INK);
  });
  const [px, py] = toMap(plane.x, plane.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.heading);
  ctx.fillStyle = '#ffcf4d';
  ctx.beginPath();
  ctx.moveTo(0, -10); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  label(ctx, 'N ↑', x + size - 28, y + 15, 11, GOLD);
}

export function drawHud(ctx, W, H, s) {
  const plane = s.plane;
  compass(ctx, W, plane);
  const knots = plane.speed * 1.944;
  const feet = Math.max(0, (plane.y - 12) * 3.281);
  tape(ctx, 18, H * 0.30, 104, 300, knots, 20, 'AIRSPEED', 'KNOTS', stallSpeed(plane) * 1.944);
  tape(ctx, W - 122, H * 0.30, 104, 300, feet, 200, 'ALTITUDE', 'FEET');
  // Vertical speed beside the altimeter.
  const vsi = plane.vertical * 196.85;
  panel(ctx, W - 122, H * 0.30 + 312, 104, 54);
  label(ctx, 'CLIMB', W - 70, H * 0.30 + 328, 11, TEAL);
  bigValue(ctx, `${vsi >= 0 ? '+' : ''}${Math.round(vsi / 10) * 10}`, W - 70, H * 0.30 + 350, 19,
    vsi < -700 ? '#ff7a6e' : INK);

  // Mission card, top left.
  panel(ctx, 18, 14, 330, 118);
  label(ctx, s.mission.name.toUpperCase(), 36, 38, 19, GOLD, 'left');
  label(ctx, s.objective, 36, 66, 15, INK, 'left');
  const done = s.rings.filter((r) => r.done).length;
  const dotGap = s.rings.length > 6 ? 27 : 34;
  for (let i = 0; i < s.rings.length; i++) {
    ctx.strokeStyle = s.rings[i].done ? '#7ee69a' : i === s.nextIndex ? GOLD : 'rgba(94,225,220,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(48 + i * dotGap, 102, 10, 0, Math.PI * 2); ctx.stroke();
    label(ctx, s.rings[i].done ? '✓' : String(i + 1), 48 + i * dotGap, 103, 11, INK);
  }
  label(ctx, `${done}/${s.rings.length} rings`, 330, 102, 13, TEAL, 'right');

  // Score and clock, top right.
  panel(ctx, W - 248, 14, 230, 92);
  label(ctx, 'SCORE', W - 224, 38, 12, TEAL, 'left');
  bigValue(ctx, String(s.score), W - 140, 62, 34, GOLD);
  const mins = Math.floor(s.elapsed / 60), secs = Math.floor(s.elapsed % 60);
  label(ctx, `TIME ${mins}:${String(secs).padStart(2, '0')} · PAR ${Math.floor(s.mission.par / 60)}:${String(s.mission.par % 60).padStart(2, '0')}`,
    W - 133, 92, 13, INK);

  // Bottom instrument cluster: horizon, throttle, fuel, damage, gear/flaps.
  const baseY = H - 158;
  panel(ctx, W / 2 - 330, baseY, 660, 142);
  artificialHorizon(ctx, W / 2 - 238, baseY + 71, 56, plane);
  gauge(ctx, W / 2 - 108, baseY + 66, 46, plane.throttle, 'THROTTLE',
    `${Math.round(plane.throttle * 100)}%`, GOLD);
  gauge(ctx, W / 2 + 2, baseY + 66, 46, plane.fuel / 100, 'FUEL',
    `${Math.round(plane.fuel)}`, plane.fuel < 18 ? '#ff7a6e' : TEAL);
  gauge(ctx, W / 2 + 112, baseY + 66, 46, plane.damage / 100, 'DAMAGE',
    `${Math.round(plane.damage)}%`, plane.damage > 55 ? '#ff7a6e' : '#ffb066');
  // Gear and flap lamps.
  const lamp = (x, yOff, on, text, colour) => {
    ctx.fillStyle = on ? colour : 'rgba(255,246,221,0.14)';
    roundRect(ctx, x, baseY + yOff, 82, 28, 7); ctx.fill();
    label(ctx, text, x + 41, baseY + yOff + 15, 13, on ? '#14202e' : '#8d84a8');
  };
  lamp(W / 2 + 192, 24, plane.gear, plane.gear ? 'GEAR DN' : 'GEAR UP', '#7ee69a');
  lamp(W / 2 + 192, 60, plane.flaps > 0, `FLAPS ${plane.flaps}`, '#ffcf4d');
  ctx.fillStyle = plane.engineOn ? '#7ee69a' : '#ff7a6e';
  roundRect(ctx, W / 2 + 192, baseY + 96, 82, 26, 7); ctx.fill();
  label(ctx, plane.engineOn ? 'ENGINE' : 'GLIDING', W / 2 + 233, baseY + 110, 12, '#14202e');

  minimap(ctx, W - 196, H - 196, 178, plane, s.rings, s.nextIndex);

  // Objective arrow: bearing to the next ring (or home runway) off the nose.
  if (s.target) {
    const bearing = Math.atan2(s.target.x - plane.x, s.target.z - plane.z);
    const rel = wrapAngle(bearing - plane.heading);
    const dist = Math.hypot(s.target.x - plane.x, s.target.z - plane.z);
    const ax = W / 2, ay = 118;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(rel);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(0, -17); ctx.lineTo(11, 9); ctx.lineTo(0, 3); ctx.lineTo(-11, 9);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    label(ctx, `${s.target.label} · ${Math.round(dist)} m`, ax, ay + 30, 15, GOLD);
  }

  // Warnings stack under the compass, flashing when it matters.
  let wy = 168;
  for (const warning of s.warnings) {
    const flash = warning.urgent && Math.sin(s.time * 7) > 0;
    ctx.fillStyle = flash ? 'rgba(190,40,40,0.92)' : 'rgba(120,60,20,0.88)';
    roundRect(ctx, W / 2 - 150, wy, 300, 34, 8); ctx.fill();
    label(ctx, warning.text, W / 2, wy + 18, 17, '#fff6dd');
    wy += 42;
  }
  if (s.message) {
    ctx.fillStyle = 'rgba(15,85,96,0.88)';
    roundRect(ctx, W / 2 - 260, H * 0.30, 520, 46, 12); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    roundRect(ctx, W / 2 - 260, H * 0.30, 520, 46, 12); ctx.stroke();
    label(ctx, s.message, W / 2, H * 0.30 + 24, 21, INK);
  }
  label(ctx, s.cameraMode === 'cockpit' ? 'COCKPIT · C chase' : 'CHASE · C cockpit',
    70, H - 24, 12, 'rgba(255,246,221,0.75)', 'left');
}
