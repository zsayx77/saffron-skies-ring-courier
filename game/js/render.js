// render.js — paints the Ember Vale from the chase camera, painter's order.
// One job: sky, terrain mesh, runway, town, trees, rings, clouds, shadow.

import { terrainHeight, groundColour, shadeColour, RUNWAY, isWater } from './world.js';
import { wrapAngle } from './flight.js';

export class Renderer {
  constructor(canvas, trees, buildings, clouds) {
    this.ctx = canvas.getContext('2d');
    this.W = canvas.width; this.H = canvas.height;
    this.trees = trees; this.buildings = buildings; this.clouds = clouds;
    this.F = this.H * 1.02;
  }

  // World point -> screen point (null when behind the camera).
  project(cam, x, y, z) {
    const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
    const sinH = Math.sin(cam.heading), cosH = Math.cos(cam.heading);
    const cx = dx * cosH - dz * sinH;
    const cz = dx * sinH + dz * cosH;
    if (cz < 8) return null;
    return {
      x: this.W / 2 + (cx / cz) * this.F,
      y: this.H * 0.47 + cam.pitch * this.F - (dy / cz) * this.F,
      z: cz,
      scale: this.F / cz,
    };
  }

  drawScene(cam, plane, mission, rings, nextIndex, time) {
    const ctx = this.ctx, pal = mission.palette;
    this.drawSky(cam, pal, time);
    this.drawTerrain(cam, pal, 260, 4300, 0.55);   // far mountain rim
    this.drawTerrain(cam, pal, 58, 1650, 1);        // near patchwork ground
    this.drawRunway(cam, pal, time);
    this.drawObjects(cam, pal, rings, nextIndex, time);
    this.drawClouds(cam, pal, time);
    this.drawPlaneShadow(cam, plane);
  }

