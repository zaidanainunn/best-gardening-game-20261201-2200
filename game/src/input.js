// KEBUN SENJA — input keyboard + mouse, semua lewat handler ini.
// Klik bedengan = pakai alat aktif; klik panel benih = pilih benih;
// tombol layar (layoutButtons) diklik lewat hit-test yang sama.

import { bedRect, layoutButtons } from './render.js';
import { LAYOUT } from './config.js';

export function attachInput(canvas, game) {
  function scale(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }

  function bedAt(x, y) {
    for (let i = 0; i < 12; i += 1) {
      const b = bedRect(i);
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return i;
    }
    return -1;
  }

  function buttonAt(x, y) {
    const btns = layoutButtons(game.screen, game.world);
    for (const b of btns) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
    }
    return null;
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = scale(e);
    game.hoverBed = bedAt(p.x, p.y);
  });

  canvas.addEventListener('click', (e) => {
    const p = scale(e);
    const btn = buttonAt(p.x, p.y);
    if (btn) { game.clickButton(btn); return; }
    if (game.screen !== 'play') return;
    // Klik panel benih = pilih benih.
    const panel = LAYOUT.panel;
    if (p.x >= panel.x && p.x <= panel.x + panel.w && p.y >= panel.y + 40 && p.y <= panel.y + 40 + 6 * 24) {
      const idx = Math.floor((p.y - (panel.y + 40)) / 24);
      const ids = ['lobak', 'wortel', 'tomat', 'stroberi', 'labu', 'kunang'];
      if (idx >= 0 && idx < 6) { game.world.state.seedSel = ids[idx]; game.world.state.tool = 'seed'; return; }
    }
    const bed = bedAt(p.x, p.y);
    if (bed >= 0) {
      const b = game.world.state.beds[bed];
      if (b.snail) { game.act('snail', bed); return; }
      const r = bedRect(bed);
      game.world.state.gardener.tx = r.x + r.w / 2;
      game.world.state.gardener.ty = r.y + r.h + 34;
      game.act('bed', bed);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    const s = game.world.state;
    if (k === 'escape') { if (game.screen === 'market' || game.screen === 'summary') game.setScreen('play'); return; }
    if (k === 'm') { game.setScreen(game.screen === 'market' ? 'play' : 'market'); return; }
    if (k === 't' && game.screen === 'play') { game.sleepDay(); return; }
    if (k === 'c' && game.screen === 'play' && game.hoverBed >= 0) { game.world.applyCompost(game.hoverBed); return; }
    if (k === '1') s.tool = 'hoe';
    else if (k === '2') s.tool = 'can';
    else if (k === '3') s.tool = 'seed';
    else if (k === '4') s.tool = 'basket';
    else if (k === 'q' || k === 'e') {
      const ids = ['lobak', 'wortel', 'tomat', 'stroberi', 'labu', 'kunang'];
      let i = ids.indexOf(s.seedSel);
      i = (i + (k === 'q' ? ids.length - 1 : 1)) % ids.length;
      s.seedSel = ids[i];
      s.tool = 'seed';
    } else if (k === ' ' && game.screen === 'play' && game.hoverBed >= 0) {
      e.preventDefault();
      game.act('bed', game.hoverBed);
    } else if (k === 'enter') {
      if (game.screen === 'title') game.setScreen('play');
      else if (game.screen === 'summary') game.setScreen('play');
      else if (game.screen === 'festival') game.newYear();
    }
  });
}
