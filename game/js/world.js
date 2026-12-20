// world.js — the Ember Vale: deterministic heightfield, runway, town, trees.
// One job: describe the ground every other module flies over.

export const RUNWAY = { x: 0, z0: -260, z1: 340, halfWidth: 22, headingDeg: 360 };
export const TOWN = { x: 520, z: 780 };
export const LAKE = { x: -720, z: 1150, rx: 430, rz: 300 };

function hash2(ix, iz) {
  let n = (ix * 374761393 + iz * 668265263) | 0;
  n = (n ^ (n >> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

export function smoothNoise(x, z, cell) {
  const ix = Math.floor(x / cell), iz = Math.floor(z / cell);
  const fx = x / cell - ix, fz = z / cell - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function smoothstep(a, b, v) { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); }

// Rolling farmland in the middle, a mountain rim far out, a lake basin west.
export function terrainHeight(x, z) {
  const dist = Math.hypot(x, z - 500);
  let h = 14
    + 46 * smoothNoise(x, z, 620)
    + 18 * smoothNoise(x + 900, z - 400, 210)
    + 5 * smoothNoise(x - 300, z + 700, 70);
  const rim = smoothstep(2100, 3600, dist);
  h += rim * rim * (340 + 260 * smoothNoise(x, z, 480));
  const lakeD = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  h = h * smoothstep(0.55, 1.25, lakeD) + 1.5 * (1 - smoothstep(0.55, 1.25, lakeD));
  // Flatten the airfield and the town shelf so buildings and wheels sit level.
  const field = 1 - smoothstep(90, 420, Math.hypot(x - RUNWAY.x, z - 40));
  h = h * (1 - field) + 12 * field;
  const town = 1 - smoothstep(120, 460, Math.hypot(x - TOWN.x, z - TOWN.z));
  h = h * (1 - town) + 26 * town;
  return h;
}

export function isWater(x, z) {
  const d = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  return d < 0.92 && terrainHeight(x, z) < 4.2;
}

export function onRunway(x, z) {
  return Math.abs(x - RUNWAY.x) <= RUNWAY.halfWidth && z >= RUNWAY.z0 && z <= RUNWAY.z1;
}

export function groundHeight(x, z) {
  if (onRunway(x, z)) return 12;
  return terrainHeight(x, z);
}

// Ground colour by height, slope, patchwork fields and shoreline.
export function groundColour(x, z, h, slope, palette) {
  if (h < 4.2 && isWater(x, z)) return palette.water;
  if (h < 6) return palette.sand;
  const cell = 150;
  const fieldId = hash2(Math.floor(x / cell), Math.floor(z / cell));
  const nearField = smoothstep(1500, 500, Math.hypot(x, z - 500));
  let base;
  if (h > 210) base = palette.rock;
  else if (h > 130) base = palette.highland;
  else if (fieldId < 0.30) base = palette.fieldA;
  else if (fieldId < 0.55) base = palette.fieldB;
  else if (fieldId < 0.78) base = palette.meadow;
  else base = palette.fieldC;
  if (nearField < 0.35 && h <= 130) base = palette.meadow;
  const shade = Math.max(0.55, Math.min(1.18, 1 - slope * 0.9 + (h - 40) * 0.0012));
  return shadeColour(base, shade);
}

export function shadeColour(rgb, f) {
  const r = Math.min(255, Math.round(rgb[0] * f));
  const g = Math.min(255, Math.round(rgb[1] * f));
  const b = Math.min(255, Math.round(rgb[2] * f));
  return `rgb(${r},${g},${b})`;
}

// Deterministic scatter: pine trees on the slopes, houses in the town grid.
export function scatterTrees() {
  const trees = [];
  for (let i = 0; i < 900; i++) {
    const x = (hash2(i, 11) - 0.5) * 4200;
    const z = hash2(i, 23) * 4200 - 900;
    if (Math.abs(x) < 120 && z > -420 && z < 520) continue;
    if (Math.hypot(x - TOWN.x, z - TOWN.z) < 230) continue;
    const h = terrainHeight(x, z);
    if (h < 7 || h > 190 || isWater(x, z)) continue;
    trees.push({ x, z, h, size: 9 + hash2(i, 37) * 9, tone: hash2(i, 41) });
  }
  return trees;
}

export function townBuildings() {
  const blocks = [];
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      if (gx === 0 || gz === 0) continue; // main streets stay open
      const seed = gx * 31 + gz * 57;
      const x = TOWN.x + gx * 62 + (hash2(seed, 3) - 0.5) * 14;
      const z = TOWN.z + gz * 62 + (hash2(seed, 5) - 0.5) * 14;
      blocks.push({
        x, z, h: terrainHeight(x, z),
        w: 22 + hash2(seed, 7) * 16,
        d: 22 + hash2(seed, 9) * 16,
        tall: 16 + hash2(seed, 13) * 42,
        tone: hash2(seed, 17),
        roof: hash2(seed, 19),
      });
    }
  }
  // The clock tower the couriers navigate by.
  blocks.push({ x: TOWN.x, z: TOWN.z, h: terrainHeight(TOWN.x, TOWN.z), w: 20, d: 20, tall: 96, tone: 0.9, roof: 0.1, tower: true });
  return blocks;
}

export function scatterClouds() {
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({
      x: (hash2(i, 61) - 0.5) * 5200,
      z: hash2(i, 67) * 5200 - 1200,
      y: 330 + hash2(i, 71) * 190,
      size: 130 + hash2(i, 73) * 220,
      puff: 3 + Math.floor(hash2(i, 79) * 3),
    });
  }
  return clouds;
}
