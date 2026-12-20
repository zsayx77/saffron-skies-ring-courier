// main.js — Saffron Skies: states, sortie logic, camera, scoring.
// One job: conduct the other modules; the flying lives in flight.js.

import { MISSIONS, freshRings } from './missions.js';
import { newPlane, stepFlight, isStalled, wrapAngle, headingDeg } from './flight.js';
import { Renderer } from './render.js';
import { drawPlaneChase, drawCockpitFrame } from './aircraft.js';
import { drawHud } from './hud.js';
import { drawMenu, drawPause, drawResults, drawCrash } from './screens.js';
import { Input } from './input.js';
import { SkyAudio } from './audio.js';
import { scatterTrees, townBuildings, scatterClouds, terrainHeight, onRunway } from './world.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const renderer = new Renderer(canvas, scatterTrees(), townBuildings(), scatterClouds());
const input = new Input(canvas);
const audio = new SkyAudio();

const game = {
  state: 'menu',           // menu | flying | paused | results | crashed
  missionIndex: 0,
  mission: MISSIONS[0],
  plane: newPlane(MISSIONS[0]),
  rings: freshRings(MISSIONS[0]),
  nextIndex: 0,
  score: 0, centres: 0,
  elapsed: 0, time: 0,
  cameraMode: 'chase',
  camHeading: 0, camPitch: 0,
  message: '', messageUntil: 0,
  crashReason: '',
  results: null,
  particles: [],
  photoMode: false,
  landedClean: false,
};

function say(text, seconds = 2.6) {
  game.message = text;
  game.messageUntil = game.time + seconds;
}

function startSortie(index) {
  game.missionIndex = index;
  game.mission = MISSIONS[index];
  game.plane = newPlane(game.mission);
  game.rings = freshRings(game.mission);
  game.nextIndex = 0;
  game.score = 0; game.centres = 0;
  game.elapsed = 0;
  game.particles = [];
  game.landedClean = false;
  game.state = 'flying';
  game.camHeading = 0; game.camPitch = 0;
  say(`${game.mission.name} — throttle up with W, rotate at 55 kt`, 3.4);
}

function objectiveText() {
  if (game.nextIndex < game.rings.length) {
    return game.plane.airborneOnce
      ? `Thread ring ${game.nextIndex + 1} of ${game.rings.length}`
      : 'Take off north, then chase the gold ring';
  }
  return 'All rings done — land on runway 36';
}

function targetInfo() {
  if (game.nextIndex < game.rings.length) {
    const r = game.rings[game.nextIndex];
    return { x: r.x, z: r.z, label: `RING ${game.nextIndex + 1}` };
  }
  return { x: 0, z: 40, label: 'RUNWAY 36' };
}

function burst(x, y, z, colour, count = 26) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    game.particles.push({
      x, y, z,
      vx: Math.cos(a) * (6 + Math.random() * 9),
      vy: Math.sin(a) * (6 + Math.random() * 9),
      vz: (Math.random() - 0.5) * 8,
      life: 0.9, colour,
    });
  }
}

// A ring counts when the plane crosses its plane inside the hoop,
// or threads the hoop's heart from any angle.
function checkRing(prev) {
  if (game.nextIndex >= game.rings.length) return;
  const ring = game.rings[game.nextIndex];
  const p = game.plane;
  const crossed = (prev.z - ring.z) * (p.z - ring.z) <= 0 && prev.z !== p.z;
  const radial = Math.hypot(p.x - ring.x, p.y - ring.y);
  const dist3d = Math.hypot(p.x - ring.x, p.y - ring.y, p.z - ring.z);
  if ((crossed && radial < ring.r) || dist3d < ring.r * 0.72) {
    ring.done = true;
    ring.flash = 1;
    const centre = radial < ring.r * 0.36;
    game.score += centre ? 150 : 100;
    if (centre) game.centres++;
    burst(ring.x, ring.y, ring.z, centre ? '#ffcf4d' : '#5ee1dc');
    audio.chime(centre ? 1.25 : 1);
    game.nextIndex++;
    if (game.nextIndex >= game.rings.length) {
      say('Every ring threaded! Bring her home to runway 36', 3.6);
    } else {
      say(centre ? `Dead centre! +150 — ring ${game.nextIndex + 1} next`
        : `Ring threaded +100 — ${game.rings.length - game.nextIndex} to go`, 2.4);
    }
  } else if (crossed && radial < ring.r * 1.45 && !p.onGround) {
    p.damage = Math.min(100, p.damage + 7);
    say('Clipped the hoop! Damage +7%', 2.2);
    audio.thud();
  }
}

