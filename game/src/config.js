// KEBUN SENJA — config: tanaman, musim, cuaca, ekonomi, layout.
// Semua angka gameplay hidup di sini, bukan tersebar di logika.

export const VIEW = { width: 1280, height: 720 };

export const SEASONS = [
  { id: 'semi', name: 'Musim Semi', short: 'SEMI', color: '#8fce6e', sky: ['#ffd9a0', '#bfe8ff'], boost: ['lobak', 'wortel'], desc: 'Lobak & wortel tumbuh 1,5x' },
  { id: 'panas', name: 'Musim Panas', short: 'PANAS', color: '#ffb347', sky: ['#ffe29a', '#7ec8f7'], boost: ['tomat', 'stroberi'], desc: 'Tomat & stroberi tumbuh 1,5x' },
  { id: 'gugur', name: 'Musim Gugur', short: 'GUGUR', color: '#e08a4c', sky: ['#ffc98a', '#a8c8e8'], boost: ['labu', 'wortel'], desc: 'Labu & wortel tumbuh 1,5x' },
  { id: 'dingin', name: 'Musim Dingin', short: 'DINGIN', color: '#9fc4e8', sky: ['#dfe9f5', '#8fb4d9'], boost: ['kunang'], desc: 'Embun beku — semua lambat, kunang tetap tumbuh' },
];
export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = 28;

export const CROPS = {
  lobak: { name: 'Lobak', days: 2, cost: 3, sell: 8, color: '#e85d75', leaf: '#4da34a', size: 0.85, seasons: ['semi', 'gugur'], night: false, desc: 'Cepat panen, murah' },
  wortel: { name: 'Wortel', days: 3, cost: 5, sell: 14, color: '#f28c28', leaf: '#3f9142', size: 0.9, seasons: ['semi', 'gugur'], night: false, desc: 'Setia di dua musim' },
  tomat: { name: 'Tomat', days: 4, cost: 8, sell: 22, color: '#e23b2e', leaf: '#2f7d32', size: 1.0, seasons: ['panas'], night: false, desc: 'Manis di musim panas' },
  stroberi: { name: 'Stroberi', days: 5, cost: 10, sell: 30, color: '#ff4d6d', leaf: '#2e7d32', size: 0.95, seasons: ['panas'], night: false, desc: 'Manis, harga tinggi' },
  labu: { name: 'Labu', days: 7, cost: 12, sell: 40, color: '#f28c13', leaf: '#3a7d2c', size: 1.25, seasons: ['gugur'], night: false, desc: 'Raksasa musim gugur' },
  kunang: { name: 'Beri Kunang', days: 5, cost: 15, sell: 55, color: '#b388ff', leaf: '#5c6bc0', size: 1.0, seasons: ['semi', 'panas', 'gugur', 'dingin'], night: true, desc: 'Tumbuh di malam hari, bercahaya' },
};
export const CROP_ORDER = ['lobak', 'wortel', 'tomat', 'stroberi', 'labu', 'kunang'];
export const STAGE_NAMES = ['Benih', 'Kecambah', 'Tumbuh', 'Hampir panen', 'Siap panen'];

export const WEATHERS = {
  cerah: { name: 'Cerah', icon: '☀', dry: 35, desc: 'Tanah cepat kering' },
  berawan: { name: 'Berawan', icon: '☁', dry: 15, desc: 'Sejuk, tanah awet' },
  hujan: { name: 'Hujan', icon: '☂', dry: 0, desc: 'Hujan menyiram gratis!' },
  kemarau: { name: 'Kemarau', icon: '♨', dry: 55, desc: 'Panas terik — siram lebih!' },
};

export const TOOLS = {
  hoe: { name: 'Cangkul', key: '1', desc: 'Gali bedengan / bersihkan layu' },
  can: { name: 'Ember Siram', key: '2', desc: 'Siram sampai tanah lembap' },
  seed: { name: 'Benih', key: '3', desc: 'Tanam benih terpilih (Q/E ganti)' },
  basket: { name: 'Keranjang', key: '4', desc: 'Panen tanaman matang' },
};

export const START = {
  coins: 30,
  seeds: { lobak: 5, wortel: 3, tomat: 2, stroberi: 0, labu: 0, kunang: 0 },
  beds: 12,
};

export const DAY_LENGTH_SECONDS = 120; // satu hari permainan = 120 detik waktu nyata
export const COMPOST_BOOST = 1.5; // kompos: pertumbuhan 1,5x sehari
export const SEASON_BOOST = 1.5;
export const WINTER_SLOW = 0.6;
export const DRY_GROWTH = 0.3; // tanah kering: tumbuh 0,3x
export const WITHER_DAYS = 2; // matang tak dipanen selama ini -> layu
export const SNAIL_EAT = 0.2; // siput memakan 0,2 progres per hari

// Layout taman (canvas 1280x720).
export const LAYOUT = {
  hudH: 58,
  garden: { x: 16, y: 178, w: 856, h: 456 },
  panel: { x: 888, y: 74, w: 376, h: 560 },
  bottom: { y: 646, h: 62 },
  bedsCols: 4,
  bedsRows: 3,
};
