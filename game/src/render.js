// KEBUN SENJA — semua gambar, canvas 2D murni, tanpa aset luar.
// Langit berubah mengikuti jam (fajar–siang–senja–malam) dan musim; dunia digambar
// berlapis: pita latar (langit, bukit, rumah, pagar, ayam), tanah rumput, bedengan,
// makhluk hidup di atasnya, lalu HUD.

import { CROPS, CROP_ORDER, LAYOUT, SEASONS, STAGE_NAMES, TOOLS, WEATHERS } from './config.js';
import { stageOf } from './world.js';

const W = 1280;
const H = 720;

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  return [0, 1, 2].map((i) => Math.round(lerp(c1[i], c2[i], t)));
}
function css(c) { return `rgb(${c[0]},${c[1]},${c[2]})`; }
function hexRgb(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

// Keyframe langit: [jam 0..1, atas, bawah]
const SKY_KEYS = [
  [0.0, '#ffd9a0', '#fff3d6'],
  [0.35, '#8ec9ee', '#dff2ff'],
  [0.7, '#ffb36b', '#ffe9b8'],
  [0.85, '#e8836b', '#7e6aa8'],
  [1.0, '#1c2a52', '#3a4a7a'],
];

function skyAt(t) {
  let a = SKY_KEYS[0];
  let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i += 1) {
    if (t >= SKY_KEYS[i][0] && t <= SKY_KEYS[i + 1][0]) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const f = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]);
  return [css(mix(hexRgb(a[1]), hexRgb(b[1]), f)), css(mix(hexRgb(a[2]), hexRgb(b[2]), f))];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false, font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function bedRect(i) {
  const g = LAYOUT.garden;
  const cols = LAYOUT.bedsCols;
  const bw = (g.w - (cols - 1) * 14) / cols;
  const bh = (g.h - (LAYOUT.bedsRows - 1) * 14) / LAYOUT.bedsRows;
  const col = i % cols;
  const row = Math.floor(i / cols);
  return { x: g.x + col * (bw + 14), y: g.y + row * (bh + 14), w: bw, h: bh };
}