function finishSortie() {
  const p = game.plane;
  const ringsDone = game.rings.filter((r) => r.done).length;
  const allRings = ringsDone === game.rings.length;
  const ringPoints = ringsDone * 100;
  const centrePoints = game.centres * 50;
  const landingPoints = game.landedClean ? (p.damage < 5 ? 200 : 120) : 40;
  const timePoints = Math.max(0, Math.round((game.mission.par - game.elapsed) * 1.5));
  const fuelPoints = Math.round(p.fuel * 1.2);
  const damagePoints = Math.round(p.damage * 2.2);
  const total = ringPoints + centrePoints + landingPoints + timePoints + fuelPoints - damagePoints;
  const mins = Math.floor(game.elapsed / 60), secs = Math.floor(game.elapsed % 60);
  game.results = {
    title: allRings ? 'MAIL DELIVERED' : 'HOME, MOSTLY',
    subtitle: allRings
      ? `${game.mission.name} complete — every letter home before supper.`
      : `${game.mission.name} ended with ${game.rings.length - ringsDone} ring(s) unthreaded.`,
    ringsDone, ringsTotal: game.rings.length, ringPoints,
    centres: game.centres, centrePoints,
    landingText: game.landedClean ? (p.damage < 5 ? 'silk' : 'firm') : 'rough field',
    landingPoints,
    timeText: `${mins}:${String(secs).padStart(2, '0')}`,
    timePoints, fuelLeft: p.fuel, fuelPoints,
    damage: p.damage, damagePoints,
    total: Math.max(0, total),
    medal: total >= 1150 ? '★ GOLD COURIER — the vale salutes you'
      : total >= 850 ? '★ SILVER COURIER — a tidy round'
        : total >= 550 ? '★ BRONZE COURIER — the mail got through'
          : 'The postmaster nods, slowly.',
  };
  game.score = game.results.total;
  game.state = 'results';
  audio.chime(1.4);
}

function crash(reason) {
  game.crashReason = reason;
  game.state = 'crashed';
  audio.thud();
  burst(game.plane.x, game.plane.y, game.plane.z, '#ff9a5c', 40);
}

function handleEvents(events) {
  const p = game.plane;
  for (const e of events) {
    if (e === 'takeoff') say('Airborne! Gear up with G, chase the gold ring', 2.8);
    if (e === 'touchdown') {
      audio.thud();
      if (onRunway(p.x, p.z)) {
        game.landedClean = true;
        say(game.nextIndex >= game.rings.length
          ? 'Touchdown! Roll out and brake with B'
          : 'Down on the runway — take off again for the rings', 3);
      } else {
        say('Field landing. Throttle up and climb away, or roll to a stop', 3);
      }
    }
    if (e === 'belly') say('Belly landing! The gear was up — damage taken', 3);
    if (e === 'scrape') { say('Scraped the field! Climb, climb', 2.4); audio.thud(); }
    if (e === 'splash') crash('She ditched in the lake, mailbags and all.');
    if (e === 'crash') {
      crash(p.speed > 68
        ? 'Too fast at the ground — the vale is unforgiving at speed.'
        : Math.abs(p.roll) > 0.65
          ? 'A wingtip caught the earth in the bank.'
          : 'She arrived nose-first. Flare earlier, sink slower.');
    }
  }
}

function warnings() {
  const p = game.plane;
  const list = [];
  if (game.state !== 'flying') return list;
  if (isStalled(p)) list.push({ text: '⚠ STALL — nose down, throttle up', urgent: true });
  const agl = p.y - terrainHeight(p.x, p.z);
  if (!p.onGround && agl < 34 && p.vertical < -6.5) {
    list.push({ text: '⚠ PULL UP — ground rushing', urgent: true });
  }
  if (!p.engineOn && p.airborneOnce) list.push({ text: 'ENGINE OUT — glide her home', urgent: true });
  else if (p.fuel < 16 && p.airborneOnce) list.push({ text: 'LOW FUEL — finish the round soon', urgent: false });
  if (!p.gear && !p.onGround && agl < 55 && p.vertical < -1 && game.nextIndex >= game.rings.length) {
    list.push({ text: 'GEAR UP — press G before touchdown', urgent: false });
  }
  if (p.damage > 68) list.push({ text: 'AIRFRAME HURTING — land gently', urgent: false });
  return list;
}

