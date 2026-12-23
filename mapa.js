// A nave: salas, corredores, objetos, colisão e raios.
import * as T from './vendor/three.module.min.js';
import { DESERTO } from './deserto.js';
import { PORTO } from './porto.js';
import { Pecas, caixaLeve as caixa, bola, tubo, rosca, matBrilho, matPiso, preparaEstampas, tempo, toon } from './arte.js';
import { L, METROS, LARGO, alto, ceu, halo } from './pintura.js';

const B = 2; // célula nas medidas-base, em que os mapas são desenhados
export const C = B * LARGO; // célula no jogo, em metros
// x, y, largura, altura em células de 2 m
const SALAS_NAVE = [ // planta em anel: o Núcleo no meio e as salas em volta. "de" = canto onde os móveis foram desenhados
  { n: 'Cantina', r: [5, 11, 11, 8], de: [19, 2], cor: '#5fb8c9', chao: ['#e9e2d0', '#d6ccb6'], canto: 2 },
  { n: 'Paiol', r: [9, 2, 7, 6], de: [33, 3], cor: '#e0604f', chao: ['#8d7f9c', '#7f7190'], canto: 1 },
  { n: 'Estufa', r: [41, 3, 4, 4], de: [31, 11], cor: '#69c56b', chao: ['#bfe0b4', '#acd0a2'] },
  { n: 'Cabine', r: [20, 1, 6, 6], de: [40, 12], cor: '#4f7de0', chao: ['#7f8fc4', '#7282b6'], canto: 1 },
  { n: 'Cristal', r: [20, 23, 7, 6], de: [33, 21], cor: '#f0b63a', chao: ['#cfc3a0', '#bfb28e'], canto: 1 },
  { n: 'Rádio', r: [40, 22, 5, 4], de: [27, 26], cor: '#b77be0', chao: ['#c9b3dd', '#b9a2ce'] },
  { n: 'Porão', r: [32, 10, 6, 9], de: [20, 19], cor: '#e08a45', chao: ['#c7a98a', '#b8997a'] },
  { n: 'Sala de Rotas', r: [3, 22, 5, 4], de: [28, 16], cor: '#d8a24e', chao: ['#a9584e', '#9a4c43'] },
  { n: 'Fiação', r: [11, 22, 5, 5], de: [14, 17], cor: '#f2d23c', chao: ['#8f9a8a', '#818c7c'] },
  { n: 'Curativos', r: [41, 13, 5, 5], de: [13, 9], cor: '#6fd6cf', chao: ['#eef4f2', '#d8e6e3'] },
  { n: 'Vigia', r: [1, 5, 3, 4], de: [10, 15], cor: '#8a93a8', chao: ['#7c869c', '#6f798f'] },
  { n: 'Turbina Azul', r: [30, 1, 6, 6], de: [5, 3], cor: '#4fa3ef', chao: ['#a7a0b0', '#9891a2'], canto: 1 },
  { n: 'Turbina Vermelha', r: [31, 22, 6, 6], de: [5, 21], cor: '#ef7a5a', chao: ['#a7a0b0', '#9891a2'], canto: 1 },
  { n: 'Núcleo', r: [21, 11, 5, 8], de: [1, 11], cor: '#46c7e8', chao: ['#6f8fa8', '#62829b'], canto: 1 }
];
const CORREDORES = [
  [18, 8, 11, 2], [18, 20, 11, 2], [18, 8, 2, 14], [27, 8, 2, 14], [20, 14, 1, 2], [26, 14, 1, 2], [22, 10, 2, 1], [23, 19, 2, 1],
  [16, 14, 2, 2], [22, 7, 2, 1], [16, 4, 4, 2], [11, 8, 2, 3], [29, 8, 4, 2], [29, 13, 3, 2], [33, 7, 2, 3], [36, 4, 5, 2], [41, 7, 2, 6], [38, 15, 3, 2],
  [34, 19, 2, 3], [42, 18, 2, 4], [37, 23, 3, 2], [22, 22, 2, 1], [27, 25, 4, 2], [16, 24, 4, 2], [12, 19, 2, 3], [8, 23, 3, 2], [4, 6, 5, 2], [1, 9, 2, 15]
];
const PLACAS = [ // sala, x, z, eixo da porta ('x' = placa atravessa em x)
  [0, 32, 30, 'z'], [0, 24, 22, 'x'], [0, 26, 38, 'x'], [1, 24, 16, 'x'], [1, 32, 10, 'z'], [1, 18, 14, 'z'], [3, 46, 14, 'x'], [3, 40, 10, 'z'],
  [11, 72, 10, 'z'], [11, 68, 14, 'x'], [2, 82, 10, 'z'], [2, 84, 14, 'x'], [9, 84, 26, 'x'], [9, 82, 32, 'z'], [9, 86, 36, 'x'], [6, 64, 28, 'z'], [6, 68, 20, 'x'], [6, 76, 32, 'z'], [6, 70, 38, 'x'],
  [12, 70, 44, 'x'], [12, 74, 48, 'z'], [12, 62, 52, 'z'], [5, 80, 48, 'z'], [5, 86, 44, 'x'], [4, 46, 46, 'x'], [4, 54, 52, 'z'], [4, 40, 50, 'z'], [8, 26, 44, 'x'], [8, 32, 50, 'z'], [8, 22, 48, 'z'], [7, 16, 48, 'z'], [10, 4, 18, 'x'], [10, 8, 14, 'z'],
  [13, 42, 30, 'z'], [13, 52, 30, 'z'], [13, 46, 22, 'x'], [13, 48, 38, 'x']
];
const leva = (k, x, z) => { const { r, de } = SALAS_NAVE[k]; return { x: x + (r[0] - de[0]) * B, z: z + (r[1] - de[1]) * B }; };
const DUTOS_NAVE = [[9, 35, 19.2, 1], [0, 40.6, 17.5, 1], [3, 88.6, 33.4, 2], [12, 11.6, 51.5, 2], [4, 68, 51.5, 2], [1, 77.4, 15, 3], [7, 57.4, 38.7, 3], [13, 3.6, 24, 3], [10, 21, 32.5, 4], [11, 13.2, 7.2, 4], [8, 29.5, 35.5, 4]].map(([k, x, z, g]) => ({ ...leva(k, x, z), g }));
const KITS_NAVE = [[9, 30.6, 26.6], [2, 63.5, 28.4], [6, 45, 53], [3, 84.5, 30], [13, 10.5, 30], [1, 69, 8]].map(([k, x, z]) => leva(k, x, z));

// ---------- mapas: usa(k) troca tudo que o resto do jogo lê daqui ----------
export const MAPAS = [{ nome: 'Nave', W: 47, H: 30, parede: 3.4, ceu: '#241748', luz: '#fff1dc', forca: 2.35, nevoa: '#6a55b8', ambiente: ['#cfd0ff', '#7a5fc0', 1.8], salas: SALAS_NAVE, corredores: CORREDORES, corredor: 'Corredor', placas: PLACAS, dutos: DUTOS_NAVE, kits: KITS_NAVE, bases: [[5, 12, 4, 6], [32, 11, 4, 7]], sitios: [{ n: 'Cabine', no: 'na Cabine', x: 46, z: 8, r: 4.3 }, { n: 'Cristal', no: 'no Cristal', x: 47, z: 52, r: 4.6 }] }, DESERTO, PORTO].map(m => {
  const chao = new Int8Array(m.W * m.H).fill(-1), n = m.W * m.H * 4; // -1 parede, 0.. sala, 99 corredor
  for (const [x, y, w, h] of m.corredores) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) chao[j * m.W + i] = 99;
  m.salas.forEach((s, k) => {
    const [x, y, w, h] = s.r, c = s.canto || 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) < c) continue; chao[(y + j) * m.W + x + i] = k; }
  });
  return { luz: '#fff0d6', forca: 2.4, nevoa: m.ceu, ambiente: ['#d6d2ff', '#a884a8', 1.8], ...m, kits: m.kits.map(k => Array.isArray(k) ? { x: k[0], z: k[1] } : k), chao, solidos: [], animados: [], livre: new Uint8Array(n), veio: new Int32Array(n), fila: new Int32Array(n) };
});
export let atual, W, H, PAREDE, SALAS, DUTOS, KITS, solidos, animados; let chao, livre, veio, fila, NW, NH;
export function usa(k) { atual = MAPAS[k]; ({ W, H, parede: PAREDE, salas: SALAS, dutos: DUTOS, kits: KITS, solidos, animados, chao, livre, veio, fila } = atual); PAREDE = alto(PAREDE); NW = W * 2; NH = H * 2; }
usa(0);
const pos = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : chao[y * W + x];
export const salaEm = (x, z) => { const s = pos(Math.floor(x / C), Math.floor(z / C)); return s === 99 ? atual.corredor : s < 0 ? '' : SALAS[s].n; };

