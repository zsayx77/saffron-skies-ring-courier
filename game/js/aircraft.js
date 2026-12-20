// aircraft.js — the courier herself: saffron wings, teal trim, brass spinner.
// One job: draw the plane in chase view and her nose + dash in cockpit view.

function wing(ctx, side, span, chord, sweep, colour, tipColour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(side * 14, -6);
  ctx.lineTo(side * span, -6 - sweep);
  ctx.lineTo(side * span, -6 - sweep + chord * 0.72);
  ctx.lineTo(side * 20, chord * 0.8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = tipColour;
  ctx.beginPath();
  ctx.moveTo(side * (span - 34), -6 - sweep * 0.86);
  ctx.lineTo(side * span, -6 - sweep);
  ctx.lineTo(side * span, -6 - sweep + chord * 0.72);
  ctx.lineTo(side * (span - 34), -2 - sweep * 0.8 + chord * 0.74);
  ctx.closePath(); ctx.fill();
}

// Chase view: plane centred at (x, y), drawn about 340px across the wings.
export function drawPlaneChase(ctx, x, y, scale, plane, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2.1) * 2.2);
  ctx.rotate(plane.roll * 0.92);
  ctx.scale(scale, scale * (1 - Math.abs(plane.pitch) * 0.35));
  const bounce = plane.bounce * Math.sin(time * 26) * 3;
  ctx.translate(0, bounce);

  // Tailplane and fin first, behind the fuselage.
  wing(ctx, -1, 74, 30, -8, '#e8a13c', '#14707c');
  wing(ctx, 1, 74, 30, -8, '#f2ae45', '#14707c');
  ctx.fillStyle = '#14707c';
  ctx.beginPath();
  ctx.moveTo(-7, 34); ctx.lineTo(0, -34); ctx.lineTo(9, 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = '700 17px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('7', 1, 8);

  // Main wings with aileron hinge lines and roundels.
  wing(ctx, -1, 172, 46, 16, '#f0a63e', '#14707c');
  wing(ctx, 1, 172, 46, 16, '#f7b54e', '#14707c');
  ctx.strokeStyle = 'rgba(120,66,20,0.45)';
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 62, 16); ctx.lineTo(side * 164, 4);
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(side * 118, 2, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14707c';
    ctx.beginPath(); ctx.arc(side * 118, 2, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath(); ctx.arc(side * 118, 2, 4.5, 0, Math.PI * 2); ctx.fill();
    // Flaps droop when asked.
    if (plane.flaps > 0) {
      ctx.fillStyle = '#d98c30';
      ctx.beginPath();
      ctx.moveTo(side * 26, 30);
      ctx.lineTo(side * 86, 22 + plane.flaps * 9);
      ctx.lineTo(side * 86, 32 + plane.flaps * 9);
      ctx.lineTo(side * 26, 40);
      ctx.closePath(); ctx.fill();
    }
  }

  // Fuselage: cream belly, saffron spine, teal cheatline, mail stripe.
  const body = ctx.createLinearGradient(0, -46, 0, 58);
  body.addColorStop(0, '#f7b54e');
  body.addColorStop(0.45, '#fbe3b8');
  body.addColorStop(1, '#e8c491');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.bezierCurveTo(24, -52, 30, -18, 27, 18);
  ctx.bezierCurveTo(24, 48, 13, 62, 0, 64);
  ctx.bezierCurveTo(-13, 62, -24, 48, -27, 18);
  ctx.bezierCurveTo(-30, -18, -24, -52, 0, -58);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,66,20,0.35)';
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#14707c';
  ctx.fillRect(-27, 30, 54, 7);
  ctx.fillStyle = '#c33d54';
  ctx.fillRect(-25, 40, 50, 5);
  ctx.fillStyle = '#5d4326';
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText('SV-7 · POST', 0, 58);

  // Canopy glass with a sky glint and the pilot's scarf.
  const glass = ctx.createLinearGradient(-16, -44, 16, -6);
  glass.addColorStop(0, '#bfe6f2');
  glass.addColorStop(0.5, '#4d84a8');
  glass.addColorStop(1, '#274b66');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -46);
  ctx.bezierCurveTo(16, -42, 19, -22, 15, -4);
  ctx.lineTo(-15, -4);
  ctx.bezierCurveTo(-19, -22, -16, -42, 0, -46);
  ctx.fill();
  ctx.strokeStyle = '#7a4d1e'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-6, -34, 4.5, 9, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c33d54';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(4, -8);
  ctx.quadraticCurveTo(16 + Math.sin(time * 7) * 3, 2, 24 + Math.sin(time * 7 + 1) * 4, 10);
  ctx.stroke();

  // Propeller blur and brass spinner at the nose (top of the drawing).
  const propR = 44 + plane.throttle * 14;
  ctx.fillStyle = `rgba(60,48,40,${0.10 + plane.throttle * 0.13})`;
  ctx.beginPath(); ctx.ellipse(0, -58, propR, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(70,52,36,0.55)';
  ctx.lineWidth = 5;
  const pa = plane.propAngle;
  ctx.beginPath();
  ctx.moveTo(Math.cos(pa) * -propR, -58 + Math.sin(pa) * 9);
  ctx.lineTo(Math.cos(pa) * propR, -58 - Math.sin(pa) * 9);
  ctx.stroke();
  ctx.fillStyle = '#c9973f';
  ctx.beginPath(); ctx.arc(0, -58, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(-2.5, -61, 3, 0, Math.PI * 2); ctx.fill();

  // Exhaust puffs trail with throttle.
  if (plane.throttle > 0.25) {
    for (let i = 0; i < 4; i++) {
      const t = (time * 2.4 + i * 0.27) % 1;
      ctx.fillStyle = `rgba(240,238,235,${(0.34 * (1 - t)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(16 + t * 12, 34 + t * 44, 4 + t * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fixed gear legs and spats, tucked away when retracted.
  if (plane.gear) {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(side * 20, 34); ctx.lineTo(side * 34, 66);
      ctx.stroke();
      ctx.fillStyle = '#14707c';
      ctx.beginPath(); ctx.ellipse(side * 36, 70, 9, 13, side * 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2c2c30';
      ctx.beginPath(); ctx.arc(side * 37, 78, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d8d2c4';
      ctx.beginPath(); ctx.arc(side * 37, 78, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Navigation lights: port red, starboard green, tail strobe.
  const blink = Math.sin(time * 5.2) > 0.55;
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath(); ctx.arc(-172, 6, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3dff7a';
  ctx.beginPath(); ctx.arc(172, 6, 4.5, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(0, 64, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Cockpit view: canopy frame, nose and prop, the dash lives in hud.js.
export function drawCockpitFrame(ctx, W, H, plane, time) {
  // Nose cowling and spinner low in the frame.
  const nose = ctx.createLinearGradient(0, H * 0.62, 0, H);
  nose.addColorStop(0, '#f7b54e');
  nose.addColorStop(1, '#c97f2c');
  ctx.fillStyle = nose;
  ctx.beginPath();
  ctx.moveTo(W * 0.435, H);
  ctx.quadraticCurveTo(W * 0.46, H * 0.70, W * 0.50, H * 0.685);
  ctx.quadraticCurveTo(W * 0.54, H * 0.70, W * 0.565, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#14707c';
  ctx.fillRect(W * 0.465, H * 0.74, W * 0.07, 7);
  // Prop arc across the nose.
  ctx.strokeStyle = `rgba(60,48,40,${0.16 + plane.throttle * 0.2})`;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.685, W * 0.098, H * 0.034, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c9973f';
  ctx.beginPath(); ctx.arc(W / 2, H * 0.685, 13, 0, Math.PI * 2); ctx.fill();
  // Canopy pillars and header, worn teal paint.
  ctx.fillStyle = '#0f5560';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(W * 0.075, 0); ctx.lineTo(W * 0.045, H); ctx.lineTo(0, H);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, 0); ctx.lineTo(W * 0.925, 0); ctx.lineTo(W * 0.955, H); ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, W, H * 0.045);
  // Rear-view mirror with a sliver of sky.
  ctx.fillStyle = '#22303c';
  roundRect(ctx, W * 0.295, H * 0.118, W * 0.09, H * 0.055, 8); ctx.fill();
  ctx.fillStyle = '#9fcbe8';
  roundRect(ctx, W * 0.300, H * 0.123, W * 0.08, H * 0.045, 6); ctx.fill();
  ctx.fillStyle = '#f2ae45';
  ctx.beginPath();
  ctx.moveTo(W * 0.318, H * 0.161); ctx.lineTo(W * 0.34, H * 0.135); ctx.lineTo(W * 0.362, H * 0.161);
  ctx.closePath(); ctx.fill();
  void time;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
