// KEBUN SENJA — logika kebun murni, tanpa gambar dan tanpa browser.
// step() memajukan jam + mengeringkan tanah; pertumbuhan dihitung saat tidur
// (akhir hari) dari kondisi hari itu: kelembapan, musim, kompos, hama.
// Semua acak dari RNG seed — dunia yang sama selalu memainkan hari yang sama.

import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, DAYS_PER_YEAR, SEASONS, START,
  WEATHERS, DAY_LENGTH_SECONDS, COMPOST_BOOST, SEASON_BOOST, WINTER_SLOW,
  DRY_GROWTH, WITHER_DAYS, SNAIL_EAT,
} from './config.js';
import { pick, intRange } from './random.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_COIN = 8;
export const EVENT_SNAIL = 16;
export const EVENT_SLEEP = 32;
export const EVENT_ERROR = 64;
export const EVENT_WITHER = 128;

const WEATHER_KEYS = ['cerah', 'cerah', 'berawan', 'berawan', 'hujan', 'kemarau'];

function newBed() {
  return { tilled: false, crop: null, progress: 0, moisture: 0, composted: false, matureDays: 0, snail: false, withered: false };
}

export function seasonOf(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function seasonBoosted(season, cropId) {
  return SEASONS[season].boost.includes(cropId);
}

export function stageOf(progress) {
  if (progress <= 0) return 0;
  if (progress < 0.3) return 1;
  if (progress < 0.65) return 2;
  if (progress < 1) return 3;
  return 4;
}

export function createWorld(random) {
  const beds = [];
  for (let i = 0; i < START.beds; i += 1) beds.push(newBed());

  const state = {
    day: 1,
    timeOfDay: 0.25, // 0 = 06:00, 1 = 22:00; mulai pagi
    coins: START.coins,
    seeds: { ...START.seeds },
    harvest: { lobak: 0, wortel: 0, tomat: 0, stroberi: 0, labu: 0, kunang: 0 },
    compost: 1,
    weather: 'cerah',
    orders: [],
    beds,
    gardener: { x: 440, y: 380, tx: 440, ty: 380, watering: 0 },
    tool: 'can',
    seedSel: 'lobak',
    coinsEarned: 0,
    harvestedTotal: 0,
    seasonsDone: 0,
    yearDone: false,
    log: 'Selamat datang di Kebun Senja! Cangkul bedengan, tanam, siram.',
    lastSummary: null,
    snailDay: -1,
  };

  function rollWeather() {
    state.weather = pick(random, WEATHER_KEYS);
    if (state.weather === 'hujan') {
      for (const b of beds) b.moisture = 100;
    }
  }

  function rollOrders() {
    const orders = [];
    const pool = [...CROP_ORDER];
    for (let i = 0; i < 2; i += 1) {
      const crop = pool.splice(Math.floor(random() * pool.length), 1)[0];
      const qty = intRange(random, 2, 4);
      orders.push({
        crop, qty,
        reward: Math.round(CROPS[crop].sell * qty * 1.5),
        who: pick(random, ['Bu Sari', 'Pak Dedi', 'Nina', 'Kak Rudi', 'Mbah Tum']),
        done: false,
      });
    }
    state.orders = orders;
  }

  function rollSnail() {
    // Siput muncul ~1 dari 3 hari, di bedengan yang ada tanamannya.
    if (state.day === state.snailDay) return;
    if (random() < 0.34) {
      const grown = beds.map((b, i) => (b.crop && !b.withered ? i : -1)).filter((i) => i >= 0);
      if (grown.length > 0) {
        beds[pick(random, grown)].snail = true;
        state.snailDay = state.day;
      }
    }
  }

  function reset() {
    state.day = 1;
    state.timeOfDay = 0.25;
    state.coins = START.coins;
    state.seeds = { ...START.seeds };
    state.harvest = { lobak: 0, wortel: 0, tomat: 0, stroberi: 0, labu: 0, kunang: 0 };
    state.compost = 1;
    state.coinsEarned = 0;
    state.harvestedTotal = 0;
    state.seasonsDone = 0;
    state.yearDone = false;
    state.lastSummary = null;
    state.snailDay = -1;
    for (let i = 0; i < beds.length; i += 1) beds[i] = newBed();
    state.gardener.x = 440; state.gardener.y = 380;
    state.gardener.tx = 440; state.gardener.ty = 380; state.gardener.watering = 0;
    state.tool = 'can';
    state.seedSel = 'lobak';
    state.log = 'Selamat datang di Kebun Senja! Cangkul bedengan, tanam, siram.';
    rollWeather();
    rollOrders();
  }

  function score() {
    return state.coinsEarned + state.harvestedTotal * 10 + state.seasonsDone * 100;
  }

  /** Satu langkah waktu (detik permainan). Memajukan jam, mengeringkan tanah, menggerakkan tukang kebun. */
  function step(dt) {
    state.timeOfDay = Math.min(1, state.timeOfDay + dt / DAY_LENGTH_SECONDS);
    const dryPerSec = WEATHERS[state.weather].dry / DAY_LENGTH_SECONDS;
    for (const b of beds) {
      if (b.tilled) b.moisture = Math.max(0, b.moisture - dryPerSec * dt);
    }
    const g = state.gardener;
    const dx = g.tx - g.x;
    const dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const sp = 260 * dt;
      g.x += (dx / dist) * Math.min(sp, dist);
      g.y += (dy / dist) * Math.min(sp, dist);
    }
    if (g.watering > 0) g.watering = Math.max(0, g.watering - dt);
  }

  function bedAt(i) {
    return beds[i] ?? null;
  }

  function till(i) {
    const b = bedAt(i);
    if (!b) return EVENT_ERROR;
    if (b.withered) {
      b.withered = false; b.crop = null; b.progress = 0; b.tilled = true; b.composted = false;
      state.compost += 1;
      state.log = 'Tanaman layu dibersihkan jadi kompos (+1).';
      return EVENT_PLANT;
    }
    if (b.crop) { state.log = 'Bedengan sudah ada tanaman.'; return EVENT_ERROR; }
    if (b.tilled) { state.log = 'Bedengan sudah gembur.'; return EVENT_ERROR; }
    b.tilled = true; b.moisture = 40;
    state.log = 'Bedengan dicangkul — siap ditanam.';
    return EVENT_PLANT;
  }

  function plant(i) {
    const b = bedAt(i);
    if (!b) return EVENT_ERROR;
    const crop = state.seedSel;
    if (!b.tilled) { state.log = 'Cangkul dulu bedengannya (tombol 1).'; return EVENT_ERROR; }
    if (b.crop) { state.log = 'Bedengan sudah ada tanaman.'; return EVENT_ERROR; }
    if ((state.seeds[crop] ?? 0) <= 0) { state.log = `Benih ${CROPS[crop].name} habis — beli di pasar (M).`; return EVENT_ERROR; }
    state.seeds[crop] -= 1;
    b.crop = crop; b.progress = 0; b.matureDays = 0; b.withered = false;
    state.log = `${CROPS[crop].name} ditanam. ${CROPS[crop].desc}.`;
    return EVENT_PLANT;
  }

  function water(i) {
    const b = bedAt(i);
    if (!b) return EVENT_ERROR;
    if (!b.tilled) { state.log = 'Tidak ada yang disiram di sini.'; return EVENT_ERROR; }
    b.moisture = 100;
    state.gardener.watering = 0.9;
    state.log = 'Disiram sampai tanah lembap.';
    return EVENT_WATER;
  }

  function harvestBed(i) {
    const b = bedAt(i);
    if (!b) return EVENT_ERROR;
    if (!b.crop || b.progress < 1 || b.withered) { state.log = 'Belum ada yang bisa dipanen.'; return EVENT_ERROR; }
    const crop = b.crop;
    state.harvest[crop] += 1;
    state.harvestedTotal += 1;
    b.crop = null; b.progress = 0; b.matureDays = 0; b.composted = false;
    state.log = `${CROPS[crop].name} dipanen! (+1 keranjang)`;
    return EVENT_HARVEST;
  }

  function clearSnail(i) {
    const b = bedAt(i);
    if (!b || !b.snail) return EVENT_ERROR;
    b.snail = false;
    state.log = 'Siput diusir sebelum memakan tanaman.';
    return EVENT_SNAIL;
  }

  function applyCompost(i) {
    const b = bedAt(i);
    if (!b) return EVENT_ERROR;
    if (state.compost <= 0) { state.log = 'Kompos habis.'; return EVENT_ERROR; }
    if (!b.crop || b.composted || b.withered) { state.log = 'Kompos hanya untuk tanaman hidup yang belum dipupuk.'; return EVENT_ERROR; }
    state.compost -= 1;
    b.composted = true;
    state.log = 'Kompos ditabur — tumbuh 1,5x lebih cepat besok.';
    return EVENT_PLANT;
  }

  function buySeed(crop) {
    const c = CROPS[crop];
    if (!c) return EVENT_ERROR;
    if (state.coins < c.cost) { state.log = 'Koin tidak cukup.'; return EVENT_ERROR; }
    state.coins -= c.cost;
    state.seeds[crop] = (state.seeds[crop] ?? 0) + 1;
    state.log = `Beli 1 benih ${c.name} (${c.cost} koin).`;
    return EVENT_COIN;
  }

  function sellCrop(crop, n = 1) {
    if ((state.harvest[crop] ?? 0) < n) { state.log = 'Panen tidak cukup untuk dijual.'; return EVENT_ERROR; }
    const gain = CROPS[crop].sell * n;
    state.harvest[crop] -= n;
    state.coins += gain;
    state.coinsEarned += gain;
    state.log = `Jual ${n} ${CROPS[crop].name}: +${gain} koin.`;
    return EVENT_COIN;
  }

  function fulfillOrder(idx) {
    const o = state.orders[idx];
    if (!o || o.done) return EVENT_ERROR;
    if ((state.harvest[o.crop] ?? 0) < o.qty) { state.log = `Butuh ${o.qty} ${CROPS[o.crop].name} — panen dulu.`; return EVENT_ERROR; }
    state.harvest[o.crop] -= o.qty;
    state.coins += o.reward;
    state.coinsEarned += o.reward;
    o.done = true;
    state.log = `Pesanan ${o.who} selesai: +${o.reward} koin!`;
    return EVENT_COIN;
  }

  /** Akhir hari: pertumbuhan, hama, layu, lalu hari baru (cuaca + pesanan baru). */
  function sleep() {
    let grew = 0;
    let withered = 0;
    let advanced = 0;
    let events = EVENT_SLEEP;
    const season = Math.min(3, Math.floor((state.day - 1) / DAYS_PER_SEASON));
    for (const b of beds) {
      if (!b.crop || b.withered) continue;
      const crop = CROPS[b.crop];
      const beforeStage = stageOf(b.progress);
      let rate = 1 / crop.days;
      rate *= b.moisture >= 30 ? 1 : DRY_GROWTH;
      if (seasonBoosted(season, b.crop)) rate *= SEASON_BOOST;
      if (SEASONS[season].id === 'dingin' && !crop.night) rate *= WINTER_SLOW;
      if (b.composted) { rate *= COMPOST_BOOST; b.composted = false; }
      if (b.snail) { b.progress = Math.max(0, b.progress - SNAIL_EAT); }
      b.progress = Math.min(1, b.progress + rate);
      if (stageOf(b.progress) !== beforeStage) advanced += 1;
      if (b.progress >= 1) {
        b.matureDays += 1;
        if (b.matureDays > WITHER_DAYS) { b.withered = true; withered += 1; events |= EVENT_WITHER; }
      } else {
        // Tidak lagi matang (mis. dimakan siput): hitung hari layu dari nol lagi.
        b.matureDays = 0;
      }
      grew += 1;
    }
    let ready = 0;
    for (const b of beds) if (b.crop && !b.withered && b.progress >= 1) ready += 1;
    const prevSeason = season;
    state.day += 1;
    state.timeOfDay = 0.1;
    if (state.day > DAYS_PER_YEAR) {
      state.yearDone = true;
      state.seasonsDone = 4;
    } else {
      const newSeason = Math.min(3, Math.floor((state.day - 1) / DAYS_PER_SEASON));
      if (newSeason !== prevSeason) state.seasonsDone += 1;
      rollWeather();
      rollOrders();
      rollSnail();
    }
    state.lastSummary = {
      day: state.day - 1, grew, withered, advanced, ready,
      coins: state.coins, score: score(),
      season: SEASONS[prevSeason].name, weather: WEATHERS[state.weather].name,
    };
    state.log = state.yearDone
      ? 'Satu tahun penuh! Festival panen menanti.'
      : `Hari ${state.day} — ${seasonOf(state.day).name}, cuaca ${WEATHERS[state.weather].name}.`;
    return events;
  }

  reset();
  return {
    state, reset, step, score, seasonOf: () => seasonOf(state.day),
    till, plant, water, harvestBed, clearSnail, applyCompost,
    buySeed, sellCrop, fulfillOrder, sleep, stageOf,
  };
}
