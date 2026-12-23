// Estilo visual: materiais toon com retícula de quadrinhos, contorno, bonecos e armas.
import * as T from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { L, METROS, LARGO, alto, R, VEZES, LUSTRE, pintaEstampas, pintaTecidos } from './pintura.js';
import { criaTurma } from './personagens.js';
import { FACAS, Punho, montaFaca, mexeFaca } from './facas.js';
export { FACAS, Punho };

export const TINTA = 0x1b1230;
export const CORES = ['#ff4d4d', '#ff8c2e', '#ffd23f', '#5fd35f', '#1fb8a6', '#3f8cff', '#5566ff', '#b46bff', '#ff7ac8', '#f4f1ea', '#8a6248', '#3b3650'];
export const CABELOS = ['Espetado', 'Moicano', 'Black power', 'Rabo de cavalo', 'Boné', 'Gorro'];
export const CORPOS = [ // cada corpo tem os seus 6 cabelos. visual = cabelo + 6 * pele + 30 * corpo
  { nome: 'Pipoquinho', cabelos: CABELOS, alt: .4, cabY: .61, cab: .8, ox: .165, oy: .3, qx: .1, braco: .2, perna: .185, sobe: 0, baixa: 0, passo: 1, tecidos: { 1: R.malha, 2: R.malha, 4: R.sarja }, cabA: .01, cabB: .17, rCab: .335, rCorpo: .385, folga: 0 },
  { nome: 'Piruá', cabelos: ['Boné para trás', 'Touca', 'Balaclava', 'Capuz', 'Trancinhas', 'Black power'], alt: .58, cabY: .72, cab: .68, ox: .142, oy: .37, qx: .07, braco: .225, perna: .265, sobe: .21, baixa: .16, passo: 1.25, tecidos: { 1: R.nylon, 2: R.nylon, 4: R.sarja }, cabA: .06, cabB: .15, rCab: .345, rCorpo: .305, folga: 0 }, // gângster de rua: mais magro e mais alto
];
export const corpoDe = v => Math.min(CORPOS.length - 1, Math.floor(v / 30)), peleDe = v => Math.floor(v / 6) % 5;

// ---------- materiais ----------
// Entre luz e sombra desenha pontinhos, como impressão de gibi.
const RETICULA = `
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection );
  vec2 p = gl_FragCoord.xy / 5.;
  p = mat2( .707, -.707, .707, .707 ) * p;
  float r = length( fract( p ) - .5 );
  float faixa = smoothstep( -.02, .26, d );
  float luz = d > .26 ? 1. : step( r, faixa * .72 );
  return vec3( mix( .3, 1., luz ) );
}`;
function comReticula(m) {
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <gradientmap_pars_fragment>', RETICULA); };
  m.customProgramCacheKey = () => 'reticula';
  return m;
}
export const toon = (cor, extra) => comReticula(new T.MeshToonMaterial({ color: cor, ...extra }));
export const matVert = toon(0xffffff, { vertexColors: true });
export const matBrilho = new T.MeshBasicMaterial({ vertexColors: true });
// fundo > 0 afasta o contorno da câmera: some nas juntas e fica só na silhueta.
export const contorno = (g = 1, fundo = 0) => new T.ShaderMaterial({
  side: T.BackSide, uniforms: { g: { value: g }, fundo: { value: fundo }, cor: { value: new T.Color(TINTA) } },
  vertexShader: `attribute vec3 nsuave; uniform float g, fundo;
    void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vec3 n = normalize(normalMatrix * nsuave);
    p.xyz += n * clamp(-p.z * .0036, .007, .06) * g; p.xyz *= 1. + fundo / max(.1, -p.z); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform vec3 cor; void main(){ gl_FragColor = vec4(cor,1.);
  #include <colorspace_fragment>
  }`
});
export const matContorno = contorno(1), matJunta = contorno(1, .2);

// ---------- material dos mapas ----------
// estampa = (u, v, camada da pintura). Pano e folha balançam com o vento, a água corre.
export const pinceladas = { value: 1 }, tempo = { value: 0 }, nevoa = { value: new T.Color() }; const estampas = { value: null };
const tecidos = { value: null }; export const preparaEstampas = () => { estampas.value ||= pintaEstampas(); tecidos.value ||= pintaTecidos(); };
const VENTO = `attribute vec3 estampa; uniform float tempo;
  vec3 vento(vec3 p) { float k = floor(estampa.z + .5), f = k == ${L.pano}. ? .045 : k == ${L.folha}. ? .07 : 0.; f *= smoothstep(1.4, 3.2, p.y);
    return f > 0. ? p + f * vec3(sin(tempo * 1.7 + p.z * 1.3 + p.y), sin(tempo * 2.3 + p.x * 2.1 + p.z * 1.7) * .8, cos(tempo * 1.4 + p.x * 1.1)) : p; }
`;
const LUZ_MAPA = `
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection );
  return vec3( .82 * smoothstep( .05, .17, d ) + .18 * smoothstep( .5, .62, d ) );
}`;
function materialMapa(piso) { // piso: { luz: textura vista de cima com sombras de contato e luzes, tam: tamanho do mapa em metros }
  const m = new T.MeshToonMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tempo, nevoa, estampas, pinceladas }, piso && { luzPiso: { value: piso.luz }, tamPiso: { value: piso.tam } });
    s.vertexShader = VENTO + 'varying vec3 vEst, vMundo; varying float vCima;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = vento(transformed); vMundo = transformed; vCima = normal.y; vEst = estampa;');
    s.fragmentShader = `uniform highp sampler2DArray estampas; uniform float tempo, pinceladas; uniform vec3 nevoa; varying vec3 vEst, vMundo; varying float vCima;
      ${piso ? 'uniform sampler2D luzPiso; uniform vec2 tamPiso;' : ''}
      ` + s.fragmentShader.replace('#include <gradientmap_pars_fragment>', LUZ_MAPA).replace('#include <color_fragment>', `#include <color_fragment>
      { float k = floor(vEst.z + .5); vec2 u = vEst.xy; if (k == ${L.agua}.) u += vec2(tempo * .035, sin(tempo * .7 + u.x * 6.) * .03);
        if (pinceladas > .5) { float e = texture(estampas, vec3(u, k)).r * 2.; diffuseColor.rgb *= e < 1. ? mix(vec3(.16, .08, .26), vec3(1.), e) : vec3(1. + (e - 1.) * .75); }
        ${piso ? 'diffuseColor.rgb *= texture2D(luzPiso, vMundo.xz / tamPiso).rgb * 2.;' : 'diffuseColor.rgb *= mix(mix(vec3(.62, .55, .74), vec3(1.), smoothstep(-.05, .75, vMundo.y)), vec3(1.), smoothstep(.3, .8, vCima));'} }`)
        .replace('#include <opaque_fragment>', `float longe = length(vViewPosition); outgoingLight = mix(outgoingLight, nevoa, .72 * (1. - exp(-max(0., longe - 7.) / 62.))); // o longe clareia e perde contraste
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'mapa' + (piso ? 1 : 0); return m;
}
export const matMapa = materialMapa(), matPiso = (luz, w, h) => materialMapa({ luz, tam: new T.Vector2(w, h) });
const matContornoMapa = contorno(1); Object.assign(matContornoMapa.uniforms, { tempo, nevoa }); // traço grosso perto, fino e desbotado longe
matContornoMapa.vertexShader = 'varying float vLonge;\n' + VENTO + matContornoMapa.vertexShader.replace('vec4(position,1.)', 'vec4(vento(position),1.)').replace('p.xyz += n * clamp(-p.z * .0036, .007, .06) * g;', 'vLonge = length(p.xyz); p.xyz += n * clamp(-p.z * .0036, .007, .06) * mix(1.15, .3, smoothstep(4., 38., vLonge));');
matContornoMapa.fragmentShader = 'uniform vec3 nevoa; varying float vLonge;\n' + matContornoMapa.fragmentShader.replace('vec4(cor,1.)', 'vec4(mix(cor, nevoa, .85 * (1. - exp(-max(0., vLonge - 7.) / 45.))), 1.)');
// Camada de cada cor quando a peça não diz qual é. Para dizer: '#rrggbb/camada'.
const CAMADA = {}; for (const [k, l] of [[L.madeira, '#d99a4e #c98440 #e3ab62 #8a5a34 #b97e50 #a86f45 #a9683f #d0574a #e8b04a #c9b06a #7a4a3a #c78f45'], [L.metal, '#4a4468 #6d6790 #8a86a6 #5b7f9c #6d7a6a #5d667c #5a6bb8 #8794d6'], [L.tijolo, '#d98a5c #c98f63 #d9694a #e0854a #c9573f'], [L.agua, '#37b6d6'], [L.rocha, '#b8653d #d58450'], [L.reboco, '#9fc9c0 #ddd0a6 #f0e4bd #cbbb8c']]) for (const c of l.split(' ')) CAMADA[c] = k;
const MUNDO = new Set([L.pisoNave, L.pisoPedra, L.reboco, L.rocha, L.agua, L.painel, L.rodape, L.azulejo, L.tijolo]); // desenho preso ao mundo; os outros acompanham a peça
const eA = new T.Vector3(), eB = new T.Vector3(), eC = new T.Vector3(), eN = new T.Vector3(), eS = new T.Vector3();
function estampa(geo, k, s, pos, o, i, n) { // s: escala da peça; pos: posições já no mundo
  const g = pronta(geo), p = g.attributes.position, uv = g.attributes.uv, m = METROS[k], mundo = MUNDO.has(k), redondo = !mundo && uv && /Cylinder|Cone/.test(geo.type), q = geo.parameters || {}; if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getSize(eS).multiply(s);
  const vs = [eA, eB, eC], inteiro = k === L.painel || k === L.rodape;
  for (let t = 0; t < n; t += 3) {
    vs.forEach((v, j) => mundo ? v.fromArray(pos, (i + t + j) * 3) : v.fromBufferAttribute(p, t + j).multiply(s)); eN.subVectors(eB, eA).cross(vP.subVectors(eC, eA)); const x = Math.abs(eN.x), y = Math.abs(eN.y), z = Math.abs(eN.z), e = y >= x && y >= z ? 1 : x > z ? 0 : 2;
    for (let j = 0; j < 3; j++) {
      const v = vs[j]; let a = (e === 0 ? v.z : v.x) * LARGO, b = e === 1 ? v.z * LARGO : v.y, A = (e === 0 ? eS.z : eS.x) * LARGO, B = e === 1 ? eS.z * LARGO : eS.y;
      if (redondo && e !== 1) { a = uv.getX(t + j) * Math.max(1, Math.round(6.283 * Math.max(q.radiusBottom || q.radius || 0, q.radiusTop || 0) * s.x / m)) * m; if (k === L.madeira) { const c = a; a = b; b = c; } } else if (!mundo && B > A * 1.05) { const c = a; a = b; b = c; }
      const w = (i + t + j) * 3; o[w] = a / m; o[w + 1] = inteiro ? p.getY(t + j) / q.height + .5 : b / m; o[w + 2] = k;
    }
  }
}

// ---------- geometria ----------
// Normais médias por posição, para o contorno não abrir nas quinas.
export function suavizar(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, m = new Map(), ks = [];
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500);
    ks.push(k); let s = m.get(k); if (!s) m.set(k, s = { v: new T.Vector3(), l: [] });
    const v = new T.Vector3().fromBufferAttribute(n, i);
    if (!s.l.some(o => o.dot(v) > .98)) { s.l.push(v); s.v.add(v); }
  }
  const a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = m.get(ks[i]).v; if (v.lengthSq() < 1e-6) v.fromBufferAttribute(n, i); v.normalize().toArray(a, i * 3); }
  geo.setAttribute('nsuave', new T.BufferAttribute(a, 3)); return geo;
}
// Versão pronta para juntar: sem índice e com as normais do contorno. Fica guardada na própria forma.
const pronta = geo => geo.userData.pronta ||= suavizar(geo.index ? geo.toNonIndexed() : geo);
const corDe = c => typeof c === 'string' && c[7] === '/' ? new T.Color(c.slice(0, 7)) : typeof c === 'string' && c[0] === '@' ? { r: -c[1], g: +c.slice(3) || 0, b: 0 } : new T.Color(c); // '@n' = cor n da paleta do boneco; '@n*k' = a mesma, vezes k
const mM = new T.Matrix4(), mN = new T.Matrix3(), vP = new T.Vector3(), vE = new T.Vector3(), qE = new T.Quaternion(), eE = new T.Euler();
function despeja(g, m, o, i) { // copia a forma g, transformada por m, para os vetores de o a partir do vértice i
  const n = g.attributes.position.count, p = g.attributes.position, a = g.attributes.normal, b = g.attributes.nsuave; mN.getNormalMatrix(m);
  for (let k = 0; k < n; k++) { const q = (i + k) * 3; vP.fromBufferAttribute(p, k).applyMatrix4(m).toArray(o.position, q); vP.fromBufferAttribute(a, k).applyMatrix3(mN).normalize().toArray(o.normal, q); vP.fromBufferAttribute(b, k).applyMatrix3(mN).normalize().toArray(o.nsuave, q); }
  return n;
}
// Vértices iguais viram um só, com índice: a placa de vídeo calcula cada um uma vez, em vez de repetir por triângulo.
function monta(o) {
  const ks = Object.keys(o), n = o.position.length / 3, bits = ks.map(k => new Uint32Array(o[k].buffer)), ix = new Uint32Array(n); let cap = 1024; while (cap < n * 2) cap *= 2;
  const tab = new Int32Array(cap).fill(-1); let u = 0;
  for (let i = 0; i < n; i++) {
    let h = 7; for (const b of bits) for (let e = 0; e < 3; e++) h = Math.imul(h ^ b[i * 3 + e], 0x9e3779b1) ^ (h >>> 15); h = (h ^ (h >>> 13)) & (cap - 1);
    for (;; h = (h + 1) & (cap - 1)) {
      const j = tab[h]; if (j < 0) { tab[h] = u; for (const b of bits) for (let e = 0; e < 3; e++) b[u * 3 + e] = b[i * 3 + e]; ix[i] = u++; break; }
      let igual = true; for (const b of bits) if (b[j * 3] !== b[i * 3] || b[j * 3 + 1] !== b[i * 3 + 1] || b[j * 3 + 2] !== b[i * 3 + 2]) { igual = false; break; } if (igual) { ix[i] = j; break; }
    }
  }
  const g = new T.BufferGeometry(); for (const k of ks) g.setAttribute(k, new T.BufferAttribute(o[k].slice(0, u * 3), 3)); g.setIndex(new T.BufferAttribute(u < 65536 ? new Uint16Array(ix) : ix, 1)); return g;
}
// Roda, cano deitado e escotilha continuam redondos quando o mapa cresce na horizontal.
function desentorta(g, m) {
  const e = m.elements, k = /Torus|Ring/.test(g.type) ? 8 : /Cylinder/.test(g.type) ? 4 : 0; if (!k || Math.abs(e[k + 1]) > .5 * Math.hypot(e[k], e[k + 1], e[k + 2])) return;
  const i = Math.abs(e[k]) > Math.abs(e[k + 2]) ? 2 : 0; e[i] /= LARGO; e[i + 4] /= LARGO; e[i + 8] /= LARGO;
}
// Peça de arma: guarda o material (a cor traz '/N', camada de R; '/b' é luz), a posição e a normal na própria peça, com o comprimento em Z, para o veio acompanhar cada parte.
let nPeca = 0;
function material(geo, cor, s, o, i, n, fino) {
  const k = typeof cor === 'string' && cor[7] === '/' ? cor.slice(8) : '', quina = geo.type === 'RoundedBoxGeometry' ? .25 : 0, tec = k === 'b' ? 1 : k ? +k + 2 + quina : 0; if (!geo.boundingBox) geo.computeBoundingBox(); geo.boundingBox.getSize(eS).multiply(s);
  const g = pronta(geo), p = g.attributes.position, m = g.attributes.normal, e = eS.z >= eS.x && eS.z >= eS.y ? [0, 1, 2] : eS.y >= eS.x ? [0, 2, 1] : [2, 1, 0], v = [s.x, s.y, s.z], q = ++nPeca * .377;
  for (let j = 0; j < n; j++) for (let a = 0; a < 3; a++) { const w = (i + j) * 3 + a; o.trama[w] = p.array[j * 3 + e[a]] * v[e[a]] + q; o.lado[w] = m.array[j * 3 + e[a]]; o.tec[w] = a ? a === 1 && fino ? 1 : 0 : tec; }
}
// Junta várias peças coloridas numa malha só.
export class Pecas {
  constructor() { this.l = []; }
  add(geo, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { this.l.push([geo, cor, x, y, z, rx, ry, rz, sx, sy, sz]); return this; }
  det(...a) { if (!leve) { this.add(...a); this.l.at(-1).fino = true; } return this; } // enfeite sem contorno, só na versão de perto
  geo(l = this.l, mapa = false, sobe = mapa, arma = false) { // sobe: estica para cima o que passa da cabeça
    let n = 0, i = 0; for (const [g] of l) n += pronta(g).attributes.position.count;
    const o = {}; for (const k of ['position', 'normal', 'nsuave', 'color', ...(mapa ? ['estampa'] : arma ? ['tec', 'trama', 'lado'] : [])]) o[k] = new Float32Array(n * 3);
    for (const f of l) {
      const [g, cor, x, y, z, rx, ry, rz, sx, sy, sz, reto] = f;
      mM.compose(vP.set(x, y, z), qE.setFromEuler(eE.set(rx, ry, rz)), vE.set(sx, sy, sz)); if (mapa) desentorta(g, mM);
      const c = corDe(cor), q = despeja(pronta(g), mM, o, i); if (sobe && !reto) for (let j = i * 3 + 1; j < (i + q) * 3; j += 3) o.position[j] = alto(o.position[j]);
      for (let j = i; j < i + q; j++) { o.color[j * 3] = c.r; o.color[j * 3 + 1] = c.g; o.color[j * 3 + 2] = c.b; }
      if (mapa) estampa(g, typeof cor === 'string' ? cor[7] === '/' ? +cor.slice(8) : CAMADA[cor] || 0 : 0, vE, o.position, o.estampa, i, q);
      if (arma) material(g, cor, vE, o, i, q, f.fino);
      i += q;
    }
    return monta(o);
  }
  malha(mat = matVert, borda = matContorno) {
    const g = this.geo(), m = new T.Mesh(g, mat);
    if (borda) m.add(new T.Mesh(g, borda));
    return m;
  }
  // Mapas: uma malha por quadra de t metros, para a placa de vídeo pular o que está fora da tela.
  blocos(t = 14, borda = matContornoMapa, sobe = true) {
    const q = new Map(), r = new T.Group(); for (const p of this.l) { const k = Math.floor(p[2] / t) + ',' + Math.floor(p[4] / t); q.has(k) ? q.get(k).push(p) : q.set(k, [p]); }
    for (const l of q.values()) { const g = this.geo(l, true, sobe), m = new T.Mesh(g, matMapa); g.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; r.add(m); if (borda) { const b = new T.Mesh(g, borda); b.userData.longe = g.boundingSphere; m.add(b); } }
    return r;
  }
}
// As formas repetidas são feitas uma vez só. esqueceFormas solta as que serviram para montar os mapas.
let formas = new Map(); const forma = (k, f) => { let g = formas.get(k); if (!g) formas.set(k, g = f()); return g; };
export const esqueceFormas = () => { formas = new Map(); };
let leve = false; const faces = s => leve ? Math.max(6, Math.round(s * .58)) : s; // versão com menos triângulos, para o que é visto de longe
export const caixa = (w, h, d, r = Math.min(w, h, d) * .22) => leve ? caixaLeve(w, h, d, r) : forma(`c${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r));
export const caixaLeve = (w, h, d, r = Math.min(w, h, d) * .22) => forma(`l${w},${h},${d},${r}`, () => Math.min(w, h, d) < .1 && !leve ? new T.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, r)); // um terço dos triângulos, para o cenário
export const bola = (r, q = 18, s = faces(q)) => forma(`b${r},${s}`, () => new T.SphereGeometry(r, s, Math.ceil(s * .7)));
export const tubo = (r, h, r2 = r, q = 16, s = faces(q)) => forma(`t${r},${h},${r2},${s}`, () => new T.CylinderGeometry(r2, r, h, s));
export const rosca = (r, t, q = 20, s = faces(q)) => forma(`r${r},${t},${s},${leve}`, () => new T.TorusGeometry(r, t, leve ? 6 : 8, s));

