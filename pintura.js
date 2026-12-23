// Texturas pintadas por código (nada para baixar): cada superfície do mapa é uma camada da mesma textura.
import * as T from './vendor/three.module.min.js';

export const L = { pincel: 0, madeira: 1, painel: 2, rodape: 3, pisoNave: 4, pisoPedra: 5, reboco: 6, rocha: 7, pano: 8, folha: 9, azulejo: 10, tijolo: 11, agua: 12, metal: 13 };
export const METROS = [2.4, 1, 2, 2, 1.25, 1.5, 3.2, 2.6, .8, .9, .36, .85, 2.4, 1.2]; // quanto do mundo cabe em uma repetição
export const LARGO = 1.25; // os mapas são desenhados em medidas-base e crescem isto na horizontal
export const alto = y => y > 2.9 ? 2.9 + (y - 2.9) * 2.2 : y; // o que passa da cabeça fica bem mais alto; escadas e cobertura não mudam
const N = 1024, TAU = Math.PI * 2;

// Ferramentas de pintura de uma textura quadrada de N pontos. Cinza médio = cor da peça sem mudança; mais escuro vira traço de tinta, mais claro vira brilho.
function atelie(N) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', { willReadFrequently: true });
  let sem = 7; const r = (a = 1, b) => { sem = (sem * 16807) % 2147483647; const v = sem / 2147483647; return b === undefined ? v * a : a + v * (b - a); };
  const esc = a => `rgba(0,0,0,${a})`, cla = a => `rgba(255,255,255,${a})`;
  const volta = (x, y, m, f) => { for (const i of [-N, 0, N]) for (const j of [-N, 0, N]) if (x + i > -m && x + i < N + m && y + j > -m && y + j < N + m) { c.save(); c.translate(x + i, y + j); f(); c.restore(); } }; // repete nas bordas para emendar
  const mancha = (x, y, w, h, cor) => volta(x, y, Math.max(w, h), () => { c.scale(w, h); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, cor); g.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); });
  const risco = (x, y, dx, dy, w, cor, torto = 0) => volta(x, y, Math.hypot(dx, dy) + w + torto, () => { c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(dx / 2 + r(-torto, torto), dy / 2 + r(-torto, torto), dx, dy); c.stroke(); });
  const poli = (x, y, pts, enche, linha, w = 5) => volta(x, y, 420, () => { c.beginPath(); pts.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b)); c.closePath(); if (enche) { c.fillStyle = enche; c.fill(); } if (linha) { c.strokeStyle = linha; c.lineWidth = w; c.stroke(); } });
  const caixa = (x, y, w, h, q, enche, linha, l = 5) => { c.beginPath(); c.roundRect(x, y, w, h, q); if (enche) { c.fillStyle = enche; c.fill(); } if (linha) { c.strokeStyle = linha; c.lineWidth = l; c.stroke(); } };
  const nuvens = (n, a) => { for (let i = 0; i < n; i++) mancha(r(N), r(N), r(120, 340), r(70, 220), (i % 2 ? cla : esc)(a)); };
  const parafuso = (x, y, q = 9) => { c.fillStyle = esc(.55); c.beginPath(); c.arc(x, y, q + 3, 0, TAU); c.fill(); c.fillStyle = 'rgb(160,160,160)'; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); c.strokeStyle = esc(.5); c.lineWidth = 3; c.beginPath(); c.moveTo(x - q * .6, y - q * .5); c.lineTo(x + q * .6, y + q * .5); c.stroke(); };
  const chapa = (x, y, w, h, q = 30) => { caixa(x + 5, y + 8, w, h, q, null, cla(.32), 7); caixa(x, y, w, h, q, cla(.05), esc(.6), 7); }; // painel com quina clara embaixo e traço em volta

  const assa = pinta => { // cada função pinta uma camada
    const px = new Uint8Array(N * N * pinta.length);
    pinta.forEach((f, k) => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgb(128,128,128)'; c.fillRect(0, 0, N, N); f(); const d = c.getImageData(0, 0, N, N).data, o = k * N * N; for (let y = 0; y < N; y++) for (let x = 0, a = o + (N - 1 - y) * N, b = y * N * 4; x < N; x++) px[a + x] = d[b + x * 4]; });
    const t = new T.DataArrayTexture(px, N, N, pinta.length); t.format = T.RedFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.unpackAlignment = 1; t.needsUpdate = true;
    return t;
  };
  return { c, r, esc, cla, volta, mancha, risco, poli, caixa, nuvens, parafuso, chapa, assa };
}
export function pintaEstampas() {
  const { c, r, esc, cla, volta, mancha, risco, poli, caixa, nuvens, parafuso, chapa, assa } = atelie(N);
  const pinta = [
    () => { nuvens(26, .1); for (let i = 0; i < 46; i++) risco(r(N), r(N), r(80, 240), r(-16, 16), r(5, 16), (i % 2 ? cla : esc)(.045), 14); },
    () => { // madeira: três tábuas com veios
      for (let t = 0; t < 3; t++) {
        const y = t * N / 3, h = N / 3; c.fillStyle = [cla(.2), cla(.06), cla(.13)][t]; c.fillRect(0, y, N, h);
        for (let i = 0; i < 9; i++) risco(r(N), y + r(20, h - 20), r(180, 520), r(-6, 6), r(3, 6), i % 3 ? esc(.2) : cla(.16), 9);
        const nx = r(120, 900), ny = y + h / 2; for (const q of [34, 20, 8]) volta(nx, ny, 90, () => { c.strokeStyle = esc(.3); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, q * 1.9, q, 0, 0, TAU); c.stroke(); });
        c.fillStyle = esc(.62); c.fillRect(0, y - 5, N, 10); c.fillStyle = cla(.3); c.fillRect(0, y + 5, N, 7);
      }
    },
    () => { // parede da nave
      nuvens(14, .06); chapa(26, 44, 972, 936, 46);
      c.strokeStyle = esc(.42); c.lineWidth = 6; c.beginPath(); c.moveTo(26, 700); c.lineTo(330, 700); c.lineTo(400, 770); c.lineTo(998, 770); c.stroke(); c.strokeStyle = cla(.28); c.beginPath(); c.moveTo(26, 708); c.lineTo(328, 708); c.lineTo(398, 778); c.lineTo(998, 778); c.stroke();
      for (const [x, y] of [[76, 94], [948, 94], [76, 930], [948, 930]]) parafuso(x, y); for (let i = 0; i < 4; i++) caixa(700 + i * 56, 836, 30, 84, 14, esc(.45));
      for (let i = 0; i < 3; i++) { c.save(); c.translate(250 + i * 64, 420); c.transform(1, 0, -.5, 1, 0, 0); c.fillStyle = cla(.07); c.fillRect(0, -330, 38 - i * 9, 560); c.restore(); }
      for (let i = 0; i < 9; i++) risco(r(100, 800), r(120, 900), r(24, 80), r(-24, 24), 4, esc(.2), 6);
    },
    () => { // faixa de baixo
      nuvens(10, .06); chapa(20, 60, 476, 900, 40); chapa(528, 60, 476, 900, 40); for (const x of [70, 446, 578, 954]) { parafuso(x, 120, 8); parafuso(x, 900, 8); }
      for (let i = 0; i < 6; i++) { caixa(628, 300 + i * 74, 276, 34, 17, esc(.42)); caixa(628, 328 + i * 74, 276, 8, 4, cla(.28)); }
      for (let i = 0; i < 7; i++) risco(r(60, 420), r(500, 900), r(20, 90), r(-20, 20), 5, esc(.2), 6);
    },
    () => { // piso da nave, uma placa por quadrado
      nuvens(16, .07); caixa(26, 26, 972, 972, 54, null, cla(.34), 12); caixa(18, 18, 988, 988, 60, null, esc(.42), 10);
      for (const [x, y] of [[96, 96], [928, 96], [96, 928], [928, 928]]) parafuso(x, y, 13);
      for (let i = 0; i < 3; i++) { c.save(); c.beginPath(); c.roundRect(34, 34, 956, 956, 48); c.clip(); c.translate(280 + i * 150, 512); c.rotate(.6); c.fillStyle = cla(.075); c.fillRect(0, -900, 84 - i * 24, 1800); c.restore(); }
      for (let i = 0; i < 16; i++) risco(r(120, 860), r(120, 860), r(-70, 70), r(-50, 50), r(3, 6), (i % 3 ? esc : cla)(.17), 10);
    },
    () => { // lajotas de pedra com areia
      nuvens(20, .09); const n = 3, k = N / n, p = (i, j) => { const a = ((i % n) + n) % n, b = ((j % n) + n) % n, h = Math.sin(a * 12.9 + b * 78.2) * 43758, u = h - Math.floor(h), g = h * 7.3 - Math.floor(h * 7.3); return [i * k + (u - .5) * 130 + 60, j * k + (g - .5) * 130 + 60]; };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], x = q.reduce((s, a) => s + a[0], 0) / 4, y = q.reduce((s, a) => s + a[1], 0) / 4, e = q.map(([a, b]) => [(a - x) * .945, (b - y) * .945]);
        poli(x + 5, y + 7, e, null, cla(.3), 9); poli(x, y, e, (i + j) % 2 ? cla(.08) : esc(.07), esc(.46), 8);
        for (let t = 0; t < 4; t++) risco(x + r(-90, 90), y + r(-90, 90), r(-46, 46), r(-30, 30), 5, (t % 2 ? cla : esc)(.17), 8);
      }
      for (let i = 0; i < 9; i++) mancha(r(N), r(N), r(60, 190), r(40, 90), cla(.2)); for (let i = 0; i < 60; i++) mancha(r(N), r(N), r(4, 9), r(4, 7), esc(.42));
    },
    () => { // reboco com rachaduras e tijolo à mostra
      nuvens(34, .11); for (let i = 0; i < 44; i++) risco(r(N), r(N), r(50, 170), r(-26, 26), r(6, 16), (i % 2 ? cla : esc)(.075), 16);
      for (const [x, y] of [[190, 640], [700, 300], [560, 860]]) { for (let l = 0; l < 3; l++) for (let i = 0; i < 3 - (l + 1) % 2; i++) { const a = x + i * 74 + (l % 2) * 34, b = y + l * 38; caixa(a, b, 66, 31, 8, esc(.2), esc(.5), 5); caixa(a + 8, b + 6, 44, 5, 2, cla(.3)); } }
      for (const [x, y] of [[420, 130], [880, 640], [90, 330]]) { let a = x, b = y; for (let i = 0; i < 5; i++) { const u = r(-34, 34), v = r(24, 52); risco(a, b, u, v, 6 - i, esc(.45), 5); if (i === 2) risco(a, b, 40, 18, 3, esc(.4), 5); a += u; b += v; } }
    },
    () => { // rocha em camadas
      nuvens(20, .12); for (let i = 0; i < 9; i++) { const y = i * N / 9 + r(-16, 16), a = r(8, 26), f = r(6); c.fillStyle = i % 2 ? esc(.12) : cla(.07); c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= N; x += 32) c.lineTo(x, y + Math.sin(x / N * TAU * 2 + f) * a); c.lineTo(N, y + 74); c.lineTo(0, y + 74); c.fill(); c.strokeStyle = esc(.3); c.lineWidth = 5; c.beginPath(); for (let x = 0; x <= N; x += 32) c[x ? 'lineTo' : 'moveTo'](x, y + Math.sin(x / N * TAU * 2 + f) * a); c.stroke(); }
      for (let i = 0; i < 16; i++) risco(r(N), r(N), r(-30, 30), r(40, 110), 6, esc(.34), 14);
    },
    () => { // pano: trama e dobras
      for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? cla(.05) : esc(.05); c.fillRect(0, i * 32, N, 16); c.fillRect(i * 32, 0, 16, N); } nuvens(10, .1); for (let i = 0; i < 7; i++) mancha(i * 146 + 60, r(N), 34, 420, (i % 2 ? cla : esc)(.2));
      c.setLineDash([44, 28]); for (const y of [70, N - 70]) { c.strokeStyle = cla(.4); c.lineWidth = 9; c.beginPath(); c.moveTo(0, y); c.lineTo(N, y); c.stroke(); } c.setLineDash([]);
    },
    () => { nuvens(12, .12); for (let i = 0; i < 8; i++) { const x = i * 128 + 64; risco(x, 0, 0, N, 8, esc(.3)); risco(x + 16, 0, 0, N, 7, cla(.24)); for (let k = 0; k < 7; k++) { risco(x, k * 146, 44, -50, 5, esc(.2), 5); risco(x, k * 146 + 60, -44, -50, 5, esc(.2), 5); } } },
    () => { // azulejo
      caixa(6, 6, N - 12, N - 12, 30, cla(.3), esc(.6), 26); c.translate(N / 2, N / 2); for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8); c.fillStyle = i % 2 ? esc(.5) : esc(.28); c.beginPath(); c.moveTo(0, 0); c.lineTo(100, -230); c.lineTo(0, -430); c.lineTo(-100, -230); c.fill(); c.restore(); } c.fillStyle = 'rgb(235,235,235)'; c.beginPath(); c.arc(0, 0, 110, 0, TAU); c.fill(); c.fillStyle = esc(.5); c.beginPath(); c.arc(0, 0, 56, 0, TAU); c.fill(); c.setTransform(1, 0, 0, 1, 0, 0);
      for (const x of [0, N]) for (const y of [0, N]) { c.fillStyle = esc(.42); c.beginPath(); c.arc(x, y, 190, 0, TAU); c.fill(); c.fillStyle = cla(.6); c.beginPath(); c.arc(x, y, 110, 0, TAU); c.fill(); }
    },
    () => { nuvens(10, .06); for (let l = 0; l < 6; l++) for (let i = -1; i < 4; i++) { const w = N / 4, h = N / 6, x = i * w + (l % 2) * w / 2, y = l * h; for (const d of [0, N]) { caixa(x + 9 + d, y + 9, w - 18, h - 18, 22, (l * 3 + i) % 3 ? esc(.06) : cla(.1), esc(.46), 7); caixa(x + 34 + d, y + 24, w - 90, 9, 4, cla(.3)); } } },
    () => { for (let i = 0; i < 26; i++) { const x = r(N), y = r(N), w = r(70, 170), h = r(24, 54); volta(x, y, 200, () => { c.strokeStyle = cla(.62); c.lineWidth = r(7, 15); c.lineCap = 'round'; c.beginPath(); c.ellipse(0, 0, w, h, 0, .3, 2.7); c.stroke(); c.strokeStyle = esc(.18); c.beginPath(); c.ellipse(0, 26, w, h, 0, .5, 2.4); c.stroke(); }); } c.lineCap = 'butt'; },
    () => { nuvens(8, .07); for (let i = 0; i < 40; i++) risco(r(N), r(N), r(120, 420), 0, r(3, 8), (i % 2 ? cla : esc)(.09)); for (const y of [4, 516]) { c.fillStyle = esc(.42); c.fillRect(0, y - 4, N, 8); c.fillStyle = cla(.3); c.fillRect(0, y + 4, N, 7); for (let i = 0; i < 4; i++) parafuso(i * 256 + 128, y + 58, 12); } }
  ];
  return assa(pinta);
}