// sólidos: {x0,x1,z0,z1,y0,y1} ou {cx,cz,r,y0,y1}
const caixaS = (x, z, w, d, y1, y0 = 0) => solidos.push({ x0: ox + x - w / 2, x1: ox + x + w / 2, z0: oz + z - d / 2, z1: oz + z + d / 2, y0, y1 });
const cilS = (cx, cz, r, y1, y0 = 0) => solidos.push({ cx: cx + ox, cz: cz + oz, r, y0, y1 });
let ox = 0, oz = 0; // deslocamento dos móveis da sala que está sendo montada
const desloca = (x, z) => { ox = x; oz = z; };
class PecasEm extends Pecas { add(g, c, x = 0, y = 0, z = 0, ...r) { return super.add(g, c, x + ox, y, z + oz, ...r); } }

export function constroi(raiz) { // desenha nas medidas-base e depois aumenta tudo; 'cena' estica só na horizontal
  const cena = new T.Group(), ceuG = new T.Group(); cena.scale.set(LARGO, 1, LARGO); ceuG.scale.setScalar(LARGO); raiz.add(cena, ceuG); desenha(cena, ceuG);
  for (const s of solidos) { for (const k of ['x0', 'x1', 'z0', 'z1', 'cx', 'cz', 'r']) if (k in s) s[k] *= LARGO; s.y0 = alto(s.y0); s.y1 = alto(s.y1); }
  for (const l of [atual.kits, atual.dutos, atual.sitios]) for (const o of l) { o.x *= LARGO; o.z *= LARGO; if (o.r) o.r *= 1.12; }
  recorta(cena);
}
// O que se anda é resolvido pelos sólidos, que são simples e um pouco folgados. O tiro e a visão seguem o DESENHO:
// cada sólido guarda os triângulos desenhados dentro dele (s.tri), e onde não há triângulo o tiro passa pela fresta.
const FOLGA = .25, miolos = []; // o desenho pode sair um pouco do sólido
function recorta(cena) {
  cena.updateWorldMatrix(true, true); const l = solidos.map(() => []), dentro = solidos.map(s => s.r ? [s.cx - s.r, s.cx + s.r, s.cz - s.r, s.cz + s.r] : [s.x0, s.x1, s.z0, s.z1]), v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], n = new T.Vector3(), e = new T.Vector3(), [A, B, D] = v;
  const quais = Array.from({ length: W * H }, () => []), cel = (x, m) => Math.max(0, Math.min(m - 1, Math.floor(x / C)));
  dentro.forEach(([a, b, c, d], k) => { for (let j = cel(c - FOLGA, H); j <= cel(d + FOLGA, H); j++) for (let i = cel(a - FOLGA, W); i <= cel(b + FOLGA, W); i++) quais[j * W + i].push(k); });
  const visto = new Set(), marca = new Int32Array(solidos.length).fill(-1); let t = 0;
  const le = o => {
    if (!o.isMesh || o.geometry.userData.mexe || visto.has(o.geometry)) return; visto.add(o.geometry); // o contorno usa a mesma forma da peça
    const p = o.geometry.attributes.position, ix = o.geometry.index, total = ix ? ix.count : p.count;
    for (let i = 0; i < total; i += 3, t++) {
      for (let q = 0; q < 3; q++) v[q].fromBufferAttribute(p, ix ? ix.getX(i + q) : i + q).applyMatrix4(o.matrixWorld);
      const x0 = Math.min(A.x, B.x, D.x), x1 = Math.max(A.x, B.x, D.x), y0 = Math.min(A.y, B.y, D.y), y1 = Math.max(A.y, B.y, D.y), z0 = Math.min(A.z, B.z, D.z), z1 = Math.max(A.z, B.z, D.z);
      if (y1 < .02 || x1 < 0 || z1 < 0 || x0 > W * C || z0 > H * C) continue;
      n.subVectors(B, A).cross(e.subVectors(D, A)); if (n.lengthSq() < 1e-14) continue; const d = n.dot(A);
      for (let j = cel(z0, H); j <= cel(z1, H); j++) for (let i2 = cel(x0, W); i2 <= cel(x1, W); i2++) for (const k of quais[j * W + i2]) {
        if (marca[k] === t) continue; marca[k] = t; const s = solidos[k], [a, b, c, f] = dentro[k], F = FOLGA;
        if (x1 < a - F || x0 > b + F || z1 < c - F || z0 > f + F || y1 < s.y0 - F || y0 > s.y1 + F) continue;
        const h = (b - a) / 2 + F, g = (s.y1 - s.y0) / 2 + F, w = (f - c) / 2 + F; // o plano do triângulo passa pela caixa?
        if (Math.abs(n.x * (a + b) / 2 + n.y * (s.y0 + s.y1) / 2 + n.z * (c + f) / 2 - d) > Math.abs(n.x) * h + Math.abs(n.y) * g + Math.abs(n.z) * w) continue;
        l[k].push(A.x, A.y, A.z, B.x - A.x, B.y - A.y, B.z - A.z, D.x - A.x, D.y - A.y, D.z - A.z);
      }
    }
  };
  cena.traverse(le); for (const o of miolos.splice(0)) { o.updateMatrixWorld(); le(o); }
  solidos.forEach((s, k) => { s.tri = new Float32Array(l[k]); });
}
function desenha(cena, ceuG) { // ceuG: astros, nuvens e céu, que crescem por igual
  preparaEstampas(); const luzes = [], murais = [], ocupado = []; // luzes no chão: [x, z, raio, cor, força]; murais: trechos de parede livres; ocupado: onde já há tela
  const P = new PecasEm(), G = new PecasEm(), PI = Math.PI; desloca(0, 0);
  const PAREDE = atual.parede;
  // ---- piso ----
  const pv = [], pc = [], pe = [], cor = new T.Color();
  const quad = (x0, z0, x1, z1, y, c, kp) => { cor.set(c); for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) { pv.push(x, y, z); pc.push(cor.r, cor.g, cor.b); pe.push(x * LARGO / METROS[kp], z * LARGO / METROS[kp], kp); } };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = pos(x, y); if (s < 0) continue;
    const cs = s === 99 ? ['#9aa3b8', '#8f98ae'] : SALAS[s].chao;
    quad(x * B, y * B, x * B + B, y * B + B, 0, atual.monta ? cs[0] : cs[(x + y) & 1], SALAS[s]?.piso || (atual.monta ? L.pisoPedra : L.pisoNave));
  }
  // casco embaixo da nave
  const casco = new Pecas();
  const poePiso = () => { // sombras de contato e luzes coloridas, pintadas uma vez numa imagem vista de cima
    const e = 8, w = W * B * e, h = H * B * e, novo = (a, b) => { const v = document.createElement('canvas'); v.width = a; v.height = b; return v.getContext('2d'); }, a = novo(w, h), b = novo(w >> 2, h >> 2), f = novo(w, h);
    a.fillStyle = '#fff'; a.fillRect(0, 0, w, h); a.fillStyle = '#4a3a6e'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pos(x, y) < 0) a.fillRect(x * B * e, y * B * e, B * e, B * e);
    a.fillStyle = '#54437a'; for (const s of solidos) { if (s.y0 > .3 || s.y1 < .1) continue; if (s.r) { a.beginPath(); a.arc(s.cx * e, s.cz * e, s.r * e, 0, 7); a.fill(); } else a.fillRect(s.x0 * e, s.z0 * e, (s.x1 - s.x0) * e, (s.z1 - s.z0) * e); }
    b.imageSmoothingQuality = f.imageSmoothingQuality = 'high'; b.drawImage(a.canvas, 0, 0, w >> 2, h >> 2); f.drawImage(b.canvas, 0, 0, w, h); f.globalAlpha = .5; for (const [i, j] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) f.drawImage(b.canvas, i, j, w, h); f.globalAlpha = 1;
    f.globalCompositeOperation = 'multiply'; f.fillStyle = 'rgb(192,190,196)'; f.fillRect(0, 0, w, h); f.globalCompositeOperation = 'lighter';
    for (const [x, z, r, c, k = .3] of luzes) { const g = f.createRadialGradient(x * e, z * e, 0, x * e, z * e, r * e); g.addColorStop(0, c); g.addColorStop(1, '#000'); f.globalAlpha = k; f.fillStyle = g; f.fillRect((x - r) * e, (z - r) * e, r * 2 * e, r * 2 * e); }
    const t = new T.CanvasTexture(f.canvas); t.colorSpace = T.SRGBColorSpace; t.flipY = false;
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pv, 3)); pg.setAttribute('color', new T.Float32BufferAttribute(pc, 3)); pg.setAttribute('estampa', new T.Float32BufferAttribute(pe, 3)); pg.computeVertexNormals();
    const piso = new T.Mesh(pg, matPiso(t, W * B, H * B)); piso.receiveShadow = true; cena.add(piso);
  };
  // ---- paredes: um trecho por sequência de bordas da mesma sala ----
  const trecho = (x0, z0, x1, z1, nx, nz, s) => { // n aponta para dentro da sala
    const comp = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, e = .3, c = s === 99 ? '#7d88a8' : SALAS[s].cor;
    const bl = (y0, y1, esp, cc) => { const o = -esp / 2 + (esp - e) ; const px = mx + nx * o, pz = mz + nz * o; (cc[0] === '*' ? G : P).add(new T.BoxGeometry(nx ? esp : comp, y1 - y0, nx ? comp : esp), cc[0] === '*' ? cc.slice(1) : cc, px, (y0 + y1) / 2, pz); };
    if (atual.parte) return atual.parte({ bl, L: comp, s: SALAS[s], nx, nz, mx, mz, P, luzes });
    const base = '#' + new T.Color(c).lerp(new T.Color('#ffffff'), .18).getHexString();
    const neon = '#' + new T.Color(s === 99 ? '#6fd8ff' : c).lerp(new T.Color('#ffffff'), .35).getHexString();
    bl(0, .35, .38, '#4a4468'); bl(.35, 1.5, e, base + '/' + L.rodape); bl(1.5, 1.68, .36, '#fff3dc'); bl(1.56, 1.62, .375, '*' + neon); bl(1.68, PAREDE - .42, e, '#' + new T.Color('#e6e6f4').lerp(new T.Color(c), .2).getHexString() + '/' + L.painel); bl(PAREDE - .42, PAREDE, .42, '#4a4468'); bl(PAREDE - .5, PAREDE - .42, .37, '*' + neon);
    murais.push({ L: comp, nx, nz, mx, mz, s, c }); for (let i = 0, n = Math.max(1, Math.round(comp / 4)); i < n; i++) { const o = (i + .5) * comp / n - comp / 2; luzes.push([mx + nx * .5 + (nz ? o : 0), mz + nz * .5 + (nx ? o : 0), 3, neon, .16]); }
    casco.add(new T.BoxGeometry(nx ? .5 : comp, 1.6, nx ? comp : .5), '#6d6790', mx - nx * .25, -.85, mz - nz * .25);
  };
  const varre = (horiz, lado) => {
    const A = horiz ? H : W, fim = horiz ? W : H;
    for (let a = 0; a < A; a++) {
      let ini = -1, sa = -1;
      const cel = (b, d = 0) => horiz ? pos(b, a + d) : pos(a + d, b);
      for (let b = 0; b <= fim; b++) {
        const s = b < fim ? cel(b) : -1, tem = s >= 0 && cel(b, lado) < 0;
        if (ini >= 0 && (!tem || s !== sa)) {
          const e0 = cel(ini - 1) < 0 ? .3 : 0, e1 = cel(b) < 0 ? .3 : 0, l = (a + (lado > 0 ? 1 : 0)) * B;
          if (horiz) trecho(ini * B - e0, l, b * B + e1, l, 0, -lado, sa); else trecho(l, ini * B - e0, l, b * B + e1, -lado, 0, sa);
          ini = -1;
        }
        if (tem && ini < 0) { ini = b; sa = s; }
      }
    }
  };
  varre(true, -1); varre(true, 1); varre(false, -1); varre(false, 1);

  // ---- ajudantes de objetos ----
  const bx = (x, y, z, w, h, d, c, ry = 0, r) => P.add(caixa(w, h, d, r), c, x, y + h / 2, z, 0, ry);
  const cl = (x, y, z, r, h, c, r2, s) => P.add(tubo(r, h, r2, s), c, x, y + h / 2, z);
  const cxS = (x, z, w, h, d, c) => { bx(x, 0, z, w, h, d, c); caixaS(x, z, w, d, h); };
  const caixote = (x, z, s, c = '#d99a4e', y = 0) => {
    bx(x, y, z, s, s, s, c); for (const k of [-1, 1]) { bx(x, y + s / 2 + k * s * .4 - .06, z, s + .06, .12, s + .06, '#8a5a34'); }
    caixaS(x, z, s, s, y + s, y);
  };
  const barril = (x, z, c) => { cl(x, 0, z, .42, 1.15, c, .42, 18); for (const y of [.25, .85]) P.add(rosca(.43, .05), '#4a4468', x, y, z, PI / 2); cilS(x, z, .42, 1.15); };
  const cadeira = (x, z, ry, c) => { cl(x, 0, z, .28, .08, '#4a4468'); cl(x, .05, z, .06, .4, '#4a4468'); bx(x, .42, z, .6, .14, .6, c, ry); P.add(caixa(.6, .75, .14), c, x + Math.sin(ry) * .28, .85, z + Math.cos(ry) * .28, 0, ry); cilS(x, z, .34, .56); };
  const mesa = (x, z, r, c) => { cl(x, 0, z, .5, .1, '#4a4468'); cl(x, 0, z, .18, .8, '#6d6790'); cl(x, .78, z, r, .14, c, r, 28); cilS(x, z, r, .92); };
  const tela = (x, y, z, w, h, ry, c) => { ocupado.push([x + ox, z + oz]); luzes.push([x + ox + Math.sin(ry) * 1.1, z + oz + Math.cos(ry) * 1.1, 2.2, c, .4]); P.add(caixa(w + .16, h + .16, .14, .05), '#3b3560', x, y, z, 0, ry); const o = .085; G.add(new T.BoxGeometry(w, h, .02), c, x + Math.sin(ry) * o, y, z + Math.cos(ry) * o, 0, ry); for (let i = 0; i < 3; i++) G.add(new T.BoxGeometry(w * (.75 - i * .2), .04, .02), '#eafcff', x + Math.sin(ry) * (o + .01), y + h * .25 - i * h * .24, z + Math.cos(ry) * (o + .01), 0, ry); };

  if (atual.monta) { atual.monta({ luzes, ceuG, cena, P, bx, cl, cxS, caixaS, cilS, caixote, barril, animados, desloca }); desloca(0, 0); placas(cena, P); poePiso(); cena.add(P.blocos()); return; }
  const sala = k => { const o = leva(k, 0, 0); desloca(o.x, o.z); };
  sala(0); // móveis (coordenadas de quando foi desenhada)
  mesa(49, 12, 1.7, '#58c4d6'); cl(49, .9, 12, .42, .14, '#fff3dc', .5); cl(49, 1.02, 12, .27, .16, '#ff3b3b'); 
  for (const [x, z] of [[43, 8.4], [55, 8.4], [43, 15.6], [55, 15.6]]) {
    mesa(x, z, 1.15, '#58c4d6');
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .78, X = x + Math.cos(a) * 1.75, Z = z + Math.sin(a) * 1.75; cl(X, 0, Z, .3, .5, '#ff8c5a', .36); cilS(X, Z, .34, .5); }
    cl(x + .35, .92, z - .2, .14, .2, '#fff', .16); P.add(bola(.2), '#ffcf5a', x - .35, .98, z + .2, 0, 0, 0, 1, .4, 1); P.add(bola(.13), '#ff6b4a', x - .35, 1.06, z + .2);
  }
  cxS(46.4, 4.7, 6, 1.1, 1, '#e8e4f0'); bx(46.4, 1.1, 4.7, 6.2, .12, 1.2, '#ff8c5a'); for (let i = 0; i < 5; i++) { cl(44.2 + i * 1.1, 1.22, 4.7, .16, .3 + (i % 2) * .15, ['#ffd23f', '#ff5c8a', '#7be33c', '#3fa9ff', '#ff8c5a'][i], .12); }
  sala(1); // móveis (coordenadas de quando foi desenhada)
  cl(73, 0, 11, 1.1, .5, '#4a4468', 1); P.add(caixa(1.3, 1.1, 1.6), '#e0604f', 73, 1.1, 11); for (const s of [-1, 1]) { P.add(tubo(.2, 2.6), '#cfd4e6', 73 + s * .42, 1.35, 9.2, PI / 2); P.add(rosca(.24, .08), '#ffd23f', 73 + s * .42, 1.35, 7.9); } cilS(73, 11, 1.1, 1.6); caixaS(73, 9.2, 1.2, 2.6, 1.6);
  caixote(78.6, 8, 1.2, '#d0574a'); caixote(78.6, 9.5, 1.2, '#d0574a'); caixote(78.6, 8.7, 1, '#e8b04a', 1.2); tela(73, 2, 6.4, 3, 1.1, 0, '#ff6b5c');
  for (let i = 0; i < 4; i++) { cl(68.4 + i * .55, 0, 15.5, .2, .8, '#ffd23f', .2); P.add(bola(.2), '#ff7a3c', 68.4 + i * .55, .8, 15.5); } caixaS(69.2, 15.5, 2.1, .5, .95);
  sala(2); // móveis (coordenadas de quando foi desenhada)
  for (const [x, z] of [[63.2, 23.3], [66, 23.2], [68.8, 23.3]]) { cxS(x, z, 1.5, .6, 1.2, '#fff3dc'); P.add(bola(.55), '#5fc95f', x, 1, z); P.add(bola(.38), '#7be37b', x + .35, 1.25, z + .2); P.add(bola(.33), '#4caf50', x - .35, 1.2, z - .1); P.add(bola(.1), '#ff7ac8', x + .2, 1.55, z + .3); }
  for (const x of [66.2, 67.6]) { cl(x, 0, 28.9, .5, 1.6, '#dff2ff', .5, 18); P.add(bola(.5), '#dff2ff', x, 1.6, 28.9); P.add(rosca(.51, .06), '#3fa9ff', x, .9, 28.9, PI / 2); cilS(x, 28.9, .5, 2); }
  sala(3); // móveis (coordenadas de quando foi desenhada)
  for (let i = -1; i <= 1; i++) { const z = 30 + i * 2.4, x = 90.6 - Math.abs(i) * .5; bx(x, 0, z, 1.1, 1, 2.2, '#5a6bb8', -i * .25); tela(x + .1, 1.55, z, 1.9, .9, -PI / 2 - i * .25, i ? '#3fa9ff' : '#46e0b0'); caixaS(x, z, 1.4, 2.4, 2); }
  cadeira(87.6, 28.4, -PI / 2, '#ff8c5a'); cadeira(87.6, 31.6, -PI / 2, '#ff8c5a'); cxS(83.5, 25.3, 2.4, 1, 1, '#8794d6'); cxS(83.5, 34.7, 2.4, 1, 1, '#8794d6');
  sala(4); // móveis (coordenadas de quando foi desenhada)
  cl(73, 0, 48, 1.2, .5, '#4a4468', 1.05, 6); cl(73, .5, 48, .8, .3, '#f0b63a', .7, 6); cilS(73, 48, 1.15, 2.4);
  for (let i = 0; i < 6; i++) { const a = i * PI / 3; G.add(tubo(.5, .04, .5, 6), i % 3 ? '#ffe9a0' : '#ff8a70', 73 + Math.cos(a) * 3.2, .02, 48 + Math.sin(a) * 3.2); } caixote(78.4, 50.6, 1.1, '#c9b06a'); caixote(69, 44, 1.1, '#c9b06a');
  sala(5); // móveis (coordenadas de quando foi desenhada)
  cxS(59, 58.9, 5, 1, 1.2, '#9a6cc4'); for (let i = 0; i < 3; i++) tela(57.4 + i * 1.6, 1.6, 59.2, 1.2, .8, PI, ['#ff7ac8', '#ffd23f', '#46e0b0'][i]); caixaS(59, 59.2, 5, .4, 2);
  cl(62.7, 0, 54, .5, .9, '#4a4468', .3); P.add(new T.SphereGeometry(.9, 18, 8, 0, PI * 2, 0, PI / 2.6), '#fff3dc', 62.5, 2.1, 54, 2.5, 0, .5); cl(62.7, .8, 54, .08, .8, '#4a4468'); cilS(62.7, 54, .55, 2); cadeira(58, 57, 0, '#b77be0');
  sala(6); // móveis (coordenadas de quando foi desenhada)
  caixote(42, 41, 1.5); caixote(43.7, 41.2, 1.3, '#c98440'); caixote(42.4, 41, 1.1, '#e3ab62', 1.5); caixote(49.8, 43.5, 1.5, '#c98440'); caixote(46, 47, 1.6); caixote(47.7, 47.3, 1.1, '#e3ab62'); caixote(49.6, 54, 1.4);
  barril(41.2, 54.6, '#ff5c4d'); barril(42.3, 54.4, '#3fa9ff'); barril(41.7, 53.4, '#ffd23f'); barril(51, 45.4, '#7be33c');
  sala(7); // móveis (coordenadas de quando foi desenhada)
  bx(61, 0, 36, 3.4, .9, 1.9, '#7a4a3a'); bx(61, .9, 36, 3.6, .12, 2.1, '#d8a24e'); caixaS(61, 36, 3.6, 2.1, 1.02); cxS(64.9, 33.4, 1.4, 1.3, 1, '#c78f45'); tela(61, 2, 32.35, 3, 1, 0, '#3fe0ff');
  sala(8); // móveis (coordenadas de quando foi desenhada)
  for (const [x, z] of [[31.5, 37], [34.6, 37], [31.5, 40.6]]) { cxS(x, z, 1.8, 2.3, 1, '#6d7a6a'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { P.add(caixa(.1, .1, .06), '#3b3650', x - .6 + i * .4, 1.95, z + s * .5); P.add(tubo(.035, .8), ['#ff4d4d', '#ffd23f', '#3fa9ff', '#ff7ac8'][i], x - .6 + i * .4, 1.5, z + s * .52, 0, 0, (i % 2 ? .2 : -.2)); P.add(caixa(.1, .1, .06), '#3b3650', x - .6 + i * .4, 1.05, z + s * .5); } }
  sala(9); // móveis (coordenadas de quando foi desenhada)
  for (const [x, z] of [[27.3, 20.4], [27.3, 27.2]]) { bx(x, 0, z, 2, .5, 1.1, '#b9cfd6'); bx(x, .5, z, 2, .2, 1.05, '#fff'); bx(x - .65, .68, z, .5, .16, .8, '#ffd9e4'); bx(x + .4, .69, z, 1.1, .08, 1.12, '#6fd6cf'); caixaS(x, z, 2, 1.1, .72); }
  cl(33.5, 0, 25.8, 1, .16, '#6d6790', .95, 24); G.add(rosca(.8, .06, 28), '#4dffb8', 33.5, .19, 25.8, PI / 2); cilS(33.5, 25.8, 1, .16); bx(35.3, 0, 22.3, .9, 1.1, 1.8, '#dfeef0'); caixaS(35.3, 22.3, .9, 1.8, 1.1);
  sala(10); // móveis (coordenadas de quando foi desenhada)
  cxS(23, 31, 3.6, .9, 1, '#5d667c'); for (let i = -1; i <= 1; i++) tela(23 + i * 1.2, 1.7, 30.6, 1, .75, 0, i ? '#46e0b0' : '#ffb03a'); caixaS(23, 30.7, 3.6, .5, 2.1); cadeira(23, 32.5, 0, '#ff5c4d');
  // Motores (10..22, 6..18 e 42..54)
  for (const [k, z0, cor] of [[11, 12, '#4fa3ef'], [12, 48, '#ef7a5a']]) {
    sala(k);
    P.add(tubo(1.25, 4, 1.25, 22), '#8a86a6', 15, 1.35, z0, 0, 0, PI / 2); P.add(tubo(1.6, .7, 1.6, 22), cor, 13.4, 1.35, z0, 0, 0, PI / 2); P.add(tubo(1.6, .7, 1.6, 22), cor, 16.6, 1.35, z0, 0, 0, PI / 2);
    G.add(tubo(1.29, .28, 1.29, 22), '#6df0ff', 15, 1.35, z0, 0, 0, PI / 2); G.add(tubo(1, .1, 1, 22), '#ffb84a', 12.95, 1.35, z0, 0, 0, PI / 2); for (let i = 0; i < 8; i++) P.add(caixa(.05, .82, .2, .02), '#6d6790', 12.88, 1.35 + Math.cos(i * PI / 4) * .52, z0 + Math.sin(i * PI / 4) * .52 / LARGO, i * PI / 4, .5); P.add(bola(.24, 14), '#fff3dc', 12.88, 1.35, z0, 0, 0, 0, .6, 1, 1); for (const x of [13.4, 16.6]) for (let i = 0; i < 10; i++) P.add(bola(.07, 6), '#4a4468', x, 1.35 + Math.cos(i * .628) * 1.61, z0 + Math.sin(i * .628) * 1.61 / LARGO); bx(15, 0, z0, 3.6, .5, 2.4, '#4a4468'); caixaS(15, z0, 4.3, 2.6, 2.9);
    barril(20.6, z0 - 3.6, '#ffd23f');
  }
  sala(13); // móveis (coordenadas de quando foi desenhada)
  cl(6.4, 0, 30, 1.7, .4, '#4a4468', 1.6, 24); cl(6.4, 3, 30, 1.5, .3, '#4a4468', 1.6, 24); cilS(6.4, 30, 1.55, 3.4); cl(6.4, .4, 30, 1.2, .3, '#8a86a6', 1.1, 24);
  for (const z of [26, 34]) { cxS(3, z, 1, 1.1, 2, '#5b7f9c'); tela(3, 1.55, z, 1.5, .8, PI / 2, '#46c7e8'); }
  desloca(0, 0); // tubos nos corredores longos
  for (const [x, z] of [[2.5, 22], [2.5, 40], [57.5, 20.5], [36.5, 38]]) { P.add(tubo(.13, 3.4), '#ef9a5a', x, 1.7, z); P.add(tubo(.1, 3.4), '#7fd0e0', x, 1.7, z + .4); P.add(rosca(.14, .05), '#4a4468', x, 1, z, PI / 2); }
  // Dutos
  for (const d of DUTOS) { bx(d.x, 0, d.z, 1.3, .08, 1.1, '#3f4a5e', 0, .03); for (let i = -2; i <= 2; i++) bx(d.x, .08, d.z + i * .18, 1.05, .05, .08, '#8fa0b8', 0, .02); }

  // Enfeites rasos nas paredes livres: não ocupam espaço nem mudam a colisão
  for (const { L: comp, nx, nz, mx, mz, s, c } of murais) {
    const n = Math.floor(comp / 3), ry = Math.atan2(nx, nz);
    for (let i = 0; i < n; i++) {
      const o = (i + .5) * comp / n - comp / 2, x = mx + (nz ? o : 0) + nx * .02, z = mz + (nx ? o : 0) + nz * .02; if (ocupado.some(([a, b]) => Math.hypot(a - x, b - z) < 1.9)) continue;
      const k = Math.floor(Math.abs(Math.sin(x * 12.7 + z * 31.1)) * 997) % 7, em = (g, q, a, y, d = 0, rz = 0, onde = P, rx = 0) => onde.add(g, q, x + nx * d + (nz ? a * nz : 0), y, z + nz * d + (nx ? -a * nx : 0), rx, ry, rz);
      if (k === 0) { em(tubo(.52, .05, .52, 24), '#1d1640', 0, 2.3, .03, 0, G, PI / 2); em(rosca(.54, .09, 24), '#6d6790', 0, 2.3, .05); for (let q = 0; q < 8; q++) em(bola(.035, 6), '#cfd4e6', Math.cos(q * .785) * .54 / LARGO, 2.3 + Math.sin(q * .785) * .54, .13); for (const [a, b, t] of [[-.2, .15, .03], [.1, .28, .02], [.25, -.05, .025], [-.05, -.2, .02], [-.3, -.12, .018]]) em(bola(t, 6), '#fff6dc', a, 2.3 + b, .07, 0, G); em(tubo(.15, .02, .15, 16), c, .12, 2.2, .06, 0, G, PI / 2); em(caixa(.34, .035, .02), '#ffe9b0', .12, 2.2, .075, .4, G); }
      else if (k === 1) { em(caixa(.95, 1.2, .05), '#3b3560/0', 0, 2.3, .02); em(caixa(.83, 1.08, .06), c, 0, 2.3, .025); em(tubo(.26, .04, .26, 20), '#fff3dc', 0, 2.42, .05, 0, P, PI / 2); em(tubo(.17, .06, .17, 20), ['#ff5c8a', '#ffd23f', '#3fa9ff'][i % 3], 0, 2.42, .05, 0, P, PI / 2); em(caixa(.68, .07, .05), '#ffd23f', 0, 2.42, .06, .45); for (const [y, w] of [[2.03, .6], [1.91, .42]]) em(caixa(w, .06, .05), '#fff3dc', 0, y, .05); }
      else if (k === 2) { em(caixa(1.3, .62, .08), '#6d6790', 0, 2.42, .03); for (let q = 0; q < 5; q++) em(caixa(1.12, .05, .07), '#2f2a4c/0', 0, 2.22 + q * .1, .07); }
      else if (k === 3) { for (const [y, q, t] of [[2.62, '#ef9a5a', .09], [2.38, '#7fd0e0', .06], [2.22, '#ffd23f', .045]]) { P.add(tubo(t, comp / n * .98, t, 10), q, x + nx * .1, y, z + nz * .1, nx ? PI / 2 : 0, 0, nz ? PI / 2 : 0); for (const a of [-.9, .9]) P.add(tubo(t + .035, .12, t + .035, 10), '#4a4468', x + nx * .1 + (nz ? a : 0), y, z + nz * .1 + (nx ? a : 0), nx ? PI / 2 : 0, 0, nz ? PI / 2 : 0); } }
      else if (k === 4) { em(caixa(.9, .8, .12), '#5d667c', 0, 2.25, .04); em(caixa(.6, .26, .04), '#1d3b4a', 0, 2.43, .1, 0, G); for (let q = 0; q < 5; q++) em(caixa(.06, .06 + (q * 7 % 4) * .035, .03), '#6dffc8', -.2 + q * .1, 2.38 + (q * 7 % 4) * .017, .115, 0, G); for (let q = 0; q < 4; q++) em(bola(.045, 8), ['#ff5c5c', '#ffd23f', '#5dff9b', '#6fd8ff'][q], -.27 + q * .18, 2.06, .1, 0, G); em(tubo(.03, .5, .03, 8), '#ff7a5a', .3, 1.66, .06); }
      else if (k === 5) { em(caixa(.42, .7, .06), '#fff3dc', 0, 2.12, .02); em(tubo(.12, .42, .12, 14), '#ff4d4d', 0, 2.06, .12); em(bola(.12, 12), '#ff4d4d', 0, 2.27, .12); em(caixa(.1, .1, .1), '#2f2a4c/0', 0, 2.4, .12); em(caixa(.2, .04, .05), '#2f2a4c/0', .06, 2.44, .13, .25); em(caixa(.242, .12, .02), '#fff3dc', 0, 2.05, .235); }
      else { em(caixa(1.1, .06, .16), '#8a5a34', 0, 2.05, .07); em(tubo(.12, .2, .15, 12), '#ff8c5a', -.28, 2.18, .09); for (let q = 0; q < 6; q++) em(bola(.1, 8), q % 2 ? '#5fc95f' : '#7be37b', -.28 + Math.cos(q) * .11, 2.36 + Math.sin(q * 2) * .06, .1); em(caixa(.08, .3, .13), '#3fa9ff', .12, 2.23, .08); em(caixa(.07, .26, .13), '#ffd23f', .21, 2.21, .08); em(caixa(.08, .32, .13), '#ff5c8a', .31, 2.23, .08, -.14); }
    }
  }
  { const p = leva(13, 6.4, 30); luzes.push([p.x, p.z, 5, '#46e0ff', .55]); for (const [k, z, q] of [[11, 12, '#4fc3ff'], [12, 48, '#ff9a6a']]) { const m = leva(k, 15, z); luzes.push([m.x, m.z, 5, q, .5]); } const y = leva(4, 73, 48); luzes.push([y.x, y.z, 4.5, '#ffc94a', .5]); const h = leva(7, 61, 36); luzes.push([h.x, h.z, 3.4, '#6fe9ff', .45]); }
  // módulos e torres acima das paredes, nos vãos e em volta: dão tamanho à nave e somem na névoa
  const Q = new Pecas(), torre = (x, z, w, d, h, c, k) => {
    Q.add(new T.BoxGeometry(w, h, d), '#6a64a0/' + L.metal, x, h / 2, z).add(new T.BoxGeometry(w * 1.08, .3, d * 1.08), '#4a4468', x, h * .62, z).add(new T.BoxGeometry(w * 1.08, .35, d * 1.08), '#4a4468', x, h, z).add(new T.BoxGeometry(w * .62, h * .16, d * .62), '#8a86b8/' + L.metal, x, h * 1.08, z);
    for (let y = 3.3; y < h - .5; y += .62) for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { if ((i + 2 + Math.round(y * 3) + k) % 3 === 0) continue; const q = (i + 1 + k + Math.round(y * 5)) % 4 ? '#ffd98a' : c; G.add(new T.BoxGeometry(w * .16, .2, .06), q, x + i * w * .27 - ox, y, z + s * d / 2 - oz); G.add(new T.BoxGeometry(.06, .2, d * .16), q, x + s * w / 2 - ox, y, z + i * d * .27 - oz); }
    if (k % 2) { Q.add(tubo(.07, h * .5, .03, 6), '#8a86a6', x, h * 1.36, z); G.add(bola(.16, 8), '#ff5c6c', x, h * 1.62, z); } else Q.add(new T.SphereGeometry(w * .28, 14, 8, 0, PI * 2, 0, PI / 2), c, x, h * 1.15, z);
  };
  desloca(0, 0); { let k = 0; const cs = ['#6fd8ff', '#ff9a6a', '#c79bff', '#7dffc8'], cabe = (x, y, w, h) => { for (let j = -0; j < h; j++) for (let i = 0; i < w; i++) if (pos(x + i, y + j) >= 0) return false; return true; };
    for (let y = 0; y < H - 2; y += 3) for (let x = 0; x < W - 2; x += 3) if (cabe(x, y, 3, 3)) { torre((x + 1.5) * B, (y + 1.5) * B, 3.6 + k % 3 * .5, 3.8 + k % 2 * .6, 4.6 + k * 7 % 5 * .7, cs[k % 4], k); k++; }
    for (let i = 0; i < 20; i++) { const a = i * .314 + .1, r = 74 + i * 29 % 60; torre(47 + Math.cos(a) * r, 30 + Math.sin(a) * r * .85, 9 + i % 4 * 3, 9 + i % 3 * 3, 8 + i * 13 % 11, cs[i % 4], i); } }
  placas(cena, P); poePiso(); cena.add(P.blocos()); cena.add(Q.blocos(30, null));
  cena.add(casco.blocos(60, null)); cena.add(new T.Mesh(G.geo(undefined, true), matBrilho));

  // ---- peças que se mexem ----
  const nuc = new T.Mesh(tubo(.85, 2.6, .85, 20), new T.MeshBasicMaterial({ color: '#7df4ff' })); const nu = leva(13, 6.4, 30), ho = leva(7, 61, 36), cr = leva(4, 73, 48); nuc.position.set(nu.x, 1.85, nu.z); cena.add(nuc);
  const an = [0, 1, 2].map(i => { const p = new Pecas().add(rosca(1.15, .1, 28), '#ffd23f').malha(); p.rotation.x = PI / 2; p.position.set(nu.x, 1 + i * .7, nu.z); p.geometry.userData.mexe = true; cena.add(p); return p; });
  const holo = new T.Mesh(new T.IcosahedronGeometry(.55, 0), new T.MeshBasicMaterial({ color: '#6fe9ff', wireframe: true })); holo.position.set(ho.x * LARGO, 1.85, ho.z * LARGO); cena.parent.add(holo);
  const esc = new Pecas().add(new T.OctahedronGeometry(.6), '#ffd23f').malha(); esc.position.set(cr.x * LARGO, 1.7, cr.z * LARGO); cena.parent.add(esc); const miolo = new T.Mesh(new T.SphereGeometry(.48, 10, 8)); miolo.position.set(cr.x * LARGO, 1.75, cr.z * LARGO); miolos.push(miolo); // o cristal gira: para o tiro vale um miolo parado, igual para todos
  animados.push(t => { tempo.value = t; an.forEach((a, i) => { a.position.y = 1.7 + Math.sin(t * 1.6 + i * 2.1) * .75; a.scale.setScalar(1 + Math.sin(t * 3 + i) * .05); }); nuc.material.color.setHSL(.51, 1, .68 + Math.sin(t * 5) * .08); holo.rotation.y = t; holo.rotation.x = t * .6; esc.rotation.y = t * 1.4; esc.position.y = 1.75 + Math.sin(t * 2) * .15; });

  // ---- espaço ----
  ceuG.add(ceu(2048, 1024, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); [[0, '#120a30'], [.35, '#24145a'], [.55, '#43237e'], [.75, '#2a1660'], [1, '#120a30']].forEach(([a, b]) => g.addColorStop(a, b)); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'lighter';
    const bolha = (x, y, r, cor, a) => { for (const d of [-w, 0, w]) { c.save(); c.translate(x + d, y); c.scale(1.7, 1); const q = c.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, cor); q.addColorStop(1, '#000'); c.globalAlpha = a; c.fillStyle = q; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); } };
    for (let i = 0; i < 90; i++) { const x = i * 211 % w, y = h * .36 + Math.sin(x / w * PI * 2) * h * .11 + Math.sin(i * 5.3) * 80; bolha(x, y, 60 + i * 37 % 110, ['#4a2a9c', '#8a3288', '#2a54a8', '#b04a78'][i % 4], .125); }
    const q = document.createElement('canvas'); q.width = w >> 3; q.height = h >> 3; q.getContext('2d').drawImage(c.canvas, 0, 0, q.width, q.height); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingQuality = 'high'; c.drawImage(q, 0, 0, w, h); // tira a trama que o navegador deixa nos degradês somados
    for (let i = 0; i < 1500; i++) { const y = Math.acos(1 - 2 * Math.random()) / PI * h; c.globalAlpha = .25 + Math.random() * .6; c.fillStyle = ['#fff', '#cfe0ff', '#ffe6c0'][i % 3]; c.beginPath(); c.arc(Math.random() * w, y, .5 + Math.random() * .9, 0, 7); c.fill(); }
  }));
  const pt = document.createElement('canvas'); pt.width = pt.height = 64; { const c = pt.getContext('2d'); c.translate(32, 32); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, d = i % 2 ? 7 : 30; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.fill(); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); } const pt2 = new T.CanvasTexture(pt);
  const pisca = [0, 1, 2].map(k => { const v = new T.Vector3(), l = [], q = []; for (let i = 0; i < 90; i++) { v.randomDirection().multiplyScalar(380); if (v.y < -60) v.y *= -1; l.push(v.x + 47, v.y, v.z + 30); cor.set(['#ffffff', '#ffe2a8', '#a8d8ff'][i % 3]); q.push(cor.r, cor.g, cor.b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(l, 3)); g.setAttribute('color', new T.Float32BufferAttribute(q, 3)); const m = new T.Points(g, new T.PointsMaterial({ size: 9 + k * 4, sizeAttenuation: false, vertexColors: true, map: pt2, transparent: true, depthWrite: false })); m.renderOrder = -9; ceuG.add(m); return m; });
  animados.push(t => pisca.forEach((m, k) => { m.material.opacity = .62 + .38 * Math.sin(t * (1.1 + k * .5) + k * 2); }));
  const planeta = (x, y, z, r, cs, anel) => { // faixas e crateras pintadas
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'); c.fillStyle = cs[0]; c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 8; i++) { const Y = i * 64 + 10, a = 8 + i * 7 % 12; c.fillStyle = cs[1 + i % (cs.length - 1)]; c.beginPath(); for (let X = 0; X <= 1024; X += 16) c.lineTo(X, Y + Math.sin(X / 1024 * PI * 2 * (2 + i % 3) + i) * a); for (let X = 1024; X >= 0; X -= 16) c.lineTo(X, Y + 22 + i * 11 % 20 + Math.sin(X / 1024 * PI * 2 * (3 - i % 2) + i * 2) * a); c.fill(); }
    for (let i = 0; i < 9; i++) { const X = 60 + i * 397 % 900, Y = 110 + i * 131 % 290, q = 12 + i * 17 % 26; c.fillStyle = 'rgba(40,15,70,.28)'; c.beginPath(); c.ellipse(X, Y, q * 1.2, q, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(X + 4, Y + 5, q, q * .8, 0, 0, 7); c.fill(); }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const g = new T.Group(), b = halo(cs[0], r * 3.1), m = new T.Mesh(new T.SphereGeometry(r, 40, 28), toon(0xffffff, { map: t })); b.material.opacity = .55; g.add(b, m); m.rotation.set(.3, 0, .35);
    if (anel) for (const [a, d, q] of [[1.35, 1.62, anel], [1.68, 1.88, cs[1]]]) { const n = new T.Mesh(new T.RingGeometry(r * a, r * d, 64), new T.MeshBasicMaterial({ color: q, side: T.DoubleSide, transparent: true, opacity: .85 })); n.rotation.set(PI / 2 + .35, .3, 0); g.add(n); }
    g.position.set(x, y, z); ceuG.add(g); animados.push(t => { m.rotation.y = t * .012; });
  };
  planeta(-90, 95, -140, 42, ['#ff8f6b', '#ffb48a', '#e86a62', '#ffd0a0'], '#ffe0a3'); planeta(210, 60, 40, 24, ['#5cc9c4', '#9ff0e2', '#3fa3b4']); planeta(60, 70, 230, 30, ['#a67bff', '#cfb0ff', '#7c55d8', '#e3c4ff'], '#ffc2ea');
}

function placas(cena, P) {
  const PI = Math.PI, viga = atual.monta ? '#8a5a34' : '#4a4468';
  const mp = new T.MeshBasicMaterial({ transparent: true });
  for (const [s, x, z, e] of atual.placas) {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 96; const c = cv.getContext('2d');
    c.fillStyle = '#1b1230'; c.beginPath(); c.roundRect(0, 0, 640, 96, 26); c.fill(); c.fillStyle = SALAS[s].cor; c.beginPath(); c.roundRect(8, 8, 624, 80, 20); c.fill();
    c.fillStyle = '#1b1230'; c.font = '54px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(SALAS[s].n, 320, 51);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const m = mp.clone(); m.map = tx;
    for (const l of [0, PI]) { const pl = new T.Mesh(new T.PlaneGeometry(2.7, .5), m); const ry = (e === 'z' ? PI / 2 : 0) + l; pl.position.set(x + Math.sin(ry) * .09, 3.3, z + Math.cos(ry) * .09); pl.rotation.y = ry; cena.add(pl); }
    const de = P.l.length; P.add(caixa(4.3, .3, .3, .06), viga, x, 3.75, z, 0, e === 'z' ? PI / 2 : 0).add(caixa(2.8, .58, .14, .06), viga, x, 3.3, z, 0, e === 'z' ? PI / 2 : 0); for (const p of P.l.slice(de)) p[11] = true;
  }
}

// ---------- colisão ----------
// Sólidos perto de cada quadrado de 2 m, com 1 m de folga: quem anda só confere os vizinhos.
let quadra = null, quadraDe = null; const NADA = [];
function vizinhos(x, z) {
  if (quadraDe !== solidos || quadra.n !== solidos.length) {
    quadra = Array.from({ length: W * H }, () => []); quadra.n = solidos.length; quadraDe = solidos;
    for (const s of solidos) { const [a, b, c, d] = s.r ? [s.cx - s.r, s.cx + s.r, s.cz - s.r, s.cz + s.r] : [s.x0, s.x1, s.z0, s.z1]; for (let j = Math.max(0, Math.floor((c - 1) / C)); j <= Math.min(H - 1, Math.floor((d + 1) / C)); j++) for (let i = Math.max(0, Math.floor((a - 1) / C)); i <= Math.min(W - 1, Math.floor((b + 1) / C)); i++) quadra[j * W + i].push(s); }
  }
  return quadra[Math.floor(z / C) * W + Math.floor(x / C)] || NADA;
}
export function empurra(e, r, alt) { // resolve círculo contra paredes e objetos
  const x0 = Math.floor((e.x - r) / C), x1 = Math.floor((e.x + r) / C), z0 = Math.floor((e.z - r) / C), z1 = Math.floor((e.z + r) / C);
  const ret = (a0, a1, b0, b1) => {
    const px = Math.max(a0, Math.min(e.x, a1)), pz = Math.max(b0, Math.min(e.z, b1)), dx = e.x - px, dz = e.z - pz, q = dx * dx + dz * dz;
    if (q >= r * r) return;
    if (q > 1e-9) { const l = Math.sqrt(q); e.x = px + dx / l * r; e.z = pz + dz / l * r; return; }
    const o = [e.x - a0, a1 - e.x, e.z - b0, b1 - e.z], m = Math.min(...o), i = o.indexOf(m);
    if (i === 0) e.x = a0 - r; else if (i === 1) e.x = a1 + r; else if (i === 2) e.z = b0 - r; else e.z = b1 + r;
  };
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (pos(x, z) < 0) ret(x * C, x * C + C, z * C, z * C + C);
  for (const s of vizinhos(e.x, e.z)) {
    if (e.y >= s.y1 - .36 || e.y + alt <= s.y0) continue;
    if (s.r) { const dx = e.x - s.cx, dz = e.z - s.cz, R = s.r + r, q = dx * dx + dz * dz; if (q < R * R) { const l = Math.sqrt(q) || 1e-4; e.x = s.cx + dx / l * R; e.z = s.cz + dz / l * R; } }
    else ret(s.x0, s.x1, s.z0, s.z1);
  }
}
export function alturaChao(x, z, y, r) {
  let h = 0;
  for (const s of vizinhos(x, z)) {
    if (s.y1 > y + .37 || s.y1 <= h) continue;
    if (s.r ? Math.hypot(x - s.cx, z - s.cz) < s.r + r * .6 : x > s.x0 - r * .6 && x < s.x1 + r * .6 && z > s.z0 - r * .6 && z < s.z1 + r * .6) h = s.y1;
  }
  return h;
}
function fura(s, ox, oy, oz, dx, dy, dz, max) { // primeiro ponto do desenho deste sólido no caminho do tiro
  const F = FOLGA, [x0, x1, z0, z1] = s.r ? [s.cx - s.r, s.cx + s.r, s.cz - s.r, s.cz + s.r] : [s.x0, s.x1, s.z0, s.z1], ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  const a1 = (x0 - F - ox) * ix, a2 = (x1 + F - ox) * ix, b1 = (s.y0 - F - oy) * iy, b2 = (s.y1 + F - oy) * iy, c1 = (z0 - F - oz) * iz, c2 = (z1 + F - oz) * iz;
  const de = Math.max(0, Math.min(a1, a2), Math.min(b1, b2), Math.min(c1, c2)); let t = Math.min(max, Math.max(a1, a2), Math.max(b1, b2), Math.max(c1, c2)), bateu = false; const v = s.tri;
  for (let i = 0; i < v.length; i += 9) {
    const ax = v[i + 3], ay = v[i + 4], az = v[i + 5], bx = v[i + 6], by = v[i + 7], bz = v[i + 8], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, D = ax * px + ay * py + az * pz; if (D > -1e-12 && D < 1e-12) continue;
    const q = 1 / D, x = ox - v[i], y = oy - v[i + 1], z = oz - v[i + 2], u = (x * px + y * py + z * pz) * q; if (u < -1e-5 || u > 1.00001) continue;
    const X = y * az - z * ay, Y = z * ax - x * az, Z = x * ay - y * ax, w = (dx * X + dy * Y + dz * Z) * q; if (w < -1e-5 || u + w > 1.00001) continue;
    const k = (bx * X + by * Y + bz * Z) * q; if (k >= de && k < t) { t = k; bateu = true; }
  }
  return bateu ? t : 1e9;
}
// distância até bater no mapa. tiro: segue o desenho e passa pelas frestas; sem ele, vale o sólido inteiro (câmera e coisas jogadas)
export function raio(ox, oy, oz, dx, dy, dz, max, tiro = false) {
  let t = max;
  if (dy < 0) t = Math.min(t, -oy / dy);
  let cx = Math.floor(ox / C), cz = Math.floor(oz / C); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const ax = Math.abs(C / (dx || 1e-9)), az = Math.abs(C / (dz || 1e-9));
  let mx = Math.abs(((cx + (sx > 0 ? 1 : 0)) * C - ox) / (dx || 1e-9)), mz = Math.abs(((cz + (sz > 0 ? 1 : 0)) * C - oz) / (dz || 1e-9));
  for (let i = 0; i < 120; i++) {
    const d = Math.min(mx, mz); if (d > t) break;
    if (mx < mz) { cx += sx; mx += ax; } else { cz += sz; mz += az; }
    if (pos(cx, cz) < 0 && oy + dy * d < PAREDE) { t = d; break; }
    if (oy + dy * d > PAREDE + .5 && dy > 0) break;
  }
  for (const s of solidos) {
    let a, b;
    if (s.r) {
      const x = ox - s.cx, z = oz - s.cz, A = dx * dx + dz * dz, B = x * dx + z * dz, K = x * x + z * z - s.r * s.r, D = B * B - A * K;
      if (A < 1e-9) { if (K > 0) continue; a = 0; b = max; } else { if (D < 0) continue; const q = Math.sqrt(D); a = (-B - q) / A; b = (-B + q) / A; }
    } else {
      const ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9); const a1 = (s.x0 - ox) * ix, a2 = (s.x1 - ox) * ix, b1 = (s.z0 - oz) * iz, b2 = (s.z1 - oz) * iz;
      a = Math.max(Math.min(a1, a2), Math.min(b1, b2)); b = Math.min(Math.max(a1, a2), Math.max(b1, b2));
    }
    const iy = 1 / (dy || 1e-9), y1 = (s.y0 - oy) * iy, y2 = (s.y1 - oy) * iy; a = Math.max(a, Math.min(y1, y2)); b = Math.min(b, Math.max(y1, y2));
    if (b >= Math.max(a, 0) && (a >= 0 || tiro) && a < t) t = tiro ? Math.min(t, fura(s, ox, oy, oz, dx, dy, dz, t)) : a;
  }
  return t;
}
export const ve = (a, b) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1; return raio(a.x, a.y, a.z, x / d, y / d, z / d, d, true) >= d - .01; };

