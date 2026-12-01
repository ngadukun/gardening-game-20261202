// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the garden's random pattern. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_HARVEST, EVENT_OVER, EVENT_SNAIL, EVENT_WILT } from './world.js';
import {
  ACTION_CONFIRM, ACTION_PAUSE, ACTION_SEED_0, ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3,
  ACTION_WATER, createInput,
} from './input.js';
import {
  bedRect, buyRect, canRect, createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY,
  SCREEN_TITLE, seedRowRect, snailRect, wellRect,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

/** Tiny synth blips (WebAudio, no assets): a soft note on plant, water and harvest. */
let audio = null;
function blip(freq, seconds) {
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  } catch {
    // No audio on this browser: the game plays on silently.
  }
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.score());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Day 1 of 7. Plant seeds, water the beds, harvest before dusk.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const score = world.score();
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(`Season over. Score ${score}. Best ${best}.`);
  }

  /** One click: the snail first, then the well, the shop, the can, then the beds. */
  function handleClick(x, y) {
    const state = world.state;
    if (state.snail.active) {
      const rect = snailRect(state);
      if (x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h) {
        if (world.squashSnail()) {
          blip(300, 0.08);
          announce('Snail chased off.');
        }
        return;
      }
    }
    const well = wellRect();
    if (x >= well.x && x < well.x + well.w && y >= well.y && y < well.y + well.h) {
      if (world.refill()) {
        blip(520, 0.12);
        announce('Tank refilled at the well.');
      }
      return;
    }
    for (let index = 0; index < 4; index += 1) {
      const buy = buyRect(index);
      if (x >= buy.x && x < buy.x + buy.w && y >= buy.y && y < buy.y + buy.h) {
        if (world.buySeed(index)) {
          state.selectedSeed = index;
          state.selectedTool = 'seed';
          blip(660, 0.08);
          announce(`Bought a seed.`);
        } else announce('Not enough coins for that seed.');
        return;
      }
      const row = seedRowRect(index);
      if (x >= row.x && x < row.x + row.w && y >= row.y && y < row.y + row.h) {
        state.selectedSeed = index;
        state.selectedTool = 'seed';
        return;
      }
    }
    const can = canRect();
    if (x >= can.x && x < can.x + can.w && y >= can.y && y < can.y + can.h) {
      state.selectedTool = 'can';
      return;
    }
    for (let index = 0; index < state.beds.length; index += 1) {
      const rect = bedRect(index);
      if (x < rect.x || x >= rect.x + rect.w || y < rect.y || y >= rect.y + rect.h) continue;
      const bed = state.beds[index];
      state.selectedBed = index;
      if (bed.wilted) {
        if (world.clearBed(index)) announce('Cleared the wilted bed.');
      } else if (bed.crop !== -1 && bed.stage === 3) {
        if (world.harvestBed(index)) {
          blip(880, 0.15);
          announce(`Harvested. Score ${world.score()}.`);
        }
      } else if (bed.crop === -1 && state.selectedTool === 'seed') {
        if (world.plantBed(index, state.selectedSeed)) {
          blip(440, 0.1);
          announce('Seed planted. Water it to grow.');
        } else announce('No seeds of that kind left — buy more.');
      } else if (bed.crop !== -1 && state.selectedTool === 'can') {
        if (world.waterBed(index)) {
          blip(520, 0.12);
          announce('Watered.');
        } else announce('The tank is empty — refill at the well.');
      }
      return;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const state = world.state;
    if (actions & ACTION_SEED_0) { state.selectedSeed = 0; state.selectedTool = 'seed'; }
    if (actions & ACTION_SEED_1) { state.selectedSeed = 1; state.selectedTool = 'seed'; }
    if (actions & ACTION_SEED_2) { state.selectedSeed = 2; state.selectedTool = 'seed'; }
    if (actions & ACTION_SEED_3) { state.selectedSeed = 3; state.selectedTool = 'seed'; }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (actions & ACTION_WATER && screen === SCREEN_PLAY && state.selectedBed >= 0) {
      if (world.waterBed(state.selectedBed)) {
        blip(520, 0.12);
        announce('Watered.');
      } else announce('The tank is empty — refill at the well.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, true);
      return;
    }
    const events = world.step(STEP, false);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_DAY) announce(`Day ${world.state.day} of 7.`);
    else if (events & EVENT_WILT) announce('Some crops wilted at dusk.');
    else if (events & EVENT_SNAIL) announce('A snail ate a crop.');
    else if (events & EVENT_HARVEST) announce(`Harvested. Score ${world.score()}.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PLAY) handleClick(click.x, click.y);
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, world.score());
  }

  // Leaving the tab pauses a running game rather than letting crops wilt unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Kebun Senja. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
