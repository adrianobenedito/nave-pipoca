// Porto Caju: mapa original numa vila de pescadores. Largo do Coreto no meio, cais aberto a oeste (Sol) e mercado apertado a leste (Lua).
// Quem ataca sai da praia, ao sul; quem defende sai do farol, ao norte. Cada lugar de bomba tem um caminho comprido, um curto e um pelo meio.
import * as T from './vendor/three.module.min.js';
import { Pecas, caixaLeve as caixa, bola, tubo, rosca, folhaPalma, tempo } from './arte.js';
import { L, ceu, halo } from './pintura.js';
const PI = Math.PI, PEDRA = ['#d9d3c7', '#cbc4b6'], TABUA = ['#c08a5a', '#b37d4f'], RUA = ['#c9c6cf', '#bcb8c4'], LADRILHO = ['#e9e4da', '#9fc4cf'];
const COR = { mar: '#2f8fc4', sol: '#f2a53a', coral: '#ef6f5e', verde: '#3fae8c', lilas: '#9a7be0', rosa: '#ea6fa6', cal: '#fbf3e2', madeira: '#8a5a3a/' + L.madeira, telha: '#d8613f/' + L.tijolo };
const MUROS = { cais: '#cfe3ea', praia: '#fbe3b0', vila: '#fbf3e2', rosa: '#f9cdd6', menta: '#c9ecdc', ceu: '#c6e2f5' };
export const PORTO = {
  nome: 'Porto Caju', W: 47, H: 30, parede: 4.2, ceu: '#8fd6f2', luz: '#fff0cf', forca: 2.6, nevoa: '#bfe6f2', ambiente: ['#cfe4ff', '#b79a94', 1.75], bases: [[19, 25, 9, 4], [19, 1, 9, 4]],
  sitios: [{ n: 'Cais', no: 'no Cais', x: 15, z: 18, r: 4.5 }, { n: 'Mercado', no: 'no Mercado', x: 75, z: 23, r: 4.2 }], corredores: [], corredor: '', dutos: [],
  salas: [ // x, y, largura, altura em células de 2 m
    { n: 'Largo do Coreto', r: [19, 13, 9, 6], cor: COR.sol, chao: PEDRA, parede: MUROS.vila },
    { n: 'Cais', r: [2, 5, 11, 8], cor: COR.mar, chao: ['#b9c0c9', '#adb4be'], parede: MUROS.cais },
    { n: 'Mercado do Peixe', r: [33, 8, 9, 7], cor: COR.verde, chao: LADRILHO, parede: MUROS.menta },
    { n: 'Praia das Jangadas', r: [19, 25, 9, 4], cor: COR.sol, chao: ['#f4dca6', '#ebd096'], parede: MUROS.praia },
    { n: 'Pátio do Farol', r: [19, 1, 9, 4], cor: COR.coral, chao: PEDRA, parede: MUROS.vila },
    { n: 'Píer Comprido', r: [2, 13, 3, 14], cor: COR.mar, chao: TABUA, piso: L.madeira, parede: MUROS.cais },
    { n: 'Rua da Praia', r: [5, 25, 14, 2], cor: COR.sol, chao: ['#f4dca6', '#ebd096'], parede: MUROS.praia },
    { n: 'Casa das Redes', r: [9, 17, 6, 5], cor: COR.lilas, chao: TABUA, piso: L.madeira, parede: '#dccff2' },
    { n: 'Beco dos Varais', r: [9, 13, 10, 2], cor: COR.rosa, chao: RUA, parede: MUROS.rosa },
    { n: 'Casa do Gelo', r: [20, 8, 7, 3], cor: '#6fc3e8', chao: ['#eaf4f8', '#cfe4ee'], parede: MUROS.ceu },
    { n: 'Casarão', r: [29, 13, 3, 5], cor: COR.coral, chao: TABUA, piso: L.madeira, parede: '#f7c3a6' },
    { n: 'Pátio das Bicicletas', r: [33, 19, 8, 5], cor: COR.rosa, chao: RUA, parede: MUROS.rosa },
    { n: 'Rua das Canoas', r: [28, 26, 9, 2], cor: COR.sol, chao: ['#f4dca6', '#ebd096'], parede: MUROS.praia },
    { n: 'Viela dos Gatos', r: [42, 11, 2, 9], cor: COR.lilas, chao: RUA, parede: '#dccff2' },
    { n: 'Viela dos Gatos', r: [41, 20, 3, 2], cor: COR.lilas, chao: RUA, parede: '#dccff2' },
    { n: 'Viela do Café', r: [15, 19, 6, 2], cor: '#8a5a3a', chao: RUA, parede: MUROS.praia },
    { n: 'Rua do Farol', r: [11, 3, 8, 2], cor: COR.coral, chao: PEDRA, parede: MUROS.vila },
    { n: 'Rua do Sino', r: [28, 2, 8, 2], cor: COR.verde, chao: PEDRA, parede: MUROS.menta },
    { n: 'Rua do Sino', r: [34, 4, 2, 4], cor: COR.verde, chao: PEDRA, parede: MUROS.menta },
    { n: 'Escadinha', r: [13, 9, 5, 2], cor: COR.mar, chao: RUA, parede: MUROS.ceu },
    { n: 'Travessa', r: [29, 10, 4, 2], cor: COR.verde, chao: RUA, parede: MUROS.menta },
    { n: 'Ladeira', r: [24, 21, 3, 4], cor: COR.sol, chao: PEDRA, parede: MUROS.vila },
    { n: 'Ladeira', r: [21, 19, 3, 4], cor: COR.sol, chao: PEDRA, parede: MUROS.vila },
    { n: 'Portão do Mercado', r: [35, 15, 2, 4], cor: COR.verde, chao: RUA, parede: MUROS.menta },
    { n: 'Esquina do Gelo', r: [18, 9, 2, 4], cor: '#6fc3e8', chao: RUA, parede: MUROS.ceu },
    { n: 'Esquina do Sino', r: [27, 9, 2, 4], cor: '#6fc3e8', chao: RUA, parede: MUROS.ceu },
    { n: 'Passagem', r: [23, 5, 2, 3], cor: COR.coral, chao: PEDRA, parede: MUROS.vila },
    { n: 'Passagem', r: [11, 22, 2, 3], cor: COR.lilas, chao: RUA, parede: MUROS.praia },
    { n: 'Passagem', r: [10, 15, 2, 2], cor: COR.lilas, chao: RUA, parede: MUROS.rosa },
    { n: 'Passagem', r: [28, 15, 1, 2], cor: COR.coral, chao: RUA, parede: MUROS.vila },
    { n: 'Passagem', r: [29, 12, 2, 1], cor: COR.coral, chao: RUA, parede: MUROS.menta },
    { n: 'Passagem', r: [30, 18, 2, 3], cor: COR.coral, chao: RUA, parede: MUROS.rosa },
    { n: 'Passagem', r: [32, 19, 1, 2], cor: COR.rosa, chao: RUA, parede: MUROS.rosa },
    { n: 'Passagem', r: [35, 24, 2, 2], cor: COR.rosa, chao: RUA, parede: MUROS.praia }
  ],
  placas: [[5, 7, 26, 'x'], [1, 24, 10, 'x'], [1, 26, 20, 'z'], [7, 24, 44, 'x'], [7, 22, 34, 'x'], [8, 38, 28, 'z'], [0, 45, 38, 'x'], [9, 48, 16, 'x'], [9, 40, 20, 'z'], [9, 54, 20, 'z'], [10, 57, 32, 'z'], [10, 62, 36, 'x'], [10, 60, 26, 'x'], [11, 66, 40, 'z'], [11, 72, 48, 'x'], [2, 72, 30, 'x'], [2, 66, 22, 'z'], [2, 70, 16, 'x'], [2, 84, 26, 'z'], [13, 82, 42, 'z'], [16, 38, 8, 'z'], [17, 56, 6, 'z'], [6, 38, 52, 'z'], [12, 56, 54, 'z'], [15, 30, 40, 'z'], [15, 42, 40, 'z']],
  kits: [[47, 27], [24, 41.6], [47, 21.2], [77.5, 46], [86, 33], [7, 37], [60.6, 34.6], [24, 7.4], [64, 5], [14, 52.8], [6.2, 11.2], [82.5, 28.6]],
  parte({ bl, L: comp, s, nx, nz, mx, mz, P, luzes }) { // um trecho de muro
    const tx = nz ? 1 : 0, tz = nx ? 1 : 0, b = (a, y, w, h, e, c, r = .03) => P.add(caixa(tx ? w : e, h, tx ? e : w, r), c, mx + tx * a + nx * .02, y, mz + tz * a + nz * .02);
    if ((nx === 1 && mx === 4) || (nz === -1 && mz === 58)) { // de frente para o mar: mureta e tela de pesca, para ver a água
      bl(0, .9, .4, '#e8e1d2/' + L.reboco); bl(.9, 1.06, .5, s.cor); const n = Math.max(1, Math.round(comp / 3));
      for (let i = 0; i <= n; i++) b(i * comp / n - comp / 2, 2.6, .16, 3.2, .16, COR.madeira); for (const y of [1.8, 2.5, 3.2, 4.1]) b(0, y, comp, y > 4 ? .14 : .05, y > 4 ? .14 : .05, y > 4 ? COR.madeira : '#fff6df', .02); return;
    }
    bl(0, .3, .42, '#8d8496/' + L.rocha); bl(.3, 1.2, .32, s.cor + '/' + L.azulejo); bl(1.2, 1.34, .38, COR.cal); bl(1.34, 3.86, .3, s.parede + '/' + L.reboco); bl(3.86, 4.2, .5, COR.telha);
    const n = Math.floor(comp / 3.6); for (let i = 0; i < n; i++) { // janelas de duas folhas, vasos e azulejos
      const o = (i + .5) * comp / n - comp / 2, k = Math.floor(Math.abs((mx + tx * o) * 2.3 + (mz + tz * o) * 5.9)) % 4;
      if (k < 2) { b(o, 2.55, 1.16, 1.36, .4, COR.cal); b(o, 2.55, .9, 1.1, .46, '#3b4a6b/0'); for (const q of [-1, 1]) { b(o + q * .78, 2.55, .46, 1.2, .42, s.cor); for (const y of [2.25, 2.55, 2.85]) b(o + q * .78, y, .34, .07, .47, COR.cal, .01); } if (k) { b(o, 1.76, 1.2, .24, .66, COR.madeira); for (const q of [-.4, 0, .4]) P.add(bola(.15), ['#ff7a8a', '#ffd35a', '#ff9d5c'][Math.round(q * 2.5 + 1)], mx + tx * (o + q) + nx * .22, 1.95, mz + tz * (o + q) + nz * .22); } }
      else if (k === 2) for (let q = 0; q < 6; q++) b(o - .4 + q % 3 * .4, 2.2 + Math.floor(q / 3) * .4, .37, .37, .36, q % 2 ? '#5aa7d6/0' : COR.cal, .02);
      else if (i % 2) { b(o, 3.1, .08, .08, .7, '#3b3650/0'); P.add(tubo(.16, .34, .1, 8), '#ffe08a', mx + tx * o + nx * .4, 2.85, mz + tz * o + nz * .4); P.add(tubo(.05, .08, .19, 8), '#3b3650/0', mx + tx * o + nx * .4, 3.06, mz + tz * o + nz * .4); luzes.push([mx + tx * o + nx, mz + tz * o + nz, 2.4, '#ffc86a', .25]); } // lampião
    }
  },
  monta({ luzes, ceuG, cena, P, bx, cl, caixaS, cilS, caixote, barril, animados }) {
    // ---- peças que se repetem ----
    const movel = (x, z, w, h, d, c, r = .06) => { bx(x, 0, z, w, h, d, c, 0, r); caixaS(x, z, w, d, h); }; // quina quase reta
    const conteiner = (x, z, w, d, c, y = 0) => { // 2,4 m de altura
      bx(x, y, z, w, 2.4, d, c + '/' + L.metal, 0, .05); const ao = w > d, C = ao ? w : d, n = Math.round(C / .5); c += '/' + L.metal;
      for (let i = 0; i < n; i++) { const a = (i + .5) * C / n - C / 2; bx(x + (ao ? a : 0), y + .2, z + (ao ? 0 : a), ao ? .2 : w + .1, 2, ao ? d + .1 : .2, c, 0, .04); }
      for (const h of [0, 2.26]) bx(x, y + h, z, w + .12, .16, d + .12, '#4c4a63', 0, .03); caixaS(x, z, w, d, y + 2.4, y);
    };
    const mureta = (x, z, w, d, c = COR.mar) => { movel(x, z, w, 1.08, d, COR.cal); bx(x, .3, z, w + .06, .34, d + .06, c, 0, .03); bx(x, 1.02, z, w + .14, .14, d + .14, COR.telha, 0, .04); };
    const canteiro = (x, z, w, d, c) => { movel(x, z, w, .85, d, c + '/' + L.azulejo); const ao = w > d, C = ao ? w : d, n = Math.round(C / .5); for (let i = 0; i < n; i++) { const a = (i + .5) * C / n - C / 2; P.add(bola(.3), i % 2 ? '#4fae5a/9' : '#6cc863/9', x + (ao ? a : 0), .92, z + (ao ? 0 : a)); P.add(bola(.1), ['#ff7a8a', '#ffd35a', '#fff'][i % 3], x + (ao ? a : .1), 1.2, z + (ao ? .1 : a)); } };
    const banca = (x, z, w, d, a, b) => { // balcão de peixe com toldo listrado
      movel(x, z, w, 1, d, '#dfeef0'); bx(x, .3, z, w + .06, .3, d + .06, a, 0, .03); bx(x, 1, z, w + .16, .12, d + .16, '#f4fbff', 0, .03); const ao = w > d, C = ao ? w : d, n = Math.round(C / .55);
      for (let i = 0; i < n; i++) { const q = (i + .5) * C / n - C / 2, X = x + (ao ? q : 0), Z = z + (ao ? 0 : q); P.add(bola(.2), ['#ff9d7a', '#8fb8d8', '#f2c14e'][i % 3], X, 1.2, Z, 0, ao ? .5 : 1.2, 0, 1.5, .5, .75); P.add(new T.ConeGeometry(.13, .2, 4), ['#ff9d7a', '#8fb8d8', '#f2c14e'][i % 3], X + .3, 1.2, Z, 0, 0, PI / 2); }
      for (const s of [-1, 1]) for (const t of [-1, 1]) { const X = x + s * (w / 2 + .1), Z = z + t * (d / 2 + .1); cl(X, 0, Z, .06, 2.85, COR.madeira); }
      const m = Math.round((C + .8) / .5); for (let i = 0; i < m; i++) { const q = (i + .5) * (C + .8) / m - (C + .8) / 2; bx(x + (ao ? q : 0), 2.85, z + (ao ? 0 : q), ao ? (C + .8) / m : w + 1, .09, ao ? d + 1 : (C + .8) / m, (i % 2 ? a : b) + '/' + L.pano, 0, .02); }
    };
    const jangada = (x, z, ry, c) => { P.add(bola(1), c, x, .42, z, 0, ry, 0, 2.1, .5, .8); P.add(bola(1), COR.cal, x, .56, z, 0, ry, 0, 1.9, .42, .66); P.add(caixa(.3, .1, 1.5), COR.madeira, x, .98, z, 0, ry); const w = Math.abs(Math.cos(ry)) * 3.4 + Math.abs(Math.sin(ry)) * 1.3, d = Math.abs(Math.sin(ry)) * 3.4 + Math.abs(Math.cos(ry)) * 1.3; caixaS(x, z, w, d, 1); };
    const cajueiro = (x, z) => { movel(x, z, 1.4, .6, 1.4, COR.cal); cl(x, .55, z, .18, 2, COR.madeira, .13); cilS(x, z, .22, 3); for (const [a, y, b, r] of [[0, 3.1, 0, 1.1], [.8, 2.9, .3, .7], [-.6, 3.3, -.5, .75]]) P.add(bola(r), a ? '#6cc863/9' : '#4fae5a/9', x + a, y, z + b); for (let i = 0; i < 6; i++) { const a = i * 1.05, X = x + Math.cos(a) * 1.05, Z = z + Math.sin(a) * 1.05; P.add(bola(.15), i % 2 ? '#ff7a4a' : '#ffc23d', X, 2.65, Z, 0, 0, 0, 1, 1.3, 1); P.add(bola(.07), '#7a5a48', X, 2.44, Z); } };
    const bici = (x, z, ry, c) => { const cs = Math.cos(ry), sn = Math.sin(ry); for (const s of [-1, 1]) P.add(rosca(.34, .045, 18), '#3b3650', x + cs * s * .55, .38, z - sn * s * .55, 0, ry); P.add(tubo(.04, 1), c, x, .62, z, 0, ry, PI / 2 - .2); P.add(tubo(.04, .6), c, x + cs * .45, .7, z - sn * .45); P.add(caixa(.3, .08, .16), '#3b3650', x - cs * .3, .95, z + sn * .3, 0, ry); P.add(tubo(.03, .5), '#3b3650', x + cs * .45, 1.02, z - sn * .45, PI / 2, ry); };
    const saco = (x, z, k = 1) => { P.add(bola(.42 * k), '#d8b98a/' + L.pano, x, .36 * k, z, 0, 0, 0, 1, .95, .9); P.add(rosca(.13 * k, .05 * k), COR.madeira, x, .76 * k, z, PI / 2); cilS(x, z, .4 * k, .8 * k); };
    const boia = (x, y, z, ry) => { P.add(rosca(.34, .11, 20), '#ff6b5c', x, y, z, 0, ry); for (let i = 0; i < 4; i++) P.add(caixa(.2, .2, .24, .03), COR.cal, x + Math.cos(i * PI / 2) * .34 * Math.cos(ry), y + Math.sin(i * PI / 2) * .34, z - Math.cos(i * PI / 2) * .34 * Math.sin(ry), 0, ry); };
    const teto = (x0, z0, x1, z1) => { const w = x1 - x0, d = z1 - z0; P.add(caixa(w, .2, d, .03), '#a8754c/' + L.madeira, (x0 + x1) / 2, 3.75, (z0 + z1) / 2); caixaS((x0 + x1) / 2, (z0 + z1) / 2, w, d, 4.2, 3.65); const ao = w > d, n = Math.round((ao ? w : d) / 2.4); for (let i = 0; i < n; i++) { const a = (i + .5) * (ao ? w : d) / n; P.add(caixa(ao ? .22 : w, .24, ao ? d : .22, .03), COR.madeira, ao ? x0 + a : (x0 + x1) / 2, 3.55, ao ? (z0 + z1) / 2 : z0 + a); } };

    // ---- Largo do Coreto (38..56, 26..38): o coreto corta a linha de tiro do meio ----
    cl(47, 0, 32, 2.5, .3, COR.cal, 2.5, 8); cl(47, .28, 32, 2.3, .06, COR.telha, 2.3, 8); cilS(47, 32, 2.4, .34); cl(47, .3, 32, .85, 1.1, COR.mar, .8, 8); cl(47, 1.4, 32, .95, .14, COR.cal, .95, 8); cilS(47, 32, .9, 1.55);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, X = 47 + Math.cos(a) * 2.1, Z = 32 + Math.sin(a) * 2.1; cl(X, .3, Z, .09, 2.8, COR.cal); cilS(X, Z, .1, 3); }
    P.add(new T.ConeGeometry(2.9, 1.3, 8), COR.coral, 47, 3.75, 32, 0, PI / 8); P.add(bola(.24), COR.sol, 47, 4.5, 32); for (let i = 0; i < 9; i++) P.add(bola(.2), i % 2 ? '#fff6dc' : '#ffe08a', 47 + Math.cos(i * 2.4) * .16 * (i % 4), 1.66 + i % 3 * .14, 32 + Math.sin(i * 2.4) * .16 * (i % 4));
    mureta(41.4, 35, .6, 2.6, COR.sol); mureta(53, 28.8, .6, 2.6, COR.sol); canteiro(51.6, 35.6, 2.6, .8, COR.verde); canteiro(42.6, 28.6, 2.4, .8, COR.coral); caixote(55.1, 37, 1.2);
    // ---- Cais, o lugar do Sol (4..26, 10..26): aberto, tiro de longe ----
    conteiner(10, 13.4, 6, 2.3, COR.coral); conteiner(22.4, 20.4, 2.3, 5, '#4a8fd0'); conteiner(10.4, 13.4, 4.4, 2.1, COR.sol, 2.4); mureta(16.4, 13.8, 2.8, .6); mureta(10, 20.6, .6, 2.6);
    caixote(17.6, 22.6, 1.4); caixote(18.9, 23.2, 1.1, '#e3ab62'); caixote(6, 23.6, 1.5, '#c98440'); barril(20.2, 11.2, COR.sol); barril(21.2, 11.4, COR.coral); caixote(13.9, 12.9, 1.2);
    // ---- Píer (4..10, 26..54): comprido, com três paradas para se proteger ----
    caixote(5.4, 32, 1.5); caixote(9, 38.6, 1.4, '#c98440'); caixote(9, 40, 1.1, '#e3ab62'); barril(5, 45.4, COR.mar); caixote(5.2, 46.6, 1.3); saco(9.2, 50.6); for (const z of [29, 35, 42, 49]) boia(4.32, .62, z, PI / 2);
    // ---- Rua da Praia (10..38, 50..54) ----
    caixote(17, 51, 1.3); barril(30.6, 53.2, COR.rosa); saco(29.6, 53.3); caixote(36.6, 50.9, 1.2, '#c98440');
    // ---- Casa das Redes (18..30, 34..44): coberta, tiro de perto ----
    teto(18, 34, 30, 44); movel(25.6, 38.6, 3, .95, 1.2, COR.madeira); bx(25.6, .95, 38.6, 3.2, .1, 1.4, '#c08a5a/1'); for (const x of [24.8, 26.2]) P.add(rosca(.3, .09), COR.cal, x, 1.12, 38.6, PI / 2); caixote(28.9, 35.1, 1.3); caixote(19.1, 42.8, 1.3, '#c98440'); barril(19, 35.2, COR.lilas); saco(28.8, 43); saco(28, 43.3, .8);
    for (let i = 0; i < 5; i++) { P.add(caixa(.05, 1.7, .05, .01), '#fff6df', 18.3, 2.4, 37.2 + i * .5); P.add(caixa(.05, .05, 2.3, .01), '#fff6df', 18.3, 1.7 + i * .4, 38.2); }
    // ---- Beco dos Varais (18..38, 26..30) ----
    caixote(30, 26.9, 1.3); barril(33.6, 29.3, COR.rosa); [[25, 1], [29, 0], [33.4, 2]].forEach(([x, k]) => { P.add(caixa(.04, .04, 4, .01), '#fff6df', x, 3.7, 28); for (let i = 0; i < 4; i++) P.add(caixa(.05, .8, .62, .02), [COR.coral, COR.cal, COR.mar, COR.sol, COR.verde][(i + k) % 5] + '/' + L.pano, x, 3.28, 26.7 + i * .85); });
    saco(35.8, 38.8); saco(36.7, 38.7, .8); caixote(32.6, 41.2, 1.1);
    // ---- Casa do Gelo (40..54, 16..22) ----
    teto(40, 16, 54, 22); movel(46.6, 19.2, 3.8, 1.1, 1, '#f4fbff'); bx(46.6, .35, 19.2, 3.9, .3, 1.06, '#6fc3e8', 0, .03); for (const [x, z, k] of [[41.2, 17.2, 1.3], [52.8, 17.2, 1.3], [41.1, 20.9, 0]]) if (k) { bx(x, 0, z, k, k, k, '#bfeafa', 0, .1); caixaS(x, z, k, k, k); } bx(52.8, 1.3, 17.2, .9, .8, .9, '#d8f4fd', .4, .1);
    caixote(37, 24.9, 1.1, '#e3ab62'); barril(55, 18.8, '#6fc3e8');
    // ---- Casarão (58..64, 26..36) ----
    teto(58, 26, 64, 36); movel(63.2, 30.4, 1, 1.3, 2.6, '#7a4a3a/' + L.madeira); bx(62.55, .74, 30.4, .5, .14, 2.3, '#5a3b4a/0', 0, .03); bx(62.5, .88, 30.4, .34, .04, 2.1, '#fff6df', 0, .01); for (let i = 0; i < 8; i++) bx(62.6, .91, 29.5 + i * .26, .2, .04, .09, '#3b3650/0', 0, .01); bx(63.2, 1.3, 30.4, 1.12, .08, 2.7, '#5a3b4a/0', 0, .03);
    bx(61, .01, 31.6, 2, .03, 3.4, COR.coral + '/' + L.pano, 0, .01); movel(58.8, 28.4, .9, .9, 1.8, COR.madeira); for (const z of [27.95, 28.85]) { bx(59.24, .2, z, .08, .5, .7, '#d99a4e', 0, .02); P.add(bola(.05), COR.sol, 59.3, .46, z); }
    // ---- Mercado, o lugar da Lua (66..84, 16..30): apertado, tiro de perto ----
    banca(75.4, 27.2, 3.2, 1.1, COR.verde, COR.cal); banca(79.6, 21.6, 1.1, 3.4, COR.coral, COR.cal); banca(70, 20, 2.6, 1.1, COR.mar, COR.cal); banca(75.4, 18.4, 2.8, 1, COR.sol, COR.cal);
    caixote(82.8, 17.2, 1.5); caixote(82.8, 18.7, 1.1, '#e3ab62'); caixote(67.2, 28.6, 1.4, '#c98440'); barril(80.4, 29.2, COR.verde); barril(67, 25.4, COR.mar); caixote(71.4, 25, 1.1); 
    barril(65.3, 20.7, COR.verde);
    // ---- Pátio das Bicicletas (66..82, 38..48) ----
    canteiro(74.6, 42.8, 3, .9, COR.rosa); caixote(68.6, 45.6, 1.5); caixote(68.7, 44.2, 1.1, '#e3ab62'); cajueiro(80.4, 46.4); bici(77.6, 38.8, 0, COR.mar); bici(79.4, 38.8, 0, COR.sol); caixaS(78.5, 38.7, 3.6, .8, 1); caixote(69.2, 38.9, 1.1);
    // ---- Viela dos Gatos (84..88, 22..40) ----
    caixote(87.1, 36.4, 1.3); barril(84.9, 30, COR.lilas); caixote(87.2, 25, 1.2, '#c98440'); for (const [x, z, c] of [[87.1, 36.4, '#f2a53a'], [87.2, 25, '#4c4a63']]) { const y = z > 30 ? 1.3 : 1.2; P.add(bola(.24), c, x, y + .2, z, 0, 0, 0, 1.2, .9, .9); P.add(bola(.17), c, x - .24, y + .44, z); for (const s of [-1, 1]) P.add(new T.ConeGeometry(.06, .14, 4), c, x - .24, y + .62, z + s * .09); P.add(tubo(.035, .4), c, x + .32, y + .32, z, 0, 0, -.6); }
    // ---- Rua das Canoas, ruas de cima e as duas bases ----
    caixote(62.6, 52.9, 1.3); barril(73.2, 55.2, COR.sol); saco(68, 55.3); caixote(31, 6.9, 1.2); saco(27, 9.3); caixote(63, 7.2, 1.2, '#c98440'); barril(71.2, 11.6, COR.verde);
    jangada(41.6, 56, .15, COR.coral); jangada(52.8, 56.2, -.2, COR.mar); saco(39, 51); cajueiro(41, 4); cajueiro(53, 4); movel(47, 3, 2.6, .5, .7, COR.madeira); boia(42, 2.4, 2.3, 0); boia(52, 2.4, 2.3, 0);

    // ---- vizinhança: casas nas células vazias, mar, barcos e farol ----
    const V = new Pecas(), cs = ['#fbe3b0', '#f9cdd6', '#c9ecdc', '#c6e2f5', '#f7c3a6', '#dccff2'], telhado = new T.ConeGeometry(Math.SQRT1_2, 1, 4); telhado.rotateY(PI / 4);
    const casa = (x, z, w, d, h, i) => {
      V.add(new T.BoxGeometry(w, h, d), cs[i % 6] + '/' + L.reboco, x, h / 2, z); V.add(new T.BoxGeometry(w + .3, .3, d + .3), COR.cal, x, h, z); V.add(telhado, i % 3 ? COR.telha : '#c9523a/' + L.tijolo, x, h + .15 + Math.min(w, d) * .2, z, 0, 0, 0, w + .7, Math.min(w, d) * .4, d + .7);
      if (h > 5.4) for (const s of [-.25, .25]) { V.add(new T.BoxGeometry(.8, 1, d + .1), '#3b4a6b/0', x + s * w, h - 1, z); V.add(new T.BoxGeometry(w + .1, 1, .8), '#3b4a6b/0', x, h - 1, z + s * d); }
    };
    const W = PORTO.W, H = PORTO.H, B = 4, cheio = new Set(), id = (x, y) => x + y * 100; for (const { r: [x, y, w, h] } of PORTO.salas) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) cheio.add(id(x + i, y + j));
    const vago = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= W + B || y + j >= H - 1 || cheio.has(id(x + i, y + j))) return false; return true; }; // a oeste e ao sul fica o mar
    let nc = 0; for (let y = -B; y < H - 1; y++) for (let x = 2; x < W + B; x++) {
      if (!vago(x, y, 1, 1)) continue; let w = 1, h = 1; while (w < 5 && vago(x, y, w + 1, h)) w++; while (h < 4 && vago(x, y, w, h + 1)) h++; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) cheio.add(id(x + i, y + j));
      casa((x + w / 2) * 2, (y + h / 2) * 2, w * 2 - .7, h * 2 - .7, (Math.min(w, h) < 2 ? 4.7 : 5.4) + nc * 7 % 5 * (y < 0 || x + w > W ? .6 : .3), nc); nc++;
    }
    for (const [x0, z0, x1, z1] of [[18, 34, 30, 44], [40, 16, 54, 22], [58, 26, 64, 36]]) V.add(telhado, COR.telha, (x0 + x1) / 2, 5.35, (z0 + z1) / 2, 0, 0, 0, x1 - x0 + .8, 1.8, z1 - z0 + .8);
    // farol, atrás da base de quem defende
    for (let i = 0; i < 5; i++) V.add(tubo(2.6 - i * .26, 3.2, 2.34 - i * .26, 20), i % 2 ? COR.coral : COR.cal, 47, 1.6 + i * 3.2, -5); V.add(tubo(2, .4, 2, 20), '#4c4a63', 47, 16.2, -5); V.add(tubo(1, 1.8, 1, 14), '#fff3b0', 47, 17.2, -5); V.add(new T.ConeGeometry(1.7, 1.6, 16), COR.coral, 47, 18.9, -5);
    // guindaste do cais: só enfeite, passa por cima de tudo
    for (const z of [8.6, 27.4]) { V.add(new T.BoxGeometry(.7, 11, .7), COR.sol, 3, 5.5, z); V.add(new T.BoxGeometry(.5, .5, 1), '#4c4a63', 3, .2, z); } V.add(new T.BoxGeometry(.8, .8, 19.6), COR.sol, 3, 10.8, 18); V.add(new T.BoxGeometry(18, .8, .9), COR.sol, 9, 11.6, 18); V.add(new T.BoxGeometry(1.8, 1.4, 1.6), COR.coral, 5, 10.6, 18); V.add(tubo(.05, 4), '#4c4a63', 14, 9.3, 18); V.add(new T.BoxGeometry(2.4, 1.2, 1.4), '#4a8fd0', 14, 6.8, 18);
    for (let i = 0; i < 9; i++) V.add(tubo(.32, 2.4), COR.madeira, 3.6, -1.1, 27 + i * 3.4);
    for (const [x, z] of [[-1.5, 5], [58, 60.5], [35, 60.4], [97, 26], [64, -4]]) { V.add(tubo(.2, 8, .3, 8), '#a86f45', x, 3.4, z); for (let i = 0; i < 9; i++) V.add(folhaPalma(3.2, .55, .85), i % 2 ? '#3f9f56/9' : '#63c264/9', x, 7.4, z, 0, i * .698, 0); } cena.add(V.blocos(24));
    const D = new Pecas(); D.add(new T.CircleGeometry(420, 48), '#3fb2d8/0', 47, -.9, 30, -PI / 2); D.add(new T.PlaneGeometry(150, 150), '#45bcdf/' + L.agua, 20, -.86, 60, -PI / 2); D.add(new T.BoxGeometry(110, 1.2, 82), '#e9cf98', 59, -.66, 17); D.add(new T.BoxGeometry(46, .5, 6), '#f4dca6', 47, -.5, 60); D.add(new T.CylinderGeometry(5, 6.5, 1, 20), '#f4dca6', -1.5, -.75, 5);
    for (let i = 0; i < 9; i++) { const a = -2.5 + i * .34, r = 130 + i * 31 % 40; D.add(new T.SphereGeometry(1, 20, 10), i % 2 ? '#6cc07a' : '#57ad78', 47 + Math.cos(a) * r, -6, 30 + Math.sin(a) * r, 0, -a, 0, 26, 18 + i * 7 % 14, 40); } cena.add(D.blocos(1e4, null, false));
    const S = new T.Vector3(-150, 210, -160); ceuG.add(ceu(1024, 512, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); [[0, '#3f93dc'], [.25, '#66b9ec'], [.42, '#a4e0f4'], [.5, '#e6f8f2'], [1, '#8fd6f2']].forEach(([a, b]) => g.addColorStop(a, b)); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 22; i++) { const x = i * 317 % w, y = h * (.22 + (i * 7 % 13) / 13 * .22), q = 40 + i * 23 % 80; for (const d of [-w, 0, w]) { c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(x + d, y, q, 2 + i % 4 * 1.4, 0, 0, 7); c.fill(); } }
    })); const h1 = halo('#fff6cf', 170); h1.position.copy(S); ceuG.add(h1); const astro = new T.Mesh(new T.SphereGeometry(17, 24, 16), new T.MeshBasicMaterial({ color: '#fffbe2' })); astro.position.copy(S); ceuG.add(astro);
    // o que se mexe: barcos no balanço da água e nuvens
    const barcos = [[-12, 20, .4, COR.coral], [-20, 44, 1.2, COR.sol], [28, 76, 2, COR.verde], [66, 80, -.5, COR.lilas]].map(([x, z, ry, c]) => { const m = new Pecas().add(bola(1), c, 0, 0, 0, 0, 0, 0, 4, 1.3, 1.5).add(caixa(4.4, .3, 2), COR.madeira, 0, .8, 0).add(caixa(1.8, 1.5, 1.4), COR.cal, -1, 1.6, 0).add(caixa(2.1, .2, 1.7), c, -1, 2.4, 0).add(tubo(.09, 4.4), COR.madeira, 1.2, 3, 0).add(caixa(.9, .6, .06, .02), COR.sol, 1.7, 4.8, 0).malha(); m.position.set(x, -.7, z); m.rotation.y = ry; cena.add(m); return m; });
    const gN = new Pecas(); for (const [x, y, r, c] of [[0, 0, 9, '#ffffff'], [10, -2, 7, '#f3fbff'], [-10, -2, 7, '#f3fbff'], [4, 4, 7, '#ffffff'], [0, -3.4, 8, '#cfe6f4'], [9, -4, 6, '#cfe6f4'], [-9, -4, 6, '#cfe6f4']]) gN.add(new T.SphereGeometry(r, 16, 10), c, x, y, y < -3 ? 1.5 : 0, 0, 0, 0, 1, .6, .6);
    const gn = gN.geo(), mN = new T.MeshBasicMaterial({ vertexColors: true }), nuvens = Array.from({ length: 9 }, (_, i) => { const m = new T.Mesh(gn, mN); m.scale.setScalar(.8 + i % 3 * .3); ceuG.add(m); return m; });
    animados.push(t => { tempo.value = t; barcos.forEach((b, i) => { b.position.y = -.7 + Math.sin(t * .9 + i * 1.7) * .16; b.rotation.z = Math.sin(t * .7 + i) * .05; }); nuvens.forEach((g, i) => { const a = i * .698 + t * .004; g.position.set(47 + Math.cos(a) * 220, 75 + i * 17 % 45, 30 + Math.sin(a) * 220); g.lookAt(47, g.position.y, 30); }); });
  }
};