// ---- tanaman per tahap (digambar prosedural, 3 rumpun per bedengan) ----
function drawCrop(ctx, cropId, stage, x, y, s, t, glow) {
  const c = CROPS[cropId];
  const sway = Math.sin(t * 1.4 + x * 0.05) * 2;
  ctx.save();
  ctx.translate(x + sway, y);
  if (stage === 0) {
    // Benih harus terbaca di atas tanah gelap: titik krem terang, bukan cokelat.
    ctx.fillStyle = '#e9d8a6';
    for (let k = -1; k <= 1; k += 1) { ctx.beginPath(); ctx.arc(k * 12, 0, 3, 0, 7); ctx.fill(); }
  } else if (stage === 1) {
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-4, -8, -8, -10); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -8, 8, -10); ctx.stroke();
    ctx.fillStyle = c.leaf;
    ctx.beginPath(); ctx.ellipse(-8, -11, 4, 2.5, -0.6, 0, 7); ctx.ellipse(8, -11, 4, 2.5, 0.6, 0, 7); ctx.fill();
  } else {
    const hgt = stage === 2 ? 16 * s : stage === 3 ? 26 * s : 32 * s;
    ctx.strokeStyle = c.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -hgt * 0.6, 0, -hgt); ctx.stroke();
    ctx.fillStyle = c.leaf;
    for (const [lx, ly, r] of [[-9, -hgt * 0.4, 0.5], [9, -hgt * 0.55, -0.5], [-6, -hgt * 0.75, 0.4]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, 8 * s, 3.5 * s, r, 0, 7); ctx.fill();
    }
    if (stage >= 3) {
      ctx.fillStyle = stage === 3 ? '#fff3b0' : c.color;
      const n = stage === 3 ? 2 : 4;
      for (let k = 0; k < n; k += 1) {
        const fx = (k % 2 === 0 ? -7 : 7) + (k > 1 ? (k % 2 === 0 ? 2 : -2) : 0);
        const fy = -hgt - 2 + (k > 1 ? 6 : 0);
        ctx.beginPath(); ctx.arc(fx, fy, stage === 3 ? 2.5 : 5 * s, 0, 7); ctx.fill();
      }
    }
    if (glow && stage >= 2) {
      const g = ctx.createRadialGradient(0, -hgt, 2, 0, -hgt, 26);
      g.addColorStop(0, 'rgba(179,136,255,0.55)');
      g.addColorStop(1, 'rgba(179,136,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -hgt, 26, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function drawBed(ctx, world, i, t, hover) {
  const b = world.state.beds[i];
  const r = bedRect(i);
  // Bayangan + bingkai kayu.
  ctx.fillStyle = 'rgba(60,30,10,0.25)';
  roundRect(ctx, r.x + 3, r.y + 5, r.w, r.h, 10); ctx.fill();
  ctx.fillStyle = '#8a5a33';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
  ctx.fillStyle = '#a9743f';
  roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8); ctx.fill();
  // Tanah — makin gelap kalau lembap.
  const moist = b.moisture / 100;
  const soil = mix(hexRgb('#6b4423'), hexRgb('#3f2712'), moist);
  ctx.fillStyle = css(soil);
  roundRect(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 6); ctx.fill();
  // Alur garu.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  for (let k = 1; k <= 3; k += 1) {
    const yy = r.y + 8 + ((r.h - 16) * k) / 4;
    ctx.beginPath(); ctx.moveTo(r.x + 12, yy); ctx.lineTo(r.x + r.w - 12, yy); ctx.stroke();
  }
  if (b.tilled && !b.crop) {
    text(ctx, 'siap tanam', r.x + r.w / 2, r.y + r.h / 2, 13, 'rgba(255,240,200,0.75)', 'center');
  }
  if (b.crop) {
    const st = stageOf(b.progress);
    const night = world.state.timeOfDay > 0.75;
    const c = CROPS[b.crop];
    for (let k = -1; k <= 1; k += 1) {
      drawCrop(ctx, b.crop, st, r.x + r.w / 2 + k * 52, r.y + r.h - 30, c.size ?? 1, t, b.crop === 'kunang' && night);
    }
    if (b.withered) {
      ctx.fillStyle = 'rgba(90,60,20,0.85)';
      text(ctx, 'LAYU — cangkul untuk kompos', r.x + r.w / 2, r.y + 18, 12, '#ffd9a0', 'center', true);
    } else if (st === 4) {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(r.x + r.w - 18, r.y + 18, 11, 0, 7); ctx.fill();
      text(ctx, '!', r.x + r.w - 18, r.y + 19, 14, '#7a4d00', 'center', true);
      text(ctx, STAGE_NAMES[4], r.x + r.w / 2, r.y + 18, 12, '#fff3d6', 'center', true);
    } else {
      text(ctx, `${STAGE_NAMES[st]} ${Math.floor(b.progress * 100)}%`, r.x + r.w / 2, r.y + 18, 12, 'rgba(255,243,214,0.9)', 'center');
    }
    if (b.composted) text(ctx, '✦ kompos', r.x + 62, r.y + r.h - 14, 11, '#c9f7b0', 'left');
  }
  if (b.snail) {
    const sx = r.x + r.w / 2 + Math.sin(t * 0.8) * 8;
    ctx.fillStyle = '#c98f4e';
    ctx.beginPath(); ctx.arc(sx, r.y + r.h - 20, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.arc(sx + 8, r.y + r.h - 20, 5, 0, 7); ctx.fill();
    text(ctx, 'siput! klik untuk usir', r.x + r.w / 2, r.y + 34, 11, '#ffd9a0', 'center', true);
  }
  // Indikator kelembapan.
  ctx.fillStyle = 'rgba(20,40,80,0.55)';
  roundRect(ctx, r.x + 10, r.y + r.h - 24, 46, 14, 7); ctx.fill();
  if (moist > 0.02) {
    ctx.fillStyle = moist > 0.3 ? '#6ec6ff' : '#ffb36b';
    roundRect(ctx, r.x + 12, r.y + r.h - 22, 42 * moist, 10, 5); ctx.fill();
  }
  if (hover === i) {
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12); ctx.stroke();
  }
}