// ---------- roupa e pele dos personagens ----------
export const R = { malha: 0, sarja: 1, nylon: 2, osso: 3, palha: 4, metal: 5, gaze: 6, cabelo: 7, borracha: 8, linho: 9, aco: 10, polimero: 11, nogueira: 12, xadrez: 13, tinta: 14, latao: 15, damasco: 16, cordao: 17 }; // de aco em diante: armas e facas, com o comprimento da peça na horizontal
export const VEZES = [3.2, 3.4, 2.6, 2.6, 2.8, 2, 7, 3.4, 3, 3.6, 4.2, 6, 4.2, 11, 4, 4.5, 5, 9]; // repetições por metro; na palha, por metro do centro para a aba
export const LUSTRE = [0, 0, 0, .1, 0, .6, 0, 0, .1, 0, 1, .3, .4, .16, .34, 1.1, .9, .06]; // quanto cada um reflete, nas armas
export function pintaTecidos() {
  const M = 512, { c, r, esc, cla, volta, mancha, risco, poli, caixa, parafuso, assa } = atelie(M);
  const nuvens = (n, a, w = 120) => { for (let i = 0; i < n; i++) mancha(r(M), r(M), r(w * .5, w), r(w * .35, w * .8), (i % 2 ? cla : esc)(a)); };
  const dobra = (n, a) => { for (let i = 0; i < n; i++) { const x = r(M), y = r(M), dx = r(60, 150), dy = r(-50, 50); c.lineCap = 'round'; risco(x, y, dx, dy, r(9, 15), esc(a), 26); risco(x + 4, y + 15, dx * .85, dy, r(5, 9), cla(a * 1.1), 26); c.lineCap = 'butt'; } };
  return assa([
    () => { // moletom: pontos de malha e dobras macias
      nuvens(12, .13); const w = M / 20, l = M / 24; for (let y = 0; y < 24; y++) for (let x = 0; x < 20; x++) { const a = .13 + r(.1); risco(x * w + 3, y * l + 2, w / 2 - 3, l * .8, 4, esc(a)); risco(x * w + w - 3, y * l + 2, -w / 2 + 3, l * .8, 4, esc(a)); } dobra(7, .24);
    },
    () => { // sarja: diagonal, costura dupla e gasto
      for (let i = -32; i < 32; i++) risco(i * 16, 0, M, M, 5, esc(.17)); nuvens(10, .15); for (let i = 0; i < 5; i++) mancha(r(M), r(M), r(26, 60), r(50, 110), cla(.24));
      for (const x of [118, 132]) { risco(x - 3, 0, 0, M, 4, esc(.3)); c.setLineDash([20, 12]); risco(x, 0, 0, M, 5, cla(.42)); c.setLineDash([]); } dobra(5, .27);
    },
    () => { // corta-vento: amassado com brilho seco
      for (let i = 0; i < 46; i++) { const x = r(M), y = r(M), q = r(40, 110), t = r(TAU), d = [0, r(1.6, 2.4), r(3.4, 4.6)].map(e => [Math.cos(t + e) * q, Math.sin(t + e) * q * .8]); poli(x, y, d, (i % 2 ? cla : esc)(.11)); if (i % 3 === 0) { risco(x + d[0][0], y + d[0][1], d[1][0] - d[0][0], d[1][1] - d[0][1], 5, cla(.36), 6); risco(x + d[0][0] + 5, y + d[0][1] + 8, d[1][0] - d[0][0], d[1][1] - d[0][1], 5, esc(.22), 6); } }
    },
    () => { // osso: manchas, poros e trincas
      nuvens(16, .14, 100); for (let i = 0; i < 60; i++) mancha(r(M), r(M), r(3, 8), r(3, 6), esc(.45)); for (let i = 0; i < 7; i++) { let x = r(M), y = r(M); for (let k = 0; k < 4; k++) { const u = r(-24, 24), v = r(14, 34); risco(x, y, u, v, 5 - k, esc(.4), 4); if (k === 1) risco(x, y, u + 22, v * .5, 3, esc(.34), 3); x += u; y += v; } } for (let i = 0; i < 12; i++) risco(r(M), r(M), r(-10, 10), r(26, 70), 6, cla(.24), 5);
    },
    () => { // palha trançada: um fio por cima, outro por baixo
      const n = 8, w = M / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x * w, Y = y * w, d = (x + y) % 2; c.fillStyle = d ? cla(.2) : esc(.12); c.fillRect(X, Y, w, w); for (let i = 1; i < 4; i++) d ? risco(X + 4, Y + i * w / 4, w - 8, 0, 4, esc(.26), 2) : risco(X + i * w / 4, Y + 4, 0, w - 8, 4, esc(.26), 2); d ? risco(X + 6, Y + 9, w - 12, 0, 6, cla(.4)) : risco(X + 9, Y + 6, 0, w - 12, 6, cla(.26)); c.strokeStyle = esc(.5); c.lineWidth = 5; c.strokeRect(X, Y, w, w); }
    },
    () => { // lata pintada: chapas, rebites, riscos e tinta lascada
      nuvens(8, .1); for (const [x, y, w, h] of [[8, 8, 300, 240], [324, 8, 180, 240], [8, 264, 190, 240], [214, 264, 290, 240]]) { caixa(x + 4, y + 5, w, h, 18, null, cla(.34), 5); caixa(x, y, w, h, 18, null, esc(.4), 5); parafuso(x + 24, y + 24, 6); parafuso(x + w - 24, y + h - 24, 6); }
      for (let i = 0; i < 22; i++) { const x = r(M), y = r(M), dx = r(20, 80), dy = r(-26, 26); risco(x, y, dx, dy, 4, cla(.42), 5); risco(x + 2, y + 5, dx, dy, 3, esc(.28), 5); }
      for (let i = 0; i < 11; i++) { const x = r(M), y = r(M), q = r(9, 22), d = Array.from({ length: 8 }, (_, k) => { const t = k * TAU / 8, e = q * r(.5, 1.2); return [Math.cos(t) * e * 1.4, Math.sin(t) * e]; }); poli(x + 2, y + 3, d, null, cla(.5), 5); poli(x, y, d, esc(.5)); }
    },
    () => { for (let i = 0; i < 16; i++) { const a = i * 32; risco(a + 8, 0, 0, M, r(6, 12), i % 3 ? esc(.2) : cla(.24), 5); risco(0, a + 8, M, 0, r(6, 12), i % 4 ? esc(.24) : cla(.24), 5); } nuvens(8, .16); for (let i = 0; i < 9; i++) risco(r(M), r(M), r(-40, 40), r(20, 60), 5, cla(.4), 18); }, // atadura
    () => { for (let i = 0; i < 54; i++) { const x = r(M); risco(x, r(M), r(-16, 16), r(180, 420), r(4, 11), i % 3 ? esc(r(.12, .3)) : cla(r(.2, .42)), 18); } }, // mechas de cabelo
    () => { nuvens(10, .1); for (let i = 0; i < 90; i++) mancha(r(M), r(M), r(3, 6), r(3, 6), (i % 2 ? cla : esc)(.3)); for (let i = 0; i < 18; i++) risco(r(M), r(M), r(16, 60), r(-20, 20), 4, cla(.24), 6); dobra(3, .2); }, // borracha e couro
    () => { // linho rústico com pontos de sashiko
      for (let i = 0; i < 40; i++) { const a = i * 12.8; risco(a, 0, 0, M, r(3, 8), (i % 2 ? esc : cla)(r(.07, .2)), 4); risco(0, a, M, 0, r(3, 8), (i % 2 ? esc : cla)(r(.07, .2)), 4); } dobra(5, .2);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 128 + 64, Y = y * 128 + 64; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { risco(X + u * 9 + 2, Y + v * 9 + 3, u * 24, v * 24, 8, esc(.35)); risco(X + u * 9, Y + v * 9, u * 24, v * 24, 7, cla(.62)); } }
    },
    () => { // aço escovado: fios finos, riscos claros e manchas de uso
      for (let i = 0; i < 170; i++) risco(r(M), r(M), r(120, 420), r(-3, 3), r(1.5, 4), (i % 2 ? cla : esc)(r(.05, .2))); nuvens(9, .12, 150);
      for (let i = 0; i < 12; i++) { const x = r(M), y = r(M), dx = r(30, 110), dy = r(-34, 34); risco(x, y, dx, dy, 3, cla(.6), 5); risco(x + 1, y + 4, dx, dy, 2.5, esc(.3), 5); } for (let i = 0; i < 26; i++) mancha(r(M), r(M), r(3, 8), r(2, 5), esc(.35));
    },
    () => { // polímero: casca granulada
      for (let i = 0; i < 900; i++) { const x = r(M), y = r(M), q = r(4, 8); mancha(x, y, q, q, esc(.3)); mancha(x + 3, y + 4, q * .7, q * .6, cla(.24)); } nuvens(6, .08); for (let i = 0; i < 6; i++) risco(r(M), r(M), r(30, 90), r(-30, 30), 3, cla(.3), 6);
    },
    () => { // nogueira envernizada: veios compridos, nó e batidas
      for (let i = 0; i < 64; i++) { const y = i * 8 + r(-3, 3); risco(0, y, M, 0, r(2, 7), i % 3 ? esc(r(.1, .3)) : cla(r(.1, .24)), 0); } for (let i = 0; i < 40; i++) risco(r(M), r(M), r(90, 260), r(-10, 10), r(2, 4), esc(r(.2, .42)), 9); nuvens(8, .13, 170);
      for (const [x, y] of [[130, 150], [380, 370]]) for (const q of [40, 29, 19, 9]) volta(x, y, 130, () => { c.strokeStyle = esc(.36); c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, q * 2.5, q * .8, 0, 0, TAU); c.stroke(); }); for (let i = 0; i < 9; i++) { const x = r(M), y = r(M); risco(x, y, r(14, 40), r(-14, 14), 4, esc(.45), 4); risco(x, y + 5, r(14, 36), r(-14, 14), 3, cla(.4), 4); }
    },
    () => { // xadrez de empunhadura: pirâmides pequenas
      const n = 8, w = M / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [a, b] of [[0, 0], [.5, .5]]) volta((x + a) * w, (y + b) * w, w, () => { const h = w / 2 - 2; for (const [p, q, t] of [[[-h, 0], [0, -h], cla(.42)], [[0, -h], [h, 0], cla(.1)], [[h, 0], [0, h], esc(.5)], [[0, h], [-h, 0], esc(.22)]]) { c.fillStyle = t; c.beginPath(); c.moveTo(0, 0); c.lineTo(...p); c.lineTo(...q); c.fill(); } });
    },
    () => { // pintura gasta: lascas que mostram o metal, riscos e poeira
      nuvens(12, .13, 150); for (let i = 0; i < 30; i++) risco(r(M), r(M), r(60, 240), r(-6, 6), r(2, 5), (i % 2 ? cla : esc)(.13));
      for (let i = 0; i < 13; i++) { const x = r(M), y = r(M), q = r(6, 19), d = Array.from({ length: 9 }, (_, k) => { const t = k * TAU / 9, e = q * r(.45, 1.25); return [Math.cos(t) * e * 1.9, Math.sin(t) * e]; }); poli(x + 2, y + 3, d, null, esc(.55), 5); poli(x, y, d, cla(.72)); } for (let i = 0; i < 16; i++) { const x = r(M), y = r(M), dx = r(20, 90), dy = r(-24, 24); risco(x, y, dx, dy, 3, cla(.55), 6); risco(x + 1, y + 4, dx, dy, 2.5, esc(.35), 6); }
    },
    () => { // latão: polido, com pátina
      for (let i = 0; i < 60; i++) risco(r(M), r(M), r(80, 300), r(-5, 5), r(1.5, 4), (i % 2 ? cla : esc)(r(.05, .16))); for (let i = 0; i < 14; i++) mancha(r(M), r(M), r(24, 70), r(16, 40), esc(.26)); for (let i = 0; i < 9; i++) risco(r(M), r(M), r(24, 70), r(-30, 30), 3, cla(.5), 6);
    },
    () => { // aço dobrado: ondas claras e escuras
      for (let i = 0; i < 22; i++) { const y0 = i * M / 22; c.strokeStyle = i % 2 ? esc(.42) : cla(.34); c.lineWidth = r(6, 12); for (const d of [-M, 0, M]) { c.beginPath(); for (let x = -16; x <= M + 16; x += 12) { const t = x / M * TAU, y = y0 + d + Math.sin(t * 2 + i * .35) * 20 + Math.sin(t * 5 + i * .9) * 9; c[x > -16 ? 'lineTo' : 'moveTo'](x, y); } c.stroke(); } } for (let i = 0; i < 7; i++) risco(r(M), r(M), r(30, 90), r(-20, 20), 2.5, cla(.5), 5);
    },
    () => { // cordão enrolado, cruzado por cima
      const n = 6, w = M / n; for (let x = 0; x < n; x++) { const X = x * w; c.fillStyle = esc(.55); c.fillRect(X, 0, 8, M); c.fillStyle = cla(.24); c.fillRect(X + 18, 0, 20, M); for (let i = 0; i < 26; i++) risco(X + 10, i * M / 26, w - 14, 15, 4, esc(.32)); }
      for (let y = 0; y < 3; y++) for (const l of [-1, 1]) { const Y = y * M / 3; for (const [d, t, k] of [[0, 34, esc(.6)], [0, 24, 'rgba(150,150,150,1)'], [-5, 7, cla(.45)]]) risco(l > 0 ? 0 : M, Y + d, l * M, M / 3, t, k); }
    }
  ]);
}

// ---------- céu ----------
export function ceu(w, h, pinta, raio = 560) { // cúpula com o desenho feito em pinta(c, w, h)
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; pinta(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping;
  const m = new T.Mesh(new T.SphereGeometry(raio, 40, 24), new T.MeshBasicMaterial({ map: t, side: T.BackSide, depthWrite: false })); m.renderOrder = 1; return m; // por último: só pinta onde nada tapou
}
export function halo(cor, tam) { // brilho macio em volta de astro
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), g = c.createRadialGradient(128, 128, 30, 128, 128, 128); g.addColorStop(0, cor); g.addColorStop(.35, cor + '66'); g.addColorStop(1, cor + '00'); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthWrite: false, transparent: true })); s.scale.setScalar(tam); s.renderOrder = -8; return s;
}
