// Oásis da Feira: mapa original a céu aberto. Praça com poço no meio, jardim dos defensores a leste e canal comprido ao sul.
import * as T from './vendor/three.module.min.js';
import { Pecas, caixaLeve as caixa, bola, tubo, rosca, torto, folhaPalma, pedraG, tempo } from './arte.js';
import { L, ceu, halo } from './pintura.js';
const PI = Math.PI, AREIA = ['#eccb93', '#e4c085'];
export const DESERTO = {
  nome: 'Oásis da Feira', W: 42, H: 26, parede: 4.2, ceu: '#f7b98a', luz: '#ffdcae', forca: 2.6, nevoa: '#f3b7a0', ambiente: ['#c9c4ff', '#d99a86', 1.75], bases: [[1, 7, 4, 6], [34, 9, 6, 4]], sitios: [{ n: 'Palmeiral', no: 'no Palmeiral', x: 49, z: 26.6, r: 4.6 }, { n: 'Ruínas', no: 'nas Ruínas', x: 45, z: 47, r: 4.2 }], corredores: [], corredor: '', dutos: [], casa: '#5a3b3a',
  salas: [ // x, y, largura, altura em células de 2 m
    { n: 'Praça do Poço', r: [13, 6, 8, 6], cor: '#f2b04c', chao: ['#dcae7c', '#d2a270'], parede: '#f3cf97' },
    { n: 'Feira', r: [6, 3, 4, 9], cor: '#e8634f', chao: AREIA, parede: '#f0b98a' },
    { n: 'Beco das Pipas', r: [10, 3, 12, 2], cor: '#b77be0', chao: AREIA, parede: '#f7dcae' },
    { n: 'Mirante', r: [22, 3, 5, 5], cor: '#3fa9c9', chao: ['#cfa98a', '#c49d7d'], parede: '#bfe0d6' },
    { n: 'Palmeiral', r: [22, 10, 5, 6], cor: '#58b868', chao: ['#cfd08a', '#c4c67d'], parede: '#f3cf97' },
    { n: 'Garganta', r: [7, 13, 7, 2], cor: '#c9703f', chao: ['#d99a63', '#d09058'], parede: '#cf7d4e' },
    { n: 'Garganta', r: [13, 14, 9, 2], cor: '#c9703f', chao: ['#d99a63', '#d09058'], parede: '#cf7d4e' },
    { n: 'Arco do Sol', r: [10, 8, 3, 2], cor: '#f2b04c', chao: AREIA, parede: '#f7dcae' },
    { n: 'Passagem', r: [18, 5, 2, 1], cor: '#f2b04c', chao: AREIA, parede: '#f7dcae' },
    { n: 'Passagem', r: [21, 6, 1, 2], cor: '#f2b04c', chao: AREIA, parede: '#f7dcae' },
    { n: 'Passagem', r: [21, 10, 1, 2], cor: '#f2b04c', chao: AREIA, parede: '#f7dcae' },
    { n: 'Descida', r: [14, 12, 2, 2], cor: '#c9703f', chao: AREIA, parede: '#cf7d4e' },
    { n: 'Descida', r: [8, 12, 2, 1], cor: '#c9703f', chao: AREIA, parede: '#cf7d4e' },
    { n: 'Passagem', r: [24, 8, 2, 2], cor: '#58b868', chao: AREIA, parede: '#f7dcae' },
    { n: 'Pouso das Caravanas', r: [1, 7, 4, 6], cor: '#e0854a', chao: AREIA, parede: '#f0b98a' },
    { n: 'Passagem', r: [5, 9, 1, 2], cor: '#e0854a', chao: AREIA, parede: '#f7dcae' },
    { n: 'Trilha', r: [2, 13, 5, 2], cor: '#c9703f', chao: ['#d99a63', '#d09058'], parede: '#cf7d4e' },
    { n: 'Vila Alta', r: [28, 6, 4, 6], cor: '#2f9c95', chao: ['#cfa98a', '#c49d7d'], parede: '#bfe0d6' },
    { n: 'Passagem', r: [27, 6, 1, 2], cor: '#2f9c95', chao: AREIA, parede: '#f7dcae' },
    { n: 'Passagem', r: [27, 10, 1, 2], cor: '#2f9c95', chao: AREIA, parede: '#f7dcae' },
    { n: 'Descida', r: [15, 16, 2, 2], cor: '#c9703f', chao: AREIA, parede: '#cf7d4e' },
    { n: 'Canal Seco', r: [15, 18, 15, 2], cor: '#c9703f', chao: ['#c99a78', '#bd8d6b'], parede: '#c98a63' },
    { n: 'Fresta', r: [23, 16, 1, 2], cor: '#c9703f', chao: AREIA, parede: '#cf7d4e' },
    { n: 'Escadaria', r: [28, 12, 2, 6], cor: '#2f9c95', chao: AREIA, parede: '#bfe0d6' },
    { n: 'Casa de Chá', r: [16, 12, 6, 2], cor: '#7a63c9', chao: ['#b9705c', '#a9624f'], parede: '#e6d3f0' },
    { n: 'Jardim dos Azulejos', r: [34, 6, 6, 7], cor: '#5b8def', chao: ['#cfe0ea', '#b9d0e2'], parede: '#e8eef6' },
    { n: 'Passagem', r: [32, 7, 2, 2], cor: '#5b8def', chao: AREIA, parede: '#f7dcae' },
    { n: 'Passagem', r: [32, 10, 2, 1], cor: '#5b8def', chao: AREIA, parede: '#f7dcae' },
    { n: 'Rampa', r: [35, 13, 2, 3], cor: '#5b8def', chao: AREIA, parede: '#f7dcae' },
    { n: 'Cisternas', r: [32, 16, 7, 6], cor: '#d9694a', chao: ['#d9a77a', '#cf9b6d'], parede: '#f0b98a' },
    { n: 'Boca do Canal', r: [30, 18, 2, 2], cor: '#c9703f', chao: ['#c99a78', '#bd8d6b'], parede: '#c98a63' },
    { n: 'Boca do Canal', r: [11, 18, 4, 2], cor: '#c9703f', chao: ['#c99a78', '#bd8d6b'], parede: '#c98a63' },
    { n: 'Mercado das Lonas', r: [4, 17, 7, 6], cor: '#e85fa0', chao: ['#cfa98a', '#c49d7d'], parede: '#f7dcae' },
    { n: 'Descida', r: [4, 15, 2, 2], cor: '#c9703f', chao: AREIA, parede: '#cf7d4e' },
    { n: 'Ruínas', r: [18, 22, 9, 3], cor: '#a3a05c', chao: ['#d6c79a', '#cbbb8c'], parede: '#ddd0a6' },
    { n: 'Descida', r: [19, 20, 2, 2], cor: '#a3a05c', chao: AREIA, parede: '#ddd0a6' },
    { n: 'Descida', r: [25, 20, 1, 2], cor: '#a3a05c', chao: AREIA, parede: '#ddd0a6' },
    { n: 'Beco dos Fundos', r: [11, 22, 7, 1], cor: '#a3a05c', chao: AREIA, parede: '#ddd0a6' },
    { n: 'Beco dos Fundos', r: [27, 22, 6, 1], cor: '#a3a05c', chao: AREIA, parede: '#ddd0a6' }
  ],
  placas: [[0, 21, 18, 'z'], [1, 25, 18, 'z'], [2, 38, 11, 'x'], [3, 43, 14, 'z'], [4, 43, 22, 'z'], [5, 30, 26, 'x'], [4, 50, 18, 'x'], [14, 11, 20, 'z'], [17, 55, 14, 'z'], [17, 55, 22, 'z'], [21, 32, 34, 'x'], [17, 58, 26, 'x'], [25, 68, 16, 'z'], [29, 72, 32, 'x'], [29, 64, 38, 'z'], [32, 10, 34, 'x'], [32, 22, 38, 'z'], [34, 40, 44, 'x']],
  kits: [[16, 15.5], [30, 30.6], [49, 30.6], [35, 8.8], [44, 38], [6, 27.5], [74, 23.4], [71.4, 38.4], [15, 40.4], [45, 47.6]],
  parte({ bl, L: comp, s, nx, nz, mx, mz, P, luzes }) { // um trecho de muro
    const p = s.parede + '/' + L.reboco, rocha = s.cor === '#c9703f', tx = nz ? 1 : 0, tz = nx ? 1 : 0, acaso = (x, z) => Math.floor(Math.abs(Math.sin(x * 12.7 + z * 31.1)) * 997);
    const em = (g, c, a, y, d = 0, rx = 0, ry = 0, rz = 0, k = 1) => (o => P.add(g, c, mx + tx * (o + a) + nx * d, y, mz + tz * (o + a) + nz * d, rx, ry, rz, k)); // a: ao longo do muro, d: para fora dele
    if (rocha) {
      const R = '/' + L.rocha; bl(0, .7, .5, '#cf8058' + R); bl(.7, 1.7, .3, '#e39c6a' + R); bl(1.7, 2, .42, '#f3c08a' + R); bl(2, 3.3, .3, '#dc8f60' + R); bl(3.3, 4.2, .46, '#cf8058' + R);
      const n = Math.floor(comp / 2.6); for (let i = 0; i < n; i++) { const o = (i + .5) * comp / n - comp / 2, k = acaso(mx + tx * o, mz + tz * o); em(pedraG(k % 4, .5), ['#d98a5e', '#e8a271', '#c9764c'][k % 3] + R, 0, 4.15 + k % 3 * .08, -.1, 0, k)(o); if (k % 2) em(pedraG(k % 4, .22), '#d58450' + R, .5, .1, .12, 0, k)(o); if (k % 5 === 0) for (let q = 0; q < 6; q++) em(torto(t => .035 * (1 - t), t => new T.Vector3(Math.sin(q) * t * .22, t * (.4 + q % 3 * .1), t * t * .1), 3, 5), q % 2 ? '#7f9c4a/0' : '#9db85a/0', -.6 + q * .05, .02, .2)(o); }
      return;
    }
    const M = '/' + L.madeira; bl(0, .45, .4, '#b9794c/' + L.tijolo); bl(.45, 1.25, .3, p); bl(1.25, 1.55, .34, s.cor + '/' + L.azulejo); bl(1.55, 3.85, .3, p); bl(3.85, 4.2, .46, '#a9683f'); bl(4.18, 4.3, .56, '#d9825a/' + L.tijolo);
    const n = Math.floor(comp / 3.4);
    for (let i = 0; i < n; i++) {
      const o = (i + .5) * comp / n - comp / 2, x = mx + tx * o, z = mz + tz * o, k = acaso(x, z) % 6, b = (a, y, w, h, e, c, rz = 0) => em(caixa(tx ? w : e, h, tx ? e : w, .03), c, a, y, .02, tz ? rz : 0, 0, tx ? rz : 0)(o), folha = (a, y, d, q, c) => em(bola(q, 7), c, a, y, d)(o);
      if (k < 3) { // janela, com venezianas ou floreira
        b(0, 2.6, 1, 1.15, .22, s.cor); b(0, 2.6, .74, .9, .28, '#3a2c55/0'); b(-.16, 2.76, .2, .34, .3, '#6f63a8/0'); b(0, 2.6, .08, .9, .34, s.cor); b(0, 2.6, .74, .08, .34, s.cor); b(0, 3.24, 1.24, .13, .42, '#fff0cf/0'); b(0, 1.96, 1.2, .14, .5, '#a9683f');
        if (k === 0) for (const l of [-1, 1]) { b(l * .74, 2.6, .44, 1.08, .3, s.cor); for (let q = 0; q < 5; q++) b(l * .74, 2.22 + q * .19, .34, .07, .36, '#fff0cf/0'); }
        if (k === 1) { b(0, 2.1, 1.06, .2, .56, '#d9694a'); for (let q = 0; q < 8; q++) { folha(-.45 + q * .13, 2.27 + q % 2 * .07, .22, .11, q % 2 ? '#4fae5a/9' : '#7bcf66/9'); if (q % 2) folha(-.45 + q * .13, 2.41, .26, .06, ['#ff7ac8', '#ffd23f', '#ff6b4a'][q % 3]); } }
      } else if (k === 3) { for (let q = 0; q < 15; q++) { const f = q / 14, a = Math.sin(q * 2.4) * .5 * (1 - f * .5); folha(a, 3.95 - f * 1.9, .2, .17 - f * .07, q % 3 ? '#4fae5a/9' : '#7bcf66/9'); if (q % 4 === 1) folha(a + .1, 3.9 - f * 1.9, .32, .065, '#ff7ac8'); } } // trepadeira
      else if (k === 4) { b(0, 3.05, .08, .08, .8, '#3b3650/0'); em(tubo(.15, .06, .06, 8), '#3b3650/0', 0, 2.98, .36)(o); em(tubo(.1, .26, .14, 8), '#ffd76a', 0, 2.8, .36)(o); em(tubo(.13, .05, .13, 8), '#3b3650/0', 0, 2.65, .36)(o); luzes.push([x + nx, z + nz, 2.4, '#ffb347', .3]); } // lanterna
      else { b(0, 3.35, 1.5, .08, .4, '#8a5a34'); b(0, 2.62, 1.2, 1.4, .24, s.cor + '/' + L.pano); b(0, 2.62, .8, 1, .27, '#fff0cf/' + L.pano); b(0, 2.62, .4, .4, .3, s.cor + '/' + L.pano, PI / 4); for (let q = 0; q < 6; q++) b(-.5 + q * .2, 1.87, .07, .16, .22, '#fff0cf/0'); } // tapete pendurado
    }
  },
  monta({ luzes, ceuG, cena, P, bx, cl, cxS, caixaS, cilS, caixote, barril, animados, desloca }) {
    desloca(8, 2); // a parte central foi desenhada na versão menor do mapa
    const fio = (x0, y0, z0, x1, y1, z1, r, c) => { const v = new T.Vector3(x1 - x0, y1 - y0, z1 - z0), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize())); P.add(tubo(r, v.length(), r, 6), c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, e.x, e.y, e.z); };
    const jarro = (x, z, c, k = 1) => { P.add(bola(.42 * k), c, x, .42 * k, z, 0, 0, 0, 1, 1.05, 1); cl(x, .74 * k, z, .2 * k, .22 * k, c, .16 * k); P.add(rosca(.21 * k, .05 * k), '#fff0cf', x, .97 * k, z, PI / 2); P.add(rosca(.415 * k, .035 * k), '#fff0cf', x, .5 * k, z, PI / 2); cilS(x, z, .4 * k, .95 * k); };
    const fardo = (x, z, ry = 0) => { bx(x, 0, z, ry ? 1 : 1.5, .9, ry ? 1.5 : 1, '#f0c94f'); for (const k of [-.4, .4]) bx(x + (ry ? 0 : k), -.02, z + (ry ? k : 0), ry ? 1.06 : .1, .96, ry ? .1 : 1.06, '#c0563f', 0, .02); caixaS(x, z, ry ? 1 : 1.5, ry ? 1.5 : 1, .9); };
    const pedra = (x, z, r, h) => { const k = Math.floor(x + z) % 4; P.add(pedraG(k), '#d98a60/7', x, h * .42, z, 0, x, 0, r * 1.1, h * .6, r * 1.1); P.add(pedraG(k + 1), '#eba878/7', x + r * .8, r * .22, z + r * .45, 0, z, 0, r * .48, r * .44, r * .48); P.add(pedraG(k + 2), '#b8653d', x - r * .85, r * .12, z + r * .3, 0, z, 0, r * .26); for (let i = 0; i < 5; i++) P.add(torto(t => .03 * (1 - t), t => new T.Vector3(Math.sin(i * 1.3) * t * .2, t * .42, Math.cos(i * 1.3) * t * .2), 3, 5), i % 2 ? '#7f9c4a/0' : '#9db85a/0', x + r * .7, 0, z - r * .75); cilS(x, z, r, h); };
    const palma = (x, z, h, g = 0) => {
      let X = x, Z = z; for (let i = 0; i < 9; i++) { const f = i / 9, y = f * h, k = f * f * .75; X = x + Math.cos(g) * k; Z = z + Math.sin(g) * k; P.add(tubo(.23 - f * .1, h / 9 + .05, .29 - f * .11, 10), i % 2 ? '#a86f45' : '#b97e50', X, y + h / 18, Z, Math.sin(g) * f * .2, 0, -Math.cos(g) * f * .2); }
      for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9 + g; P.add(folhaPalma(2.5, .42, .85), i % 2 ? '#3f9f56/9' : '#63c264/9', X, h - .02, Z, 0, -a, 0); } for (let i = 0; i < 5; i++) P.add(folhaPalma(1.7, .34, .35), '#8bd86a/9', X, h + .06, Z, 0, -(i * PI * 2 / 5 + g + .3), .35);
      for (let i = 0; i < 4; i++) P.add(bola(.15, 12), '#8a4f2f/0', X + Math.cos(i * 1.6) * .23, h - .14, Z + Math.sin(i * 1.6) * .23); cilS(x, z, .3, h);
    };
    const cacto = (x, z) => {
      const c = '#4aa85c/0', c2 = '#6cc56a/0', tr = (r, e, q = 7) => torto(t => r * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .72) / .28) ** 2)) + .004, e, q, 16, .085); P.add(tr(.31, t => new T.Vector3(0, t * 1.78, 0), 9), c, x, 0, z);
      for (const s of [-1, 1]) P.add(tr(.15, t => new T.Vector3(s * (.12 + .5 * Math.min(1, t * 2.1) - .04 * t), .72 + s * .1 + Math.max(0, t - .36) * 1.05 + Math.max(0, .1 - Math.abs(t - .36)) * .2, 0), 10), c2, x, 0, z);
      for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .2 + i * .053; P.add(bola(.018, 5), '#fff6dc', x + Math.cos(a) * .335, y, z + Math.sin(a) * .335); } for (let i = 0; i < 6; i++) P.add(bola(.085, 8), '#ff7ac8', x + Math.cos(i * 1.05) * .1, 1.8, z + Math.sin(i * 1.05) * .1, 0, 0, 0, 1, .7, 1); P.add(bola(.06, 8), '#ffd23f', x, 1.85, z); cilS(x, z, .42, 1.7);
    };
    const bandeirolas = (x0, z0, x1, z1, y = 3.9, cai = .55) => { // cordão de bandeirinhas de um muro ao outro
      const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(4, Math.round(d / .55)), p = f => [x0 + (x1 - x0) * f, y - Math.sin(f * PI) * cai, z0 + (z1 - z0) * f], ry = -Math.atan2(z1 - z0, x1 - x0);
      for (let i = 0; i < n; i++) { fio(...p(i / n), ...p((i + 1) / n), .018, '#fff0cf'); const [a, b, c] = p((i + .5) / n); P.add(new T.ConeGeometry(.2, .42, 4), ['#e8634f', '#ffd23f', '#3fa9c9', '#58b868', '#e85fa0'][i % 5] + '/8', a, b - .22, c, PI, ry, 0, 1, 1, .12); }
    };
    bandeirolas(18, 13, 26, 10.05); bandeirolas(26, 21.9, 34, 17.5); bandeirolas(4, 9.8, 12, 10.6); bandeirolas(4, 15.4, 12, 14.8); bandeirolas(36, 20.6, 46, 19.6, 4, .8);
    const toldo = (x, z, w, d, y, a, b, inc = .16) => { const n = Math.round(d / .5); for (let i = 0; i < n; i++) { P.add(caixa(w, .08, d / n + .01, .03), (i % 2 ? a : b) + '/8', x, y, z - d / 2 + (i + .5) * d / n, 0, 0, -inc); P.add(caixa(.07, .28, d / n, .03), (i % 2 ? a : b) + '/8', x + w / 2, y - .13 - w / 2 * inc, z - d / 2 + (i + .5) * d / n); } };

    // Praça do Poço (18..34, 10..22)
    cl(26, 0, 16, 1.45, .75, '#c98f63', 1.38, 20); P.add(rosca(1.32, .17, 24), '#f7dcae', 26, .8, 16, PI / 2); cl(26, .7, 16, 1.15, .06, '#37b6d6', 1.15, 20); cilS(26, 16, 1.45, .95);
    for (const s of [-1, 1]) cl(26 + s * 1.2, .7, 16, .1, 2.1, '#8a5a34'); P.add(tubo(.09, 2.7), '#a86f45', 26, 2.4, 16, 0, 0, PI / 2); fio(26, 1.3, 16, 26, 2.4, 16, .03, '#fff0cf'); cl(26, 1, 16, .2, .36, '#a9683f', .26); P.add(new T.ConeGeometry(1.95, 1, 4), '#e8634f', 26, 3.2, 16, 0, PI / 4);
    caixote(20.4, 12, 1.4); caixote(21.8, 11.9, 1.1, '#c98440'); caixote(20.5, 12, 1, '#e3ab62', 1.4); caixote(31.6, 19.8, 1.5, '#c98440'); caixote(30.1, 20.1, 1.1, '#e3ab62'); fardo(30.6, 13.1); fardo(25.7, 20.3, 1); jarro(19, 20.7, '#d9694a'); jarro(19.9, 21, '#3fa9c9', .8); jarro(33, 13.6, '#d9694a', .9);
    cxS(21.6, 17.4, .6, 2.6, 1.15, '#d98a5c'); bx(21.6, 1.1, 17.4, .76, .16, 2.76, '#f7dcae');
    // carroça de tapetes
    bx(27.6, .55, 11.1, 2.6, .2, 1.4, '#a86f45'); for (const x of [26.7, 28.5]) for (const s of [-1, 1]) { P.add(rosca(.42, .08, 18), '#8a5a34', x, .47, 11.1 + s * .78); P.add(tubo(.09, .2), '#fff0cf', x, .47, 11.1 + s * .78, PI / 2); } ['#e8634f', '#3fa9c9', '#b77be0', '#f2b04c'].forEach((c, i) => { P.add(tubo(.24, 1.5, .24, 14), c, 26.75 + i * .56, .9, 11.1, PI / 2); P.add(tubo(.13, 1.54, .13, 12), '#fff0cf', 26.75 + i * .56, .9, 11.1, PI / 2); }); caixaS(27.6, 11.1, 2.7, 1.7, 1.15);

    // Feira (4..12, 4..22)
    [[7.2, '#e8634f'], [12.6, '#3fa9c9'], [18, '#58b868']].forEach(([z, c], i) => {
      cxS(5.4, z, 1.3, 3, 1, '#b97e50'); bx(5.4, 1, z, 1.5, .12, 3.2, '#8a5a34'); toldo(5.6, z, 2.4, 3.5, 2.75, c, '#fff0cf'); for (const s of [-1, 1]) { cl(6.65, 0, z + s * 1.65, .07, 2.5, '#8a5a34'); cilS(6.65, z + s * 1.65, .09, 2.5); }
      for (let k = 0; k < 4; k++) { const Z = z - 1.1 + k * .72; if (i === 0) { cl(5.4, 1.12, Z, .28, .16, '#a9683f', .32); P.add(new T.ConeGeometry(.27, .4, 14), ['#f2a02e', '#d8432f', '#e8d23c', '#8a4f2f'][k], 5.4, 1.45, Z); } else if (i === 1) { bx(5.4, 1.12, Z, .8, .12 + k * .09, .5, ['#e8634f', '#f2b04c', '#b77be0', '#58b868'][k]); } else for (let j = 0; j < 3; j++) P.add(bola(.16), ['#ff7a3c', '#7bc74d', '#e8433f', '#f2c83c'][k], 5.2 + (j % 2) * .34, 1.27 + (j > 1 ? .18 : 0), Z + (j - 1) * .1); }
    });
    caixote(9.6, 9.4, 1.4); caixote(9.4, 10.7, 1, '#e3ab62'); barril(11.2, 5, '#3fa9c9'); barril(10.2, 4.9, '#e8634f'); fardo(9.2, 17.8, 1); caixote(8.6, 20.6, 1.2, '#c98440'); jarro(11.3, 12.6, '#f2b04c'); jarro(11.2, 20.9, '#d9694a');
    // Beco das Pipas (12..36, 4..8)
    caixote(16.5, 5, 1.3); caixote(17.7, 4.8, 1, '#e3ab62'); fardo(22.6, 7.2); caixote(26.2, 5, 1.4, '#c98440'); jarro(20, 4.7, '#3fa9c9'); jarro(33.4, 7.3, '#d9694a'); jarro(32.6, 7.4, '#f2b04c', .75);
    [[14.5, '#e8634f'], [18.7, '#3fa9c9'], [22.9, '#f2b04c'], [28, '#58b868'], [32.4, '#b77be0']].forEach(([x, c], i) => { fio(x, 4, 4, x + .8, 4, 8, .025, '#fff0cf'); for (let k = 0; k < 3; k++) { const z = 4.8 + k * 1.2, X = x + (z - 4) * .2, C = ['#e8634f', '#fff0cf', c][(k + i) % 3]; P.add(caixa(.62, .62, .05, .02), C, X, 3.5, z, 0, .4, PI / 4); P.add(caixa(.07, .7, .03, .01), '#5a3b3a', X, 2.85, z, 0, .4, .25); } });
    // Mirante (36..46, 4..14): plataforma de 2,1 m com escada pelo sul
    const pl = (x0, x1, z0, z1, y1, c) => { bx((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, y1, z1 - z0, c, 0, .05); caixaS((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y1); };
    pl(41, 46, 4, 8.6, 2.1, '#9fc9c0'); bx(43.5, 2.02, 6.3, 5.1, .1, 4.7, '#f7dcae', 0, .03); for (let i = 0; i < 5; i++) pl(41, 43.6, 11.6 - i * .75, 12.35 - i * .75, .35 * (i + 1), i % 2 ? '#e4c085' : '#f7dcae');
    const mur = (x, z, w, d) => { bx(x, 2.1, z, w, .62, d, '#9fc9c0', 0, .05); bx(x, 2.68, z, w + .08, .12, d + .08, '#f7dcae', 0, .03); caixaS(x, z, w, d, 2.8, 2.1); }; mur(41.15, 5, .3, 1.9); mur(41.15, 8, .3, 1.2); mur(44.8, 8.45, 2.3, .3);
    for (const [x, z] of [[41.3, 4.4], [45.7, 4.4], [41.3, 8.3], [45.7, 8.3]]) cl(x, 2.1, z, .09, 2.5, '#8a5a34'); for (let i = 0; i < 8; i++) P.add(caixa(.62, .09, 4.6, .03), i % 2 ? '#3fa9c9/8' : '#fff0cf/8', 41.35 + i * .61, 4.6 + Math.abs(i - 3.5) * -.05, 6.3); 
    bx(41, .5, 6.4, .12, 1, 1, '#3fa9c9', 0, .02); caixote(37.4, 5.2, 1.3); caixote(38.6, 8.6, 1.4, '#c98440'); barril(36.9, 9, '#f2b04c');
    // Palmeiral (36..46, 18..30)
    P.add(tubo(2.1, .05, 2.1, 28), '#f7dcae', 41, .02, 24.6); P.add(tubo(1.8, .06, 1.8, 28), '#37b6d6', 41, .04, 24.6); for (let i = 0; i < 3; i++) P.add(rosca(.5 + i * .4, .03, 24), '#a5ecf5', 41, .075, 24.6, PI / 2);
    palma(38.6, 22.4, 4.6, .5); palma(43.9, 21.4, 5.2, 2.4); palma(38.3, 27.6, 5, 5); palma(44, 27.4, 4.5, 3.6); pedra(42.9, 25.8, .7, 1); fardo(39.2, 19.2); caixote(44.8, 24.3, 1.3); 
    for (const [x, z] of [[37, 24.8], [45.3, 29.2], [40.9, 29.2]]) cacto(x, z); for (let i = 0; i < 22; i++) { const a = i * .286, q = 2.05 + i % 3 * .1; P.add(pedraG(i % 4, .17), i % 2 ? '#e8d2a4/7' : '#cfa87c/7', 41 + Math.cos(a) * q, .04, 24.6 + Math.sin(a) * q, 0, a); if (i % 4 === 0) for (let k = 0; k < 5; k++) P.add(torto(t => .028 * (1 - t), t => new T.Vector3(Math.sin(k * 1.7) * t * t * .2, t * (.6 + k % 2 * .25), Math.cos(k * 1.7) * t * t * .2), 4, 5), k % 2 ? '#4fae5a/0' : '#8bd86a/0', 41 + Math.cos(a) * 2.1 + k * .03, .02, 24.6 + Math.sin(a) * 2.1); } for (const [x, z] of [[40.2, 24.1], [41.7, 25.3], [40.6, 25.5]]) { P.add(tubo(.26, .02, .26, 12), '#4fae5a/9', x, .09, z); P.add(bola(.08, 8), '#ff9ad5', x + .05, .14, z); }
    // Garganta (6..20 x 24..28 e 18..36 x 26..30)
    pedra(9, 26.8, .95, 1.5); pedra(14, 25, .9, 1.35); pedra(19.5, 28.8, .9, 1.4); pedra(26, 27.2, .95, 1.5); pedra(31, 28.9, .85, 1.3); jarro(33.8, 26.8, '#3fa9c9'); caixote(16.8, 27.2, 1.1);

    desloca(0, 0);
    // Casa de Chá (32..44, 24..28): portas para a praça e para a garganta, janela para o Palmeiral
    const par = (x0, z0, x1, z1, y0 = 0, y1 = 4.2, c = '#e6d3f0') => { const w = Math.max(.4, x1 - x0), d = Math.max(.4, z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2; P.add(caixa(w, y1 - y0, d, .04), c, x, (y0 + y1) / 2, z); if (!y0) P.add(caixa(w + .08, .4, d + .08, .04), '#6a4a8a', x, .2, z); caixaS(x, z, w, d, y1, y0); };
    par(32, 24, 34, 24); par(36.2, 24, 44, 24); par(34, 24, 36.2, 24, 2.5); par(32, 28, 38, 28); par(40.2, 28, 44, 28); par(38, 28, 40.2, 28, 2.5); par(32, 24, 32, 28);
    par(43.4, 24, 43.4, 28, 0, 1.05); par(43.4, 24, 43.4, 28, 2.35); par(43.4, 24, 43.4, 24.7, 1.05, 2.35); par(43.4, 27.3, 43.4, 28, 1.05, 2.35); P.add(caixa(.7, .12, 3, .04), '#a9683f', 43.45, 1.08, 26);
    P.add(caixa(12.4, .25, 4.4, .04), '#a9683f', 38, 3.55, 26); caixaS(38, 26, 12.4, 4.4, 4.2, 3.45); for (let i = 0; i < 5; i++) P.add(caixa(.2, .22, 4.2, .04), '#8a5a34', 33.6 + i * 2.3, 3.35, 26);
    for (let i = 0; i < 9; i++) for (const [z, s] of [[24.23, 1], [27.77, -1]]) { const x = 33 + i * 1.18; if ((s > 0 && x > 33.6 && x < 36.6) || (s < 0 && x > 37.6 && x < 40.6)) continue; P.add(caixa(.5, .5, .06, .02), i % 2 ? '#2f9c95' : '#f2b04c', x, 1.7, z, 0, 0, PI / 4); P.add(caixa(.22, .22, .1, .02), '#fff0cf', x, 1.7, z, 0, 0, PI / 4); }
    cl(37, 0, 25.1, .75, .5, '#8a5a34'); cl(37, .5, 25.1, .8, .08, '#f2b04c'); cilS(37, 25.1, .78, .58); cl(37, .58, 25.1, .2, .26, '#3fa9c9', .13); for (const a of [0, 2.1, 4.2]) cl(37 + Math.cos(a) * .45, .58, 25.1 + Math.sin(a) * .45, .07, .1, '#fff0cf', .09); for (const [x, z, c] of [[35.4, 26.9, '#e8634f'], [36.6, 27.2, '#58b868']]) { bx(x, 0, z, .8, .24, .8, c); } caixote(41.4, 27, .9, '#c98440');
    // Pouso das Caravanas: base de quem ataca
    for (const [x, z, c] of [[3.6, 16.4, '#e8634f'], [3.6, 23.6, '#3fa9c9']]) { P.add(new T.ConeGeometry(1.7, 2.6, 6), c, x, 1.3, z); P.add(new T.ConeGeometry(.62, .95, 6), '#fff0cf', x, 2.2, z); cl(x, 2.5, z, .05, .7, '#8a5a34'); cilS(x, z, 1.35, 2.4); } fardo(8.6, 15.2); caixote(8.8, 24.6, 1.3); caixote(7.5, 24.8, 1, '#e3ab62'); jarro(3, 20, '#d9694a'); pedra(8.6, 28.6, .85, 1.2);
    // Vila Alta: base de quem defende
    toldo(62.6, 17.6, 2, 5, 2.7, '#2f9c95', '#fff0cf', -.12); cxS(63, 17.6, .9, 3.6, .95, '#b97e50'); for (const z of [16.3, 17.6, 18.9]) jarro(62.9, z - 6.2 + 1.2, ['#3fa9c9', '#f2b04c', '#d9694a'][Math.round(z - 16.3) % 3], .7); caixote(57.4, 17.6, 1.4, '#c98440'); fardo(58.4, 13.2); barril(62.9, 22.8, '#2f9c95'); caixote(57.1, 30.2, 1.2); jarro(59.2, 33, '#f2b04c', .9);
    // Canal Seco: corredor comprido, com pouca cobertura
    pedra(36.2, 38.9, .85, 1.25); caixote(42.3, 37.1, 1.4, '#c98440'); pedra(48.4, 38.8, .8, 1.2); fardo(53.4, 37, 1); barril(31, 39.2, '#e8634f'); caixote(58.6, 39, 1.2);
    // mais cobertura em volta do lugar da bomba
    cxS(46.2, 25, .6, 2, 1.1, '#d98a5c'); bx(46.2, 1.05, 25, .74, .14, 2.14, '#f7dcae'); cxS(50.6, 21.6, 2.2, .6, 1.1, '#d98a5c'); bx(50.6, 1.05, 21.6, 2.34, .14, .74, '#f7dcae');

    // Jardim dos Azulejos (68..80, 12..26): base de quem defende
    cl(74, 0, 18.6, 1.7, .55, '#5b8def', 1.7, 8); cl(74, .5, 18.6, 1.85, .14, '#fff0cf', 1.85, 8); cl(74, .56, 18.6, 1.45, .1, '#37b6d6', 1.45, 8); cl(74, .6, 18.6, .22, 1, '#fff0cf', .3); cl(74, 1.55, 18.6, .7, .14, '#5b8def', .4, 16); cilS(74, 18.6, 1.8, .72); cilS(74, 18.6, .4, 1.7);
    const arvore = (x, z) => { cxS(x, z, 1.5, 1.5, .7, '#e8eef6'); bx(x, .62, z, 1.6, .14, 1.6, '#5b8def'); cl(x, .7, z, .13, 1.7, '#8a5a34', .1); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = i ? .62 : 0; P.add(pedraG(i % 4, .52), ['#3f9f56/9', '#5bbb60/9', '#85d56c/9'][i % 3], x + Math.cos(a) * q, 2.75 + i * .075, z + Math.sin(a) * q); } for (let i = 0; i < 6; i++) P.add(bola(.13), '#ff9d3c', x + Math.cos(i * 1.05) * .9, 2.75 + i % 3 * .3, z + Math.sin(i * 1.05) * .9); };
    arvore(70.6, 14.2); arvore(77.6, 14.2); arvore(70.2, 22.6); arvore(77.8, 22.6); cxS(74, 13.2, 2.4, .7, .5, '#8a5a34'); cxS(79, 18.6, .7, 2.4, .5, '#8a5a34'); jarro(79, 25, '#5b8def'); jarro(68.9, 25.1, '#f2b04c', .8); caixote(66.4, 14.8, 1, '#c98440');
    // Cisternas (64..78, 32..44)
    const cisterna = (x, z, r, h, c) => { cl(x, 0, z, r, h, c, r * .94, 24); P.add(rosca(r * .96, .12, 24), '#fff0cf', x, h, z, PI / 2); P.add(rosca(r, .07, 24), '#a9683f', x, h * .5, z, PI / 2); cl(x, h, z, r * .7, .14, '#8a5a34', r * .7, 18); P.add(bola(.16), '#f2b04c', x, h + .22, z); cilS(x, z, r, h + .1); };
    cisterna(68, 35.6, 1.6, 1.5, '#d9694a'); cisterna(74.6, 40.8, 1.7, 1.6, '#e0854a'); cisterna(74.8, 35.4, 1.1, 2.6, '#c9573f'); cxS(68.4, 41, 3, .6, 1.1, '#d98a5c'); bx(68.4, 1.05, 41, 3.14, .14, .74, '#f7dcae'); caixote(65.4, 43, 1.3); barril(76.9, 33, '#3fa9c9'); jarro(77.1, 43.1, '#f2b04c'); fardo(71.4, 36.4, 1);
    // Boca do Canal, dos dois lados
    caixote(25, 37, 1.3); pedra(28.4, 39, .75, 1.1); barril(61, 36.8, '#f2b04c');
    // Mercado das Lonas (8..22, 34..46)
    const lona = (x, z, a, b) => { cxS(x, z, 3, 1.3, 1, '#b97e50'); bx(x, 1, z, 3.2, .12, 1.5, '#8a5a34'); for (const s of [-1, 1]) for (const q of [-1, 1]) { cl(x + s * 1.6, 0, z + q * .95, .07, 2.7, '#8a5a34'); cilS(x + s * 1.6, z + q * .95, .09, 2.7); } for (let i = 0; i < 7; i++) P.add(caixa(.52, .09, 2.5, .03), (i % 2 ? a : b) + '/8', x - 1.56 + i * .52, 2.72 + (i % 2) * .05, z); for (let k = 0; k < 4; k++) { P.add(tubo(.2, .3, .24, 14), ['#f2b04c', '#58b868', '#e8634f', '#b77be0'][k], x - 1.1 + k * .72, 1.27, z); P.add(bola(.17), ['#fff0cf', '#ffe9a8', '#ff9a7a', '#dcc2f5'][k], x - 1.1 + k * .72, 1.42, z); } };
    lona(12.4, 37.8, '#e85fa0', '#fff0cf'); lona(18.2, 36.2, '#3fa9c9', '#fff0cf'); lona(12.4, 43.4, '#f2b04c', '#fff0cf'); lona(18, 43, '#58b868', '#fff0cf'); caixote(9, 40.6, 1.4, '#c98440'); caixote(9, 45, 1.2); barril(21, 41.4, '#e85fa0'); fardo(15.4, 45); jarro(9, 36.4, '#3fa9c9');
    // Ruínas (36..54, 44..50)
    const coluna = (x, z, h) => { bx(x, 0, z, 1.15, .3, 1.15, '#cbbb8c'); cl(x, .3, z, .42, h - .3, '#f0e4bd', .38, 14); for (let y = .9; y < h - .2; y += .8) P.add(rosca(.41, .035, 14), '#cbbb8c', x, y, z, PI / 2); if (h > 3) bx(x, h, z, 1.1, .3, 1.1, '#cbbb8c'); cilS(x, z, .5, h); };
    coluna(37.6, 48.8, 3.4); coluna(42.6, 45.6, 1.2); coluna(43, 48.9, 3.4); coluna(47.4, 45.5, 3.4); coluna(48, 48.6, 1); coluna(52.8, 48.8, 2.2); P.add(tubo(.42, 2.6, .4, 14), '#f0e4bd', 50, .42, 46.4, 0, 0, PI / 2); caixaS(50, 46.4, 2.6, .8, .84); pedra(39.6, 47, .6, .9); bx(40.3, 3.62, 48.85, 6.6, .4, .9, '#ddd0a6'); jarro(53.3, 44.8, '#a3a05c');

    // vizinhança: casas por trás dos muros, dunas e sol
    const V = new Pecas(), cs = ['#f0b98a', '#f7dcae', '#e8a56f', '#bfe0d6', '#f3cf97'];
    const casa = (x, z, w, d, h, i, topo) => {
      V.add(new T.BoxGeometry(w, h, d), cs[i % 5] + '/6', x, h / 2, z); V.add(new T.BoxGeometry(w + .3, .4, d + .3), '#a9683f', x, h, z);
      if (topo === 1) { V.add(new T.SphereGeometry(Math.min(w, d) * .38, 20, 10, 0, PI * 2, 0, PI / 2), ['#3fa9c9', '#e8634f', '#58b868'][i % 3], x, h + .2, z); V.add(tubo(.08, .9), '#f2b04c', x, h + .5 + Math.min(w, d) * .38, z); }
      if (topo === 2) for (const a of [-1, 1]) for (const b of [-1, 1]) V.add(new T.BoxGeometry(.6, .7, .6), '#a9683f', x + a * (w / 2 - .2), h + .5, z + b * (d / 2 - .2));
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const o = (k - .5) * .5; if (h > 5.6) { V.add(new T.BoxGeometry(.7, .9, d + .1), '#4a3550', x + o * w, h - 1.1, z); V.add(new T.BoxGeometry(w + .1, .9, .7), '#4a3550', x, h - 1.1, z + o * d); } }
    };
    V.add(new T.BoxGeometry(11.4, 1.5, 3.6), '#e6d3f0', 38, 4.4, 26); V.add(new T.BoxGeometry(11.8, .35, 4), '#6a4a8a', 38, 5.2, 26); V.add(new T.SphereGeometry(1.5, 20, 10, 0, PI * 2, 0, PI / 2), '#2f9c95', 38, 5.35, 26);
    // casas em todo lugar onde não se anda: cresce retângulos nas células vazias
    const W = DESERTO.W, H = DESERTO.H, B = 4, cheio = new Set(), id = (x, y) => x + y * 100; for (const { r: [x, y, w, h] } of DESERTO.salas) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) cheio.add(id(x + i, y + j));
    const vago = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= W + B || y + j >= H + B || cheio.has(id(x + i, y + j))) return false; return true; };
    let nc = 0; for (let y = -B; y < H + B; y++) for (let x = -B; x < W + B; x++) {
      if (!vago(x, y, 1, 1)) continue; let w = 1, h = 1; while (w < 5 && vago(x, y, w + 1, h)) w++; while (h < 4 && vago(x, y, w, h + 1)) h++; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) cheio.add(id(x + i, y + j));
      const fora = x < 0 || y < 0 || x + w > W || y + h > H, menor = Math.min(w, h); casa((x + w / 2) * 2, (y + h / 2) * 2, w * 2 - .7, h * 2 - .7, (menor < 2 ? 4.9 : 5.5) + (nc * 7 % 5) * (fora ? .6 : .3), nc, menor < 2 ? 0 : nc % 3); nc++;
    }
    for (const [x, z, h] of [[-5, 1, 14], [91, 46, 13]]) { V.add(tubo(1.5, h, 1.2, 14), '#f7dcae', x, h / 2, z); V.add(tubo(1.7, .5, 1.7, 14), '#a9683f', x, h, z); V.add(tubo(1, 1.8, 1, 12), '#bfe0d6', x, h + 1.1, z); V.add(new T.ConeGeometry(1.5, 2, 14), '#e8634f', x, h + 3, z); }
    for (const [x, z] of [[3, 3], [30, -3], [57, 1.5], [88, 20], [-4, 24], [60, 55], [24, 56]]) { V.add(tubo(.2, 9, .3, 8), '#a86f45', x, 4.5, z); for (let i = 0; i < 9; i++) V.add(folhaPalma(3.4, .55, .85), i % 2 ? '#3f9f56/9' : '#63c264/9', x, 9, z, 0, i * .698, 0); }
    cena.add(V.blocos(24));
    const D = new Pecas(); D.add(new T.CircleGeometry(320, 40), '#efc78f', 42, -.12, 26, -PI / 2); for (let i = 0; i < 16; i++) { const a = i * PI / 8 + .2, r = 90 + i * 37 % 60, k = 26 + i * 13 % 18; D.add(new T.SphereGeometry(1, 20, 10), i % 2 ? '#e2b076' : '#f2cb92', 42 + Math.cos(a) * r, -4, 26 + Math.sin(a) * r, 0, -a, 0, k * .8, 11 + i * 5 % 9, k * 1.5); }
    for (let i = 0; i < 9; i++) { const a = i * .698 + .35, r = 215 + i * 29 % 50, q = 20 + i * 11 % 16, h = 38 + i * 17 % 30; D.add(new T.CylinderGeometry(q * .8, q * 1.25, h, 9), '#d5805f/7', 42 + Math.cos(a) * r, h / 2 - 6, 26 + Math.sin(a) * r, 0, i); D.add(new T.CylinderGeometry(q * .5, q * .62, h * .3, 9), '#e0946c/7', 42 + Math.cos(a) * r, h * 1.12 - 6, 26 + Math.sin(a) * r, 0, i); } // mesas de pedra ao longe
    cena.add(D.blocos(1e4, null, false));
    const S = new T.Vector3(-190, 95, -190); ceuG.add(ceu(1024, 512, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); [[0, '#5d6fc9'], [.2, '#8f86d6'], [.34, '#e39ab8'], [.43, '#ffb98a'], [.5, '#ffe2ac'], [1, '#f3c98f']].forEach(([a, b]) => g.addColorStop(a, b)); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { const x = i * 317 % w, y = h * (.2 + (i * 7 % 13) / 13 * .22), q = 50 + i * 23 % 90; for (const d of [-w, 0, w]) { c.fillStyle = i % 2 ? 'rgba(255,236,214,.3)' : 'rgba(255,190,190,.26)'; c.beginPath(); c.ellipse(x + d, y, q, 2 + i % 4 * 1.3, 0, 0, 7); c.fill(); } }
    }));
    const h1 = halo('#fff0b8', 210); h1.position.copy(S); ceuG.add(h1); const solz = new T.Mesh(new T.SphereGeometry(24, 28, 18), new T.MeshBasicMaterial({ color: '#fff6d2' })); solz.position.copy(S); ceuG.add(solz);
    const gN = new Pecas(); for (const [x, y, r, c] of [[0, 0, 9, '#fff3e2'], [10, -2, 7, '#ffe9d6'], [-10, -2, 7, '#ffe9d6'], [4, 4, 7, '#fff9ee'], [-4, 3, 6, '#fff3e2'], [17, -3.4, 4.4, '#ffdcc8'], [-17, -3.4, 4, '#ffdcc8'], [0, -3.4, 8, '#f7bfb4'], [9, -4, 6, '#f7bfb4'], [-9, -4, 6, '#f7bfb4']]) gN.add(new T.SphereGeometry(r, 16, 10), c, x, y, c === '#f7bfb4' ? 1.5 : 0, 0, 0, 0, 1, .6, .6);
    const gn = gN.geo(), mN = new T.MeshBasicMaterial({ vertexColors: true }), nuvens = Array.from({ length: 10 }, (_, i) => { const g = new T.Mesh(gn, mN), a = i * .628; g.scale.setScalar(.8 + i % 3 * .3); g.position.set(25 + Math.cos(a) * 210, 80 + i * 17 % 50, 16 + Math.sin(a) * 210); g.lookAt(25, g.position.y, 16); ceuG.add(g); return g; });
    animados.push(t => { tempo.value = t; nuvens.forEach((g, i) => { const a = i * .628 + t * .004; g.position.x = 25 + Math.cos(a) * 210; g.position.z = 16 + Math.sin(a) * 210; }); });
  }
};
