// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// garden is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text: dusk sky, soil beds, crops at four growth stages,
// bees, the snail, the well and the seed-shop sidebar.

import { CROPS, DAY_SECONDS, DAYS, FIELD, FONT, GRID, PALETTE, SNAIL, SIDE, WATER, WELL } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 32, bottom: 64 };

/** Geometry the click handler shares: every clickable rect, in logical coordinates. */
export function bedRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.bedW + GRID.gapX),
    y: GRID.y + row * (GRID.bedH + GRID.gapY),
    w: GRID.bedW,
    h: GRID.bedH,
  };
}

export function seedRowRect(index) {
  return { x: SIDE.x + 8, y: 168 + index * 62, w: SIDE.w - 16, h: 54 };
}

export function buyRect(index) {
  const row = seedRowRect(index);
  return { x: row.x + row.w - 62, y: row.y + 10, w: 52, h: 34 };
}

export function canRect() {
  return { x: SIDE.x + 8, y: 428, w: SIDE.w - 16, h: 64 };
}

export function wellRect() {
  return { x: WELL.x, y: WELL.y, w: WELL.w, h: WELL.h };
}

export function snailRect(state) {
  const s = state.snail;
  return { x: s.x - SNAIL.radius, y: s.y - SNAIL.radius, w: SNAIL.radius * 2, h: SNAIL.radius * 2 };
}

