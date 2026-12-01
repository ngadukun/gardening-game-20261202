// The garden's rules and state, with no drawing and no browser in it: the 6x4 beds,
// seeds and coins, watering and the tank, the 7-day season, wilting at dusk, the snail
// pest and the bees. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.

import { BEES, CROPS, DAY_SECONDS, DAYS, GRID, SNAIL, START_COINS, WATER } from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_WILT = 16;
export const EVENT_SNAIL = 32;
export const EVENT_OVER = 64;
export const EVENT_BUY = 128;

const BED_COUNT = GRID.cols * GRID.rows;

function bedCentre(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.bedW + GRID.gapX) + GRID.bedW / 2,
    y: GRID.y + row * (GRID.bedH + GRID.gapY) + GRID.bedH / 2,
  };
}

export function createWorld(random) {
  const beds = [];
  for (let index = 0; index < BED_COUNT; index += 1) {
    beds.push({ crop: -1, stage: 0, progress: 0, water: 0, wilted: false });
  }
  const bees = [];
  for (let index = 0; index < BEES; index += 1) {
    bees.push({ x: 0, y: 0, tx: 0, ty: 0, wait: 0 });
  }
  const state = {
    beds,
    bees,
    snail: { active: false, x: 0, y: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, t: 0, bed: -1 },
    seeds: [0, 0, 0, 0],
    harvestCounts: [0, 0, 0, 0],
    coins: START_COINS,
    coinsEarned: 0,
    harvests: 0,
    tank: WATER.tank,
    day: 1,
    dayTime: 0,
    over: false,
    selectedSeed: 0,
    selectedTool: 'seed',
    selectedBed: -1,
    elapsed: 0,
    snailTimer: SNAIL.spawnMin,
  };

  function reset() {
    for (const bed of beds) {
      bed.crop = -1;
      bed.stage = 0;
      bed.progress = 0;
      bed.water = 0;
      bed.wilted = false;
    }
    for (let index = 0; index < CROPS.length; index += 1) state.seeds[index] = CROPS[index].seedCount;
    for (let index = 0; index < CROPS.length; index += 1) state.harvestCounts[index] = 0;
    state.coins = START_COINS;
    state.coinsEarned = 0;
    state.harvests = 0;
    state.tank = WATER.tank;
    state.day = 1;
    state.dayTime = 0;
    state.over = false;
    state.selectedSeed = 0;
    state.selectedTool = 'seed';
    state.selectedBed = -1;
    state.elapsed = 0;
    state.snailTimer = SNAIL.spawnMin + random() * (SNAIL.spawnMax - SNAIL.spawnMin);
    state.snail.active = false;
    for (const bee of bees) {
      bee.x = 120 + random() * 760;
      bee.y = 200 + random() * 380;
      bee.tx = bee.x;
      bee.ty = bee.y;
      bee.wait = random() * 2;
    }
  }

  /** Coins earned plus crops harvested: the score the season is judged by. */
  function score() {
    return state.coinsEarned + state.harvests;
  }

  function plantBed(index, crop) {
    const bed = beds[index];
    if (bed.crop !== -1 || state.seeds[crop] <= 0) return false;
    bed.crop = crop;
    bed.stage = 0;
    bed.progress = 0;
    bed.water = 0;
    bed.wilted = false;
    state.seeds[crop] -= 1;
    return true;
  }

  function waterBed(index) {
    const bed = beds[index];
    if (bed.crop === -1 || bed.wilted || state.tank < WATER.cost) return false;
    bed.water = WATER.wetSeconds;
    state.tank -= WATER.cost;
    return true;
  }

  function harvestBed(index) {
    const bed = beds[index];
    if (bed.crop === -1 || bed.wilted || bed.stage !== 3) return false;
    const crop = CROPS[bed.crop];
    state.coins += crop.sell;
    state.coinsEarned += crop.sell;
    state.harvests += 1;
    state.harvestCounts[bed.crop] += 1;
    bed.crop = -1;
    bed.stage = 0;
    bed.progress = 0;
    bed.water = 0;
    return true;
  }

  function clearBed(index) {
    const bed = beds[index];
    if (bed.crop === -1) return false;
    bed.crop = -1;
    bed.stage = 0;
    bed.progress = 0;
    bed.water = 0;
    bed.wilted = false;
    return true;
  }

  function buySeed(crop) {
    if (state.coins < CROPS[crop].price) return false;
    state.coins -= CROPS[crop].price;
    state.seeds[crop] += 1;
    return true;
  }

  function refill() {
    if (state.tank === WATER.tank) return false;
    state.tank = WATER.tank;
    return true;
  }

  function squashSnail() {
    if (!state.snail.active) return false;
    state.snail.active = false;
    return true;
  }

  function plantedBeds() {
    const found = [];
    for (let index = 0; index < beds.length; index += 1) {
      if (beds[index].crop !== -1 && !beds[index].wilted) found.push(index);
    }
    return found;
  }

  function spawnSnail() {
    const candidates = plantedBeds();
    if (candidates.length === 0) return;
    const bed = candidates[Math.floor(random() * candidates.length)];
    const centre = bedCentre(bed);
    const edge = Math.floor(random() * 4);
    const snail = state.snail;
    snail.fromX = edge === 0 ? 20 : edge === 1 ? 920 : edge === 2 ? 460 : 460;
    snail.fromY = edge === 0 ? 200 : edge === 1 ? 200 : edge === 2 ? 130 : 660;
    snail.x = snail.fromX;
    snail.y = snail.fromY;
    snail.toX = centre.x;
    snail.toY = centre.y;
    snail.t = 0;
    snail.bed = bed;
    snail.active = true;
  }

  function moveBees(dt) {
    for (const bee of bees) {
      if (bee.wait > 0) {
        bee.wait -= dt;
        continue;
      }
      const dx = bee.tx - bee.x;
      const dy = bee.ty - bee.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 6) {
        // Pick a new flower to visit: a sunflower bed when there is one, else a
        // wandering point over the garden.
        const flowers = [];
        for (let index = 0; index < beds.length; index += 1) {
          if (beds[index].crop === 3 && !beds[index].wilted) flowers.push(index);
        }
        if (flowers.length > 0 && random() < 0.75) {
          const centre = bedCentre(flowers[Math.floor(random() * flowers.length)]);
          bee.tx = centre.x + (random() - 0.5) * 70;
          bee.ty = centre.y - 30 + (random() - 0.5) * 30;
        } else {
          bee.tx = 120 + random() * 760;
          bee.ty = 180 + random() * 400;
        }
        bee.wait = 0.4 + random() * 1.2;
        continue;
      }
      const speed = 55;
      bee.x += (dx / dist) * speed * dt;
      bee.y += (dy / dist) * speed * dt + Math.sin(state.elapsed * 6 + bee.tx) * 12 * dt;
    }
  }

  function beeNearBed(index) {
    const centre = bedCentre(index);
    for (const bee of bees) {
      const dx = bee.x - centre.x;
      const dy = bee.y - centre.y;
      if (dx * dx + dy * dy < 70 * 70) return true;
    }
    return false;
  }

  function endDay() {
    let wiltedAny = false;
    for (const bed of beds) {
      if (bed.crop !== -1 && !bed.wilted && bed.water <= 0.01) {
        bed.wilted = true;
        wiltedAny = true;
      }
      bed.water = 0;
    }
    state.day += 1;
    state.dayTime = 0;
    state.snail.active = false;
    if (state.day > DAYS) {
      state.over = true;
      return EVENT_DAY | EVENT_OVER | (wiltedAny ? EVENT_WILT : 0);
    }
    return EVENT_DAY | (wiltedAny ? EVENT_WILT : 0);
  }

  /**
   * One fixed step. With `harmless` set (the title screen's backdrop) the bees drift
   * and the sun moves, but nothing grows, wilts or ends.
   */
  function step(dt, harmless) {
    let events = 0;
    state.elapsed += dt;
    moveBees(dt);
    if (harmless) {
      state.dayTime = (state.dayTime + dt * 0.25) % DAY_SECONDS;
      return events;
    }
    if (state.over) return events;

    state.dayTime += dt;
    if (state.dayTime >= DAY_SECONDS) {
      events |= endDay();
      if (state.over) return events;
    }

    // Growth: only a watered bed grows, and a sunflower with a bee over it grows faster.
    for (let index = 0; index < beds.length; index += 1) {
      const bed = beds[index];
      if (bed.crop === -1 || bed.wilted || bed.stage >= 3) continue;
      if (bed.water > 0) {
        bed.water = Math.max(0, bed.water - dt);
        let rate = 1 / CROPS[bed.crop].grow;
        if (bed.crop === 3 && beeNearBed(index)) rate *= 1.25;
        bed.progress += rate * dt;
        if (bed.progress >= 1) {
          bed.stage += 1;
          bed.progress = 0;
        }
      }
    }

    // The snail: it crawls to its bed, and eats the crop when it arrives.
    const snail = state.snail;
    if (snail.active) {
      snail.t += dt / SNAIL.crawlSeconds;
      if (snail.t >= 1) {
        snail.active = false;
        const bed = beds[snail.bed];
        if (bed.crop !== -1) {
          bed.crop = -1;
          bed.stage = 0;
          bed.progress = 0;
          bed.water = 0;
          bed.wilted = false;
          events |= EVENT_SNAIL;
        }
      } else {
        snail.x = snail.fromX + (snail.toX - snail.fromX) * snail.t;
        snail.y = snail.fromY + (snail.toY - snail.fromY) * snail.t;
      }
    } else {
      state.snailTimer -= dt;
      if (state.snailTimer <= 0) {
        spawnSnail();
        state.snailTimer = SNAIL.spawnMin + random() * (SNAIL.spawnMax - SNAIL.spawnMin);
      }
    }
    return events;
  }

  reset();
  return { state, score, reset, step, plantBed, waterBed, harvestBed, clearBed, buySeed, refill, squashSnail, bedCentre };
}
