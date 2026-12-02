// Starlight Marina GP — cars: the player's rain-slick arcade physics and the
// rivals that chase the centreline with their own pace and racing line.
import { createSeededRandom } from './config.js';

const ENGINE_ACCEL = 430;
const BRAKE_DECEL = 620;
const REVERSE_ACCEL = 260;
const MAX_SPEED = 540;
const MAX_REVERSE = 140;
const DRAG = 0.35;
const OFFTRACK_DRAG = 1.15;
const PUDDLE_DRAG = 2.4;
const GRIP_DRY = 7.5;
const GRIP_WET = 2.3;
const GRIP_OFFTRACK = 3.6;
const STEER_RATE = 2.6;
const BOOST_ACCEL = 520;
const BOOST_SECONDS = 1.1;

/** A car on the road: position, heading, velocity, and where it sits on the lap. */
export function createCar(spec, start) {
  return {
    name: spec.name,
    driver: spec.driver,
    color: spec.color,
    accent: spec.accent,
    length: spec.length,
    width: spec.width,
    x: start.x,
    y: start.y,
    angle: start.angle,
    vx: 0,
    vy: 0,
    speed: 0,
    trackIndex: start.index ?? 0,
    lapDistance: 0,
    lap: 1,
    finished: false,
    finishTime: 0,
    boostTimer: 0,
    inPuddle: false,
    wetZone: null,
    offTrack: false,
    sliding: false,
    steer: 0,
  };
}

/**
 * One physics step for the player car. Velocity keeps its own direction and the
 * heading pulls it round: on dry road the grip is strong, on a wet stretch the
 * tail steps out and the car slides wide — brake early for the hairpin.
 */
export function stepPlayerCar(car, input, dt, track) {
  const near = track.nearestIndex(car.x, car.y, car.trackIndex);
  car.trackIndex = near.index;
  const lateral = track.lateralAt(car.x, car.y, near.index);
  car.offTrack = Math.abs(lateral) > track.halfWidth;
  const along = trackPointDistance(track, near.index);
  let puddle = null;
  for (const p of track.puddles) {
    const dx = car.x - p.x;
    const dy = car.y - p.y;
    if (dx * dx + dy * dy < p.radius * p.radius) {
      puddle = p;
      break;
    }
  }
  car.inPuddle = puddle !== null;

  car.wetZone = track.isWet(along);
  const grip = car.offTrack ? GRIP_OFFTRACK : car.wetZone ? GRIP_WET : GRIP_DRY;

  // Steering bites harder the faster the car goes, up to a point, then eases off.
  // The heading turns first; the velocity is then re-read against the new
  // heading, so on a wet stretch the car keeps travelling the old way while
  // the nose turns — the tail steps out and the car slides.
  const steerSpeed = Math.hypot(car.vx, car.vy);
  const steerAuthority = Math.min(1, Math.abs(steerSpeed) / 150);
  const steerSign = (car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle)) >= 0 ? 1 : -1;
  car.angle += input.steer * STEER_RATE * steerAuthority * steerSign * dt;
  car.steer = input.steer;

  const fwdX = Math.cos(car.angle);
  const fwdY = Math.sin(car.angle);
  const rightX = -fwdY;
  const rightY = fwdX;
  let forwardSpeed = car.vx * fwdX + car.vy * fwdY;
  let lateralSpeed = car.vx * rightX + car.vy * rightY;

  if (car.boostTimer > 0) {
    car.boostTimer -= dt;
    forwardSpeed += BOOST_ACCEL * dt;
  }
  if (input.throttle) forwardSpeed += ENGINE_ACCEL * dt;
  if (input.brake) {
    forwardSpeed -= (forwardSpeed > 30 ? BRAKE_DECEL : REVERSE_ACCEL) * dt;
  }
  if (!input.throttle && !input.brake) forwardSpeed -= forwardSpeed * 0.12 * dt;

  const drag = DRAG + (car.offTrack ? OFFTRACK_DRAG : 0) + (car.inPuddle ? PUDDLE_DRAG : 0);
  forwardSpeed -= forwardSpeed * drag * dt;
  forwardSpeed = Math.max(-MAX_REVERSE, Math.min(MAX_SPEED + (car.boostTimer > 0 ? 90 : 0), forwardSpeed));

  // Lateral grip: dry road kills the slide, wet road lets it live.
  lateralSpeed *= Math.exp(-grip * dt);
  car.sliding = Math.abs(lateralSpeed) > 55 && Math.abs(forwardSpeed) > 120;

  const nx = Math.cos(car.angle);
  const ny = Math.sin(car.angle);
  car.vx = nx * forwardSpeed + -ny * lateralSpeed;
  car.vy = ny * forwardSpeed + nx * lateralSpeed;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);
  return { lateral, along, puddle };
}

function trackPointDistance(track, index) {
  // Cumulative length is not exposed per sample, so rebuild it from the
  // centreline chord lengths on first use and cache it on the track object.
  if (!track._cum) {
    const cum = new Float64Array(track.count + 1);
    for (let i = 0; i < track.count; i += 1) {
      const a = track.points[i];
      const b = track.points[(i + 1) % track.count];
      cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    track._cum = cum;
  }
  return track._cum[index];
}

/** A boost gate crossed: a short shove and the neon flare timer. */
export function applyBoost(car) {
  car.boostTimer = BOOST_SECONDS;
}

/**
 * One step for a rival: steer toward a point a little way up the road, aim for a
 * pace that eases off through the wet hairpin, and hold a personal racing line.
 */
export function stepRivalCar(car, spec, dt, track, random) {
  const ahead = track.pointAt(car.lapDistance + 170);
  const targetX = ahead.x + Math.sin(spec.offset * 0.021 + car.lapDistance * 0.0011) * spec.offset * 0.4;
  const targetY = ahead.y + Math.cos(spec.offset * 0.017 + car.lapDistance * 0.0009) * spec.offset * 0.4;
  const want = Math.atan2(targetY - car.y, targetX - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const wet = track.isWet(car.lapDistance);
  const cornerSlow = wet ? 0.62 : 1;
  const targetSpeed = MAX_SPEED * spec.pace * cornerSlow * (0.96 + 0.08 * Math.sin(car.lapDistance * 0.004 + spec.pace * 9));
  car.angle += Math.max(-1, Math.min(1, diff * 3.2)) * STEER_RATE * 0.9 * dt;
  const accel = targetSpeed - car.speed;
  car.speed += Math.max(-BRAKE_DECEL, Math.min(ENGINE_ACCEL, accel * 1.4)) * dt;
  car.speed = Math.max(0, Math.min(MAX_SPEED, car.speed));
  car.vx = Math.cos(car.angle) * car.speed;
  car.vy = Math.sin(car.angle) * car.speed;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  const near = track.nearestIndex(car.x, car.y, car.trackIndex);
  car.trackIndex = near.index;
  const prev = car.lapDistance;
  car.lapDistance = trackPointDistance(track, near.index);
  if (prev > track.length * 0.75 && car.lapDistance < track.length * 0.25) {
    car.lap += 1;
  }
  car.sliding = wet !== null && car.speed > 260;
  void random;
  return car;
}