// Tubo com o eixo torto: raio(t) e eixo(t) com t de 0 a 1. Serve para mecha de cabelo, cacto e galho.
export function torto(raio, eixo, voltas = 6, lados = 8, onda = 0) {
  const p = [], ix = [], a = new T.Vector3(), b = new T.Vector3(), q = new T.Quaternion(), v = new T.Vector3();
  for (let i = 0; i <= voltas; i++) { const t = i / voltas; a.copy(eixo(t)); b.copy(eixo(Math.min(1, t + .02))).sub(eixo(Math.max(0, t - .02))).normalize(); q.setFromUnitVectors(new T.Vector3(0, 1, 0), b); for (let j = 0; j < lados; j++) { const g = j * Math.PI * 2 / lados, r = Math.max(.0004, raio(t)) * (1 + (j % 2 ? -onda : onda)); v.set(Math.cos(g) * r, 0, Math.sin(g) * r).applyQuaternion(q).add(a); p.push(v.x, v.y, v.z); } }
  for (let i = 0; i < voltas; i++) for (let j = 0; j < lados; j++) { const A = i * lados + j, B = i * lados + (j + 1) % lados, C = A + lados, D = B + lados; ix.push(A, C, B, B, C, D); }
  for (let j = 1; j < lados - 1; j++) { const f = voltas * lados; ix.push(0, j, j + 1, f, f + j + 1, f + j); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const mecha = (r, h, curva = .3) => forma(`m${r},${h},${curva},${leve}`, () => torto(t => r * Math.sqrt(1 - t) * (1 - t * .25), t => new T.Vector3(0, h * t, curva * h * t * t), leve ? 3 : 5, leve ? 5 : 8)); // sai para +Y e cai para +Z
export const folhaPalma = (c, w, cai) => forma(`f${c},${w},${cai}`, () => { // folha comprida em +X, com dentes, dobrada no meio
  const p = [], n = 14, sec = i => { const t = i / n, x = c * t * (1 - cai * .16 * t), y = c * (.3 * t - cai * t * t), l = w * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) * (i % 2 ? 1 : .55) + .012; return [[x, y + .05, 0], [x + .05, y - l * .42, l], [x, y - .02, 0], [x + .05, y - l * .42, -l]]; };
  for (let i = 0; i < n; i++) { const a = sec(i), b = sec(i + 1); for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; p.push(...a[j], ...a[k], ...b[j], ...a[k], ...b[k], ...b[j]); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
});
export const pedraG = (sem, r = 1) => forma(`p${sem},${r}`, () => { const g = new T.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .13 * Math.sin(x * 5.1 / r + sem * 3) * Math.cos(z * 4.3 / r + sem) + .09 * Math.sin(y * 7 / r + sem * 5); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; });

function peca(geo, mat, x = 0, y = 0, z = 0, borda = true) {
  geo = pronta(geo);
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z);
  if (borda) m.add(new T.Mesh(geo, borda === true ? matContorno : borda));
  return m;
}

// ---------- peças móveis numa malha só ----------
// Boneco e arma são desenhados em duas chamadas (cor e contorno): cada vértice sabe a que peça pertence (tipo.x)
// e a posição de cada peça vai para a placa de vídeo em 'ossos'. tipo.y = 1: cor chapada, sem sombra; 2 ou mais: tecido + 2, desenhado pela posição na peça (trama). tipo.z = contorno (0 sem, 1 normal, 2 junta).
const OSSO = `attribute vec3 tipo; uniform vec4 ossos[NOSSOS];
  vec3 noOsso(vec3 p){ int k = int(tipo.x + .5) * 3; vec4 q = vec4(p, 1.); return vec3(dot(ossos[k], q), dot(ossos[k + 1], q), dot(ossos[k + 2], q)); }
  vec3 giraOsso(vec3 n){ int k = int(tipo.x + .5) * 3; vec3 a = ossos[k].xyz, b = ossos[k + 1].xyz, c = ossos[k + 2].xyz; return vec3(dot(cross(b, c), n), dot(cross(c, a), n), dot(cross(a, b), n)); }
`;
function juntaPecas(nos, tecs = {}, arma = false) { // tecs: tecido de cada cor da paleta. arma: cada vértice traz o seu material
  // nos: peças móveis; o que estiver pendurado nelas e não for outra peça móvel anda junto
  const l = [], set = new Set(nos); let n = 0;
  const poe = (m, i, mt) => {
    if (m.isMesh && m.material !== matContorno && m.material !== matJunta) {
      const g = pronta(m.geometry), b = m.children.find(c => c.material === matContorno || c.material === matJunta), t = b ? b.material === matJunta ? 2 : 1 : 0, dupla = m.material.side === T.DoubleSide;
      l.push([g, mt.clone(), i, m.material, t, false, m.tec]); n += g.attributes.position.count; if (dupla) { l.push([g, mt.clone(), i, m.material, 0, true, m.tec]); n += g.attributes.position.count; }
    }
    for (const c of m.children) if (!set.has(c)) { c.updateMatrix(); poe(c, i, mt.clone().multiply(c.matrix)); }
  };
  nos.forEach((o, i) => poe(o, i, new T.Matrix4()));
  const o = {}; for (const k of ['position', 'normal', 'nsuave', 'color', 'tipo', 'trama', ...(arma ? ['lado'] : [])]) o[k] = new Float32Array(n * 3); let i = 0;
  for (const [g, m, osso, mat, borda, avesso, doObjeto] of l) {
    const tec = doObjeto ?? mat.tec ?? tecs[mat.pal], fio = mat.isMeshBasicMaterial ? 1 : tec === undefined ? 0 : tec + 2, L = nos[osso].comprido || 1;
    const q = despeja(g, m, o, i), cg = mat.vertexColors && g.attributes.color, ct = arma && g.attributes.tec, c = mat.pal ? { r: -mat.pal, g: mat.escuro || 1, b: 0 } : mat.color;
    for (let j = 0; j < q; j++) { const k = (i + j) * 3; if (cg) o.color.set([cg.getX(j), cg.getY(j), cg.getZ(j)], k); else { o.color[k] = c.r; o.color[k + 1] = c.g; o.color[k + 2] = c.b; } o.tipo[k] = osso; o.tipo[k + 1] = fio; o.tipo[k + 2] = borda; if (ct) { o.tipo[k + 1] = ct.getX(j); if (ct.getY(j)) o.tipo[k + 2] = 0; for (const a of ['trama', 'lado']) for (let e = 0; e < 3; e++) o[a][k + e] = g.attributes[a].array[j * 3 + e]; } else if (fio > 1) { o.trama[k] = o.position[k]; o.trama[k + 1] = o.position[k + 1] * L; o.trama[k + 2] = o.position[k + 2]; } }
    if (avesso) for (let k = i * 3; k < (i + q) * 3; k += 9) for (const a of Object.values(o)) for (let e = 0; e < 3; e++) { const t = a[k + 3 + e]; a[k + 3 + e] = a[k + 6 + e]; a[k + 6 + e] = t; }
    if (avesso) for (let k = i * 3; k < (i + q) * 3; k++) o.normal[k] *= -1;
    i += q;
  }
  return monta(o);
}
// Tecido visto pelos três lados da peça, sem emenda; a palha gira em volta do centro do chapéu.
const TECIDO = `uniform highp sampler2DArray tecidos; uniform float pinceladas; varying float vAceso; varying vec3 vTrama, vLado;
  const float VEZES[${VEZES.length}] = float[](${VEZES.map(v => v.toFixed(1)).join(', ')});
  vec3 tece(vec3 cor) {
    float k = floor(vAceso - 1.5), e; vec3 p = vTrama * VEZES[int(k)];
    if (k == ${R.palha}.) { float a = atan(vTrama.x, -vTrama.z), b = atan(-vTrama.x, vTrama.z), v = length(p.xz); vec2 dx = vec2(abs(a) < 1.57 ? dFdx(a) : dFdx(b), 0.) * .955, dy = vec2(abs(a) < 1.57 ? dFdy(a) : dFdy(b), 0.) * .955; dx.y = dFdx(v); dy.y = dFdy(v); e = textureGrad(tecidos, vec3(a * .9549, v, k), dx, dy).r; }
    else { vec3 w = pow(abs(normalize(vLado)), vec3(5.)); w /= w.x + w.y + w.z; e = texture(tecidos, vec3(p.zy, k)).r * w.x + texture(tecidos, vec3(p.xz, k)).r * w.y + texture(tecidos, vec3(p.xy, k)).r * w.z; }
    e *= 2.; return cor * (e < 1. ? mix(vec3(.2, .12, .3), vec3(1.), e) : vec3(1.)) + max(0., e - 1.) * (cor * .7 + .12);
  }
`;
// Material das armas: desenho da superfície, quina gasta e reflexo de céu e chão, que corre pela peça quando ela gira.
const MATERIAL = `uniform highp sampler2DArray tecidos; uniform float pinceladas; varying float vAceso; varying vec3 vTrama, vLado;
  const float VEZES[${VEZES.length}] = float[](${VEZES.map(v => v.toFixed(1)).join(', ')}), LUSTRE[${VEZES.length}] = float[](${LUSTRE.map(v => v.toFixed(2)).join(', ')});
  float relevo = 1., lustre = 0.;
  vec3 tece(vec3 cor) {
    int k = int(vAceso - 1.5); vec3 p = vTrama * VEZES[k], n = abs(normalize(vLado)), w = pow(n, vec3(5.)); w /= w.x + w.y + w.z; float c = float(k);
    float e = 2. * (texture(tecidos, vec3(p.zy, c)).r * w.x + texture(tecidos, vec3(p.zx, c)).r * w.y + texture(tecidos, vec3(p.xy, c)).r * w.z); relevo = e; lustre = LUSTRE[k];
    cor = cor * (e < 1. ? mix(vec3(.2, .14, .3), vec3(1.), e) : vec3(1.)) + max(0., e - 1.) * (cor * .7 + .1);
    if (fract(vAceso) > .1) cor = mix(cor, cor * 1.35 + .16, smoothstep(.04, .2, 1. - max(max(n.x, n.y), n.z)) * smoothstep(.55, 1.15, e) * .8);
    return cor;
  }
  vec3 reflete(vec3 luz, vec3 cor, vec3 olho, vec3 n) {
    vec3 r = reflect(-olho, n); float f = r.y * .75 + r.x * .42 + (relevo - 1.) * .28, b = smoothstep(.26, .33, f) * (1. - smoothstep(.52, .6, f)) + .55 * smoothstep(.76, .82, f);
    return luz * (1. - .34 * min(1., lustre) * (1. - smoothstep(-.32, .08, f))) + b * lustre * (cor * .62 + .15);
  }
`, NOS_ARMA = 6; // todas as armas usam o mesmo programa na placa de vídeo, com lugar para 6 peças móveis
class Unido {
  constructor(nos, pais, geo, paleta, arma = false) {
    this.nos = nos; this.pais = pais; this.v = new Float32Array((arma ? NOS_ARMA : nos.length) * 12); this.m = nos.map(() => new T.Matrix4()); const N = this.v.length / 4, us = { ossos: { value: this.v }, paleta: { value: paleta || Array.from({ length: 8 }, () => new T.Color()) } };
    const mt = this.mat = new T.MeshToonMaterial({ vertexColors: true }); mt.defines = { NOSSOS: N }; mt.customProgramCacheKey = () => (arma ? 'arma' : 'unido') + N;
    mt.onBeforeCompile = s => {
      Object.assign(s.uniforms, us, { tecidos, pinceladas });
      s.vertexShader = OSSO + (arma ? 'attribute vec3 lado;\n' : '') + 'attribute vec3 trama; uniform vec3 paleta[8]; varying float vAceso; varying vec3 vTrama, vLado;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nif (vColor.r < -.5) vColor.rgb = paleta[int(.5 - vColor.r)] * (vColor.g > .1 ? vColor.g : 1.); vAceso = tipo.y; vTrama = trama; vLado = ' + (arma ? 'lado' : 'normal') + ';').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = giraOsso(objectNormal);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = noOsso(transformed);');
      s.fragmentShader = (arma ? MATERIAL : TECIDO) + s.fragmentShader.replace('#include <gradientmap_pars_fragment>', RETICULA).replace('#include <color_fragment>', '#include <color_fragment>\nif (vAceso > 1.5 && pinceladas > .5) diffuseColor.rgb = tece(diffuseColor.rgb);').replace('#include <opaque_fragment>', 'float aro = 1. - abs(dot(normalize(vViewPosition), normal)); outgoingLight += (diffuseColor.rgb * .55 + .1) * smoothstep(.56, .66, aro) * smoothstep(-.35, .5, normal.y + normal.x * .5);\n' + (arma ? 'if (lustre > 0.) outgoingLight = reflete(outgoingLight, diffuseColor.rgb, normalize(vViewPosition), normal);\n' : '') + 'outgoingLight = mix(outgoingLight, diffuseColor.rgb, abs(vAceso - 1.) < .1 ? 1. : 0.);\n#include <opaque_fragment>');
    };
    const mb = new T.ShaderMaterial({ side: T.BackSide, defines: { NOSSOS: N }, uniforms: { ossos: us.ossos, cor: { value: new T.Color(TINTA) } }, fragmentShader: matContorno.fragmentShader, vertexShader: OSSO + `attribute vec3 nsuave;
      void main(){ if (tipo.z < .5) { gl_Position = vec4(2., 2., 2., 1.); return; } vec4 p = modelViewMatrix * vec4(noOsso(position), 1.); vec3 n = giraOsso(nsuave); n = dot(n, n) > 0. ? normalize(normalMatrix * n) : vec3(0.);
      p.xyz += n * clamp(-p.z * .0036, .007, .06); p.xyz *= 1. + (tipo.z > 1.5 ? .2 : 0.) / max(.1, -p.z); gl_Position = projectionMatrix * p; }` });
    this.malha = new T.Mesh(geo, mt); this.borda = new T.Mesh(geo, mb);
  }
  poe() { // manda para o desenho a posição de cada peça; peça escondida some
    const v = this.v; for (let i = 0; i < this.nos.length; i++) {
      const o = this.nos[i], p = this.pais[i], k = i * 12; if (!o.visible || (p >= 0 && !this.nos[p].visible)) { v.fill(0, k, k + 12); continue; }
      o.updateMatrix(); const m = p >= 0 ? this.m[i].multiplyMatrices(this.m[p], o.matrix) : this.m[i].copy(o.matrix), e = m.elements; for (let r = 0; r < 3; r++) { v[k + r * 4] = e[r]; v[k + r * 4 + 1] = e[4 + r]; v[k + r * 4 + 2] = e[8 + r]; v[k + r * 4 + 3] = e[12 + r]; }
    }
    this.borda.material.uniformsNeedUpdate = true;
  }
  solta() { this.mat.dispose(); this.borda.material.dispose(); }
}

