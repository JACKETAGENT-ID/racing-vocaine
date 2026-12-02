// Starlight Marina GP — boot and the one loop: input is read every frame, the
// race advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between five
// screens: title, countdown, play, paused and results.
//
// ?seed=N fixes the rivals' wobble. ?shot=start|cover|hairpin|finish (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRace, resetRace, startRace, stepRace, warpPlayer } from './race.js';
import { createRenderer, SCREEN_COUNTDOWN, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createTrack } from './track.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const track = createTrack();
const race = createRace(track, seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function announce(text) {
  status.textContent = text;
}

function runShot(name) {
  const scene = stageShot(name, race);
  let painted = 0;
  function paint() {
    renderer.draw(race, scene.screen, 12.5);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let last = performance.now();
  let accumulator = 0;
  let lastCount = 0;
  let lastState = 'title';

  const input = createInput(canvas, (action) => {
    audio.unlock();
    if (action === ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) {
        startRace(race);
        screen = SCREEN_COUNTDOWN;
        announce('Starlight Marina GP: countdown started.');
      } else if (screen === SCREEN_OVER) {
        resetRace(race);
        screen = SCREEN_TITLE;
      }
    } else if (action === ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        race.paused = true;
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        race.paused = false;
      }
    } else if (action === ACTION_RESTART) {
      resetRace(race);
      screen = SCREEN_TITLE;
    } else if (action === ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
  });

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    let guard = 0;
    while (accumulator >= STEP && guard < 8) {
      if (race.state === 'racing' || race.state === 'countdown') {
        const before = Math.ceil(race.countdown);
        stepRace(race, input, STEP);
        const after = Math.ceil(race.countdown);
        if (race.state === 'countdown' && after !== before && after > 0) audio.count();
        if (race.state === 'countdown' && before > 0 && race.countdown === 0) audio.count(true);
        if (race.boostFlash > 0.9) audio.boost();
        if (screen === SCREEN_COUNTDOWN && race.state === 'racing') screen = SCREEN_PLAY;
        if (race.state === 'finished' && lastState !== 'finished') {
          audio.finish(race.results.playerPlace === 1);
          announce(`Race over: ${race.results.playerPlace} place, ${race.results.totalTime.toFixed(1)} seconds.`);
          screen = SCREEN_OVER;
        }
        lastState = race.state;
      }
      accumulator -= STEP;
      guard += 1;
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_COUNTDOWN) {
      audio.engine(Math.min(1, race.player.speed / 540), race.player.sliding);
    } else {
      audio.engine(0, false);
    }
    const count = Math.ceil(race.countdown);
    if (race.state === 'countdown' && count !== lastCount) lastCount = count;
    renderer.draw(race, screen, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// Debug hooks the playtest uses: the live race, and a warp onto the road.
window.__game = {
  race,
  track,
  warp: (s, lap = 1) => warpPlayer(race, s, lap),
};