function stepFlying(dt) {
  const p = game.plane;
  const controls = input.controls();
  const prev = { x: p.x, y: p.y, z: p.z };
  const events = stepFlight(p, controls, game.mission.wind, game.time, dt);
  handleEvents(events);
  if (game.state !== 'flying') return;
  checkRing(prev);
  game.elapsed += dt;
  for (const r of game.rings) r.flash = Math.max(0, r.flash - dt * 1.4);
  // Wingtip vapour in a hard bank.
  if (!p.onGround && Math.abs(p.roll) > 0.55 && p.speed > 46 && Math.random() < 0.75) {
    const side = Math.sign(p.roll);
    game.particles.push({
      x: p.x + Math.cos(p.heading) * side * 11,
      y: p.y - Math.abs(p.roll) * 4,
      z: p.z - Math.sin(p.heading) * side * 11,
      vx: 0, vy: -1, vz: 0, life: 0.7, colour: 'rgba(255,255,255,0.8)',
    });
  }
  // Sortie ends when she rolls to a stop on the ground after flying.
  if (p.onGround && p.airborneOnce && p.speed < 2.5 && p.throttle < 0.12) {
    finishSortie();
  }
  if (p.damage >= 100) crash('The airframe gave up before the pilot did.');
}

function cameraFor(dt) {
  const p = game.plane;
  if (game.state === 'menu') {
    const a = game.time * 0.07;
    return {
      x: Math.sin(a) * 270, y: 118 + Math.sin(game.time * 0.16) * 14,
      z: -60 + Math.cos(a) * 270,
      heading: Math.atan2(0 - Math.sin(a) * 270, 60 - (-60 + Math.cos(a) * 270)),
      pitch: -0.06,
    };
  }
  // Smooth the chase heading so the camera never fights the pilot.
  const dh = wrapAngle(p.heading - game.camHeading);
  game.camHeading = wrapAngle(game.camHeading + dh * Math.min(1, dt * 3.4));
  const targetPitch = p.pitch * 0.55 - 0.045;
  game.camPitch += (targetPitch - game.camPitch) * Math.min(1, dt * 3);
  if (game.cameraMode === 'cockpit') {
    return {
      x: p.x + Math.sin(p.heading) * 3, y: p.y + 3.4,
      z: p.z + Math.cos(p.heading) * 3,
      heading: p.heading, pitch: p.pitch * 0.9,
    };
  }
  const back = 37, up = 8;
  return {
    x: p.x - Math.sin(game.camHeading) * back,
    y: Math.max(terrainHeight(p.x, p.z) + 6, p.y + up),
    z: p.z - Math.cos(game.camHeading) * back,
    heading: game.camHeading,
    pitch: game.camPitch,
  };
}

