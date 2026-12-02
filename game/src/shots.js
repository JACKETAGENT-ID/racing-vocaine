// Starlight Marina GP — the screenshot scenes behind ?shot=start|cover|hairpin|finish.
// Each one plays the real rules forward from a fresh race for a fixed number of
// steps, steered by a simple autopilot (aim at a point up the road, brake when
// the bend ahead is sharp), so every frame is what a short race really looks
// like and the same seed always gives the same frame.
import { SCREEN_COUNTDOWN, SCREEN_OVER, SCREEN_PLAY } from './render.js';
import { startRace, stepRace, warpPlayer } from './race.js';

const STEP = 1 / 60;
const COVER_SECONDS = 38;
const HAIRPIN_SECONDS = 3;
const FINISH_LIMIT_SECONDS = 420;

/** Steer at the road ahead; lift and brake when a sharp bend is coming up. */
function autopilot(race) {
  const player = race.player;
  const track = race.track;
  const look = track.pointAt(player.lapDistance + 300);
  const sideX = -Math.sin(look.angle);
  const sideY = Math.cos(look.angle);
  const want = Math.atan2(look.y + sideY * -24 - player.y, look.x + sideX * -24 - player.x);
  let diff = want - player.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 1.8));
  const near = track.pointAt(player.lapDistance + 140);
  const far = track.pointAt(player.lapDistance + 420);
  let bend = far.angle - near.angle;
  while (bend > Math.PI) bend -= 2 * Math.PI;
  while (bend < -Math.PI) bend += 2 * Math.PI;
  const sharp = Math.abs(bend) > 0.55;
  const wet = track.isWet(player.lapDistance + 200);
  const brake = (sharp && player.speed > 360) || (wet && player.speed > 400);
  return { throttle: !brake, brake, steer };
}

function runSteps(race, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (race.state === 'finished') break;
    stepRace(race, autopilot(race), STEP);
  }
}

/**
 * Set `race` to the named scene and return the screen to draw over it.
 * start: on the grid under the countdown lights. cover: mid-race on lap 2,
 * rivals in sight. hairpin: sliding through the wet hairpin. finish: the
 * results board after three laps.
 */
export function stageShot(name, race) {
  startRace(race);
  if (name === 'start') {
    race.countdown = 2.6;
    return { screen: SCREEN_COUNTDOWN };
  }
  // Staged race scenes skip the countdown lights and go straight to racing.
  race.state = 'racing';
  race.countdown = 0;
  if (name === 'hairpin') {
    const hairpin = race.track.distanceNear(520, 900);
    warpPlayer(race, hairpin - 420, 1);
    runSteps(race, HAIRPIN_SECONDS);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'finish') {
    runSteps(race, FINISH_LIMIT_SECONDS);
    return { screen: SCREEN_OVER };
  }
  runSteps(race, COVER_SECONDS);
  return { screen: SCREEN_PLAY };
}