function drawGardener(ctx, world, t) {
  const g = world.state.gardener;
  const walking = Math.hypot(g.tx - g.x, g.ty - g.y) > 4;
  const bob = walking ? Math.sin(t * 10) * 2 : Math.sin(t * 2) * 0.8;
  ctx.save();
  ctx.translate(g.x, g.y + bob);
  ctx.scale(1.25, 1.25);
  ctx.fillStyle = 'rgba(60,30,10,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 14, 16, 5, 0, 0, 7); ctx.fill();
  // Badan + celemek.
  ctx.fillStyle = '#4a7c59';
  roundRect(ctx, -11, -6, 22, 18, 7); ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, -8, -2, 16, 14, 5); ctx.fill();
  // Kepala + topi jerami.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -14, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(0, -20, 14, 4, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -21, 7, Math.PI, 0); ctx.fill();
  // Alat di tangan.
  if (world.state.tool === 'can') {
    ctx.fillStyle = '#3f7fbf';
    roundRect(ctx, 10, -8, 16, 12, 4); ctx.fill();
    ctx.strokeStyle = '#3f7fbf'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(24, -4); ctx.lineTo(32, 2); ctx.stroke();
    if (g.watering > 0) {
      ctx.fillStyle = 'rgba(110,198,255,0.9)';
      for (let k = 0; k < 6; k += 1) {
        const dx = 34 + k * 3 + Math.sin(t * 6 + k) * 2;
        const dy = 6 + ((t * 60 + k * 13) % 26);
        ctx.beginPath(); ctx.arc(dx, dy, 2.2, 0, 7); ctx.fill();
      }
    }
  } else if (world.state.tool === 'hoe') {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(12, -8); ctx.lineTo(24, -22); ctx.stroke();
    ctx.fillStyle = '#b8b8c8';
    ctx.beginPath(); ctx.moveTo(24, -22); ctx.lineTo(30, -16); ctx.lineTo(26, -12); ctx.closePath(); ctx.fill();
  } else if (world.state.tool === 'basket') {
    ctx.fillStyle = '#a9743f';
    ctx.beginPath(); ctx.ellipse(14, 2, 11, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e85d75';
    ctx.beginPath(); ctx.arc(10, -2, 3.5, 0, 7); ctx.arc(18, -3, 3.5, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.arc(14, -4, 4, 0, 7); ctx.fill();
    ctx.fillStyle = '#4da34a';
    ctx.beginPath(); ctx.ellipse(14, -10, 3, 5, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawWorld(ctx, world, t, hover) {
  const s = world.state;
  const seasonIdx = Math.min(3, Math.floor((s.day - 1) / 7));
  const [skyTop, skyBot] = skyAt(s.timeOfDay);
  // Langit pita latar (0..178).
  const grad = ctx.createLinearGradient(0, 0, 0, 178);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(1, skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 178);
  // Tanah rumput di bawah pita latar.
  const grass = ctx.createLinearGradient(0, 160, 0, H);
  grass.addColorStop(0, seasonIdx === 3 ? '#a8b89a' : '#79a85c');
  grass.addColorStop(1, seasonIdx === 3 ? '#8a9a80' : '#5d8f4e');
  ctx.fillStyle = grass;
  ctx.fillRect(0, 160, W, H - 160);
  // Bercak rumput.
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let k = 0; k < 24; k += 1) {
    const px = (k * 211) % W;
    const py = 180 + ((k * 137) % 440);
    ctx.beginPath(); ctx.ellipse(px, py, 34, 10, 0, 0, 7); ctx.fill();
  }
  // Bintang + bulan di malam hari.
  const night = Math.max(0, (s.timeOfDay - 0.8) / 0.2);
  if (night > 0) {
    ctx.fillStyle = `rgba(255,255,255,${0.8 * night})`;
    for (let k = 0; k < 40; k += 1) {
      const sx = (k * 137) % W;
      const sy = (k * 89) % 120;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.fillStyle = '#f5f0d8';
    ctx.beginPath(); ctx.arc(1120, 80, 22, 0, 7); ctx.fill();
    ctx.fillStyle = '#d8d0a8';
    ctx.beginPath(); ctx.arc(1112, 75, 5, 0, 7); ctx.arc(1128, 86, 3.5, 0, 7); ctx.fill();
  }
  // Matahari.
  if (s.timeOfDay < 0.85) {
    const sunX = 120 + s.timeOfDay * 1000;
    const sunY = 130 - Math.sin(s.timeOfDay * Math.PI) * 80;
    const g = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 52);
    g.addColorStop(0, 'rgba(255,214,120,0.95)');
    g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sunX, sunY, 52, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd878';
    ctx.beginPath(); ctx.arc(sunX, sunY, 19, 0, 7); ctx.fill();
  }
  // Awan melayang.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let k = 0; k < 3; k += 1) {
    const cx = ((t * 6 + k * 430) % 1400) - 60;
    const cy = 66 + k * 26;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 40, 12, 0, 0, 7);
    ctx.ellipse(cx + 26, cy + 3, 30, 10, 0, 0, 7);
    ctx.ellipse(cx - 26, cy + 4, 26, 9, 0, 0, 7);
    ctx.fill();
  }
  // Bukit jauh + dekat.
  ctx.fillStyle = seasonIdx === 3 ? '#b9c9d9' : '#7fb069';
  ctx.beginPath(); ctx.moveTo(0, 150);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 128 + Math.sin(x * 0.01) * 12);
  ctx.lineTo(W, 178); ctx.lineTo(0, 178); ctx.closePath(); ctx.fill();
  ctx.fillStyle = seasonIdx === 3 ? '#9db3c9' : '#5d8f4e';
  ctx.beginPath(); ctx.moveTo(0, 165);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 152 + Math.cos(x * 0.013) * 8);
  ctx.lineTo(W, 178); ctx.lineTo(0, 178); ctx.closePath(); ctx.fill();
  // Rumah (kiri) + gudang (tengah-kanan) + pohon apel.
  ctx.fillStyle = '#b5763f';
  ctx.fillRect(40, 108, 78, 52);
  ctx.fillStyle = '#8a4a2a';
  ctx.beginPath(); ctx.moveTo(32, 110); ctx.lineTo(79, 80); ctx.lineTo(126, 110); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(70, 132, 18, 28);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(48, 118, 13, 13); ctx.fillRect(96, 118, 13, 13);
  // Asap cerobong.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let k = 0; k < 3; k += 1) {
    const ay = 76 - ((t * 12 + k * 18) % 54);
    ctx.beginPath(); ctx.arc(110 + Math.sin(t + k) * 3, ay, 4 + k, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#7a4a26';
  ctx.fillRect(660, 116, 58, 44);
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath(); ctx.moveTo(654, 118); ctx.lineTo(689, 94); ctx.lineTo(724, 118); ctx.closePath(); ctx.fill();
  // Pohon apel.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(806, 112, 11, 48);
  ctx.fillStyle = seasonIdx === 3 ? '#c9d6e2' : '#4da34a';
  ctx.beginPath(); ctx.arc(811, 96, 34, 0, 7); ctx.arc(784, 110, 21, 0, 7); ctx.arc(838, 110, 21, 0, 7); ctx.fill();
  if (seasonIdx !== 3) {
    ctx.fillStyle = '#e23b2e';
    for (const [ax, ay] of [[790, 92], [812, 104], [830, 92], [798, 112]]) {
      ctx.beginPath(); ctx.arc(ax, ay, 3.5, 0, 7); ctx.fill();
    }
  }
  // Kolam kecil + bebek.
  ctx.fillStyle = '#6fb7d9';
  ctx.beginPath(); ctx.ellipse(560, 168, 46, 9, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(560, 168, 34, 6, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(552, 165, 7, 4, 0, 0, 7); ctx.fill();
  // Pagar kayu di depan kebun.
  ctx.fillStyle = '#a9743f';
  for (let x = 20; x < 880; x += 46) ctx.fillRect(x, 158, 7, 20);
  ctx.fillRect(16, 163, 856, 4);
  // Bunga liar di kaki pagar.
  for (const [fx, fy, fc] of [[300, 176, '#ff8fb0'], [360, 177, '#ffd94d'], [420, 176, '#ff8fb0'], [760, 177, '#c9a0ff'], [830, 176, '#ffd94d']]) {
    ctx.fillStyle = fc;
    ctx.beginPath(); ctx.arc(fx, fy, 3.5, 0, 7); ctx.fill();
  }
  // Ayam-ayam di rumput.
  for (const [cx, base, col] of [[150, 172, '#fff'], [196, 174, '#d8a05a']]) {
    const px = cx + Math.sin(t * 0.7 + cx) * 12;
    const peck = Math.sin(t * 3 + cx) > 0.4 ? 3 : 0;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(px, base, 10, 7, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 8, base - 6 + peck, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath(); ctx.moveTo(px + 11, base - 9 + peck); ctx.lineTo(px + 15, base - 7 + peck); ctx.lineTo(px + 11, base - 5 + peck); ctx.closePath(); ctx.fill();
  }
  // Kucing tidur di pagar.
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath(); ctx.ellipse(820, 156, 13, 6, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(833, 153, 5, 0, 7); ctx.fill();
  // Bedengan.
  for (let i = 0; i < 12; i += 1) drawBed(ctx, world, i, t, hover);
  drawGardener(ctx, world, t);
  // Kupu-kupu di atas kebun.
  for (let k = 0; k < 2; k += 1) {
    const bx = 300 + k * 260 + Math.sin(t * 0.9 + k * 2) * 40;
    const by = 210 + Math.cos(t * 1.3 + k) * 18;
    ctx.fillStyle = k === 0 ? '#ff9ecf' : '#ffd94d';
    ctx.beginPath(); ctx.ellipse(bx - 4, by, 5, 3, -0.5, 0, 7); ctx.ellipse(bx + 4, by, 5, 3, 0.5, 0, 7); ctx.fill();
  }
  // Kunang-kunang saat senja/malam.
  if (s.timeOfDay > 0.7) {
    const a = (s.timeOfDay - 0.7) / 0.3;
    for (let k = 0; k < 14; k += 1) {
      const fx = 100 + ((k * 173) % 1100) + Math.sin(t * 0.8 + k * 1.7) * 18;
      const fy = 220 + ((k * 97) % 380) + Math.cos(t * 0.6 + k) * 12;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + k * 2.4));
      ctx.fillStyle = `rgba(255,230,120,${a * tw})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, 7); ctx.fill();
    }
  }
  // Hujan di atas segalanya.
  if (s.weather === 'hujan') {
    ctx.strokeStyle = 'rgba(180,210,255,0.7)'; ctx.lineWidth = 1.5;
    for (let k = 0; k < 40; k += 1) {
      const rx = (k * 97 + t * 120) % W;
      const ry = (k * 53 + t * 300) % H;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 14); ctx.stroke();
    }
  }
  // Cahaya senja hangat.
  if (s.timeOfDay > 0.65 && s.timeOfDay < 0.9) {
    const warm = ctx.createLinearGradient(0, 0, 0, H);
    warm.addColorStop(0, 'rgba(255,170,80,0)');
    warm.addColorStop(1, `rgba(255,150,60,${0.12 * Math.sin((s.timeOfDay - 0.65) / 0.25 * Math.PI)})`);
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, W, H);
  }
  if (night > 0) {
    ctx.fillStyle = `rgba(20,30,70,${0.22 * night})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawHud(ctx, world) {
  const s = world.state;
  const season = SEASONS[Math.min(3, Math.floor((s.day - 1) / 7))];
  ctx.fillStyle = 'rgba(40,26,12,0.82)';
  roundRect(ctx, 12, 8, W - 24, 46, 12); ctx.fill();
  text(ctx, '🪙', 30, 32, 20, '#ffd94d');
  text(ctx, `${s.coins}`, 56, 32, 22, '#ffd94d', 'left', true);
  text(ctx, `Skor ${world.score()}`, 150, 32, 16, '#fff3d6', 'left', true);
  text(ctx, `Hari ${s.day}/28 · ${season.name}`, 330, 32, 18, '#ffffff', 'left', true);
  const w = WEATHERS[s.weather];
  text(ctx, `${w.icon} ${w.name}`, 560, 32, 16, '#dff2ff');
  // Dial waktu (matahari bergerak).
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(700, 32, 13, Math.PI, 0); ctx.stroke();
  const ang = Math.PI + s.timeOfDay * Math.PI;
  ctx.fillStyle = '#ffd878';
  ctx.beginPath(); ctx.arc(700 + Math.cos(ang) * 13, 32 - Math.sin(ang) * 13, 5, 0, 7); ctx.fill();
  const hh = 6 + Math.floor(s.timeOfDay * 16);
  text(ctx, `${String(hh).padStart(2, '0')}:00`, 730, 32, 15, '#fff3d6');
  text(ctx, 'M pasar · T tidur · 1-4 alat', 830, 32, 14, '#c9d6c9');
  text(ctx, 'KEBUN SENJA', 1160, 32, 16, '#ffd94d', 'center', true);
}

function drawPanel(ctx, world) {
  const s = world.state;
  const p = LAYOUT.panel;
  ctx.fillStyle = 'rgba(245,235,205,0.96)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 12); ctx.fill();
  ctx.strokeStyle = '#a9743f'; ctx.lineWidth = 2;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12); ctx.stroke();
  let y = p.y + 18;
  text(ctx, '🌱 BENIH  (klik = pilih, 3 = tanam)', p.x + 14, y, 14, '#5a3a22', 'left', true);
  y += 22;
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    const sel = s.seedSel === id;
    if (sel) { ctx.fillStyle = 'rgba(255,217,77,0.45)'; roundRect(ctx, p.x + 8, y - 11, p.w - 16, 22, 6); ctx.fill(); }
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(p.x + 22, y, 6, 0, 7); ctx.fill();
    text(ctx, `${c.name}`, p.x + 36, y, 13, '#3a2a18', 'left', true);
    text(ctx, `${c.days} hr · ${c.cost} koin`, p.x + 150, y, 12, '#7a6a55');
    text(ctx, `x${s.seeds[id] ?? 0}`, p.x + p.w - 22, y, 13, '#3a2a18', 'right', true);
    y += 24;
  }
  y += 6;
  text(ctx, '🧺 PANEN  (M = pasar: jual / pesanan)', p.x + 14, y, 14, '#5a3a22', 'left', true);
  y += 22;
  for (const id of CROP_ORDER) {
    const c = CROPS[id];
    text(ctx, `${c.name}`, p.x + 36, y, 13, '#3a2a18');
    text(ctx, `x${s.harvest[id] ?? 0} · jual ${c.sell}`, p.x + 150, y, 12, '#7a6a55');
    y += 20;
  }
  y += 4;
  // Kalender musim mini 4x7.
  text(ctx, '📅 KALENDER MUSIM — 28 hari', p.x + 14, y, 14, '#5a3a22', 'left', true);
  y += 20;
  const cw = 44;
  const ch = 15;
  for (let si = 0; si < 4; si += 1) {
    text(ctx, SEASONS[si].short, p.x + 14, y + 8, 11, SEASONS[si].color === '#ffb347' ? '#b57600' : '#5a3a22', 'left', true);
    for (let d = 0; d < 7; d += 1) {
      const day = si * 7 + d + 1;
      const cx = p.x + 74 + d * cw;
      ctx.fillStyle = day === s.day ? '#ffd94d' : day < s.day ? '#d8cbb0' : SEASONS[si].color;
      roundRect(ctx, cx, y, cw - 4, ch, 3); ctx.fill();
      if (day === s.day) { ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 2; roundRect(ctx, cx, y, cw - 4, ch, 3); ctx.stroke(); }
    }
    y += 19;
  }
  y += 8;
  text(ctx, '📜 PESANAN WARGA', p.x + 14, y, 14, '#5a3a22', 'left', true);
  y += 20;
  for (const o of s.orders) {
    const have = s.harvest[o.crop] ?? 0;
    text(ctx, `${o.who}: ${o.qty}x ${CROPS[o.crop].name} (${have}/${o.qty})`, p.x + 14, y, 13, o.done ? '#4da34a' : '#3a2a18');
    text(ctx, o.done ? 'SELESAI ✓' : `+${o.reward} koin`, p.x + p.w - 16, y, 13, o.done ? '#4da34a' : '#b57600', 'right', true);
    y += 20;
  }
  text(ctx, `Kompos: ${s.compost}  ·  Air tanah: siram tiap hari!`, p.x + 14, y + 8, 12, '#7a6a55');
}

function drawBottom(ctx, world) {
  const s = world.state;
  const tool = TOOLS[s.tool];
  ctx.fillStyle = 'rgba(40,26,12,0.82)';
  roundRect(ctx, 12, 646, W - 24, 62, 12); ctx.fill();
  text(ctx, `Alat: ${tool.name} (${tool.key})`, 30, 668, 15, '#ffd94d', 'left', true);
  text(ctx, tool.desc, 30, 690, 13, '#fff3d6');
  text(ctx, s.seedSel ? `Benih terpilih: ${CROPS[s.seedSel].name} (Q/E ganti)` : '', 330, 668, 13, '#c9f7b0');
  text(ctx, s.log, 330, 690, 13, '#ffffff');
}

function drawButtons(ctx, buttons) {
  for (const b of buttons) {
    ctx.fillStyle = b.primary ? '#e8a13c' : 'rgba(245,235,205,0.95)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 2;
    roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.size ?? 16, b.primary ? '#3a2a18' : '#5a3a22', 'center', true);
  }
}

export function layoutButtons(screen, world) {
  if (screen === 'title') {
    return [
      { id: 'start', label: '🌱 Mulai Berkebun', x: 490, y: 430, w: 300, h: 56, primary: true, size: 20 },
      { id: 'how', label: 'Cara Main', x: 490, y: 500, w: 300, h: 44, size: 16 },
    ];
  }
  if (screen === 'market') {
    const btns = [{ id: 'close', label: 'Tutup (Esc)', x: 1000, y: 86, w: 170, h: 40, size: 15 }];
    CROP_ORDER.forEach((id, i) => {
      btns.push({ id: `buy-${id}`, label: `Beli ${CROPS[id].cost}`, x: 470, y: 178 + i * 52, w: 90, h: 30, size: 13 });
      btns.push({ id: `sell-${id}`, label: 'Jual 1', x: 860, y: 178 + i * 52, w: 80, h: 30, size: 13 });
    });
    world.state.orders.forEach((o, i) => {
      if (!o.done) btns.push({ id: `order-${i}`, label: `Penuhi +${o.reward}`, x: 900, y: 540 + i * 58, w: 150, h: 26, size: 13 });
    });
    return btns;
  }
  if (screen === 'summary') {
    return [{ id: 'next', label: 'Lanjut ke Hari Berikutnya →', x: 440, y: 520, w: 400, h: 52, primary: true, size: 18 }];
  }
  if (screen === 'festival') {
    return [{ id: 'again', label: '🌻 Main Tahun Baru', x: 490, y: 560, w: 300, h: 52, primary: true, size: 18 }];
  }
  if (screen === 'play') {
    return [
      { id: 'market', label: '🛒 Pasar (M)', x: 896, y: 652, w: 180, h: 30, size: 13 },
      { id: 'sleep', label: '😴 Tidur (T)', x: 1088, y: 652, w: 180, h: 30, size: 13 },
    ];
  }
  return [];
}

function drawTitle(ctx, world, t) {
  ctx.fillStyle = 'rgba(30,20,40,0.7)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(30,20,40,0.5)';
  roundRect(ctx, 280, 110, 720, 270, 16); ctx.fill();
  text(ctx, 'KEBUN SENJA', W / 2, 170, 72, '#ffd94d', 'center', true, 'Georgia, serif');
  text(ctx, '— Dusk Garden —', W / 2, 222, 20, '#fff3d6', 'center', false, 'Georgia, serif');
  text(ctx, 'Tanam di siang hari. Panen di senja hari. Satu tahun, empat musim,', W / 2, 280, 18, '#ffffff', 'center');
  text(ctx, 'enam tanaman — dan satu beri yang hanya tumbuh di malam hari.', W / 2, 306, 18, '#ffffff', 'center');
  text(ctx, '12 bedengan · cuaca & hama · pesanan warga · kalender 28 hari', W / 2, 350, 15, '#ffe9a8', 'center');
  drawButtons(ctx, layoutButtons('title', world));
  text(ctx, 'Keyboard + mouse · tanpa jaringan · suara WebAudio', W / 2, 580, 13, '#d8d0c0', 'center');
}

function drawMarket(ctx, world) {
  const s = world.state;
  ctx.fillStyle = 'rgba(30,20,40,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(245,235,205,0.98)';
  roundRect(ctx, 90, 70, 1100, 560, 14); ctx.fill();
  ctx.strokeStyle = '#a9743f'; ctx.lineWidth = 3;
  roundRect(ctx, 90, 70, 1100, 560, 14); ctx.stroke();
  text(ctx, '🛒 PASAR & KALENDER MUSIM', 640, 112, 26, '#5a3a22', 'center', true, 'Georgia, serif');
  text(ctx, `Koin: ${s.coins}  ·  Kompos: ${s.compost}`, 640, 142, 15, '#7a6a55', 'center');
  text(ctx, 'BELI BENIH', 130, 168, 15, '#5a3a22', 'left', true);
  text(ctx, 'JUAL PANEN', 640, 168, 15, '#5a3a22', 'left', true);
  CROP_ORDER.forEach((id, i) => {
    const c = CROPS[id];
    const y = 192 + i * 52;
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(140, y, 7, 0, 7); ctx.fill();
    text(ctx, `${c.name} — ${c.days} hari, jual ${c.sell}`, 158, y, 14, '#3a2a18');
    text(ctx, `punya x${s.seeds[id] ?? 0}`, 380, y, 13, '#7a6a55');
    text(ctx, `${c.name} x${s.harvest[id] ?? 0}`, 660, y, 14, '#3a2a18');
    text(ctx, `+${c.sell} /buah`, 775, y, 13, '#7a6a55');
  });
  // Kalender besar.
  text(ctx, '📅 KALENDER — 4 MUSIM × 7 HARI', 130, 500, 15, '#5a3a22', 'left', true);
  let y = 522;
  for (let si = 0; si < 4; si += 1) {
    text(ctx, SEASONS[si].name, 130, y + 8, 12, '#5a3a22', 'left', true);
    for (let d = 0; d < 7; d += 1) {
      const day = si * 7 + d + 1;
      const cx = 260 + d * 46;
      ctx.fillStyle = day === s.day ? '#ffd94d' : day < s.day ? '#d8cbb0' : SEASONS[si].color;
      roundRect(ctx, cx, y, 40, 16, 3); ctx.fill();
      if (day === s.day) { ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 2; roundRect(ctx, cx, y, 40, 16, 3); ctx.stroke(); }
    }
    y += 22;
  }
  text(ctx, '📜 PESANAN WARGA', 900, 500, 15, '#5a3a22', 'left', true);
  s.orders.forEach((o, i) => {
    const yy = 522 + i * 58;
    const have = s.harvest[o.crop] ?? 0;
    text(ctx, o.done ? `${o.who}: ${o.qty}x ${CROPS[o.crop].name} — SELESAI ✓` : `${o.who}: ${o.qty}x ${CROPS[o.crop].name} (${have}/${o.qty}) · +${o.reward} koin`, 900, yy, 13, o.done ? '#4da34a' : '#3a2a18');
  });
  drawButtons(ctx, layoutButtons('market', world));
}

function drawSummary(ctx, world) {
  const s = world.state;
  const sum = s.lastSummary;
  ctx.fillStyle = 'rgba(30,20,40,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(245,235,205,0.98)';
  roundRect(ctx, 340, 130, 600, 380, 14); ctx.fill();
  ctx.strokeStyle = '#a9743f'; ctx.lineWidth = 3;
  roundRect(ctx, 340, 130, 600, 380, 14); ctx.stroke();
  text(ctx, `🌙 Hari ${sum ? sum.day : s.day - 1} Selesai`, 640, 180, 28, '#5a3a22', 'center', true, 'Georgia, serif');
  if (sum) {
    text(ctx, `${sum.season} · cuaca ${sum.weather}`, 640, 216, 15, '#7a6a55', 'center');
    text(ctx, `Tanaman tumbuh hari ini: ${sum.grew}  ·  Naik tahap: ${sum.advanced ?? 0}`, 640, 262, 16, '#3a2a18', 'center');
    text(ctx, `Tanaman layu: ${sum.withered}  ·  Siap panen besok: ${sum.ready ?? 0}`, 640, 292, 16, sum.withered ? '#c0392b' : '#3a2a18', 'center');
    text(ctx, `Koin: ${sum.coins}  ·  Skor: ${sum.score}`, 640, 322, 16, '#3a2a18', 'center', true);
    text(ctx, 'Tanaman yang matang menunggu dipanen besok pagi.', 640, 368, 14, '#7a6a55', 'center');
    text(ctx, 'Ingat: tanah kering memperlambat tumbuh — siram sebelum tidur!', 640, 394, 14, '#7a6a55', 'center');
  }
  drawButtons(ctx, layoutButtons('summary', world));
}

function drawFestival(ctx, world, t) {
  const s = world.state;
  // Langit senja festival.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2c2140');
  grad.addColorStop(0.6, '#e8836b');
  grad.addColorStop(1, '#ffb36b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Kawat lampion di atas.
  ctx.strokeStyle = 'rgba(40,25,15,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 96); ctx.lineTo(W, 96); ctx.stroke();
  // Lampion.
  for (let k = 0; k < 12; k += 1) {
    const lx = 60 + k * 105 + Math.sin(t * 0.7 + k) * 6;
    const ly = 120 + (k % 3) * 26;
    ctx.fillStyle = k % 2 ? '#ff5d5d' : '#ffd94d';
    ctx.beginPath(); ctx.ellipse(lx, ly, 12, 16, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.moveTo(lx, ly - 16); ctx.lineTo(lx, 96); ctx.stroke();
  }
  // Kunang-kunang pesta.
  for (let k = 0; k < 20; k += 1) {
    const fx = (k * 173) % W + Math.sin(t + k) * 14;
    const fy = 200 + ((k * 97) % 380) + Math.cos(t * 0.8 + k) * 10;
    ctx.fillStyle = `rgba(255,230,120,${0.5 + 0.5 * Math.abs(Math.sin(t * 2 + k))})`;
    ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, 7); ctx.fill();
  }
  text(ctx, '🎉 FESTIVAL PANEN 🎉', W / 2, 200, 48, '#ffd94d', 'center', true, 'Georgia, serif');
  text(ctx, 'Satu tahun penuh di Kebun Senja — empat musim sudah lewat.', W / 2, 252, 18, '#ffffff', 'center');
  ctx.fillStyle = 'rgba(245,235,205,0.97)';
  roundRect(ctx, 390, 290, 500, 220, 14); ctx.fill();
  text(ctx, `Koin yang diraih: ${s.coinsEarned}`, 640, 330, 18, '#3a2a18', 'center');
  text(ctx, `Total panen: ${s.harvestedTotal} tanaman`, 640, 366, 18, '#3a2a18', 'center');
  text(ctx, `Musim selesai: ${s.seasonsDone} dari 4`, 640, 402, 18, '#3a2a18', 'center');
  text(ctx, `Koin di tangan: ${s.coins}`, 640, 438, 18, '#3a2a18', 'center');
  text(ctx, `SKOR AKHIR: ${world.score()}`, 640, 482, 26, '#b57600', 'center', true);
  drawButtons(ctx, layoutButtons('festival', world));
  text(ctx, 'Terima kasih sudah berkebun — sampai jumpa tahun depan!', W / 2, 650, 14, '#fff3d6', 'center');
}

export function render(ctx, world, screen, animTime, hoverBed) {
  ctx.clearRect(0, 0, W, H);
  drawWorld(ctx, world, animTime, hoverBed);
  if (screen === 'title') {
    drawTitle(ctx, world, animTime);
    return;
  }
  drawHud(ctx, world);
  drawPanel(ctx, world);
  drawBottom(ctx, world);
  drawButtons(ctx, layoutButtons('play', world));
  if (screen === 'market') drawMarket(ctx, world);
  if (screen === 'summary') drawSummary(ctx, world);
  if (screen === 'festival') drawFestival(ctx, world, animTime);
}

export { bedRect };
