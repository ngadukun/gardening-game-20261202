// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

/** Run the world forward `seconds`, stepping at the fixed step. */
function advance(world, seconds) {
  for (let t = 0; t < seconds; t += SAMPLE) world.step(SAMPLE, false);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  state.snailTimer = 9999;

  if (name !== 'play' && name !== 'end') {
    // Title: a young garden, a few beds sprouting, the sun low.
    world.plantBed(1, 0);
    world.plantBed(7, 1);
    world.plantBed(13, 3);
    world.waterBed(1);
    world.waterBed(7);
    world.waterBed(13);
    advance(world, 8);
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'play') {
    // Mid-season, day 3: beds at every growth stage, one crop already harvested,
    // the watering can in hand over a sunflower bed. Total staged time stays
    // inside the day (27 s < 45 s), so nothing wilts at dusk mid-scene.
    state.day = 3;
    state.dayTime = 5;
    world.plantBed(0, 0);
    world.plantBed(6, 2);
    world.waterBed(0);
    world.waterBed(6);
    advance(world, 14);
    world.plantBed(1, 1);
    world.plantBed(7, 3);
    world.refill();
    world.waterBed(0);
    world.waterBed(6);
    world.waterBed(1);
    world.waterBed(7);
    advance(world, 7);
    world.plantBed(2, 0);
    world.plantBed(8, 1);
    world.refill();
    world.waterBed(2);
    world.waterBed(8);
    advance(world, 6);
    world.harvestBed(0);
    world.refill();
    world.waterBed(1);
    world.waterBed(2);
    world.waterBed(6);
    world.waterBed(7);
    state.selectedTool = 'can';
    state.selectedBed = 7;
    return { screen: SCREEN_PLAY, best: world.score() };
  }

  // End: a simple autopilot plays the whole season to the last dusk.
  const limit = 7 * 46 * 60;
  let planted = 0;
  for (let index = 0; index < limit; index += 1) {
    if (state.over) break;
    // Every half second, do the obvious chore: harvest ripe, plant empty beds,
    // water dry ones, refill at the well, chase the snail off.
    if (index % 30 === 0) {
      for (let bed = 0; bed < state.beds.length; bed += 1) {
        if (state.beds[bed].crop !== -1 && state.beds[bed].stage === 3 && !state.beds[bed].wilted) world.harvestBed(bed);
      }
      for (let bed = 0; bed < state.beds.length; bed += 1) {
        const b = state.beds[bed];
        if (b.crop === -1) {
          let crop = -1;
          for (let c = 0; c < 4; c += 1) {
            if (state.seeds[(planted + c) % 4] > 0) { crop = (planted + c) % 4; break; }
          }
          if (crop === -1) {
            for (let c = 0; c < 4; c += 1) {
              if (world.buySeed(c)) { crop = c; break; }
            }
          }
          if (crop !== -1) {
            if (world.plantBed(bed, crop)) planted += 1;
          }
        }
      }
      for (let bed = 0; bed < state.beds.length; bed += 1) {
        const b = state.beds[bed];
        if (b.crop !== -1 && !b.wilted && b.water <= 0.01) {
          if (state.tank < 20) world.refill();
          world.waterBed(bed);
        }
      }
      if (state.snail.active) world.squashSnail();
    }
    world.step(SAMPLE, false);
  }
  return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.score() };
}
