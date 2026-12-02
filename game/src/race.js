// Starlight Marina GP — the race itself: countdown, laps, checkpoints, the
// finish line, timing, and where everybody stands.
import { COUNTDOWN_SECONDS, PLAYER_CAR, RIVALS, TOTAL_LAPS, createSeededRandom } from './config.js';
import { applyBoost, createCar, stepPlayerCar, stepRivalCar } from './car.js';

const CHECKPOINTS = [0.25, 0.5, 0.75];

/** Fresh race: player on the grid, rivals staggered ahead, clock at zero. */
export function createRace(track, seed) {
  const start = track.pointAt(0);
  const ahead = track.pointAt(120);
  const startAngle = Math.atan2(ahead.y - start.y, ahead.x - start.x);
  const player = createCar(PLAYER_CAR, { x: start.x, y: start.y, angle: startAngle, index: start.index });
  const random = createSeededRandom(seed);
  const rivals = RIVALS.map((spec, i) => {
    const spot = track.pointAt(120 + i * 95);
    const car = createCar(spec, { x: spot.x, y: spot.y, angle: spot.angle, index: spot.index });
    car.lapDistance = 120 + i * 95;
    return car;
  });
  return {
    track,
    state: 'title',
    countdown: COUNTDOWN_SECONDS,
    raceTime: 0,
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    bestLap: 0,
    checkpoints: [false, false, false],
    player,
    rivals,
    random,
    prevAlong: 0,
    totalDistance: 0,
    boostFlash: 0,
    lastGate: '',
    message: '',
    messageTimer: 0,
    results: null,
    paused: false,
  };
}

function totalProgress(car, track) {
  return (car.lap - 1) * track.length + car.lapDistance;
}

/** Where the player stands: 1st, 2nd, 3rd or 4th, by total distance covered. */
export function playerPosition(race) {
  const mine = totalProgress(race.player, race.track);
  let place = 1;
  for (const rival of race.rivals) {
    if (totalProgress(rival, race.track) > mine) place += 1;
  }
  return place;
}

function setMessage(race, text, seconds) {
  race.message = text;
  race.messageTimer = seconds;
}

/** Start the countdown from the title screen. */
export function startRace(race) {
  race.state = 'countdown';
  race.countdown = COUNTDOWN_SECONDS;
  race.raceTime = 0;
  race.lap = 1;
  race.lapStart = 0;
  race.lapTimes = [];
  race.bestLap = 0;
  race.checkpoints = [false, false, false];
  race.results = null;
  race.prevAlong = 0;
  race.totalDistance = 0;
}

/** Put the player back on the grid for another run. */
export function resetRace(race) {
  const fresh = createRace(race.track, 7);
  Object.assign(race, fresh);
  race.state = 'title';
}

function crossStartLine(race, prevAlong, nextAlong) {
  const length = race.track.length;
  if (prevAlong > length * 0.75 && nextAlong < length * 0.25) {
    if (race.checkpoints.every(Boolean)) {
      const lapTime = race.raceTime - race.lapStart;
      race.lapTimes.push(lapTime);
      if (race.bestLap === 0 || lapTime < race.bestLap) race.bestLap = lapTime;
      race.lap += 1;
      race.player.lap = race.lap;
      race.lapStart = race.raceTime;
      race.checkpoints = [false, false, false];
      if (race.lap > TOTAL_LAPS) {
        finishRace(race);
        return true;
      }
      setMessage(race, race.lap === TOTAL_LAPS ? 'FINAL LAP' : `LAP ${race.lap}`, 2);
    } else {
      setMessage(race, 'MISSED A CHECKPOINT — LAP NOT COUNTED', 2);
    }
  }
  return false;
}

function finishRace(race) {
  race.state = 'finished';
  race.player.finished = true;
  race.player.finishTime = race.raceTime;
  const entries = [{ name: race.player.name, driver: race.player.driver, time: race.raceTime, me: true }];
  const playerTotal = totalProgress(race.player, race.track);
  for (const rival of race.rivals) {
    const gap = playerTotal - totalProgress(rival, race.track);
    const time = race.raceTime + gap / Math.max(120, rival.speed);
    entries.push({ name: rival.name, driver: rival.driver, time, me: false });
  }
  entries.sort((a, b) => a.time - b.time);
  race.results = {
    order: entries,
    playerPlace: entries.findIndex((e) => e.me) + 1,
    totalTime: race.raceTime,
    bestLap: race.bestLap,
    lapTimes: [...race.lapTimes],
  };
}

/** One fixed step of the race. `input` is { throttle, brake, steer } while racing. */
export function stepRace(race, input, dt) {
  if (race.messageTimer > 0) race.messageTimer -= dt;
  if (race.boostFlash > 0) race.boostFlash -= dt;
  if (race.state === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.state = 'racing';
      race.countdown = 0;
    }
    return;
  }
  if (race.state !== 'racing') return;

  race.raceTime += dt;
  const prevAlong = race.prevAlong;
  const info = stepPlayerCar(race.player, input, dt, race.track);
  race.player.lapDistance = info.along;
  race.prevAlong = info.along;
  race.totalDistance = totalProgress(race.player, race.track);

  for (let i = 0; i < CHECKPOINTS.length; i += 1) {
    const mark = CHECKPOINTS[i] * race.track.length;
    if (prevAlong < mark && info.along >= mark) race.checkpoints[i] = true;
  }
  const gate = race.track.gateCrossed(prevAlong, info.along);
  if (gate) {
    applyBoost(race.player);
    race.boostFlash = 1;
    race.lastGate = gate.name;
    setMessage(race, `${gate.name.toUpperCase()} — NEON BOOST`, 1.6);
  }
  if (info.puddle && !race._puddleWarned) {
    setMessage(race, 'TIDAL PUDDLE — HOLD ON', 1.4);
    race._puddleWarned = true;
  }
  if (!info.puddle) race._puddleWarned = false;
  if (race.player.wetZone && race.player.sliding && !race._slideWarned) {
    setMessage(race, `${race.player.wetZone.name.toUpperCase()} — WET, EASY ON THE STEERING`, 1.6);
    race._slideWarned = true;
  }
  if (!race.player.sliding) race._slideWarned = false;

  for (let i = 0; i < race.rivals.length; i += 1) {
    stepRivalCar(race.rivals[i], RIVALS[i], dt, race.track, race.random);
  }
  crossStartLine(race, prevAlong, info.along);
}

/** Debug hook the playtest uses: put the player at lap distance `s`, lap `lap`. */
export function warpPlayer(race, s, lap) {
  const spot = race.track.pointAt(s);
  race.player.x = spot.x;
  race.player.y = spot.y;
  race.player.angle = spot.angle;
  race.player.vx = 0;
  race.player.vy = 0;
  race.player.speed = 0;
  race.player.trackIndex = spot.index;
  race.player.lapDistance = s;
  race.player.lap = lap;
  race.lap = lap;
  race.prevAlong = s;
  race.checkpoints = [true, true, true];
  race.lapStart = race.raceTime;
}
