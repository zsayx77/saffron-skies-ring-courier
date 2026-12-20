// flight.js — the little courier plane and how she answers the controls.
// One job: integrate throttle, pitch, roll, yaw, lift, stall, fuel, damage.

import { groundHeight, onRunway, isWater } from './world.js';

export const STALL_SPEED = 24;      // m/s, flaps lower it
export const MAX_SPEED = 92;

export function newPlane(mission) {
  return {
    x: 0, y: 14.2, z: -210,
    heading: 0, pitch: 0, roll: 0, yawRate: 0,
    speed: 0, throttle: 0, vertical: 0,
    fuel: mission.fuel, damage: 0,
    gear: true, flaps: 0, onGround: true, airborneOnce: false,
    engineOn: true, propAngle: 0, bounce: 0,
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function headingDeg(plane) {
  return ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
}
export function stallSpeed(plane) { return STALL_SPEED - plane.flaps * 3.5; }

// controls: {throttleDelta, pitch, roll, yaw, brake} each -1..1-ish.
// Returns events: 'takeoff' | 'touchdown' | 'crash' | 'splash' | 'scrape'.
export function stepFlight(plane, controls, wind, time, dt) {
  const events = [];
  if (plane.engineOn && plane.fuel > 0) {
    plane.throttle = clamp(plane.throttle + controls.throttleDelta * dt * 0.55, 0, 1);
  } else {
    plane.throttle = Math.max(0, plane.throttle - dt * 0.8);
  }
  plane.propAngle += dt * (4 + plane.throttle * 90);

  // Roll answers fast at speed, sluggishly when slow: feel at every speed.
  const authority = clamp(plane.speed / 45, 0.25, 1.15);
  const rollTarget = controls.roll * 1.05;
  plane.roll += (rollTarget - plane.roll) * Math.min(1, dt * 3.2 * authority);
  if (plane.onGround) plane.roll *= Math.max(0, 1 - dt * 6);

  const pitchTarget = controls.pitch * 0.42;
  plane.pitch += (pitchTarget - plane.pitch) * Math.min(1, dt * 2.4 * authority);

  // Bank turns the nose; rudder trims it. Coordinated, like a real wing.
  const turn = Math.tan(clamp(plane.roll, -1.1, 1.1)) * 9.81 / Math.max(26, plane.speed);
  plane.yawRate = plane.onGround
    ? controls.yaw * 0.35 * clamp(plane.speed / 18, 0, 1)
    : turn + controls.yaw * 0.22;
  plane.heading = wrapAngle(plane.heading + plane.yawRate * dt);

  // Speed: thrust against drag, gravity along the flight path, flap/gear drag.
  const thrust = plane.throttle * 13.2 * (plane.engineOn && plane.fuel > 0 ? 1 : 0);
  const drag = 0.0024 * plane.speed * plane.speed
    + plane.flaps * 0.9 + (plane.gear && !plane.onGround ? 0.55 : 0)
    + Math.abs(plane.roll) * 0.5;
  const slopePull = -Math.sin(plane.pitch) * 9.81 * (plane.onGround ? 0 : 1);
  plane.speed = clamp(plane.speed + (thrust - drag + slopePull) * dt, 0, MAX_SPEED);
  if (controls.brake && plane.onGround) plane.speed = Math.max(0, plane.speed - dt * 14);
  if (controls.brake && !plane.onGround) plane.speed = Math.max(18, plane.speed - dt * 6);

  // Fuel burns with throttle; an empty tank turns her into a glider.
  if (plane.engineOn) {
    plane.fuel = Math.max(0, plane.fuel - dt * (0.06 + plane.throttle * plane.throttle * 0.42));
    if (plane.fuel <= 0) plane.engineOn = false;
  }

  // Vertical: lift from speed and pitch, stall drops the nose and the plane.
  const flying = plane.speed > stallSpeed(plane);
  let climb;
  if (plane.onGround) {
    climb = 0;
    if (flying && plane.pitch > 0.06 && plane.throttle > 0.45) {
      plane.onGround = false;
      plane.airborneOnce = true;
      events.push('takeoff');
      climb = 3.5;
    }
  } else if (flying) {
    climb = Math.sin(plane.pitch) * plane.speed * 0.92
      - Math.max(0, 30 - plane.speed) * 0.10
      - Math.abs(plane.roll) * 1.6;
  } else {
    climb = -6.5 - (stallSpeed(plane) - plane.speed) * 0.35; // stalled: sink
    plane.pitch += (-0.30 - plane.pitch) * Math.min(1, dt * 1.8);
  }
  plane.vertical += (climb - plane.vertical) * Math.min(1, dt * 2.2);

  // Wind plus a breathing gust, stronger in the storm sortie.
  const gust = Math.sin(time * 0.7) * wind.gust + Math.sin(time * 1.9 + 2) * wind.gust * 0.4;
  const wx = plane.onGround ? 0 : wind.x + gust;
  const wz = plane.onGround ? 0 : wind.z + gust * 0.5;

  plane.x += (Math.sin(plane.heading) * Math.cos(plane.pitch) * plane.speed + wx) * dt;
  plane.z += (Math.cos(plane.heading) * Math.cos(plane.pitch) * plane.speed + wz) * dt;
  plane.y += plane.vertical * dt;

  // Ground contact: runway landing, field scrape, water, or a proper crash.
  const ground = groundHeight(plane.x, plane.z);
  const floorY = ground + 2.2;
  if (plane.y <= floorY) {
    const sink = -plane.vertical;
    if (isWater(plane.x, plane.z) && plane.speed > 16) {
      events.push('splash');
    } else if (!plane.onGround && (sink > 7.5 || Math.abs(plane.roll) > 0.65 || plane.speed > 68)) {
      events.push('crash');
    } else if (!plane.onGround && !onRunway(plane.x, plane.z) && sink > 4.2) {
      plane.damage = Math.min(100, plane.damage + 26);
      events.push('scrape');
      plane.y = floorY; plane.vertical = Math.abs(plane.vertical) * 0.25;
      plane.speed *= 0.72; plane.bounce = 1;
    } else {
      if (!plane.onGround && plane.airborneOnce) {
        if (sink > 3.4) plane.damage = Math.min(100, plane.damage + (sink - 3.4) * 9);
        if (!plane.gear) { plane.damage = Math.min(100, plane.damage + 30); events.push('belly'); }
        events.push('touchdown');
      }
      plane.onGround = true;
      plane.y = floorY;
      plane.vertical = 0;
      plane.pitch *= Math.max(0, 1 - dt * 5);
      plane.speed = Math.max(0, plane.speed - dt * (onRunway(plane.x, plane.z) ? 2.2 : 7));
    }
  } else if (plane.y > floorY + 1.2) {
    plane.onGround = false;
  }
  plane.bounce = Math.max(0, plane.bounce - dt * 2.5);
  return events;
}

export function isStalled(plane) {
  return !plane.onGround && plane.speed <= stallSpeed(plane) + 1.5;
}