// ---------- armas (apontam para -Z; peças móveis em userData.p) ----------
// alvo: altura da linha de mira (a ponta da mira da frente e a alça de trás ficam nela), que vai para o meio da tela com o botão direito. aprox: campo de visão mirando.
// alc(d): quanto do dano sobra na distância d. mao/maoD: onde as mãos seguram. vz: distância da câmera. decai: velocidade da animação do tiro.
export const ARMAS = [
  { nome: 'Pistola', dano: 26, cad: .2, pente: 12, rec: 1.2, esp: .008, som: 'pistola', cor: '#ffd23f', cabeca: 1.7, recuo: .55, fala: 'PÁ!', decai: 6, boca: -.3, luz: .17, mao: [-.045, -.07, -.03], maoD: -.01, braco: .36, vz: -.62, alvo: .098, aprox: 56, capsula: true, nota: [2, 3, 3] },
  { nome: 'Fuzil', dano: 11, cad: .095, pente: 30, rec: 1.7, auto: true, esp: .024, som: 'fuzil', cor: '#ff9d3c', cabeca: 1.5, mata: 'cab', recuo: .3, fala: 'RATATÁ!', decai: 9, boca: -.76, luz: .2, mao: [0, -.035, -.33], maoD: .075, braco: .25, vz: -.66, alvo: .123, aprox: 46, capsula: true, alc: d => 1.2 - d / 60, min: .6, nota: [2, 4, 4] },
  { nome: 'Escopeta', dano: 10, cad: .85, pente: 5, rec: 1.9, esp: .075, balas: 9, som: 'bum', cor: '#ff6b4a', cabeca: 1.3, recuo: 1.4, fala: 'BUM!', decai: 1.6, boca: -.72, luz: .27, mao: [0, -.065, -.36], maoD: .1, braco: .25, vz: -.66, alvo: .09, aprox: 58, alc: d => 1.25 - d / 22, min: .3, nota: [5, 1, 1] },
  { nome: 'Lança-granadas', dano: 72, cad: .95, pente: 4, rec: 2.1, esp: 0, proj: true, som: 'tum', cor: '#a6d84a', cabeca: 1, recuo: 1.1, fala: 'TUM!', decai: 2.4, boca: -.65, luz: .18, mao: [0, -.085, -.36], maoD: .09, braco: .25, vz: -.68, alvo: .2, aprox: 56, nota: [4, 1, 3] },
  { nome: 'Sniper', dano: 90, cad: 1.35, pente: 5, rec: 2.3, esp: .06, luneta: true, som: 'sniper', cor: '#6fd0ff', cabeca: 2, mata: 'vital', recuo: 1.8, fala: 'PEI!', decai: .95, boca: -.98, luz: .24, mao: [0, -.045, -.34], maoD: .1, braco: .24, vz: -.7, alvo: .135, aprox: 20, capsula: true, nota: [5, 1, 5] },
  { nome: 'Faca', dano: 55, cad: .42, pente: Infinity, rec: 0, esp: 0, faca: true, som: 'faca', cor: '#a9bcff', cabeca: 1, recuo: 0, fala: 'ZÁS!', decai: 2.45, boca: -.3, luz: .2, mao: [-.3, -.1, .1], maoD: .05, braco: .38, vz: -.55, nota: [4, 3, 0] },
  { nome: 'Submetralhadora', dano: 8, cad: .064, pente: 35, rec: 1.4, auto: true, esp: .036, som: 'sub', cor: '#ff7ac8', cabeca: 1.4, recuo: .2, fala: 'TRRRÁ!', decai: 12, boca: -.44, luz: .16, mao: [0, -.05, -.25], maoD: .065, braco: .28, vz: -.62, alvo: .114, aprox: 54, capsula: true, alc: d => 1.2 - d / 34, min: .45, nota: [1, 5, 2] },
  { nome: 'Revólver', dano: 48, cad: .52, pente: 6, rec: 1.9, esp: .006, som: 'revolver', cor: '#ffb03a', cabeca: 2.1, mata: 'cab', recuo: 1.1, fala: 'BANG!', decai: 3, boca: -.42, luz: .22, mao: [-.045, -.07, -.01], maoD: .01, braco: .36, vz: -.64, alvo: .135, aprox: 50, nota: [4, 2, 4] }
];
const ACO = '#5a6078/10', ESC = '#2f3240/11', CANO = '#363a4b/10', CLARO = '#a3aac0/10', MAD = '#b5672f/12', MAD2 = '#8a4b24/12', OLIVA = '#74834a/14', LATAO = '#e8b53a/15', ZIG = '#343746/13', CORDAO = '#c4593a/17', DAMASCO = '#b9c4dc/16', FUNDO_ARMA = '#15121f';
function estrela(cor, r) { // clarão de gibi na boca do cano
  const f = (a, b) => { const s = new T.Shape(); for (let i = 0; i < 16; i++) { const q = i * Math.PI / 8, d = i % 2 ? b : a * (i % 4 ? .72 : 1); s[i ? 'lineTo' : 'moveTo'](Math.cos(q) * d, Math.sin(q) * d); } return new T.ShapeGeometry(s); };
  const g = new T.Group(); [[TINTA, 1.16, 1.3, 0], [cor, 1, 1, .004], ['#fffbe0', .55, .6, .008]].forEach(([c, a, b, z]) => { const m = new T.Mesh(f(r * a, r * .42 * b), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.z = z; g.add(m); if (z) { const v = m.clone(); v.position.z = -z; g.add(v); } }); g.visible = false; return g; // colorido dos dois lados
}
const geoArma = [], molde = [], IDX = (i, simples, f) => (i === 5 ? ARMAS.length + f : i) * 2 + (simples ? 1 : 0);
const encurta = (g, sim) => { if (sim) { const p = g.attributes.position, t = g.attributes.tipo; for (let k = 0; k < p.count; k++) if (t.getX(k) === 0 && p.getZ(k) > .12) p.setZ(k, .12 + (p.getZ(k) - .12) * .55); } return g; }; // na mão dos bonecos, coronha curta: o corpo é pequeno e a comprida sairia pelas costas
export function fazArma(i, simples = false, f = 0) { leve = simples; try { return montaArma(i, IDX(i, simples, f), f); } finally { leve = false; } } // f: qual faca
function montaArma(i, im, f) { // as formas de cada arma são feitas na primeira vez; depois só se repetem
  let nm = 0; const H = Math.PI / 2, P = () => new Pecas(), g = new T.Group(), p = {}, ms = molde[im] ||= [], poe = (k, pc, x = 0, y = 0, z = 0) => { const m = new T.Mesh(ms[nm] ||= pc.geo(undefined, false, false, true), matVert); nm++; m.add(new T.Mesh(m.geometry, matContorno)); m.position.set(x, y, z); m.userData.o = m.position.clone(); if (k) p[k] = m; g.add(m); return m; };
  const gatilho = (q, y, z) => q.add(rosca(.036, .009, 14), CANO, 0, y, z, 0, H).add(caixa(.014, .045, .014, .004), CLARO, 0, y + .008, z + .008, .25);
  // enfeites: parafusos e pinos dos dois lados, frisos em fila, trilho em cima e aberturas
  const pinos = (q, x, ...l) => { for (const [y, z, r = .007, c = CLARO] of l) for (const s of [-1, 1]) q.det(tubo(r, .006, r, 12), c, s * x, y, z, 0, 0, H).det(caixaLeve(.002, r * 1.3, .0022, .0005), FUNDO_ARMA, s * (x + .0032), y, z, .7); };
  const frisos = (q, n, dz, w, h, d, c, y, z, rx = 0) => { for (let k = 0; k < n; k++) q.det(caixaLeve(w, h, d, .001), c, 0, y, z + k * dz, rx); };
  const alca = (q, y, z, vao, h, c = CANO, w = .011) => { for (const s of [-1, 1]) q.add(caixa(w, h, .018, .003), c, s * (vao + w) / 2, y - h / 2, z); }; // alça de mira: duas abas com um vão no meio, topo em y
  const trilho = (q, n, y, z, w = .036) => { q.add(caixa(w, .012, n * .02, .003), CANO, 0, y, z); frisos(q, n, .02, w + .004, .008, .011, CANO, y + .008, z - (n - 1) * .01); };
  const fendas = (q, n, dz, x, h, d, y, z) => { for (let k = 0; k < n; k++) for (const s of [-1, 1]) q.det(caixaLeve(.003, h, d, .001), FUNDO_ARMA, s * x, y, z + k * dz); };
  if (i === 0) {
    const c = P().add(caixa(.062, .05, .27, .012), ESC, 0, -.005, -.12).add(caixa(.058, .17, .085, .018), ESC, 0, -.095, -.015, -.2).add(caixa(.064, .11, .05, .01), ZIG, 0, -.095, -.013, -.2); gatilho(c, -.045, -.095); pinos(c, .031, [-.012, -.035], [-.012, -.075, .005]);
    for (const s of [-1, 1]) c.det(tubo(.012, .004, .012, 14), LATAO, s * .0325, -.085, -.012, 0, 0, H).det(caixaLeve(.004, .009, .034, .002), CLARO, s * .032, .012, -.02); frisos(c, 4, .014, .05, .006, .007, FUNDO_ARMA, -.031, -.235); poe('', c); // medalha no cabo, trava e trilho
    const f = P().add(caixa(.066, .062, .3, .012), ACO, 0, 0, 0).add(caixa(.01, .02, .02, .003), '#ffffff', 0, .038, -.13).add(tubo(.02, .03), CANO, 0, .002, -.155, H); alca(f, .048, .125, .019, .022); frisos(f, 6, .011, .0685, .044, .005, CANO, 0, .082, .16); frisos(f, 4, .011, .0685, .03, .005, CANO, -.006, -.125, .16);
    f.det(caixaLeve(.006, .026, .066, .003), LATAO, .031, .014, -.02).det(caixaLeve(.004, .032, .074, .003), FUNDO_ARMA, .0315, .014, -.02).det(caixaLeve(.024, .003, .2, .001), CANO, 0, .031, -.01); for (const s of [-1, 1]) f.det(caixaLeve(.002, .003, .16, .001), FUNDO_ARMA, s * .0332, -.019, -.03).det(bola(.0045, 8), '#8df07a/b', s * .015, .041, .1345); poe('ferrolho', f, 0, .05, -.12);
    poe('carr', P().add(caixa(.044, .16, .06, .01), CLARO, 0, 0, 0, -.2).add(caixa(.062, .022, .088, .008), ESC, 0, -.085, .016, -.2), 0, -.105, -.012);
  } else if (i === 1) {
    const c = P().add(caixa(.07, .1, .34, .015), ACO, 0, .02, -.04).add(caixa(.06, .035, .3, .012), CANO, 0, .082, -.05).add(tubo(.017, .34), CANO, 0, .035, -.52, H).add(tubo(.023, .06), CANO, 0, .035, -.7, H).add(caixa(.075, .075, .24, .022), MAD, 0, .03, -.32).add(caixa(.055, .028, .2, .01), MAD2, 0, .083, -.32)
      .add(caixa(.014, .075, .02, .004), CANO, 0, .083, -.6).add(caixa(.05, .14, .06, .015), MAD2, 0, -.085, .07, -.3).add(caixa(.055, .1, .24, .03), MAD, 0, -.02, .24, .14).add(caixa(.062, .13, .025, .01), ESC, 0, -.04, .365, .14); gatilho(c, -.05, .005); alca(c, .1225, -.02, .024, .03);
    fendas(c, 5, .036, .037, .012, .024, .046, -.392); for (const s of [-1, 1]) c.det(caixaLeve(.004, .006, .22, .002), MAD2, s * .037, .012, -.32).det(caixaLeve(.004, .004, .25, .001), FUNDO_ARMA, s * .0345, .048, -.05).det(caixaLeve(.004, .012, .05, .003), CLARO, s * .036, .002, .06, .25); pinos(c, .035, [-.012, .03], [-.012, -.03], [.03, .1, .006], [-.015, -.18, .006]); pinos(c, .028, [-.02, .29, .009, LATAO], [-.02, .19, .006, LATAO]);
    c.add(caixa(.079, .08, .016, .006), CANO, 0, .03, -.205).add(caixa(.079, .08, .016, .006), CANO, 0, .03, -.436).det(rosca(.014, .0035, 12), CLARO, 0, -.024, -.436, 0, H).det(rosca(.014, .0035, 12), CLARO, 0, -.082, .3, 0, H); frisos(c, 7, .016, .046, .006, .008, FUNDO_ARMA, .1, -.17); for (let k = 0; k < 3; k++) c.det(tubo(.0245, .006), FUNDO_ARMA, 0, .035, -.716 + k * .015, H); c.det(caixaLeve(.009, .008, .012, .002), '#ffb347/b', 0, .119, -.6); poe('', c);
    poe('ferrolho', P().add(caixa(.05, .018, .03, .006), CLARO, 0, 0, 0).det(caixaLeve(.012, .024, .07, .003), FUNDO_ARMA, -.012, 0, 0).det(caixaLeve(.013, .016, .06, .003), LATAO, -.0105, 0, .003), .045, .055, -.06);
    const m = P().add(caixa(.046, .11, .085, .012), CANO, 0, -.04, 0, .12).add(caixa(.046, .1, .083, .012), CANO, 0, -.125, -.022, .38).add(caixa(.05, .02, .09, .006), CLARO, 0, -.175, -.042, .38); for (const z of [-.02, .008]) m.det(caixaLeve(.05, .075, .008, .003), ACO, 0, -.045, z, .12).det(caixaLeve(.05, .08, .008, .003), ACO, 0, -.123, z - .022, .38); poe('carr', m, 0, -.03, -.13);
  } else if (i === 2) {
    const c = P().add(caixa(.072, .1, .26, .018), ACO, 0, .015, -.02).add(tubo(.027, .56), CANO, 0, .042, -.42, H).add(tubo(.024, .46), ACO, 0, -.012, -.37, H).add(tubo(.03, .03), CANO, 0, -.012, -.6, H).add(bola(.012, 8), '#ffd23f/b', 0, .078, -.68).add(caixa(.05, .1, .09, .02), MAD2, 0, -.06, .11, .5).add(caixa(.055, .1, .26, .03), MAD, 0, -.045, .24, .2).add(caixa(.062, .125, .026, .01), ESC, 0, -.075, .365, .2); gatilho(c, -.05, .03);
    for (const s of [-1, 1]) { c.det(caixaLeve(.004, .03, .1, .003), LATAO, s * .0365, .03, -.03).det(caixaLeve(.003, .042, .06, .002), ZIG, s * .027, -.062, .115, .5); for (let k = 0; k < 4; k++) c.det(tubo(.0095, .042, .0095, 12), k % 2 ? '#ff4d4d/3' : '#ff8a5c/3', s * .043, -.012, .005 + k * .023, 0).det(tubo(.0102, .009, .0102, 12), LATAO, s * .043, -.035, .005 + k * .023); c.det(caixaLeve(.007, .03, .1, .002), CANO, s * .038, -.014, .04); } // cartuchos de reserva presos na lateral
    pinos(c, .036, [.045, -.12], [.045, .08, .006], [-.015, -.12, .006]); pinos(c, .0275, [-.045, .3, .008, LATAO]); frisos(c, 16, .03, .012, .008, .012, CANO, .073, -.66); c.add(rosca(.03, .005, 16), CANO, 0, .042, -.69).add(caixa(.02, .06, .018, .005), CANO, 0, .016, -.615); alca(c, .088, -.1, .026, .03); poe('', c);
    const b = P().add(caixa(.082, .072, .19, .02), MAD, 0, 0, 0); for (let k = 0; k < 7; k++) b.det(caixaLeve(.086, .06, .009, .003), MAD2, 0, -.004, -.066 + k * .022); if (leve) for (const z of [-.045, 0, .045]) b.add(caixa(.086, .076, .014, .004), MAD2, 0, 0, z); poe('bomba', b, 0, -.012, -.36);
    const s = poe('cart', P().add(tubo(.02, .07), '#ff4d4d/3', 0, 0, 0, H).add(tubo(.021, .02), LATAO, 0, 0, .04, H), 0, -.06, -.06); s.visible = false;
  } else if (i === 4) {
    const c = P().add(caixa(.062, .075, .34, .018), OLIVA, 0, 0, -.04).add(caixa(.055, .06, .3, .02), OLIVA, 0, -.005, -.33).add(tubo(.019, .6), CANO, 0, .042, -.6, H).add(tubo(.028, .09), ACO, 0, .042, -.92, H).add(caixa(.05, .05, .3, .012), ACO, 0, .045, -.06)
      .add(tubo(.028, .3), CANO, 0, .135, -.08, H).add(tubo(.046, .11, .034), CANO, 0, .135, -.26, -H).add(tubo(.04, .09, .032), CANO, 0, .135, .1, H).add(tubo(.036, .012), '#6fd0ff/b', 0, .135, -.318, H).add(tubo(.031, .012), '#6fd0ff/b', 0, .135, .148, H).add(tubo(.016, .04), CLARO, 0, .172, -.08).add(caixa(.024, .06, .03, .006), CANO, 0, .09, -.17).add(caixa(.024, .06, .03, .006), CANO, 0, .09, .02)
      .add(caixa(.05, .12, .06, .018), OLIVA, 0, -.075, .1, -.35).add(caixa(.055, .1, .27, .03), OLIVA, 0, -.035, .27, .1).add(caixa(.05, .035, .15, .014), MAD, 0, .03, .25).add(caixa(.062, .13, .026, .01), ESC, 0, -.05, .41, .1); for (const l of [-1, 1]) c.add(tubo(.009, .2), CANO, l * .05, -.1, -.45, .2, 0, l * .45); gatilho(c, -.05, .03);
    c.det(rosca(.0465, .004, 22), LATAO, 0, .135, -.2, 0).det(rosca(.0405, .004, 20), LATAO, 0, .135, .06).det(tubo(.02, .02, .02, 16), LATAO, 0, .172, -.08).add(tubo(.018, .03), CLARO, .032, .135, -.08, 0, 0, H); frisos(c, 8, .009, .0835, .004, .004, FUNDO_ARMA, .135, .07); for (let k = 0; k < 4; k++) c.det(tubo(.0292, .007), FUNDO_ARMA, 0, .042, -.952 + k * .018, H); for (let k = 0; k < 9; k++) c.det(rosca(.0195, .0022, 14), ACO, 0, .042, -.5 - k * .04);
    for (const s of [-1, 1]) { c.det(caixaLeve(.003, .07, .034, .002), ZIG, s * .0255, -.078, .102, -.35).det(caixaLeve(.003, .004, .26, .001), '#4c5732/14', s * .0282, -.012, -.33).det(caixaLeve(.003, .022, .05, .002), '#ffd23f/14', s * .0285, -.034, .3, .1); for (let k = 0; k < 3; k++) c.det(caixaLeve(.0034, .023, .007, .001), FUNDO_ARMA, s * .0287, -.034, .285 + k * .015, .5); } pinos(c, .031, [-.01, -.17], [-.01, .06], [.02, -.02, .006]); pinos(c, .0125, [.095, -.17, .005], [.095, .02, .005]); poe('', c); // faixa de aviso na coronha
    poe('ferrolho', P().add(tubo(.014, .1), CLARO, 0, 0, 0, H).add(tubo(.009, .07), CLARO, .035, -.012, .02, 0, 0, H - .35).add(bola(.02, 10), ZIG, .072, -.026, .02), .02, .05, .06);
    const m = P().add(caixa(.045, .09, .1, .012), CANO, 0, -.03, 0).add(caixa(.05, .016, .106, .005), ESC, 0, -.073, 0); for (const z of [-.028, 0, .028]) m.det(caixaLeve(.049, .06, .008, .003), ACO, 0, -.03, z); poe('carr', m, 0, -.04, -.12);
  } else if (i === 5) {
    Object.assign(p, montaFaca(f, { T, TINTA, P, poe, p, bola, tubo, rosca, caixa, caixaLeve, leve, C: { ACO, ESC, CLARO, MAD, MAD2, LATAO, ZIG, CORDAO, DAMASCO } }));
  } else if (i === 6) {
    const c = P().add(caixa(.066, .1, .3, .018), ESC, 0, .02, -.06).add(tubo(.032, .15), ACO, 0, .035, -.27, H).add(tubo(.018, .08), CANO, 0, .035, -.38, H).add(caixa(.05, .14, .065, .016), ESC, 0, -.09, .045, -.2).add(caixa(.052, .06, .07, .012), ACO, 0, -.045, -.16).add(tubo(.01, .2), CLARO, 0, .045, .18, H).add(caixa(.03, .12, .02, .006), CLARO, 0, 0, .28); gatilho(c, -.05, -.02);
    trilho(c, leve ? 6 : 9, .076, -.06, .03); c.add(caixa(.011, .035, .02, .003), CLARO, 0, .0965, -.15).det(caixaLeve(.007, .007, .021, .002), '#ff7ac8/b', 0, .111, -.149).add(caixa(.036, .125, .012, .004), ZIG, 0, 0, .296); alca(c, .113, .03, .022, .034, CLARO);
    for (const s of [-1, 1]) { c.add(caixa(.008, .05, .17, .003), '#ff7ac8/14', s * .032, .022, -.075).det(caixaLeve(.003, .07, .036, .002), ZIG, s * .0255, -.09, .046, -.2); for (let k = 0; k < 2; k++) c.det(caixaLeve(.003, .007, .13, .001), '#fff6e6/14', s * .0365, .013 + k * .016, -.075); for (let k = 0; k < 4; k++) c.det(tubo(.0065, .003, .0065, 10), FUNDO_ARMA, s * .0315, .035, -.318 + k * .028, 0, 0, H); } // chapa rosa listrada e furos do cano
    pinos(c, .033, [-.018, .03], [-.018, -.03, .006], [.05, .07, .006]); for (let k = 0; k < 2; k++) c.det(tubo(.019, .006), FUNDO_ARMA, 0, .035, -.4 + k * .016, H); poe('', c);
    const m = P().add(caixa(.036, .22, .05, .01), ACO, 0, -.07, 0).add(caixa(.042, .02, .056, .006), CLARO, 0, -.185, 0); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) m.det(tubo(.0055, .003, .0055, 10), LATAO, s * .0178, -.035 - k * .03, 0, 0, 0, H); poe('ferrolho', P().add(caixa(.03, .02, .035, .006), LATAO), .04, .045, -.1); poe('carr', m, 0, -.06, -.16);
  } else if (i === 7) {
    const c = P().add(caixa(.04, .1, .16, .014), CLARO, 0, .02, -.04).add(tubo(.022, .24), CLARO, 0, .045, -.27, H).add(caixa(.018, .025, .24, .005), CLARO, 0, .075, -.26).add(caixa(.026, .03, .19, .01), CLARO, 0, .012, -.24).add(caixa(.01, .05, .03, .003), '#ff4d4d/14', 0, .11, -.36).add(caixa(.046, .16, .075, .024), MAD, 0, -.085, .045, -.35); gatilho(c, -.04, -.02); alca(c, .134, -.1, .02, .07, CLARO, .009);
    fendas(c, 5, .036, .0095, .009, .02, .076, -.345); for (const s of [-1, 1]) { c.det(tubo(.013, .004, .013, 16), LATAO, s * .024, -.06, .036, 0, 0, H).det(bola(.007, 8), '#fff6e6/15', s * .025, -.06, .036).det(caixaLeve(.003, .062, .045, .002), '#6b3a1c/13', s * .0225, -.108, .054, -.35).det(caixaLeve(.002, .003, .15, .001), '#6a7088/10', s * .0131, .014, -.24); for (let k = 0; k < 3; k++) c.det(rosca(.011 + k * .005, .0013, 14), '#6a7088/10', s * .0205, .035, -.005 - k * .022, 0, H); } // gravação em arabesco
    pinos(c, .02, [.0, -.1, .006], [-.012, .02, .006]); c.add(caixa(.05, .022, .08, .009), LATAO, 0, -.158, .074, -.35).det(rosca(.0225, .003, 18), CANO, 0, .045, -.385); poe('', c);
    poe('cao', P().add(caixa(.016, .05, .022, .005), CANO, 0, .012, 0, .4).det(caixaLeve(.018, .012, .02, .003), ZIG, 0, .034, .012, .4), 0, .075, .035);
    const t = P().add(tubo(.052, .1, .052, 18), ACO, 0, 0, 0, H); for (let k = 0; k < 6; k++) t.add(tubo(.013, .106), LATAO, Math.cos(k * 1.047) * .034, Math.sin(k * 1.047) * .034, 0, H).det(tubo(.0095, .07, .0095, 10), FUNDO_ARMA, Math.cos(k * 1.047 + .52) * .0475, Math.sin(k * 1.047 + .52) * .0475, -.018, H); t.det(rosca(.0525, .003, 22), CANO, 0, 0, .04); poe('tambor', t, 0, .025, -.07);
  } else {
    const c = P().add(caixa(.075, .07, .3, .015), OLIVA, 0, .1, -.06).add(tubo(.05, .43), CANO, 0, .045, -.375, H).add(tubo(.06, .05), ACO, 0, .045, -.6, H).add(caixa(.05, .13, .06, .015), ESC, 0, -.085, .09, -.3).add(caixa(.05, .1, .05, .015), ZIG, 0, -.045, -.36, .1).add(caixa(.055, .085, .22, .025), OLIVA, 0, 0, .23, .1).add(caixa(.062, .12, .026, .01), ESC, 0, -.015, .345, .1).add(caixa(.075, .1, .05, .01), OLIVA, 0, .03, .1).add(caixa(.014, .07, .025, .004), CANO, 0, .163, -.12); gatilho(c, -.04, .035); alca(c, .199, .05, .026, .07);
    for (const z of [-.24, -.31, -.42, -.49]) c.add(rosca(.0505, .005, leve ? 14 : 24), ACO, 0, .045, z); c.add(rosca(.0515, .006, leve ? 14 : 24), '#ffd23f/14', 0, .045, -.545); for (let k = 0; k < 10; k++) c.det(caixaLeve(.014, .004, .02, .001), FUNDO_ARMA, Math.sin(k * .628) * .0605, .045 + Math.cos(k * .628) * .0605, -.6, 0, 0, -k * .628);
    for (const s of [-1, 1]) { c.det(caixaLeve(.003, .07, .034, .002), ZIG, s * .0255, -.088, .092, -.3).det(caixaLeve(.003, .026, .13, .002), '#ffd23f/14', s * .038, .1, -.09); for (let k = 0; k < 5; k++) c.det(caixaLeve(.0034, .027, .011, .001), FUNDO_ARMA, s * .0383, .1, -.143 + k * .027, .5); } pinos(c, .0375, [.115, .06], [.02, .1], [.115, -.18]); frisos(c, 5, .02, .05, .006, .01, CANO, .137, -.05); c.det(caixaLeve(.01, .012, .01, .002), '#8df07a/b', 0, .195, -.12); poe('', c); // faixa zebrada de perigo
    const t = P().add(tubo(.105, .17, .105, 20), ACO, 0, 0, 0, H).add(rosca(.105, .012), CANO, 0, 0, -.08).add(rosca(.105, .012), CANO, 0, 0, .08); for (let k = 0; k < 6; k++) { const a = k * 1.047; t.add(tubo(.026, .19), k % 2 ? LATAO : '#c9d86a/14', Math.cos(a) * .066, Math.sin(a) * .066, 0, H).det(caixaLeve(.026, .012, .1, .003), CANO, Math.cos(a + .52) * .104, Math.sin(a + .52) * .104, 0, 0, 0, a + .52 - H).det(tubo(.009, .194, .009, 10), CLARO, Math.cos(a) * .066, Math.sin(a) * .066, 0, H); } poe('tambor', t, 0, .025, -.1);
  }
  const b = ARMAS[i].boca;
  if (i === 5) g.add(p.clarao, p.risco);
  else { p.clarao = estrela(ARMAS[i].cor, ARMAS[i].luz); p.clarao.position.set(0, i ? .038 : .05, b); g.add(p.clarao); }
  const nos = [g, ...Object.values(p)], pais = nos.map((o, k) => k ? Math.max(0, nos.indexOf(o.userData.pai)) : -1), u = new Unido(nos, pais, geoArma[im] ||= encurta(juntaPecas(nos, {}, true), leve && ARMAS[i].braco < .3), null, true), geo = u.malha.geometry;
  if (!geo.boundingSphere) { const x = new T.Box3(), v = new T.Vector3(), t = geo.attributes.tipo, fora = [p.clarao, p.risco, p.cart].map(o => nos.indexOf(o)), lugar = nos.map((o, k) => { const q = new T.Vector3(); for (; k > 0; k = pais[k]) q.add(nos[k].position); return q; }); for (let k = 0; k < t.count; k++) { const q = t.getX(k); if (!fora.includes(q)) x.expandByPoint(v.fromBufferAttribute(geo.attributes.position, k).add(lugar[q])); } geo.boundingBox = x; geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0, b / 2), .9); }
  const r = new T.Group(); r.add(u.malha, u.borda); u.poe(); r.userData = { p, u, boca: new T.Vector3(0, .04, b), n: i, f }; return r;
}
// tiro: 1 no disparo e cai a 0. rec: 0..1 durante a recarga, -1 fora dela. Devolve onde a mão esquerda deve ir.
const rampa = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
export function animaArma(g, tiro, rec, mao, brilho = 1, pose = null, golpe = 0, curso = 1) { // pose e golpe: só da faca, saídos de Punho. curso: quanto o carregador se afasta; menor nos bonecos, que têm braço curto
  const { p, n } = g.userData; if (n === 5) { if (pose) mexeFaca(g, pose, tiro, golpe); if (mao) mao.set(...ARMAS[5].mao); return g.userData.u.poe(); }
  const vai = rec < 0 ? 0 : rampa(rec, .12, .3) - rampa(rec, .5, .68), puxa = rec < 0 ? 0 : rampa(rec, .76, .84) - rampa(rec, .88, .95);
  const giraF = n === 4 ? Math.max(puxa, Math.sin(Math.PI * rampa(1 - tiro, .3, .8))) : Math.max(tiro > .25 ? tiro : 0, puxa);
  if (p.ferrolho) { p.ferrolho.position.z = p.ferrolho.userData.o.z + giraF * (n ? .1 : .085); if (n === 4) p.ferrolho.rotation.z = Math.min(1, giraF * 2) * 1.1; }
  if (p.cao) p.cao.rotation.x = tiro > .8 ? -.5 : Math.sin(Math.PI * rampa(1 - tiro, .3, 1)) * .5;
  if (p.carr) { p.carr.position.copy(p.carr.userData.o); p.carr.position.y -= vai * .42 * curso; p.carr.position.x -= vai * .05; p.carr.rotation.z = -vai * .5; p.carr.visible = vai < .98; }
  const bomba = rec >= 0 ? puxa : Math.sin(Math.PI * rampa(1 - tiro, .3, .95)); if (p.bomba) p.bomba.position.z = p.bomba.userData.o.z + bomba * .13;
  if (p.cart) { const c = rec < 0 ? 0 : rampa(rec, .1, .72) * 3 % 1; p.cart.visible = rec > .1 && rec < .72; p.cart.position.set(0, -.2 + c * .15, -.08); }
  if (p.tambor) { p.tambor.rotation.z = -Math.floor(tiro * 0 + (g.userData.giro || 0)) * 1.047 - (tiro > 0 ? (1 - tiro) * 1.047 : 0) + (rec >= 0 ? -rampa(rec, .15, .85) * Math.PI * 4 : 0); p.tambor.position.x = p.tambor.userData.o.x - vai * (n === 7 ? .07 : .12); }
  p.clarao.visible = tiro > (n === 4 ? .93 : n === 2 ? .85 : .72); if (p.clarao.visible) { p.clarao.rotation.z = Math.floor(tiro * 40) * 1.3; p.clarao.scale.setScalar((.6 + tiro * .6) * brilho); }
  if (mao) {
    mao.set(...ARMAS[n].mao); if (n === 2) mao.z += bomba * .13;
    if (rec >= 0) { const k = n === 2 ? rampa(rec, .02, .1) - rampa(rec, .72, .78) : rampa(rec, .02, .12) - rampa(rec, .68, .76); const q = n === 2 ? [0, p.cart.position.y - .03, -.08] : p.tambor ? [-.16 - vai * .08, 0, -.1] : [-.02, p.carr.position.y - .1, p.carr.position.z]; mao.x += (q[0] - mao.x) * k; mao.y += (q[1] - mao.y) * k; mao.z += (q[2] - mao.z) * k; }
  }
  g.userData.u.poe();
}

