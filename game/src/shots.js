// KEBUN SENJA — adegan screenshot: memainkan aturan asli maju dari dunia baru
// dengan kebijakan tanam terjadwal (seed tetap), jadi tiap frame adalah keadaan
// permainan yang nyata — bukan panggung yang digambar tangan.

import { CROPS, CROP_ORDER } from './config.js';
import { bedRect } from './render.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_MARKET = 'market';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_FESTIVAL = 'festival';

/** Kebijakan tanam: tiap pagi panen (kecuali bedengan pajangan 11), cangkul yang
 *  kosong, tanam bergilir ke semua bedengan kosong, siram, jual surplus, tidur. */
const ROTATION = ['lobak', 'wortel', 'tomat', 'stroberi', 'labu', 'kunang'];

function playDay(world, day) {
  const s = world.state;
  for (let i = 0; i < 12; i += 1) {
    const b = s.beds[i];
    if (b.snail) world.clearSnail(i);
    // Bedengan 11 dibiarkan matang sebagai pajangan (lencana "!").
    if (i !== 11 && b.crop && b.progress >= 1 && !b.withered) world.harvestBed(i);
  }
  for (let i = 0; i < 12; i += 1) {
    const b = s.beds[i];
    if (b.crop || b.withered) continue;
    if (i === 11) continue; // bedengan pajangan: ditanam khusus hari ke-7 (lihat bawah)
    if (!b.tilled) world.till(i);
    const rotationCrop = ROTATION[(day + i) % ROTATION.length];
    let chosen = null;
    for (const cand of [rotationCrop, 'lobak', 'wortel', 'tomat']) {
      if ((s.seeds[cand] ?? 0) > 0) { chosen = cand; break; }
      if (s.coins >= CROPS[cand].cost) { world.buySeed(cand); chosen = cand; break; }
    }
    if (chosen) {
      s.seedSel = chosen;
      world.plant(i);
    }
  }
  // Bedengan 11: tomat ditanam hari ke-7, matang hari ke-10, tidak pernah dipanen.
  if (day === 7) {
    const b11 = s.beds[11];
    if (!b11.crop && !b11.withered) {
      if (!b11.tilled) world.till(11);
      if ((s.seeds.tomat ?? 0) <= 0 && s.coins >= CROPS.tomat.cost) world.buySeed('tomat');
      if ((s.seeds.tomat ?? 0) > 0) { s.seedSel = 'tomat'; world.plant(11); }
    }
  }
  for (let i = 0; i < 12; i += 1) {
    const b = s.beds[i];
    if (b.tilled && b.moisture < 70) world.water(i);
  }
  // Jual separuh panen agar koin berputar; sisanya untuk pesanan.
  for (const id of CROP_ORDER) {
    while ((s.harvest[id] ?? 0) > 2) world.sellCrop(id, 1);
  }
  for (let i = 0; i < s.orders.length; i += 1) {
    if (!s.orders[i].done) world.fulfillOrder(i);
  }
  world.sleep();
}

function simulateDays(world, n) {
  for (let k = 0; k < n; k += 1) {
    if (world.state.yearDone) break;
    playDay(world, world.state.day);
  }
}

/**
 * Atur `world` ke adegan bernama (start, play, market, festival) dan kembalikan
 * layar yang digambar di atasnya.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play' || name === 'market') {
    simulateDays(world, 9);
    // Satu bedengan dibiarkan matang tak dipanen (lencana "!"), satu baru ditanam.
    const s = world.state;
    s.timeOfDay = 0.45;
    s.tool = 'can';
    const r = bedRect(4);
    s.gardener.x = r.x + r.w / 2 - 30;
    s.gardener.y = r.y + r.h + 34;
    s.gardener.tx = s.gardener.x;
    s.gardener.ty = s.gardener.y;
    s.gardener.watering = 0.9;
    return { screen: name === 'market' ? SCREEN_MARKET : SCREEN_PLAY };
  }
  if (name === 'festival') {
    simulateDays(world, 28);
    world.state.timeOfDay = 0.8;
    return { screen: SCREEN_FESTIVAL };
  }
  simulateDays(world, 5);
  world.state.timeOfDay = 0.3;
  return { screen: SCREEN_TITLE };
}