  drawSky(cam, pal, time) {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, this.H * 0.72);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.55, pal.skyMid);
    grad.addColorStop(1, pal.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.W, this.H);
    // Sun disc with a warm halo, placed by azimuth against the heading.
    const rel = wrapAngle(pal.sunAz - cam.heading);
    if (Math.abs(rel) < 1.25) {
      const sx = this.W / 2 + Math.tan(rel) * this.F;
      const sy = this.H * 0.47 + cam.pitch * this.F - Math.tan(pal.sunEl) * this.F;
      const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
      halo.addColorStop(0, 'rgba(255,240,200,0.85)');
      halo.addColorStop(0.25, 'rgba(255,205,130,0.35)');
      halo.addColorStop(1, 'rgba(255,205,130,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(sx - 200, sy - 200, 400, 400);
      ctx.fillStyle = pal.sun;
      ctx.beginPath(); ctx.arc(sx, sy, 30, 0, Math.PI * 2); ctx.fill();
    }
    // A few high birds, riding the same wind as the courier.
    ctx.strokeStyle = 'rgba(40,34,60,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 317 + time * 14) % (this.W + 160)) - 80;
      const by = 92 + i * 26 + Math.sin(time * 1.3 + i * 2.1) * 7;
      const flap = Math.sin(time * 6 + i * 1.7) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx, by - 4, bx + 1, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 13, by + flap);
      ctx.stroke();
    }
  }

  drawTerrain(cam, pal, cell, extent, detail) {
    const ctx = this.ctx;
    const ox = Math.round(cam.x / cell) * cell;
    const oz = Math.round(cam.z / cell) * cell;
    const quads = [];
    for (let gx = -extent; gx < extent; gx += cell) {
      for (let gz = -extent; gz < extent; gz += cell) {
        const x0 = ox + gx, z0 = oz + gz;
        const dx = x0 + cell / 2 - cam.x, dz = z0 + cell / 2 - cam.z;
        const dist = Math.hypot(dx, dz);
        if (dist > extent) continue;
        const sinH = Math.sin(cam.heading), cosH = Math.cos(cam.heading);
        if (dx * sinH + dz * cosH < -cell) continue; // behind camera
        quads.push({ x0, z0, dist });
      }
    }
    quads.sort((a, b) => b.dist - a.dist);
    for (const q of quads) {
      const c = cell;
      const h00 = terrainHeight(q.x0, q.z0), h10 = terrainHeight(q.x0 + c, q.z0);
      const h11 = terrainHeight(q.x0 + c, q.z0 + c), h01 = terrainHeight(q.x0, q.z0 + c);
      const p00 = this.project(cam, q.x0, h00, q.z0);
      const p10 = this.project(cam, q.x0 + c, h10, q.z0);
      const p11 = this.project(cam, q.x0 + c, h11, q.z0 + c);
      const p01 = this.project(cam, q.x0, h01, q.z0 + c);
      if (!p00 || !p10 || !p11 || !p01) continue;
      const hAvg = (h00 + h10 + h11 + h01) / 4;
      const slope = (Math.abs(h10 - h00) + Math.abs(h01 - h00)) / c;
      ctx.fillStyle = groundColour(q.x0 + c / 2, q.z0 + c / 2, hAvg, slope, pal);
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y); ctx.lineTo(p10.x, p10.y);
      ctx.lineTo(p11.x, p11.y); ctx.lineTo(p01.x, p01.y);
      ctx.closePath(); ctx.fill();
      if (detail < 1 || q.dist > 750) {
        const fogA = Math.min(0.52, Math.max(0, (q.dist - 900) / 3400));
        if (fogA > 0.02) {
          ctx.fillStyle = `${pal.fog}${fogA.toFixed(3)})`;
          ctx.fill();
        }
      }
    }
  }

  groundQuad(cam, x0, z0, x1, z1, y, colour) {
    const ctx = this.ctx;
    const a = this.project(cam, x0, y, z0), b = this.project(cam, x1, y, z0);
    const c = this.project(cam, x1, y, z1), d = this.project(cam, x0, y, z1);
    if (!a || !b || !c || !d) return;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath(); ctx.fill();
  }

  drawRunway(cam, pal, time) {
    const ctx = this.ctx;
    const { x, z0, z1, halfWidth } = RUNWAY;
    const y = 12.4;
    this.groundQuad(cam, x - halfWidth - 7, z0 - 14, x + halfWidth + 7, z1 + 14, y - 0.2, '#8a7a5c');
    this.groundQuad(cam, x - halfWidth, z0, x + halfWidth, z1, y, '#3c4048');
    // Threshold piano keys and centreline dashes.
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      this.groundQuad(cam, x + i * 5.4 - 1.7, z0 + 8, x + i * 5.4 + 1.7, z0 + 40, y + 0.15, '#f4f1e6');
      this.groundQuad(cam, x + i * 5.4 - 1.7, z1 - 40, x + i * 5.4 + 1.7, z1 - 8, y + 0.15, '#f4f1e6');
    }
    for (let z = z0 + 60; z < z1 - 50; z += 46) {
      this.groundQuad(cam, x - 1.1, z, x + 1.1, z + 24, y + 0.15, '#ffd76a');
    }
    // Edge lights, winking amber along both sides.
    for (let z = z0; z <= z1; z += 50) {
      for (const side of [-1, 1]) {
        const p = this.project(cam, x + side * (halfWidth + 3), y + 1.2, z);
        if (!p) continue;
        const glow = 0.55 + 0.45 * Math.sin(time * 3 + z * 0.05 + side);
        ctx.fillStyle = `rgba(255,190,80,${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.4, p.scale * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Windsack by the apron, honest about the crosswind.
    const sockBase = this.project(cam, x + 52, y, z0 + 70);
    const sockTop = this.project(cam, x + 52, y + 17, z0 + 70);
    if (sockBase && sockTop) {
      ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = Math.max(1.5, sockBase.scale * 0.3);
      ctx.beginPath(); ctx.moveTo(sockBase.x, sockBase.y); ctx.lineTo(sockTop.x, sockTop.y); ctx.stroke();
      const wave = Math.sin(time * 4) * 3;
      ctx.fillStyle = '#ff7a3c';
      ctx.beginPath();
      ctx.moveTo(sockTop.x, sockTop.y);
      ctx.lineTo(sockTop.x + sockTop.scale * 7, sockTop.y + wave * 0.3);
      ctx.lineTo(sockTop.x, sockTop.y + sockTop.scale * 1.7);
      ctx.closePath(); ctx.fill();
    }
  }

  drawObjects(cam, pal, rings, nextIndex, time) {
    const items = [];
    for (const t of this.trees) {
      const d = Math.hypot(t.x - cam.x, t.z - cam.z);
      if (d < 1750) items.push({ kind: 'tree', d, o: t });
    }
    for (const b of this.buildings) {
      const d = Math.hypot(b.x - cam.x, b.z - cam.z);
      if (d < 2600) items.push({ kind: 'building', d, o: b });
    }
    rings.forEach((r, i) => {
      const d = Math.hypot(r.x - cam.x, r.z - cam.z);
      items.push({ kind: 'ring', d, o: r, index: i });
    });
    items.sort((a, b) => b.d - a.d);
    for (const item of items) {
      if (item.kind === 'tree') this.drawTree(cam, pal, item.o);
      else if (item.kind === 'building') this.drawBuilding(cam, pal, item.o, time);
      else this.drawRing(cam, item.o, item.index, nextIndex, time);
    }
  }

  drawTree(cam, pal, t) {
    const ctx = this.ctx;
    const base = this.project(cam, t.x, t.h, t.z);
    const top = this.project(cam, t.x, t.h + t.size, t.z);
    if (!base || !top) return;
    const w = Math.max(1.2, t.size * 0.34 * base.scale);
    ctx.fillStyle = shadeColour(pal.tree, 0.75 + t.tone * 0.55);
    ctx.beginPath();
    ctx.moveTo(base.x - w, base.y);
    ctx.lineTo(top.x, top.y);
    ctx.lineTo(base.x + w, base.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(70,48,30,0.9)';
    ctx.fillRect(base.x - w * 0.12, base.y - w * 0.3, w * 0.24, w * 0.3);
  }

  drawBuilding(cam, pal, b, time) {
    const ctx = this.ctx;
    const hw = b.w / 2, hd = b.d / 2, y0 = b.h, y1 = b.h + b.tall;
    const corners = [
      [b.x - hw, b.z - hd], [b.x + hw, b.z - hd],
      [b.x + hw, b.z + hd], [b.x - hw, b.z + hd],
    ];
    const bot = corners.map(([x, z]) => this.project(cam, x, y0, z));
    const top = corners.map(([x, z]) => this.project(cam, x, y1, z));
    if (bot.some((p) => !p) || top.some((p) => !p)) return;
    const wall = b.tower ? [238, 226, 200] : [196 + b.tone * 40, 168 + b.tone * 30, 140 + b.tone * 26];
    // Two visible walls, chosen by which side the camera sits on.
    const order = [0, 1, 2, 3].sort((i, j) => top[j].z - top[i].z);
    for (let k = 0; k < 4; k++) {
      const i = order[k], j = (i + 1) % 4;
      ctx.fillStyle = shadeColour(wall, k % 2 ? 0.78 : 0.95);
      ctx.beginPath();
      ctx.moveTo(bot[i].x, bot[i].y); ctx.lineTo(bot[j].x, bot[j].y);
      ctx.lineTo(top[j].x, top[j].y); ctx.lineTo(top[i].x, top[i].y);
      ctx.closePath(); ctx.fill();
    }
    // Roof slab, terracotta or slate by the building's own dice.
    ctx.fillStyle = b.roof < 0.5 ? '#b5563c' : '#5d6b7d';
    if (b.tower) ctx.fillStyle = '#8c4a6e';
    ctx.beginPath();
    top.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath(); ctx.fill();
    if (b.tower) {
      const apex = this.project(cam, b.x, y1 + 26, b.z);
      if (apex) {
        ctx.fillStyle = '#6e3a58';
        ctx.beginPath();
        ctx.moveTo(top[0].x, top[0].y); ctx.lineTo(apex.x, apex.y); ctx.lineTo(top[2].x, top[2].y);
        ctx.closePath(); ctx.fill();
        const beacon = 0.5 + 0.5 * Math.sin(time * 2.4);
        ctx.fillStyle = `rgba(255,90,90,${beacon.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(apex.x, apex.y, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Lit windows on the near face when the light goes amber.
    const near = order[3];
    const a = bot[near], bTop = top[near];
    if (a.scale > 0.55) {
      ctx.fillStyle = 'rgba(255,214,120,0.9)';
      const rows = Math.max(2, Math.floor(b.tall / 14));
      for (let r = 0; r < rows; r++) {
        for (let cix = 0; cix < 3; cix++) {
          if ((r * 7 + cix * 3 + Math.floor(b.tone * 10)) % 3 === 0) continue;
          const fx = a.x + (cix - 1) * a.scale * 5.5;
          const fy = a.y + (bTop.y - a.y) * ((r + 0.7) / (rows + 0.4));
          ctx.fillRect(fx - a.scale * 1.1, fy - a.scale * 1.4, a.scale * 2.2, a.scale * 2.8);
        }
      }
    }
  }

  drawRing(cam, ring, index, nextIndex, time) {
    const ctx = this.ctx;
    const centre = this.project(cam, ring.x, ring.y, ring.z);
    if (!centre) return;
    const isNext = index === nextIndex && !ring.done;
    // Beacon pillar so the next ring reads from across the vale.
    if (isNext) {
      const foot = this.project(cam, ring.x, terrainHeight(ring.x, ring.z), ring.z);
      if (foot) {
        const grad = ctx.createLinearGradient(0, centre.y, 0, foot.y);
        grad.addColorStop(0, 'rgba(255,205,80,0.30)');
        grad.addColorStop(1, 'rgba(255,205,80,0)');
        ctx.fillStyle = grad;
        const w = Math.max(3, centre.scale * 3.2);
        ctx.fillRect(centre.x - w / 2, centre.y, w, foot.y - centre.y);
      }
    }
    // The hoop itself: a circle of points in the plane facing the course.
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const p = this.project(cam,
        ring.x + Math.cos(a) * ring.r,
        ring.y + Math.sin(a) * ring.r,
        ring.z);
      if (!p) return;
      pts.push(p);
    }
    const pulse = isNext ? 1 + Math.sin(time * 4.2) * 0.16 : 1;
    const colour = ring.done ? 'rgba(120,230,150,0.55)'
      : isNext ? '#ffcf4d' : 'rgba(94,225,220,0.75)';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isNext ? 'rgba(255,160,40,0.35)' : 'rgba(20,60,80,0.25)';
    ctx.lineWidth = Math.max(3, centre.scale * 3.4 * pulse);
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(1.8, centre.scale * 1.7 * pulse);
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    // Brass pennants on the hoop and its number, readable at a glance.
    for (let i = 0; i < 8; i++) {
      const p = pts[i * 5];
      ctx.fillStyle = ring.done ? '#7ee69a' : isNext ? '#ff9a3c' : '#3fbdb8';
      const s = Math.max(2.5, centre.scale * 2.1);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + s * 1.7, p.y + s * 0.45); ctx.lineTo(p.x, p.y + s);
      ctx.closePath(); ctx.fill();
    }
    if (centre.scale > 0.16) {
      ctx.fillStyle = ring.done ? 'rgba(160,255,190,0.9)' : '#fff6dd';
      ctx.font = `700 ${Math.max(13, centre.scale * 15)}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ring.done ? '✓' : String(index + 1), centre.x, centre.y - ring.r * centre.scale - 16);
    }
    if (ring.flash > 0) {
      ctx.strokeStyle = `rgba(255,240,180,${(ring.flash * 0.8).toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(centre.x, centre.y, ring.r * centre.scale * (1.6 - ring.flash * 0.5), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawClouds(cam, pal, time) {
    const ctx = this.ctx;
    const sorted = [...this.clouds]
      .map((c) => ({ c, d: Math.hypot(c.x - cam.x, c.z - cam.z) }))
      .filter(({ d }) => d < 4200)
      .sort((a, b) => b.d - a.d);
    for (const { c } of sorted) {
      const drift = (time * 4) % 5200;
      const p = this.project(cam, c.x + drift * 0.12, c.y, c.z);
      if (!p) continue;
      const w = c.size * p.scale;
      if (w < 14) continue;
      ctx.fillStyle = 'rgba(255,250,244,0.58)';
      for (let i = 0; i < c.puff; i++) {
        const off = (i - (c.puff - 1) / 2) * w * 0.34;
        const r = w * (0.30 - Math.abs(i - (c.puff - 1) / 2) * 0.055);
        ctx.beginPath();
        ctx.ellipse(p.x + off, p.y + Math.sin(i * 2.3) * r * 0.22, r, r * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(214,196,220,0.22)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + w * 0.10, w * 0.52, w * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlaneShadow(cam, plane) {
    const ctx = this.ctx;
    if (plane.onGround) return;
    const ground = terrainHeight(plane.x, plane.z);
    const p = this.project(cam, plane.x, ground + 0.6, plane.z);
    if (!p) return;
    const alt = Math.max(0, plane.y - ground);
    const fade = Math.max(0.05, 0.42 - alt * 0.0011);
    const w = Math.max(6, p.scale * 13 * (1 + alt * 0.004));
    ctx.fillStyle = `rgba(24,30,26,${fade.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, w, w * 0.30, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isWater(plane.x, plane.z)) {
      ctx.strokeStyle = `rgba(255,255,255,${(fade * 0.8).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, w * 1.25, w * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