// ---------- caminhos dos robôs (malha de meia célula) ----------
const G2 = C / 2;
export function preparaCaminhos() {
  for (let z = 0; z < NH; z++) for (let x = 0; x < NW; x++) { const e = { x: (x + .5) * G2, z: (z + .5) * G2, y: 0 }, a = e.x, b = e.z; if (pos(x >> 1, z >> 1) < 0) continue; empurra(e, .42, 1.4); livre[z * NW + x] = Math.hypot(e.x - a, e.z - b) < .02 ? 1 : 0; }
  // cantinhos sem ligação com o resto não contam: ninguém nasce nem passa por lá
  const a = Math.floor(KITS[0].z / G2) * NW + Math.floor(KITS[0].x / G2), viu = new Uint8Array(livre.length); let i = 0, n = 0; fila[n++] = a; viu[a] = 1;
  while (i < n) { const c = fila[i++]; for (const d of [1, -1, NW, -NW]) { const k = c + d; if (k >= 0 && k < livre.length && livre[k] && !viu[k]) { viu[k] = 1; fila[n++] = k; } } }
  livre.set(viu);
}
export const passa = (x, z) => livre[Math.floor(z / G2) * NW + Math.floor(x / G2)] === 1;
function perto(x, z) { x = Math.floor(x / G2); z = Math.floor(z / G2); for (let r = 0; r < 5; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = x + i, b = z + j; if (a >= 0 && b >= 0 && a < NW && b < NH && livre[b * NW + a]) return b * NW + a; } return -1; }
export function caminho(x0, z0, x1, z1) {
  const a = perto(x0, z0), b = perto(x1, z1); if (a < 0 || b < 0) return [];
  veio.fill(-1); veio[b] = b; let i = 0, n = 0; fila[n++] = b;
  while (i < n && veio[a] < 0) { const c = fila[i++]; for (const d of [1, -1, NW, -NW]) { const k = c + d; if (k >= 0 && k < livre.length && livre[k] && veio[k] < 0) { veio[k] = c; fila[n++] = k; } } }
  if (veio[a] < 0) return []; const r = []; for (let c = a; c !== b; c = veio[c]) r.push({ x: (c % NW + .5) * G2, z: (Math.floor(c / NW) + .5) * G2 }); r.push({ x: (b % NW + .5) * G2, z: (Math.floor(b / NW) + .5) * G2 }); return r;
}
export const retaLivre = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .35); for (let i = 0; i <= n; i++) if (!passa(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; };
export function pontoSolto() { for (;;) { const s = SALAS[Math.floor(Math.random() * SALAS.length)].r, x = (s[0] + Math.random() * s[2]) * C, z = (s[1] + Math.random() * s[3]) * C; if (passa(x, z)) return { x, z }; } }

export function desenhaMapa(c, e, nomes) { // mapa 2D, e = pixels por célula
  c.lineJoin = 'round'; c.fillStyle = '#1b1230';
  const g = 3; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pos(x, y) >= 0) c.fillRect(x * e - g, y * e - g, e + g * 2, e + g * 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = pos(x, y); if (s < 0) continue; c.fillStyle = s === 99 ? '#aeb6cb' : SALAS[s].cor; c.fillRect(x * e, y * e, e + .5, e + .5); }
  if (nomes) { c.textAlign = 'center'; c.textBaseline = 'middle'; const f = Math.min(e, 26); c.font = `${f * .85}px "Lilita One", sans-serif`; c.fillStyle = '#1b1230'; for (const s of SALAS) { if (atual.monta && s.r[2] * s.r[3] < 14) continue; const p = s.n.split(' '); p.forEach((t, i) => c.fillText(t, (s.r[0] + s.r[2] / 2) * e, (s.r[1] + s.r[3] / 2) * e + (i - (p.length - 1) / 2) * f, s.r[2] * e + e * 1.6)); } }
}