function inRect(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function plainText(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function leaf(x, y, len, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawSky(state) {
    const grad = context.createLinearGradient(0, 0, 0, 150);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.6, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, 150);
    // Dusk deepens as the day runs out: the last seconds go purple.
    const dusk = Math.max(0, (state.dayTime - (DAY_SECONDS - 6)) / 6);
    if (dusk > 0) {
      context.fillStyle = `rgba(46, 26, 62, ${0.55 * dusk})`;
      context.fillRect(0, 0, FIELD.width, 150);
    }
    // The sun rides an arc across the season bar; the moon waits at its end.
    const frac = Math.min(1, state.dayTime / DAY_SECONDS);
    const sunX = 620 + frac * 330;
    const sunY = 96 - Math.sin(frac * Math.PI) * 52;
    circle(sunX, sunY, 20 - frac * 4, PALETTE.sun);
    circle(985, 44, 13, PALETTE.moon);
    circle(990, 40, 11, PALETTE.skyTop);
  }

  function drawHud(state, score) {
    text('KEBUN SENJA', 28, 44, 30, PALETTE.text, 'left');
    plainText('a dusk garden', 28, 70, 15, PALETTE.muted, 'left');
    // Season calendar: seven day pips, past days gold, today ringed, the rest dim.
    for (let day = 1; day <= DAYS; day += 1) {
      const x = 330 + day * 34;
      const y = 40;
      if (day < state.day) circle(x, y, 11, PALETTE.coin);
      else if (day === state.day) {
        circle(x, y, 13, PALETTE.sun);
        context.strokeStyle = PALETTE.text;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(x, y, 15, 0, Math.PI * 2);
        context.stroke();
      } else {
        context.strokeStyle = PALETTE.muted;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(x, y, 10, 0, Math.PI * 2);
        context.stroke();
      }
      plainText(String(day), x, y + 5, 12, day <= state.day ? '#3a2415' : PALETTE.muted, 'center');
    }
    plainText(`Day ${Math.min(state.day, DAYS)} / ${DAYS}`, 330, 74, 15, PALETTE.text, 'left');
    text(`◉ ${state.coins}`, 1060, 44, 26, PALETTE.coin, 'left');
    text(`Score ${score}`, 1060, 74, 18, PALETTE.text, 'left');
    plainText(`Harvest ${state.harvests}`, 1252, 74, 15, PALETTE.muted, 'right');
  }

  function drawPlant(bed, cx, cy) {
    const crop = CROPS[bed.crop];
    const base = cy + 26;
    if (bed.wilted) {
      // Drooping brown stalks: the crop is lost, click the bed to clear it.
      context.strokeStyle = '#7a5a34';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, base);
      context.quadraticCurveTo(cx - 6, base - 14, cx - 18, base - 8);
      context.moveTo(cx, base);
      context.quadraticCurveTo(cx + 6, base - 12, cx + 16, base - 4);
      context.stroke();
      leaf(cx - 14, base - 8, 16, -2.4, '#8a6a3a');
      leaf(cx + 12, base - 4, 16, -0.6, '#8a6a3a');
      plainText('✕ wilted — click to clear', cx, base + 22, 12, '#d8a08a', 'center');
      return;
    }
    if (bed.stage === 0) {
      // Seeds: three dots pressed into the soil.
      circle(cx - 14, base - 2, 3, '#e8d9b0');
      circle(cx, base - 4, 3, '#e8d9b0');
      circle(cx + 14, base - 2, 3, '#e8d9b0');
      return;
    }
    if (bed.stage === 1) {
      // Sprout: a short stem and two small leaves.
      context.strokeStyle = crop.leaf;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(cx, base);
      context.lineTo(cx, base - 16);
      context.stroke();
      leaf(cx, base - 14, 16, -0.7, crop.leaf);
      leaf(cx, base - 14, 16, Math.PI + 0.7, crop.leaf);
      return;
    }
    if (bed.stage === 2) {
      // Growing: a fuller plant, still without fruit.
      context.strokeStyle = crop.leaf;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, base);
      context.lineTo(cx, base - 30);
      context.stroke();
      leaf(cx, base - 18, 24, -0.6, crop.leaf);
      leaf(cx, base - 22, 24, Math.PI + 0.6, crop.leaf);
      leaf(cx, base - 28, 18, -1.2, crop.leaf);
      if (bed.crop === 3) circle(cx, base - 36, 7, '#7fae4e');
      if (bed.crop === 2) circle(cx, base - 32, 10, crop.leaf);
      return;
    }
    // Ripe: the fruit shows, and the bed glows so it is easy to spot.
    context.fillStyle = 'rgba(255, 233, 168, 0.16)';
    context.beginPath();
    context.ellipse(cx, cy + 6, 52, 40, 0, 0, Math.PI * 2);
    context.fill();
    if (bed.crop === 0) {
      // Tomato bush with red fruit.
      circle(cx - 16, base - 18, 12, crop.leaf);
      circle(cx + 14, base - 22, 13, crop.leaf);
      circle(cx, base - 30, 12, crop.leaf);
      circle(cx - 18, base - 8, 8, crop.fruit);
      circle(cx + 8, base - 12, 8, crop.fruit);
      circle(cx + 20, base - 26, 7, crop.fruit);
    } else if (bed.crop === 1) {
      // Carrots: orange shoulders out of the soil, green tops above.
      leaf(cx - 8, base - 30, 22, -0.5, crop.leaf);
      leaf(cx + 8, base - 30, 22, Math.PI + 0.5, crop.leaf);
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.moveTo(cx - 16, base - 8);
      context.lineTo(cx - 8, base + 4);
      context.lineTo(cx - 2, base - 8);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(cx + 2, base - 8);
      context.lineTo(cx + 10, base + 4);
      context.lineTo(cx + 16, base - 8);
      context.closePath();
      context.fill();
    } else if (bed.crop === 2) {
      // Pumpkin: one big ribbed fruit on wide leaves.
      leaf(cx - 20, base - 6, 26, -0.4, crop.leaf);
      leaf(cx + 20, base - 6, 26, Math.PI + 0.4, crop.leaf);
      circle(cx, base - 10, 20, crop.fruit);
      context.strokeStyle = '#c96a12';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(cx, base - 10, 13, -1.2, 1.2);
      context.stroke();
      context.beginPath();
      context.arc(cx, base - 10, 13, Math.PI - 1.2, Math.PI + 1.2);
      context.stroke();
    } else {
      // Sunflower: tall stem, broad yellow petals, brown heart.
      context.strokeStyle = crop.leaf;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(cx, base);
      context.lineTo(cx, base - 44);
      context.stroke();
      leaf(cx, base - 16, 22, -0.6, crop.leaf);
      leaf(cx, base - 20, 22, Math.PI + 0.6, crop.leaf);
      for (let petal = 0; petal < 10; petal += 1) {
        const a = (petal / 10) * Math.PI * 2;
        context.fillStyle = crop.fruit;
        context.beginPath();
        context.ellipse(cx + Math.cos(a) * 16, base - 48 + Math.sin(a) * 16, 9, 5, a, 0, Math.PI * 2);
        context.fill();
      }
      circle(cx, base - 48, 10, '#6b4a2f');
    }
    if (bed.stage === 3) plainText('ripe — click to harvest', cx, base + 22, 12, PALETTE.ripe, 'center');
  }

  function drawBeds(state) {
    // Grass under the beds.
    context.fillStyle = PALETTE.grass;
    context.fillRect(24, 132, 900, 568);
    context.fillStyle = PALETTE.grassDark;
    for (let y = 150; y < 690; y += 46) {
      context.fillRect(24, y, 900, 3);
    }
    for (let index = 0; index < state.beds.length; index += 1) {
      const bed = state.beds[index];
      const rect = bedRect(index);
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;
      // Moist soil is darker: a watered bed reads at a glance.
      context.fillStyle = bed.water > 0 ? PALETTE.soilWet : PALETTE.soil;
      context.fillRect(rect.x, rect.y, rect.w, rect.h);
      context.strokeStyle = PALETTE.soilEdge;
      context.lineWidth = 3;
      context.strokeRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);
      // Furrows.
      context.strokeStyle = 'rgba(0,0,0,0.18)';
      context.lineWidth = 2;
      for (let f = 1; f <= 3; f += 1) {
        const fy = rect.y + (f * rect.h) / 4;
        context.beginPath();
        context.moveTo(rect.x + 8, fy);
        context.lineTo(rect.x + rect.w - 8, fy);
        context.stroke();
      }
      if (bed.crop !== -1) drawPlant(bed, cx, cy);
      if (bed.water > 0 && bed.crop !== -1 && !bed.wilted) {
        // Droplets on a freshly watered bed.
        circle(rect.x + 14, rect.y + 12, 3, PALETTE.water);
        circle(rect.x + rect.w - 14, rect.y + 16, 3, PALETTE.water);
      }
      if (state.selectedBed === index) {
        context.strokeStyle = PALETTE.ripe;
        context.lineWidth = 3;
        context.strokeRect(rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6);
      }
    }
  }

  function drawWell(state) {
    const rect = wellRect();
    context.fillStyle = '#5a4632';
    context.fillRect(rect.x, rect.y, rect.w, rect.h);
    context.strokeStyle = PALETTE.soilEdge;
    context.lineWidth = 3;
    context.strokeRect(rect.x, rect.y, rect.w, rect.h);
    circle(rect.x + rect.w / 2, rect.y + 18, 12, '#2c4a5e');
    circle(rect.x + rect.w / 2, rect.y + 18, 7, PALETTE.water);
    plainText(state.tank === WATER.tank ? 'Well — tank full' : 'Well — click to refill', rect.x + rect.w / 2, rect.y + 44, 13, PALETTE.text, 'center');
  }

  function drawCan(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = '#7fb3d5';
    context.fillRect(-14, -8, 28, 20);
    context.fillStyle = '#5b8fb0';
    context.beginPath();
    context.moveTo(14, -2);
    context.lineTo(30, -12);
    context.lineTo(32, -6);
    context.lineTo(14, 4);
    context.closePath();
    context.fill();
    context.strokeStyle = '#5b8fb0';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(-16, 2, 8, Math.PI / 2, Math.PI * 1.5);
    context.stroke();
    context.fillStyle = PALETTE.water;
    circle(36, -12, 2, PALETTE.water);
    circle(40, -6, 2, PALETTE.water);
    context.restore();
  }

  function drawSnail(state) {
    const s = state.snail;
    if (!s.active) return;
    context.fillStyle = '#9a8a76';
    context.beginPath();
    context.ellipse(s.x, s.y + 6, 15, 7, 0, 0, Math.PI * 2);
    context.fill();
    circle(s.x - 2, s.y - 4, 11, '#b08954');
    context.strokeStyle = '#7a5f36';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(s.x - 2, s.y - 4, 6, 0, Math.PI * 1.5);
    context.stroke();
    circle(s.x + 10, s.y - 2, 2, '#3a2c1c');
  }

  function drawBees(state) {
    for (const bee of state.bees) {
      context.fillStyle = 'rgba(255,255,255,0.75)';
      context.beginPath();
      context.ellipse(bee.x - 3, bee.y - 5, 5, 3, -0.5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#f6c945';
      context.beginPath();
      context.ellipse(bee.x, bee.y, 6, 4.5, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#3a2c1c';
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(bee.x - 2, bee.y - 4);
      context.lineTo(bee.x - 2, bee.y + 4);
      context.stroke();
    }
  }

  function drawSidebar(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(SIDE.x, SIDE.y, SIDE.w, 568);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(SIDE.x, SIDE.y, SIDE.w, 568);
    text('Seeds — click to pick, BUY for more', SIDE.x + 14, 158, 14, PALETTE.muted, 'left');
    for (let index = 0; index < CROPS.length; index += 1) {
      const crop = CROPS[index];
      const row = seedRowRect(index);
      const selected = state.selectedTool === 'seed' && state.selectedSeed === index;
      context.fillStyle = selected ? '#4a3560' : '#3a2b4a';
      context.fillRect(row.x, row.y, row.w, row.h);
      if (selected) {
        context.strokeStyle = PALETTE.ripe;
        context.lineWidth = 2;
        context.strokeRect(row.x, row.y, row.w, row.h);
      }
      circle(row.x + 20, row.y + 27, 10, crop.fruit);
      text(`${crop.key}. ${crop.name}`, row.x + 38, row.y + 24, 17, PALETTE.text, 'left');
      plainText(`have ${state.seeds[index]}  ·  sells ◉${crop.sell}`, row.x + 38, row.y + 44, 13, PALETTE.muted, 'left');
      const buy = buyRect(index);
      context.fillStyle = state.coins >= crop.price ? '#c9962e' : '#6b5a3a';
      context.fillRect(buy.x, buy.y, buy.w, buy.h);
      plainText(`BUY ◉${crop.price}`, buy.x + buy.w / 2, buy.y + 22, 13, '#241a10', 'center');
    }
    // Watering can + tank.
    const can = canRect();
    const canSelected = state.selectedTool === 'can';
    context.fillStyle = canSelected ? '#4a3560' : '#3a2b4a';
    context.fillRect(can.x, can.y, can.w, can.h);
    if (canSelected) {
      context.strokeStyle = PALETTE.ripe;
      context.lineWidth = 2;
      context.strokeRect(can.x, can.y, can.w, can.h);
    }
    drawCan(can.x + 34, can.y + 30, 1);
    text('Watering can', can.x + 62, can.y + 26, 17, PALETTE.text, 'left');
    plainText('click a bed, or Space', can.x + 62, can.y + 46, 13, PALETTE.muted, 'left');
    // Tank gauge.
    const tankY = can.y + can.h + 14;
    plainText(`Water tank ${state.tank} / ${WATER.tank}`, SIDE.x + 14, tankY, 14, PALETTE.text, 'left');
    context.fillStyle = '#1d2f45';
    context.fillRect(SIDE.x + 14, tankY + 8, SIDE.w - 28, 14);
    context.fillStyle = PALETTE.water;
    context.fillRect(SIDE.x + 14, tankY + 8, (SIDE.w - 28) * (state.tank / WATER.tank), 14);
    // Harvest inventory.
    const hy = tankY + 52;
    text('Harvest', SIDE.x + 14, hy, 17, PALETTE.text, 'left');
    for (let index = 0; index < CROPS.length; index += 1) {
      const x = SIDE.x + 14 + index * 72;
      circle(x + 8, hy + 26, 8, CROPS[index].fruit);
      plainText(`×${state.harvestCounts[index]}`, x + 22, hy + 30, 14, PALETTE.text, 'left');
    }
    plainText('Click a ripe bed to harvest it.', SIDE.x + 14, hy + 56, 13, PALETTE.muted, 'left');
    plainText('Unwatered crops wilt at dusk.', SIDE.x + 14, hy + 76, 13, PALETTE.muted, 'left');
    plainText('Click the snail to chase it off.', SIDE.x + 14, hy + 96, 13, PALETTE.muted, 'left');
  }

  function drawCanInHand(state) {
    if (state.selectedTool !== 'can' || state.selectedBed < 0) return;
    const rect = bedRect(state.selectedBed);
    drawCan(rect.x + rect.w - 16, rect.y + 4, 0.8);
    plainText('can in hand', rect.x + rect.w - 16, rect.y + 26, 11, PALETTE.water, 'center');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(36, 26, 46, 0.92)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      plainText(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.coin, 'center');
  }

  /** Paint one frame: sky and HUD, the beds, the sidebar, then a panel for the screen. */
  function draw(state, screen, best, score) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawBeds(state);
    drawWell(state);
    drawSnail(state);
    drawBees(state);
    drawSidebar(state);
    drawCanInHand(state);
    drawHud(state, score);
    plainText('1-4 seeds · click a bed to plant / water / harvest · Space waters the selected bed · P pauses', FIELD.width / 2, 712, 13, PALETTE.muted, 'center');
    if (screen === SCREEN_TITLE) {
      drawPanel('KEBUN SENJA', [
        'A cosy garden at dusk. Seven days, one season.',
        'Plant seeds, keep the beds watered, harvest before dusk —',
        'unwatered crops wilt when the sun goes down.',
        'Bees love sunflowers. Click the snail away.',
        '',
        `Best score ${best}`,
      ], 'Press Space or click to start');
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to keep gardening');
      return;
    }
    if (screen === SCREEN_OVER) {
      drawPanel('Season over', [
        `Final score ${score}`,
        `Coins earned ◉${state.coinsEarned}   ·   Crops harvested ${state.harvests}`,
        `Best score ${best}`,
      ], 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, hit: inRect };
}