function drawParticles(cam) {
  for (const pt of game.particles) {
    const s = renderer.project(cam, pt.x, pt.y, pt.z);
    if (!s) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
    ctx.fillStyle = pt.colour;
    ctx.beginPath();
    ctx.arc(s.x, s.y, Math.max(1.6, s.scale * 1.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function handleTaps() {
  for (const code of input.takeTaps()) {
    audio.wake();
    if (code === 'KeyM') audio.muted = !audio.muted;
    if (game.state === 'menu') {
      if (code === 'Digit1') game.missionIndex = 0;
      if (code === 'Digit2') game.missionIndex = 1;
      if (code === 'Digit3') game.missionIndex = 2;
      game.mission = MISSIONS[game.missionIndex];
      game.rings = freshRings(game.mission);
      game.plane = newPlane(game.mission);
      if (code === 'Enter' || code === 'Space') startSortie(game.missionIndex);
    } else if (game.state === 'flying') {
      if (code === 'KeyP' || code === 'Escape') game.state = 'paused';
      if (code === 'KeyR') startSortie(game.missionIndex);
      if (code === 'KeyC') {
        game.cameraMode = game.cameraMode === 'chase' ? 'cockpit' : 'chase';
        say(game.cameraMode === 'cockpit' ? 'Cockpit view — mind the dash' : 'Chase view', 1.6);
      }
      if (code === 'KeyG' && !game.plane.onGround) {
        game.plane.gear = !game.plane.gear;
        say(game.plane.gear ? 'Gear down — three greens' : 'Gear up — cleaner and quicker', 1.6);
      }
      if (code === 'KeyF') {
        game.plane.flaps = (game.plane.flaps + 1) % 3;
        say(`Flaps ${game.plane.flaps}${game.plane.flaps ? ' — slower stall, more drag' : ' up'}`, 1.6);
      }
    } else if (game.state === 'paused') {
      if (code === 'KeyP' || code === 'Enter') game.state = 'flying';
      if (code === 'KeyR') startSortie(game.missionIndex);
      if (code === 'Escape') game.state = 'menu';
    } else if (game.state === 'results' || game.state === 'crashed') {
      if (code === 'Enter' || code === 'Space') startSortie(game.missionIndex);
      if (code === 'Escape') game.state = 'menu';
    }
  }
  const click = input.takeClick();
  if (click) {
    audio.wake();
    if (game.state === 'menu') {
      const cardW = 372, gap = 26;
      const x0 = W / 2 - (cardW * 3 + gap * 2) / 2;
      for (let i = 0; i < 3; i++) {
        const x = x0 + i * (cardW + gap);
        if (click.x >= x && click.x <= x + cardW && click.y >= 244 && click.y <= 440) {
          startSortie(i);
        }
      }
    }
  }
}

// Photo mode (?shot=cover|cockpit|rings|landing|menu): a frozen, framed
// moment of a real sortie, for the hangar wall and the entry screenshots.
function setupPhotoMode(shot) {
  game.photoMode = true;
  const pose = (missionIndex, fields, doneCount, score, elapsed) => {
    game.missionIndex = missionIndex;
    game.mission = MISSIONS[missionIndex];
    game.plane = Object.assign(newPlane(game.mission), fields);
    game.rings = freshRings(game.mission);
    for (let i = 0; i < doneCount; i++) game.rings[i].done = true;
    game.nextIndex = doneCount;
    game.score = score;
    game.elapsed = elapsed;
    game.state = 'flying';
    game.camHeading = game.plane.heading;
    game.camPitch = game.plane.pitch * 0.55 - 0.045;
  };
  if (shot === 'cover') {
    pose(0, {
      x: 118, y: 176, z: 752, heading: 0.50, pitch: 0.07, roll: 0.30,
      speed: 57, throttle: 0.8, fuel: 84, gear: false, onGround: false,
      airborneOnce: true, vertical: 4,
    }, 1, 150, 48);
    say('Ring threaded +100 — 5 to go', 99);
  } else if (shot === 'cockpit') {
    pose(1, {
      x: -612, y: 102, z: 1178, heading: -0.79, pitch: 0.02, roll: -0.16,
      speed: 61, throttle: 0.72, fuel: 52, gear: false, onGround: false,
      airborneOnce: true, vertical: 1,
    }, 2, 300, 74);
    game.cameraMode = 'cockpit';
  } else if (shot === 'rings') {
    pose(2, {
      x: 468, y: 228, z: 948, heading: 2.18, pitch: 0.10, roll: -0.52,
      speed: 66, throttle: 0.86, fuel: 41, gear: false, onGround: false,
      airborneOnce: true, vertical: 6, damage: 12,
    }, 2, 300, 96);
  } else if (shot === 'landing') {
    pose(0, {
      x: 5, y: 64, z: -560, heading: 0.01, pitch: -0.03, roll: 0.05,
      speed: 35, throttle: 0.34, fuel: 38, gear: true, flaps: 2,
      onGround: false, airborneOnce: true, vertical: -2.6,
    }, 6, 900, 138);
    say('All rings done — gear down, flare over the numbers', 99);
  } else {
    game.state = 'menu';
    game.time = 6;
  }
}

const params = new URLSearchParams(location.search);
if (params.has('shot')) setupPhotoMode(params.get('shot'));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  handleTaps();
  if (game.state === 'flying' && !game.photoMode) {
    stepFlying(dt / 2);
    if (game.state === 'flying') stepFlying(dt / 2);
  }
  // Particles drift and fade in every state.
  for (const pt of game.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt;
    pt.life -= dt * 1.1;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);
  if (game.photoMode) game.plane.propAngle += dt * 60;

  const cam = cameraFor(game.photoMode ? 1 : dt);
  renderer.drawScene(cam, game.plane, game.mission, game.rings, game.nextIndex, game.time);
  drawParticles(cam);
  if (game.state !== 'menu') {
    if (game.cameraMode === 'cockpit' && game.state !== 'crashed') {
      drawCockpitFrame(ctx, W, H, game.plane, game.time);
    } else {
      const s = renderer.project(cam, game.plane.x, game.plane.y, game.plane.z);
      if (s) drawPlaneChase(ctx, s.x, s.y, 1.02, game.plane, game.time);
    }
    drawHud(ctx, W, H, {
      plane: game.plane, mission: game.mission, rings: game.rings,
      nextIndex: game.nextIndex, score: game.score, elapsed: game.elapsed,
      objective: objectiveText(), target: targetInfo(),
      warnings: warnings(), time: game.time, cameraMode: game.cameraMode,
      message: game.time < game.messageUntil ? game.message : '',
    });
  }
  if (game.state === 'menu') drawMenu(ctx, W, H, MISSIONS, game.missionIndex, game.time);
  if (game.state === 'paused') drawPause(ctx, W, H);
  if (game.state === 'results') drawResults(ctx, W, H, game.results);
  if (game.state === 'crashed') {
    drawCrash(ctx, W, H, game.crashReason,
      game.rings.filter((r) => r.done).length, game.rings.length);
  }
  audio.engine(game.plane.throttle, game.plane.speed, game.state === 'flying');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for play-testing from the console.
window.saffronSkies = { game, startSortie, headingDeg };