// ---------- cabelos ----------
// Pano fino que segue uma superfície: f(u, v) dá o ponto, com u da direita para a esquerda de quem veste e v de baixo para cima.
export const pano = (f, nu = 8, nv = 4) => {
  const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu * 2 - 1, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i, c = k + nu + 1; ix.push(k, c, k + 1, k + 1, c, c + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
// Manga acolchoada: cano de raio r0 (embaixo) a r1 com n gomos.
export const gomos = (r0, r1, h, n, alto = .011, lados = 14) => new T.LatheGeometry(Array.from({ length: n * 4 + 1 }, (_, i) => { const v = i / n / 4; return new T.Vector2(r0 + (r1 - r0) * v + Math.abs(Math.sin(v * n * Math.PI)) * alto, (v - .5) * h); }), lados);
const CAB_RUA = ['#2a1c22', '#6b3f22', '#2a1c22', '#a8562a', '#2a1c22', '#2a1c22'], PRETO = '#2b2836';
const naBola = (a, y, r) => { const q = Math.sqrt(Math.max(0, r * r - y * y)); return [Math.sin(a) * q, y, -Math.cos(a) * q]; };
function cabeloRua(i) {
  if (i === 5) return fazCabelo(2);
  const p = new Pecas(), c = CAB_RUA[i], n = leve ? 14 : 26, calota = (r = .355, a = 1.6, rx = .5) => p.add(new T.SphereGeometry(r, 22, 10, 0, Math.PI * 2, 0, a), c, 0, .012, .012, rx);
  if (i < 2) for (const s of [-1, 1]) p.add(mecha(.045, .16, 0), c, s * .322, .06, -.07, Math.PI);
  if (i === 0) { // aba para trás, tira de ajuste na testa
    calota(); p.add(new T.SphereGeometry(.375, 24, 10, 0, Math.PI * 2, 0, 1.33), '@1', 0, .045, .01, .2, 0, .04).add(tubo(.25, .028, .25, 24), PRETO, 0, .055, .31, .32, 0, .04, 1, 1, .95).add(bola(.03), PRETO, .0, .42, .07);
    const furo = (x, y, r = .388) => { const z = -Math.sqrt(r * r - x * x - (y - .045) ** 2) + .01; return [x, y, z]; }; // meia-lua do ajuste, colada na curva da copa
    p.add(pano((u, v) => furo(u * .1 * Math.sqrt(1 - (v * .98) ** 2), .19 + v * .085, .38), 6, 6), c); p.add(pano((u, v) => { const t = (1 - u) * Math.PI / 2, q = .096 + v * .026; return furo(Math.cos(t) * q, .19 + Math.sin(t) * q * .88, .384); }, 14, 1), PRETO);
    p.add(pano((u, v) => furo(u * .125, .172 + v * .024, .39), 6, 1), PRETO);
  }
  if (i === 1) { // touca com a barra dobrada
    calota(); p.add(new T.SphereGeometry(.375, 24, 12, 0, Math.PI * 2, 0, 1.3), PRETO, 0, .05, .03, .22, 0, 0, 1, 1.12, 1); for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7; p.add(pano((u, v) => { const t = .12 + v * 1.1, b = a + u * .03 / Math.sin(t), r = .379; return [Math.sin(b) * Math.sin(t) * r, Math.cos(t) * r * 1.12, -Math.cos(b) * Math.sin(t) * r]; }, 1, 6), '#4a4660', 0, .05, .03, .22); }
    p.add(tubo(.368, .115, .362, n), '@1', 0, .185, .012, .2).add(caixa(.075, .06, .02, .008), '#ffcc3d', .1, .222, -.36, .2, -.27);
  }
  if (i === 2) { // máscara de lã que cobre a cabeça toda, só com a abertura dos olhos
    const R = .362, E = .82, y0 = -.035, y1 = .215, f = (h, s = 1) => p.add(h, s === 1 ? PRETO : s), esf = (u0, u1, v0, v1, r = R, nu = n, nv = 6) => pano((u, v) => naBola(u0 + (u1 - u0) * (u + 1) / 2, r * Math.sin(v0 + (v1 - v0) * v), r), nu, nv), g = y => Math.asin(y / R);
    f(esf(-Math.PI, Math.PI, g(y1), Math.PI / 2)); f(esf(-Math.PI, Math.PI, -Math.PI / 2, g(y0))); f(esf(E, Math.PI * 2 - E, g(y0), g(y1), R, n, 4));
    for (const [u0, u1, v0, v1] of [[-E, E, g(y0) - .035, g(y0) + .035], [-E, E, g(y1) - .035, g(y1) + .035], [-E - .04, -E + .035, g(y0), g(y1)], [E - .035, E + .04, g(y0), g(y1)]]) f(esf(u0, u1, v0, v1, R + .007, 12, 2), '@1');
    for (let k = -2; k <= 2; k++) f(esf(k * .13 - .014, k * .13 + .014, -.62, -.36, R + .005, 1, 2), '#fff6e6'); // costura na boca, igual à da máscara do Pipoquinho
  }
  if (i === 3) { // capuz da blusa na cabeça
    calota(.352, 1.45, .3);
    const cap = (t, b, r = .425) => [Math.sin(t) * Math.cos(b) * r * .98, Math.sin(t) * Math.sin(b) * r * 1.04 + .015, -Math.cos(t) * r + .035 + Math.max(0, Math.sin(b)) * Math.sin(t) * .03]; p.add(pano((u, v) => cap(1.0 + v * (Math.PI - 1.0), -u * Math.PI), n, 9), '@1').add(pano((u, v) => cap(.95 + v * .13, -u * Math.PI, .438), n, 1), '@2');
  }
  if (i === 4) { // trancinhas rentes, da testa à nuca
    calota(.347, 1.42, .34); for (let k = 0; k < 7; k++) { const x = (k - 3) * .094, q = Math.sqrt(.352 ** 2 - x * x); for (let e = 0; e < 12; e++) { const t = -.82 + e * .245, solta = Math.max(0, e - 9); p.add(bola(.034 - e * .0008, 8), e === 11 && k % 2 ? '#ffcc3d' : c, x, .012 + Math.cos(t) * q - (solta ? solta * .012 : 0), .012 + Math.sin(t) * q + solta * .012, t, 0, 0, 1, .75, 1.25); } }
  }
  return p.malha();
}
const CAB = ['#5a2f1c', '#ff5ca8', '#2a1c22', '#e0893a', '#6b3f22', '#f2cf6b'];
function fazCabelo(i, corRoupa = '@1') { // cabeça centrada em 0, raio .34, rosto em -Z
  const p = new Pecas(), c = CAB[i], c2 = '#' + new T.Color(c).lerp(new T.Color('#ffb070'), .16).getHexString(), calota = (cor, r = .352, a = 1.35, rx = .32) => p.add(new T.SphereGeometry(r, 22, 10, 0, Math.PI * 2, 0, a), cor, 0, .012, .012, rx);
  const tufo = (r, h, x, y, z, rx, ry, rz, cor = c, curva = .35) => p.add(mecha(r, h, curva), cor, x, y, z, rx, ry, rz);
  if (i === 0) {
    p.add(bola(.358, 24), c, 0, .1, .072, 0, 0, 0, 1.02, .84, .93); // topete para o lado, mechas curvas e nuca
    for (const [x, y, z, r, h, rx, rz, k] of [[-.23, .2, -.2, .11, .27, -.75, .75, 0], [-.1, .27, -.25, .13, .33, -.85, .3, 1], [.06, .29, -.25, .14, .36, -.8, -.25, 0], [.21, .22, -.2, .11, .27, -.7, -.8, 1], [0, .36, -.05, .15, .36, -.25, .12, 0], [-.18, .32, .02, .14, .32, -.1, .6, 0], [.18, .33, .02, .14, .33, -.1, -.55, 0], [-.06, .34, .16, .14, .32, .5, .2, 1], [.12, .3, .2, .13, .3, .7, -.35, 0], [-.2, .2, .22, .12, .26, 1.1, .6, 0], [.25, .14, .2, .12, .25, 1.1, -.8, 0], [0, .16, .32, .14, .26, 1.5, 0, 0], [-.13, -.04, .3, .1, .22, 2.3, .3, 0], [.13, -.04, .3, .1, .22, 2.3, -.3, 0], [-.33, .02, -.08, .06, .2, Math.PI, 0, 0], [.33, .02, -.08, .06, .2, Math.PI, 0, 0]]) tufo(r, h * .88, x, y, z, rx, 0, rz, k ? c2 : c);
  }
  if (i === 1) { calota('#5a3550', .346); for (let k = 0; k < 7; k++) { const a = -1.05 + k * .38; tufo(.1, .4 - Math.abs(k - 2.4) * .035, 0, Math.cos(a) * .3, Math.sin(a) * .3, a + .1, 0, 0, c, .45); tufo(.055, .3 - Math.abs(k - 2.4) * .03, (k % 2 ? .05 : -.05), Math.cos(a + .1) * .31, Math.sin(a + .1) * .31, a + .2, 0, k % 2 ? -.2 : .2, '#ffa6d0', .45); } }
  if (i === 2) { calota(c, .355, 1.4, .4); for (let k = 0; k < 30; k++) { const y = 1 - k / 30 * 1.25, r = Math.sqrt(1 - y * y), a = k * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z < -.45 && y < .62) continue; p.add(bola(.14, 9), k % 5 === 1 ? '#45303a' : c, x * .37, y * .38 + .06, z * .37 + .03); } }
  if (i === 3) { calota(c, .355, 1.42, .38); for (const s of [-1, 1]) { tufo(.055, .27, s * .315, .1, -.1, Math.PI - .1, 0, s * .06, c2, -.2); } p.add(bola(.15, 14), c, .13, .22, -.21, 0, 0, -.5, 1.25, .7, .7).add(bola(.12, 14), c, -.14, .24, -.2, 0, 0, .4, 1.1, .7, .7).add(rosca(.06, .025), '#ffd23f', 0, .16, .37, .5).add(bola(.11, 14), c, 0, .1, .47, .5, 0, 0, 1, 1.3, 1).add(new T.ConeGeometry(.1, .36, 10), c, 0, -.12, .5, Math.PI + .15); }
  if (i === 4) { calota(c, .35, 1.75, .5); for (const s of [-1, 1]) { tufo(.06, .16, s * .31, .02, -.1, Math.PI, 0, 0, c2); for (let k = 0; k < 2; k++) tufo(.09, .2, s * (.09 + k * .13), -.02, .29 - k * .06, 2.5, 0, s * -.2, k ? c2 : c); } p.add(new T.SphereGeometry(.366, 22, 10, 0, Math.PI * 2, 0, 1.25), corRoupa, 0, .035, 0, .06).add(tubo(.24, .03, .24, 22), corRoupa, 0, .15, -.27, .16, 0, 0, 1, 1, .95).add(bola(.03), '#fff6e6', 0, .405, 0).add(caixa(.12, .09, .02, .008), '#fff6e6', 0, .26, -.262, -.75); }
  if (i === 5) { calota(c, .35, 1.8, .5); p.add(new T.SphereGeometry(.375, 22, 12, 0, Math.PI * 2, 0, 1.3), corRoupa, 0, .03, .01, .2, 0, 0, 1, 1.1, 1).add(rosca(.345, .055, 26), '#fff6e6', 0, .14, -.01, Math.PI / 2 + .2).add(bola(.09), '#fff6e6', 0, .47, .08); for (const s of [-1, 1]) { p.add(bola(.09), c, s * .3, -.08, .06, 0, 0, 0, .6, 1.6, .9); tufo(.07, .3, s * .3, .08, -.1, Math.PI - .1, 0, s * -.1, c2, .2); tufo(.08, .2, s * .17, .16, -.3, Math.PI * .75, 0, s * .9, c, .2); } }
  return p.malha();
}

