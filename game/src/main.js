// KEBUN SENJA — loop permainan + layar + aksi pemain.
// ?shot=start|play|market|festival&seed=1 memanggung adegan deterministik untuk
// screenshot; tanpa query, permainan interaktif dimulai dari layar judul.

import { createWorld, EVENT_COIN, EVENT_ERROR, EVENT_HARVEST, EVENT_PLANT, EVENT_SLEEP, EVENT_SNAIL, EVENT_WATER, EVENT_WITHER } from './world.js';
import { mulberry32 } from './random.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot, SCREEN_TITLE, SCREEN_PLAY, SCREEN_MARKET, SCREEN_SUMMARY, SCREEN_FESTIVAL } from './shots.js';
import { sfx } from './audio.js';

// Bila render/logika throw, beri tahu rig screenshot lewat title (bukan diam).
window.addEventListener('error', (e) => {
  document.title = `__gameError: ${e.message}`;
});

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? (shotName ? 1 : (Date.now() % 2147483647)));

const world = createWorld(mulberry32(seed));
const game = {
  world,
  screen: SCREEN_TITLE,
  hoverBed: -1,
  animTime: 0,
  setScreen(next) {
    this.screen = next;
    sfx.click();
  },
  sleepDay() {
    const ev = world.sleep();
    if (ev & EVENT_SLEEP) sfx.sleep();
    if (ev & EVENT_WITHER) sfx.wither();
    this.screen = world.state.yearDone ? SCREEN_FESTIVAL : SCREEN_SUMMARY;
  },
  newYear() {
    world.reset();
    this.screen = SCREEN_PLAY;
  },
  act(kind, bed) {
    const s = world.state;
    let ev = 0;
    if (kind === 'snail') ev = world.clearSnail(bed);
    else if (s.tool === 'hoe') ev = world.till(bed);
    else if (s.tool === 'can') ev = world.water(bed);
    else if (s.tool === 'seed') ev = world.plant(bed);
    else if (s.tool === 'basket') ev = world.harvestBed(bed);
    if (ev & EVENT_PLANT) sfx.plant();
    if (ev & EVENT_WATER) sfx.water();
    if (ev & EVENT_HARVEST) sfx.harvest();
    if (ev & EVENT_COIN) sfx.coin();
    if (ev & EVENT_SNAIL) sfx.snail();
    if (ev & EVENT_ERROR) sfx.error();
  },
  clickButton(id) {
    const s = world.state;
    sfx.unlock();
    if (id === 'start') { this.setScreen(SCREEN_PLAY); return; }
    if (id === 'how') { s.log = 'Cangkul (1) → tanam benih (3) → siram (2) → panen (4). Tidur (T) ganti hari.'; return; }
    if (id === 'close') { this.setScreen(SCREEN_PLAY); return; }
    if (id === 'market') { this.setScreen(SCREEN_MARKET); return; }
    if (id === 'sleep') { this.sleepDay(); return; }
    if (id === 'next') { this.setScreen(SCREEN_PLAY); return; }
    if (id === 'again') { this.newYear(); return; }
    if (id.startsWith('buy-')) { const ev = world.buySeed(id.slice(4)); if (ev & EVENT_COIN) sfx.coin(); else sfx.error(); return; }
    if (id.startsWith('sell-')) { const ev = world.sellCrop(id.slice(5), 1); if (ev & EVENT_COIN) sfx.coin(); else sfx.error(); return; }
    if (id.startsWith('order-')) { const ev = world.fulfillOrder(Number(id.slice(6))); if (ev & EVENT_COIN) sfx.coin(); else sfx.error(); return; }
  },
};

attachInput(canvas, game);

let staged = null;
if (shotName) {
  staged = stageShot(shotName, world);
  game.screen = staged.screen;
  game.animTime = shotName === 'festival' ? 12 : shotName === 'market' ? 6 : 4;
  document.title = 'SHOT_READY';
}

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (!shotName) {
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP);
      acc -= STEP;
      game.animTime += STEP;
    }
    // Hari habis dengan sendirinya di 22:00 — tidur otomatis.
    if (world.state.timeOfDay >= 1 && game.screen === 'play') game.sleepDay();
  }
  render(ctx, world, game.screen, game.animTime, game.hoverBed);
  if (!shotName) requestAnimationFrame(frame);
}

// Adegan screenshot digambar sekali, lalu diam (deterministik).
if (shotName) {
  render(ctx, world, game.screen, game.animTime, game.hoverBed);
} else {
  requestAnimationFrame(frame);
}