// ---------- gângster de rua ----------
const perfilJ = [[.181, -.03], [.178, .1], [.176, .22], [.18, .32], [.158, .4], [.105, .45]], perfilC = [[.168, -.09], [.15, 0], [.132, .15], [.14, .3], [.128, .38], [.07, .45]], FUNDO = .86, ABRE = .5; // jaqueta e camiseta: raio em cada altura, achatado na frente e atrás. ABRE: abertura da jaqueta
const raioT = (l, y) => { let i = 1; while (i < l.length - 1 && l[i][1] < y) i++; const [a, b] = l[i - 1], [c, d] = l[i]; return a + (c - a) * (y - b) / (d - b); };
const noTronco = (l, a, y, f = .004) => { const r = raioT(l, y) + f; return [Math.sin(a) * r, y, -Math.cos(a) * r * FUNDO]; };
const gomo = y => Math.abs(Math.sin((y + .03) / .48 * 5 * Math.PI)) * .017;
const naBandana = (u, v, f = 0) => { // lenço dobrado em triângulo: sobe no nariz e termina em ponta no peito
  const a = u * 1.38, topo = -.02 + .05 * Math.exp(-(a * a) / .02), pe = -.16 - .27 * (1 - Math.abs(u)), y = pe + (topo - pe) * v, r = (y > -.19 ? Math.sqrt(.37 * .37 - y * y) : .3175 + (y + .19) * .12) + f + Math.sin(a * 8) * .007 * (1 - v);
  return [Math.sin(a) * r, y, -Math.cos(a) * r];
};
// ---------- boneco ----------
export const PELES = ['#ffd9b8', '#f2b184', '#cf8f5e', '#9a6038', '#6b4128'];
const escurece = (c, f) => new T.Color(c).multiplyScalar(f), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const gTronco = suavizar(new T.LatheGeometry([[0, 0], [.17, 0], [.215, .03], [.225, .1], [.205, .24], [.175, .34], [.11, .4], [0, .41]].map(a => new T.Vector2(...a)), 22).toNonIndexed());
const osso = (a, b) => suavizar(new T.CylinderGeometry(b, a, 1, 14, 1, true).toNonIndexed()); // a = começo, b = fim
const gomoG = (a, b) => suavizar(gomos(a, b, 1, 3).toNonIndexed()), gBracoG = [gomoG(.066, .06), gomoG(.06, .054), bola(.074, 14)], gPernaG = [osso(.086, .08), osso(.08, .076), bola(.088, 14)], gCotG = bola(.0615, 14), gJoelhoG = bola(.0805, 14);
const gBraco = [osso(.088, .072), osso(.072, .062), bola(.09, 14)], gJunta = bola(.0725, 14), gPerna = [osso(.108, .088), osso(.088, .078), bola(.11, 14)], gJoelho = bola(.0885, 14);
const olhoB = new T.MeshBasicMaterial({ color: '#fff' }), olhoP = new T.MeshBasicMaterial({ color: TINTA }), brilho = new T.MeshBasicMaterial({ color: '#fff' });
const eixoY = V(0, 1, 0), t1 = V(), t2 = V(), t3 = V(), mE = V(), perto = V(-.05, -.045, -.05); // perto: junto do gatilho, o ponto da arma mais fácil para a mão esquerda
class Membro { // dois ossos com cotovelo/joelho resolvido por IK. comprido: tamanho real do osso, que é desenhado com 1 e esticado
  constructor(pai, geo, junta, mat, L) { this.L = L; [this.a, this.b, this.j, this.o] = [geo[0], geo[1], junta, geo[2]].map(g => peca(g, mat, 0, 0, 0, matJunta)); this.a.comprido = this.b.comprido = L; pai.add(this.a, this.b, this.j, this.o); }
  osso(m, a, b) { t3.subVectors(b, a); const l = t3.length() || .001; m.position.copy(a).addScaledVector(t3, .5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(eixoY, t3.divideScalar(l)); }
  liga(a, b, dobra) { t1.subVectors(b, a); let d = t1.length(); const m = this.L * 2; t1.divideScalar(d || 1); const h = d < m ? Math.sqrt(this.L * this.L - d * d / 4) : 0; t2.copy(dobra).addScaledVector(t1, -dobra.dot(t1)).normalize(); this.j.position.copy(a).addScaledVector(t1, d / 2).addScaledVector(t2, h); this.o.position.copy(a); this.osso(this.a, a, this.j.position); this.osso(this.b, this.j.position, b); }
}
const dobraJ = V(0, 0, -1), dobraD = V(.8, -.8, .2), dobraE = V(-.8, -.8, .2);

const tOrelha = { pal: 3, escuro: .72 };
const tinta = pal => ({ pal }), matMasc = toon('#2f3142', { side: T.DoubleSide }), matTenis = toon('#fff6e6'), matDobra = toon('#50546c'), matBand = toon('#24222f', { side: T.DoubleSide }), matPreto = toon(PRETO), matOuro = toon('#ffcc3d'), matPalp = new T.MeshBasicMaterial({ color: TINTA }), geoCorpo = []; // tinta(n): cor n da paleta de cada boneco
export class Boneco {
  constructor(cor, visual = 0, molde = false, cabelo = 0) { // molde: só para gerar a malha do corpo 'visual'
    const G = molde && visual === 1;
    this.raiz = new T.Group(); this.eixo = new T.Group(); this.suporte = new T.Group(); this.raiz.add(this.suporte); // eixo guarda a pose e não é desenhado; a arma vai no suporte
    const cp = this.corpo = new T.Group(); cp.position.y = .4; this.eixo.add(cp);
    if (G) this.jaqueta(cp, cabelo); else this.moletom(cp);
    // cabeça
    const cb = this.cabeca = new T.Group(); cb.position.y = .68; cp.add(cb);
    const rosto = peca(bola(.34, 28), tinta(3)); rosto.scale.set(...G ? [.97, 1.02, .96] : [1.02, .97, .97]); cb.add(rosto);
    if (!G || cabelo !== 2) for (const s of [-1, 1]) { const o = peca(bola(.075, 12), tinta(3), s * .345, -.015, .02); o.scale.set(.6, 1, .8); cb.add(o); const d = new T.Mesh(bola(.044, 10), tOrelha); d.scale.set(.35, 1, .8); d.position.set(s * .384, -.01, .012); cb.add(d); }
    if (G) { if (cabelo !== 2) this.bandana(cb); } else this.mascara(cb);
    this.pontas = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .03, -.08, .37); g.rotation.z = s * .35; const c = peca(new T.ConeGeometry(.055, .23, 10), G ? matBand : matMasc, 0, -.1, 0); c.scale.z = .4; if (!G || cabelo !== 2) g.add(c); cb.add(g); return g; }); // pontas do nó, atrás
    // olhos e sobrancelhas
    this.olhos = [-1, 1].map(s => {
      const o = new T.Group(); o.position.set(s * .125, .075, -.3); o.rotation.y = -s * .3;
      const b = peca(bola(.082, 16), olhoB); b.scale.set(.9, 1.18, .45); o.add(b);
      const ir = new T.Mesh(bola(.054, 16), tinta(6)); ir.scale.set(.95, 1.2, .42); ir.position.set(-s * .012, -.006, -.0215); o.add(ir); // íris, pupila, dois brilhos e pálpebra
      const p = new T.Mesh(bola(.036, 14), olhoP); p.scale.set(.95, 1.25, .5); p.position.set(-s * .013, -.002, -.0305); o.add(p);
      for (const [x, y, r] of [[.018, .03, .0165], [-.018, -.03, .009]]) { const l = new T.Mesh(bola(r, 8), brilho); l.position.set(x - s * .012, y, -.047); o.add(l); }
      const pa = new T.Mesh(new T.TorusGeometry(.077, .0135, 6, 16, 2.5), matPalp); pa.scale.set(.92, 1.2, .8); pa.position.set(0, .004, -.018); pa.rotation.z = .32 + (s > 0 ? -.12 : .12); o.add(pa); if (G) { const l = peca(bola(.086, 16), tinta(3), 0, .062, -.006, false); l.scale.set(.95, .66, .52); l.rotation.z = s * .2; o.add(l); } cb.add(o); return o; // pálpebra caída, cara de poucos amigos
    });
    this.sobr = [-1, 1].map(s => { const b = peca(G ? caixa(.15, .04, .03, .014) : caixa(.13, .032, .03, .012), tinta(5), s * .125, .2, -.315); cb.add(b); return b; });
    // braços, mãos, pernas e tênis
    [this.bD, this.bE] = [0, 1].map(() => new Membro(this.eixo, G ? gBracoG : gBraco, G ? gCotG : gJunta, tinta(1), .2));
    const pm = tinta(3); [this.maoD, this.maoE] = [0, 1].map(() => peca(bola(G ? .064 : .07, 14), pm, 0, 0, 0, matJunta)); [this.maoD, this.maoE].forEach((m, i) => { const s = i ? 1 : -1; for (let k = 0; k < 3; k++) { const d = peca(bola(.0275, 9), pm, s * .056, .026 - k * .034, -.034 + k * .006, matJunta); d.scale.set(1.05, .8, 1.5); m.add(d); } const d = peca(bola(.026, 9), pm, -s * .045, .045, -.02, matJunta); d.scale.set(.8, 1, 1.5); m.add(d); }); // dedos fechados e polegar this.eixo.add(this.maoD, this.maoE);
    this.pn = [0, 1].map(() => new Membro(this.eixo, G ? gPernaG : gPerna, G ? gJoelhoG : gJoelho, tinta(4), .185));
    if (G) this.detalhes(); else for (const [m, r, c, y, a] of [[this.bD, .069, 2, .4, .13], [this.bE, .069, 2, .4, .13], [this.pn[0], .086, 7, .33, .1], [this.pn[1], .086, 7, .33, .1]]) m.b.add(peca(tubo(r, a, r * 1.02, 14), tinta(c), 0, y, 0, matJunta)); if (!G) for (const m of [this.bD, this.bE]) for (const y of [.12, .3]) m.a.add(peca(tubo(.083 - y * .012, .09, .083 - y * .012, 14), tinta(7), 0, y, 0, false)); // punho, barra da calça e listras na manga
    const gt = new Pecas().add(bola(.105, 16), '#ffffff', 0, -.012, -.05, 0, 0, 0, 1, .36, 1.42), gg = gt.geo();
    this.pes = [0, 1].map(() => { if (G) return this.sapato(); const g = new T.Group(), m = new T.Mesh(gg, matVert); m.add(new T.Mesh(gg, matJunta)); g.add(m); const f = peca(bola(.1, 16), tinta(1), 0, .034, -.04, matJunta); f.scale.set(.93, .72, 1.34); g.add(f); const bi = peca(bola(.07, 12), matTenis, 0, .008, -.135, false); bi.scale.set(1.02, .62, .75); g.add(bi); for (let k = 0; k < 3; k++) { const l = new T.Mesh(caixa(.078 - k * .008, .013, .016, .005), brilho); l.position.set(0, .1 - k * .0135 - k * k * .003, -.052 - k * .031); l.rotation.x = -.35 - k * .15; g.add(l); } for (const s of [-1, 1]) { const l = new T.Mesh(caixa(.012, .02, .1, .005), tinta(7)); l.position.set(s * .089, .04, -.03); l.rotation.x = .3; g.add(l); } this.eixo.add(g); return g; });
    this.arma = null; this.nArma = -1; this.nFaca = 0; this.punho = new Punho(); this.pegou = 9; this.armas = []; this.fase = Math.random() * 6; this.estado = -1; this.troca = 0; this.dir = this.passo = 1; this.pRec = this.pBaixa = this.uD = 0; this.vira = -.22; this.amassa = 0; this.noAr = false; this.pisca = Math.random() * 3; this.hx = 0;
    this.cabelo = new T.Group(); cb.add(this.cabelo); this.paleta = Array.from({ length: 8 }, () => new T.Color());
    const mb = [this.bD, this.bE, ...this.pn].flatMap(m => [m.a, m.b, m.j, m.o]), cab = [...this.pontas, ...this.olhos, ...this.sobr, this.cabelo];
    this.nos = [this.eixo, cp, cb, ...cab, this.maoD, this.maoE, ...mb, ...this.pes]; this.pais = [-1, 0, 1, ...cab.map(() => 2), ...this.nos.slice(3 + cab.length).map(() => 0)];
    this.mexe = [this.eixo, cp, cb, this.maoD, this.maoE, ...this.pes, null].map(o => ({ o, p: V(), q: new T.Quaternion(), s: V(1, 1, 1) })); // de onde sai a passagem de uma pose para outra
    if (molde) return; this.setCor(cor); this.setVisual(visual);
  }
  moletom(cp) {
    // moletom: tronco, barra, capuz e cordões
    const t = new T.Mesh(gTronco, tinta(1)); t.add(new T.Mesh(gTronco, matJunta)); cp.add(t);
    cp.add(peca(tubo(.085, .16), tinta(3), 0, .42, 0, matJunta)); // pescoço
    const quadril = peca(bola(.19, 18), tinta(4), 0, .01, 0, matJunta); quadril.scale.set(1.02, .62, .9); cp.add(quadril);
    for (let i = 0; i < 18; i++) { const a = i * .349, g = new T.Mesh(caixa(.008, .05, .01, .002), tinta(1)); g.position.set(Math.sin(a) * .238, .025, Math.cos(a) * .238); g.rotation.y = a; cp.add(g); } // canelado da barra
    const barra = peca(rosca(.205, .032, 24), tinta(2), 0, .025, 0, matJunta); barra.rotation.x = Math.PI / 2; cp.add(barra);
    const capuz = peca(rosca(.155, .062, 20), tinta(2), 0, .375, .045, matJunta); capuz.rotation.x = Math.PI / 2 + .35; cp.add(capuz); const cap2 = peca(bola(.15, 16), tinta(2), 0, .31, .19, matJunta); cap2.scale.set(1, 1, .6); cp.add(cap2);
    for (const s of [-1, 1]) { const c = peca(tubo(.011, .13, .011, 8), matTenis, s * .055, .275, -.185); c.rotation.x = .25; cp.add(c); const n = peca(tubo(.016, .03, .016, 8), tinta(2), s * .055, .205, -.203); n.rotation.x = .25; cp.add(n); const h = peca(rosca(.018, .007, 10), tinta(2), s * .055, .338, -.163, false); h.rotation.x = .5; cp.add(h); }
  }
  mascara(cb) {
    // máscara de pano: cobre nariz e boca, com pregas e elástico
    const masc = r => new T.SphereGeometry(r, 24, 12, Math.PI * 1.5 - 1.12, 2.24, Math.PI * .505, .95), mk = peca(masc(.362), matMasc); mk.scale.set(1.02, .97, 1.02); cb.add(mk);
    const borda = peca(new T.TorusGeometry(.362, .012, 6, 26, 2.24), tinta(1), 0, -.006, 0, false); borda.rotation.set(Math.PI / 2, 0, -Math.PI / 2 - 1.12); borda.scale.set(1.02, 1.02, 1); cb.add(borda);
    for (let i = -2; i <= 2; i++) { const x = i * .046, y = -.16, g = new T.Mesh(new T.CapsuleGeometry(.0095, .045, 4, 8), brilho); g.position.set(x, y, -Math.sqrt(.372 * .372 - x * x - y * y)); g.rotation.x = -.45; cb.add(g); } // costura
    cb.add(peca(bola(.055, 12), matMasc, 0, -.07, .35));
    for (const [y, l] of [[-.1, .9], [-.215, .62]]) { const q = Math.sqrt(.366 * .366 - y * y), d = new T.Mesh(new T.TorusGeometry(q, .005, 4, 20, l * 2), matDobra); d.position.y = y; d.rotation.set(Math.PI / 2, 0, -Math.PI / 2 - l); d.scale.set(1.02, 1.03, 1); cb.add(d); } // pregas do pano
    const nariz = peca(bola(.05, 12), matMasc, 0, -.055, -.362, false); nariz.scale.set(1, .9, .7); cb.add(nariz);
    for (const s of [-1, 1]) { const e = new T.Mesh(new T.TorusGeometry(.07, .009, 5, 14, Math.PI * 1.2), matMasc); e.position.set(s * .345, -.05, -.01); e.rotation.y = Math.PI / 2; cb.add(e); }
  }
  jaqueta(cp, cabelo) { // puffer curta e aberta, camiseta comprida e corrente
    const p = (f, m, nu, nv, borda) => { const o = borda ? peca(pano(f, nu, nv), m, 0, 0, 0, borda) : new T.Mesh(pano(f, nu, nv), m); cp.add(o); return o; };
    const gt = new T.LatheGeometry([[0, -.09], ...perfilC, [0, .46]].map(a => new T.Vector2(...a)), leve ? 14 : 22), t = peca(gt, matTenis, 0, 0, 0, matJunta); t.scale.z = FUNDO; cp.add(t);
    cp.add(peca(tubo(.055, .2), tinta(3), 0, .5, 0, matJunta)); const quadril = peca(bola(.14, 18), tinta(4), 0, -.05, 0, matJunta); quadril.scale.set(1, .7, .88); cp.add(quadril);
    p((u, v) => { const y = -.03 + .48 * v; return noTronco(perfilJ, Math.PI + u * (Math.PI - ABRE), y, gomo(y)); }, tinta(1), leve ? 14 : 26, leve ? 15 : 30, matJunta);
    for (const s of [-1, 1]) p((u, v) => { const y = -.035 + .47 * v; return noTronco(perfilJ, s * ABRE + u * .055, y, gomo(y) * .6 + .011); }, tinta(2), 2, 12); // zíper
    p((u, v) => noTronco(perfilJ, Math.PI + u * (Math.PI - ABRE), -.045 + .035 * v, .012), tinta(2), leve ? 14 : 24, 1);
    const gola = peca(new T.TorusGeometry(.112, .036, 8, 20, Math.PI * 2 - 1.5), tinta(1), 0, .425, .012, matJunta); gola.rotation.set(Math.PI / 2 + .16, 0, Math.PI / 2 - (Math.PI * 2 - 1.5) / 2); cp.add(gola); if (cabelo !== 3) { const capuz = peca(bola(.13, 16), tinta(2), 0, .385, .135, matJunta); capuz.scale.set(1.08, .62, .5); cp.add(capuz); }
    for (const s of [-1, 1]) { const o = peca(bola(.08, 14), tinta(1), s * .138, .36, 0, matJunta); o.scale.set(1.05, .85, .98); cp.add(o); p((u, v) => noTronco(perfilJ, s * (1.02 + v * .16) + u * .025, .02 + v * .1, .021), tinta(2), 1, 3); } // ombro e bolso
    const N = 17, elo = i => { const u = i / (N - 1) * 2 - 1; return noTronco(perfilC, u * .72, .4 - .2 * (1 - Math.abs(u) ** 2.2), .013); }; for (let i = 0; i < N; i++) { const o = peca(bola(.0145, 8), matOuro, ...elo(i), false); cp.add(o); }
    const [mx, my, mz] = noTronco(perfilC, 0, .165, .016), med = peca(tubo(.042, .016, .042, 16), matOuro, mx, my, mz, false); med.rotation.x = Math.PI / 2; cp.add(med); for (const [x, y, r] of [[-.013, -.004, .015], [.013, -.006, .015], [0, .012, .017], [0, -.014, .011]]) cp.add(peca(bola(r, 8), brilho, x, my + y, mz - .01, false)); // medalhão de pipoca
  }
  bandana(cb) { // a máscara do gângster
    cb.add(peca(pano((u, v) => naBandana(u, v), leve ? 12 : 24, leve ? 5 : 9), matBand));
    cb.add(new T.Mesh(pano((u, v) => naBandana(u * .93, .1 + .075 * v, .004), leve ? 12 : 24, 1), tinta(1))); // barra na cor do jogador
    for (const [v, n, d] of [[.86, 7, .26], [.62, 6, .25], [.4, 3, .24]]) for (let i = 0; i < n; i++) { const g = new T.Mesh(caixa(.026, .026, .008, .002), brilho); g.position.set(...naBandana((i - (n - 1) / 2) * d, v, .003)); g.lookAt(g.position.x * 2, g.position.y, g.position.z * 2); g.rotateZ(Math.PI / 4); cb.add(g); } // losangos brancos
    const L = Math.PI * 2 - 2.6, f = peca(new T.TorusGeometry(.35, .028, 6, 22, L), matBand, 0, -.09, 0); f.rotation.set(Math.PI / 2, 0, Math.PI / 2 - L / 2); f.scale.set(1, 1, 1.7); cb.add(f, peca(bola(.055, 12), matBand, 0, -.08, .37));
  }
  detalhes() { // punho da jaqueta, relógio, bolso cargo e barra larga da calça
    for (const m of [this.bD, this.bE]) m.b.add(peca(tubo(.056, .1, .055, 14), tinta(2), 0, .4, 0, matJunta)); this.bE.b.add(peca(tubo(.0585, .035, .0585, 14), matOuro, 0, .46, 0, false));
    this.pn.forEach((m, i) => { const s = i ? 1 : -1; m.a.add(peca(caixa(.03, .36, .1, .01), tinta(4), s * .078, .22, 0, matJunta), peca(caixa(.036, .09, .106, .01), matPreto, s * .079, .06, 0, false)); m.b.add(peca(tubo(.082, .11, .08, 14), tinta(4), 0, .2, 0, matJunta), peca(tubo(.086, .1, .082, 14), tinta(4), 0, .31, 0, matJunta)); });
  }
  sapato() { // tênis de cano alto e sola grossa
    const g = new T.Group(), f = (geo, m, x, y, z, sx, sy, sz, b = matJunta) => { const o = peca(geo, m, x, y, z, b); o.scale.set(sx, sy, sz); g.add(o); };
    f(caixa(.165, .05, .285, .024), matTenis, 0, -.018, -.045, 1, 1, 1); f(caixa(.169, .013, .289, .006), tinta(1), 0, -.012, -.045, 1, 1, 1, false); f(bola(.1, 16), matPreto, 0, .036, -.05, .8, .66, 1.36); f(bola(.07, 12), matTenis, 0, .022, -.135, 1.04, .72, .8, false); f(tubo(.066, .07, .068, 14), matPreto, 0, .07, .015, 1, 1, 1); f(rosca(.064, .014, 14), tinta(1), 0, .102, .012, 1, 1, 1, false); g.children.at(-1).rotation.x = Math.PI / 2;
    f(caixa(.055, .06, .03, .01), matTenis, 0, .088, -.06, 1, 1, 1, false); g.children.at(-1).rotation.x = -.35; for (let k = 0; k < 3; k++) { const l = new T.Mesh(caixa(.075 - k * .006, .012, .016, .005), brilho); l.position.set(0, .104 - k * .014, -.062 - k * .026); l.rotation.x = -.4 - k * .1; g.add(l); }
    for (const s of [-1, 1]) f(caixa(.012, .024, .095, .005), tinta(1), s * .077, .045, -.03, 1, 1, 1, false);
    this.eixo.add(g); return g;
  }
  setCor(cor) { this.cor = cor; const p = this.paleta; p[1].set(cor); p[2].copy(escurece(cor, .6)); p[7].set(cor).lerp(new T.Color('#ffffff'), .62); p[4].set(this.P?.calca || (['#5566ff', '#3b3650'].includes(cor) ? '#8f8a80' : '#3b4266')); }
  setVisual(v) { // cabelo + 6 * pele + 30 * corpo. formas: cabelos que só mudam de cor usam a mesma malha
    this.visual = v; const c = corpoDe(v), P = this.P = CORPOS[c], h = v % 6 % P.cabelos.length, forma = P.formas ? P.formas[h] : h, k = this.molde = forma + 6 * c, p = this.paleta, olho = P.olho || [.125, .075, .3, .3]; this.setCor(this.cor);
    this.cabeca.position.y = P.cabY; this.cabeca.scale.setScalar(P.cab); this.bD.L = this.bE.L = P.braco; for (const m of this.pn) m.L = P.perna; this.olhos.forEach((o, i) => { const l = i ? 1 : -1; o.position.set(l * olho[0], olho[1], -olho[2]); o.rotation.y = -l * olho[3]; });
    p[3].set(PELES[peleDe(v)]); p[6].set(['#3f8fd0', '#4fa35a', '#8a5a2c', '#5a3a22', '#7a4a1e'][peleDe(v)]); if (P.pinta) P.pinta(p, h); else p[5].set(c ? CAB_RUA[h] : h === 1 ? '#5a3550' : CAB[h]).multiplyScalar(.75);
    geoCorpo[k] ||= [false, true].map(l => { leve = l; let m; if (P.faz) P.faz(m = moldeVazio(P), forma); else { m = new Boneco('#fff', c, true, h); m.cabelo.add(c ? cabeloRua(h) : fazCabelo(h, '@1')); } const g = juntaPecas(m.nos, P.tecidos); g.boundingSphere = new T.Sphere(V(0, .8, 0), 1.3); leve = false; return g; }); // de perto e de longe
    if (this.u) this.detalhe(this.longe); else { this.u = new Unido(this.nos, this.pais, geoCorpo[k][0], this.paleta); this.raiz.add(this.u.malha, this.u.borda); this.u.poe(); }
  }
  detalhe(longe) { this.longe = longe; this.u.malha.geometry = this.u.borda.geometry = geoCorpo[this.molde][longe ? 1 : 0]; }
  setArma(i, f = 0) { if (i !== 5) f = 0; if (i === this.nArma && f === this.nFaca) return; const era = this.arma, k = i === 5 ? ARMAS.length + f : i; if (era) this.suporte.remove(era); this.nArma = i; this.nFaca = f; this.pegou = 0; this.punho.id = -1; this.arma = i < 0 ? null : this.armas[k] ||= fazArma(i, true, f); if (this.arma) { this.suporte.add(this.arma); if (era) { this.arma.position.copy(era.position); this.arma.quaternion.copy(era.quaternion); this.arma.scale.copy(era.scale); } } }
  some() { this.u.solta(); for (const a of this.armas) a?.userData.u.solta(); }
  // área de acerto: cápsulas presas ao corpo na pose que está na tela, com ~4 cm de folga. [x, y, z, x, y, z, raio, é cabeça, zona]; zona: 3 miolo do tronco (sem os ombros), 2 cabeça e tronco, 1 braço, 0 perna e pé
  partes() {
    if (this.alvos) return this.alvos; this.eixo.updateMatrix(); this.corpo.updateMatrix(); this.cabeca.updateMatrix();
    const l = [], P = this.P, E = this.eixo.matrix, c = v => v.applyMatrix4(this.corpo.matrix), cb = v => c(v.applyMatrix4(this.cabeca.matrix)), poe = (a, b, r, zona, cab = false) => { a = a.clone().applyMatrix4(E); b = b.clone().applyMatrix4(E); l.push([a.x, a.y, a.z, b.x, b.y, b.z, r + P.folga, cab, zona]); };
    poe(cb(V(0, P.cabA, 0)), cb(V(0, P.cabB, .02)), P.rCab, 2, true); poe(c(V(0, .02, 0)), c(V(0, P.oy + .03, 0)), P.rCorpo, 2); poe(c(V(0, .02, 0)), c(V(0, P.oy + .03, 0)), P.ox + .03, 3);
    for (const [m, mao] of [[this.bD, this.maoD], [this.bE, this.maoE]]) { poe(m.o.position, m.j.position, .125, 1); poe(m.j.position, mao.position, .115, 1); }
    this.pn.forEach((m, i) => { const p = this.pes[i].position; poe(m.o.position, m.j.position, .15, 0); poe(m.j.position, p, .13, 0); poe(V(p.x, p.y + .02, p.z + .04), V(p.x, p.y + .02, p.z - .12), .13, 0); });
    const q = c(V(0, .02, 0)), a = this.pes[0].position, b = this.pes[1].position; poe(q, V((a.x + b.x) / 2, .2, (a.z + b.z) / 2), P.rCorpo, 0); // vão entre as pernas
    return this.alvos = l;
  }
  // s: {vel, frente, lado, chao, mira, danca, tiro(0..1), dor(0..1), rec(-1 ou 0..1), golpe(quantos já deu com a faca), exibe(segundos exibindo a faca, ou -1)}
  anima(dt, t, s) {
    this.fase += dt * s.vel * 1.95; this.alvos = null; const liso = v => 1 - Math.exp(-dt * v);
    if (!s.chao) this.noAr = true; else if (this.noAr) { this.noAr = false; this.amassa = 1; }
    this.amassa = Math.max(0, this.amassa - dt * 5); this.dir += ((s.frente < -.3 ? -1 : 1) - this.dir) * liso(14); this.passo += ((Math.abs(s.lado) > .7 ? .25 : 1) - this.passo) * liso(14); this.pRec += ((s.rec >= 0 ? 1 : 0) - this.pRec) * liso(16);
    // ao mudar de pose (pular, agachar, correr...), o corpo sai de onde estava e chega na nova em 0,16 s
    const est = this.nArma * 32 + 32 | (s.danca ? 1 : 0) | (s.desliza ? 2 : 0) | (s.agacha ? 4 : 0) | (s.chao ? 8 : 0) | (s.corre ? 16 : 0); this.mexe[7].o = this.arma;
    if (est !== this.estado) { this.livres = s.danca || !!(this.estado & 1) || (est ^ this.estado) > 31; if (this.estado >= 0) { this.troca = 1; for (const n of this.mexe) if (n.o) { n.p.copy(n.o.position); n.q.copy(n.o.quaternion); n.s.copy(n.o.scale); } } this.estado = est; }
    this.troca = Math.max(0, this.troca - dt / .16); const mix = this.troca * this.troca * (3 - 2 * this.troca), suaviza = i => { const n = this.mexe[i]; if (mix > 0 && n.o) { n.o.position.lerp(n.p, mix); n.o.quaternion.slerp(n.q, mix); n.o.scale.lerp(n.s, mix); } };
    const a = Math.min(1, s.vel / 5), f = this.fase, sen = Math.sin(f), cos = Math.cos(f), dir = this.dir, P = this.P, c = this.corpo, e = this.eixo, g = this.arma, m = s.mira, resp = Math.sin(t * 2.6) * (1 - a);
    let sy = 1 + resp * .018 + Math.abs(cos) * .05 * a - this.amassa * .2 + s.dor * .1, y = Math.abs(cos) * .06 * a - this.amassa * .12 - .015; if (!s.chao) { sy = 1.08; y = .03; }
    const longa = g && !s.danca && ARMAS[this.nArma].braco < .3, vira = this.vira += ((longa ? -.62 : -.22) - this.vira) * liso(14); // arma comprida: o ombro esquerdo vai para a frente e a mão alcança o cano
    e.rotation.set(0, 0, 0); c.rotation.set(-.2 * a * s.frente - s.tiro * -.08, vira + sen * .1 * a, -.14 * a * s.lado); this.cabeca.rotation.set(m * .5 + .14 * a * s.frente, -vira - sen * .08 * a, resp * .02);
    if (s.corre) { c.rotation.x = -.36; this.cabeca.rotation.x = m * .5 + .28; }
    const desl = s.desliza && !s.danca; if (desl) { sy = 1; y = -.2 - P.baixa; c.rotation.set(.62, vira, 0); this.cabeca.rotation.set(m * .5 - .5, -vira, 0); e.rotation.z = Math.sin(t * 24) * .02; }
    const aga = s.agacha && !s.danca && !desl && s.chao; if (aga) { sy = .96 + resp * .012; y = -.19 - P.baixa + Math.abs(cos) * .025 * a; c.rotation.x = -.3; this.cabeca.rotation.x = m * .5 + .26; }
    const oD = V(P.ox, P.oy, 0), oE = V(-P.ox, P.oy, 0), pe = [V(), V()];
    const assenta = () => { const sx = 1 / Math.sqrt(sy); c.scale.set(sx, sy, sx); c.position.set(0, P.alt + y, desl ? .12 : 0); for (let i = 0; i < 3; i++) suaviza(i); c.updateMatrix(); oD.applyMatrix4(c.matrix); oE.applyMatrix4(c.matrix); }; // tronco e ombros no lugar, antes dos braços
    if (s.danca) {
      const b = t * 7.2, k = Math.floor(t * 1.8) % 4, h = Math.abs(Math.sin(b)), u = this.uD += (k % 2 - this.uD) * liso(18); y = -.06 + h * .1; sy = .94 + h * .12; e.rotation.y = k === 3 ? t * 9 : Math.sin(b / 2) * .4; c.rotation.set(0, Math.sin(b / 2) * .3, Math.sin(b / 2) * .16); this.cabeca.rotation.set(Math.sin(b) * .12, 0, -Math.sin(b / 2) * .28);
      this.maoD.position.set(.36, .78 + P.sobe + (u * .58 - .08) + Math.sin(b) * .12, -.12 - (1 - u) * .18); this.maoE.position.set(-.36, .78 + P.sobe + (.5 - u * .58) - Math.sin(b) * .12, -.12 - u * .18); if (g) g.visible = false; this.maoD.rotation.set(-1, 0, 0); this.maoE.rotation.set(-1, 0, 0);
      this.pes.forEach((p, i) => { const l = i ? 1 : -1; p.position.set(l * .17, .045 + Math.max(0, Math.sin(b / 2) * l) * .2, -.02); p.rotation.set(0, -l * .4, 0); }); assenta();
    } else {
      this.pes.forEach((p, i) => {
        const l = i ? 1 : -1, r = f + (i ? Math.PI : 0); if (desl) { p.position.set(l * .13, i ? .07 : .06, i ? -.5 : -.22); p.rotation.set(i ? .75 : .1, l * -.15, 0); return; } if (!s.chao) { p.position.set(l * .11, .16 + (i ? .1 : 0), i ? -.16 : .14); p.rotation.set(i ? .3 : -.7, 0, 0); return; }
        const pr = this.passo * P.passo * (s.corre ? 1.3 : 1); p.position.set(l * .11 + Math.sin(r) * .2 * a * s.lado, .045 + Math.max(0, Math.cos(r)) * .2 * a, (i ? .05 : -.05) * (1 - a) - Math.sin(r) * .32 * a * pr * dir); p.rotation.set(-Math.max(-.3, Math.cos(r)) * .7 * a * dir, l * -.2 * (1 - a), 0);
        if (aga) { p.position.x = l * .15 + Math.sin(r) * .12 * a * s.lado; p.position.y = .045 + Math.max(0, Math.cos(r)) * .09 * a + (i ? 0 : .05 * (1 - a)); p.position.z = (i ? -.17 : .15) * (1 - a) - Math.sin(r) * .2 * a * dir; if (!i) p.rotation.x = -.5 * (1 - a) + p.rotation.x * a; }
      }); assenta();
      if (g) { // arma na altura do ombro; as duas mãos seguem as peças dela
        g.visible = true; const ch = Math.cos(m), sh = Math.sin(m), A = ARMAS[this.nArma], pist = A.braco > .3, fp = A.faca ? this.punho.passo(dt, this.nFaca, { saca: this.pegou += dt, tiro: s.tiro, golpe: s.golpe || 0, exibe: s.exibe ?? -1 }) : null, fb = fp && FACAS[this.nFaca].base, L = (longa ? .17 : A.braco - .06) - (fp ? fp[2] : Math.max(0, s.tiro * 2 - 1) * .09), py = (desl ? .58 : s.corre ? .6 : aga ? .7 : .715) + P.sobe + y + resp * .008, baixa = s.corre && !desl && s.tiro < .1 && s.rec < 0, pb = this.pBaixa += ((baixa ? 1 : 0) - this.pBaixa) * liso(16), x = fp ? .24 + fp[0] + (fb.x || 0) : pist ? .05 : .085;
        g.position.set(x, py + sh * L + (fp ? fp[1] : 0), -.06 - ch * L); g.rotation.set(m + (fp ? fb.rx + fp[3] : Math.max(0, s.tiro * 2 - 1) * .2) + this.pRec * .25, fp ? fb.ry + fp[4] : pist ? .02 : .05, fp ? fb.rz + fp[5] : s.rec >= 0 ? .35 * Math.sin(Math.min(1, s.rec) * Math.PI) : 0); g.scale.setScalar(1.06); animaArma(g, s.tiro, s.rec, mE, 1, fp, s.golpe || 0, .3); if (desl) g.position.z += .16; g.position.z += .02 * pb; g.position.x += sen * .04 * pb; g.rotation.x -= .35 * pb; g.rotation.y += .75 * pb; suaviza(7); g.updateMatrix();
        // braço nenhum estica: se a mão direita não alcança, a arma vem para perto; se a esquerda não alcança, ela segura mais atrás
        const pegaD = () => this.maoD.position.set(.012, -.08, A.maoD).applyMatrix4(g.matrix), aD = this.bD.L * 1.97, aE = this.bE.L * 1.97, sD = pegaD().distanceTo(oD); if (sD > aD) { t1.subVectors(oD, this.maoD.position).multiplyScalar(1 - aD / sD); g.position.add(t1); g.updateMatrix(); pegaD(); }
        this.maoD.quaternion.copy(g.quaternion); this.maoE.quaternion.copy(g.quaternion); const E = this.maoE.position;
        if (fp) E.set(-.27, .5 + P.sobe + y + Math.abs(cos) * .06 * a, -.14 + sen * .2 * a);
        else { E.copy(mE).applyMatrix4(g.matrix); if (E.distanceTo(oE) > aE) { let k0 = 0, k1 = 1; for (let i = 0; i < 6; i++) { const k = (k0 + k1) / 2; E.copy(mE).lerp(perto, k).applyMatrix4(g.matrix); if (E.distanceTo(oE) > aE) k0 = k; else k1 = k; } E.copy(mE).lerp(perto, k1).applyMatrix4(g.matrix); } }
        const sE = E.distanceTo(oE); if (sE > aE) E.lerp(oE, 1 - aE / sE);
      }
    }
    for (let i = 3; i < 7; i++) if (i > 4 || this.livres || !g) suaviza(i); this.bD.liga(oD, this.maoD.position, dobraD); this.bE.liga(oE, this.maoE.position, dobraE);
    this.pn.forEach((p, i) => { const h = V((i ? 1 : -1) * P.qx, .03, 0).applyMatrix4(c.matrix), k = pe[i].copy(this.pes[i].position); k.y += .07; k.z += .01; p.liga(h, k, desl ? eixoY : dobraJ); });
    // cabelo, nó da máscara e expressão
    this.pontas.forEach((g, i) => { g.rotation.x = -(a * .8 + .25) + Math.sin(t * (3 + a * 10) + i) * .16; });
    const alvo = -a * .1 + (s.chao ? 0 : .1) + sen * a * .05; this.hx += (alvo - this.hx) * liso(8); this.cabelo.rotation.x = this.hx * .5; this.cabelo.scale.y = 1 + Math.abs(cos) * .06 * a + (s.chao ? 0 : .08);
    this.pisca -= dt; if (this.pisca < 0) this.pisca = 1.5 + Math.random() * 3;
    const ol = s.dor > .2 ? .3 : this.pisca < .12 ? .1 : s.danca ? .5 : 1; for (const o of this.olhos) o.scale.y = ol; this.sobr.forEach((b, i) => { const l = i ? 1 : -1, br = s.dor > .2 ? -1 : s.danca ? -.6 : .9; b.rotation.z = l * .22 * br; b.position.y = s.danca ? .225 : .2 - (br > 0 ? .012 : 0); });
    const br = s.dor > .3 ? .5 : 0; this.u.mat.emissive.setRGB(br, br * .75, br * .75);
    this.suporte.position.copy(e.position); this.suporte.quaternion.copy(e.quaternion); this.u.poe();
  }
}

// ---------- os outros personagens ----------
function moldeVazio(P) { // boneco só com cabeça, olhos e membros, para o personagem ser montado por cima
  const m = new Boneco('#fff', 1, true, 2), fica = new Set([...m.pontas, ...m.olhos, ...m.sobr, m.cabelo]), rosto = m.cabeca.children[0]; if (!P.semRosto) fica.add(rosto);
  for (const o of [...m.cabeca.children]) if (!fica.has(o)) m.cabeca.remove(o); for (const o of [...m.corpo.children]) if (o !== m.cabeca) m.corpo.remove(o); for (const g of m.pes) g.clear(); for (const o of m.olhos) if (!P.palpebra) o.remove(o.children.at(-1));
  m.bD.a.comprido = m.bD.b.comprido = m.bE.a.comprido = m.bE.b.comprido = P.braco; for (const p of m.pn) p.a.comprido = p.b.comprido = P.perna; return m;
}
CORPOS.push(...criaTurma({ T, R, toon, tinta, peca, matJunta, matContorno, matOuro, matTenis, matPreto, brilho, bola, tubo, rosca, caixa, mecha, gomos, osso, Pecas, pano, raioT, naBola, pronta, fino: () => leve }));
