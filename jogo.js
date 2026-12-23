import * as T from './vendor/three.module.min.js';
import * as M from './mapa.js';
import { nevoa, pinceladas, Boneco, ARMAS, FACAS, Punho, CORES, CORPOS, corpoDe, peleDe, gomos, PELES, TINTA, fazArma, animaArma, esqueceFormas, Pecas, bola, caixa, tubo, toon, matVert, matContorno, suavizar } from './arte.js';
import * as Som from './som.js';
import * as Hud from './hud.js';
import * as Mira from './mira.js';
import { SemRede, SalaClaude, SalaMista } from './rede.js';

const $ = i => document.getElementById(i), PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a), lim = (v, a, b) => Math.max(a, Math.min(b, v));
const TESTE = location.hash === '#teste', META = 15, VOLTA = 3.2, MAXBOTS = 7, VERSAO = 16, RAIO = .4, ALT = 1.5, OLHO = 1.32, VEL = 6.8, LX = 47 * M.C, LZ = 30 * M.C; // LX, LZ: maior mapa que a rede aceita, em metros
const EU = Math.random().toString(36).slice(2, 9).padEnd(7, '0');
const NOMES = ['Parafuso', 'Dona Fusível', 'Capitão Miojo', 'Tia Marte', 'Robô Zé', 'Pão de Queijo', 'Pixelino', 'Seu Cometa'];
const guarda = (k, v) => { try { if (v === undefined) return localStorage.getItem('nave.' + k); localStorage.setItem('nave.' + k, v); } catch (e) { return null; } };
const cfg = {
  nome: guarda('nome') || 'Tripulante ' + Math.floor(rnd(10, 99)), modo: guarda('modo') === '1' ? 1 : 0, cor: lim(+(guarda('cor') ?? 5) || 0, 0, CORES.length - 1),
  visual: lim(+(guarda('visual') ?? 6) || 0, 0, 30 * CORPOS.length - 1) | 0, sens: +(guarda('sens') || 1) || 1, sensm: lim(+(guarda('sensm') || 1) || 1, .3, 2), direto: guarda('direto') !== '0', nbots: lim(+(guarda('nbots') ?? 4) || 0, 0, 7) | 0, cheia: guarda('cheia') !== '0', suave: guarda('suave') === '1', quali: lim(+(guarda('quali') || 0) || 0, 0, 3) | 0, armas: [1, 0, 5], faca: lim(+(guarda('faca') || 0) || 0, 0, FACAS.length - 1) | 0, mapa: lim(+(guarda('mapa') || 0) || 0, 0, M.MAPAS.length - 1) | 0, nivel: lim(+(guarda('nivel') || 0) || 0, 0, 3) | 0
};
// robôs: fração do dano, reação (s), erro de mira, giro (rad/s), pausa entre rajadas, passo, alcance da visão (m)
const NIVEIS = [
  { n: 'fáceis', dano: .28, reage: 1.1, erro: 2.3, giro: 3.2, pausa: 2.2, passo: .72, ve: 22 },
  { n: 'médios', dano: .45, reage: .6, erro: 1.4, giro: 5, pausa: 1.3, passo: .9, ve: 27 },
  { n: 'difíceis', dano: .7, reage: .35, erro: .8, giro: 7, pausa: .8, passo: 1, ve: 32 },
  { n: 'insanos', dano: .85, reage: .27, erro: .5, giro: 8, pausa: .7, passo: 1, ve: 46, insano: true }
];
try { const a = [...new Set(JSON.parse(guarda('armas')))].filter(i => ARMAS[i]); if (a.length === 3) cfg.armas = a; } catch (e) { /* fica com o padrão */ }

// ---------- cena ----------
const render = new T.WebGLRenderer({ canvas: $('tela'), antialias: true, powerPreference: 'high-performance' });
render.autoClear = false; render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap; render.shadowMap.autoUpdate = false;
// Qualidade: nitidez da imagem e até onde o contorno aparece. Na automática, desce quando falta quadro e volta a subir quando sobra.
const NITIDEZ = [1.5, 1.25, 1, .85, .7, .55], QUALI = ['automática', 'alta', 'média', 'baixa'], auto = { i: 0, n: 0, soma: 0, bons: 0, antes: 0, inutil: 0, trava: 0, falhou: NITIDEZ.map(() => -1e9) };
let escala = 1, contornoAte = Infinity;
function poeQuali() { const i = cfg.quali ? [0, 2, 4][cfg.quali - 1] : auto.i, d = devicePixelRatio || 1, e = cfg.quali || i ? Math.min(d, NITIDEZ[i] * (d < 1 ? d : 1)) : Math.min(d, 1.5); pinceladas.value = i < 4 ? 1 : 0; contornoAte = i < 2 ? Infinity : i < 4 ? 42 : 20; if (e !== escala) { escala = e; tamanho(); } }
// quanto tempo a placa de vídeo leva num quadro, medido de vez em quando (nem todo navegador deixa)
const placa = { gl: render.getContext(), ms: 0, n: 0, q: null }; placa.ext = placa.gl.getExtension('EXT_disjoint_timer_query_webgl2');
function medePlaca(f) {
  const { gl, ext } = placa; if (!ext || cfg.quali || !jogando) return f();
  if (placa.q) { if (gl.getQueryParameter(placa.q, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { const m = gl.getQueryParameter(placa.q, gl.QUERY_RESULT) / 1e6; placa.ms = placa.ms ? placa.ms + (m - placa.ms) * .3 : m; } gl.deleteQuery(placa.q); placa.q = null; } return f(); }
  if (++placa.n % 8) return f(); placa.q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, placa.q); f(); gl.endQuery(ext.TIME_ELAPSED_EXT);
}
function ajustaQuali(dt, ag) { // dt em ms, entre dois quadros
  if (cfg.quali || dt > 150 || !jogando || pausa) return; auto.soma += dt; if (++auto.n < 45) return; const m = auto.soma / auto.n, i = auto.i; auto.n = auto.soma = 0;
  if (auto.antes) { auto.inutil = m > auto.antes * .93 ? auto.inutil + 1 : 0; auto.antes = 0; if (auto.inutil >= 2) { auto.i = Math.max(0, i - 2); auto.inutil = 0; auto.trava = ag + 9e4; return poeQuali(); } } // diminuir não ajudou: o limite é outro
  if (ag < auto.trava || (m > 19.5 && placa.ms && placa.ms < 9)) return; // a placa está folgada: baixar a imagem só deixaria feio
  if (m > 19.5 && i < NITIDEZ.length - 1) { auto.falhou[i] = ag; auto.antes = m; auto.i++; while (auto.i < NITIDEZ.length - 1 && Math.min(devicePixelRatio || 1, NITIDEZ[auto.i]) === escala) auto.i++; auto.bons = 0; return poeQuali(); }
  auto.bons = m < 17.6 ? auto.bons + 1 : 0; if (auto.bons > 16 && i && ag - auto.falhou[i - 1] > 12e4) { auto.i--; auto.bons = 0; poeQuali(); }
}
const cena = new T.Scene(), fundo = cena.background = new T.Color();
const cam = new T.PerspectiveCamera(78, 1, .05, 900); cam.rotation.order = 'YXZ';
const luzes = c => { c.add(new T.HemisphereLight('#e4e6ff', '#8a78b0', 1.75)); const d = new T.DirectionalLight('#fff0d6', 2.1); c.add(d); return d; };
const sol = luzes(cena), amb = cena.children.find(o => o.isHemisphereLight); sol.position.set(22, 62, -14); sol.target.position.set(47, 0, 30); cena.add(sol.target); sol.castShadow = true;
Object.assign(sol.shadow.camera, { left: -58, right: 58, top: 44, bottom: -44, near: 5, far: 150 }); sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -.0012; sol.shadow.normalBias = .09;
const cena2 = new T.Scene(), cam2 = new T.PerspectiveCamera(60, 1, .01, 10); luzes(cena2).position.set(-1, 2, 1.4);
function tamanho() { const w = innerWidth, h = innerHeight; render.setPixelRatio(escala); render.setSize(w, h, false); cam.aspect = cam2.aspect = w / h; cam2.updateProjectionMatrix(); cam.updateProjectionMatrix(); }
addEventListener('resize', tamanho);

// ---------- efeitos ----------
const temp = new T.Object3D(), corT = new T.Color(), vA = new T.Vector3(), vB = new T.Vector3();
const NP = 260, part = Array.from({ length: NP }, () => ({ v: 0 })); let ip = 0;
const pMesh = new T.InstancedMesh(bola(1, 8), new T.MeshBasicMaterial(), NP); pMesh.frustumCulled = false; cena.add(pMesh);
for (let i = 0; i < NP; i++) { pMesh.setColorAt(i, corT.set('#fff')); temp.scale.setScalar(0); temp.updateMatrix(); pMesh.setMatrixAt(i, temp.matrix); }
function particula(x, y, z, vx, vy, vz, r, vida, cor, g = 9) { const p = part[ip]; Object.assign(p, { x, y, z, vx, vy, vz, r, v: vida, t: vida, g }); pMesh.setColorAt(ip, corT.set(cor)); pMesh.instanceColor.needsUpdate = true; ip = (ip + 1) % NP; }
function nuvem(x, y, z, n, cores, f = 3, r = .12, vida = .5, g = 9) { for (let i = 0; i < n; i++) { const a = rnd(0, 7), e = rnd(-.4, 1); particula(x, y, z, Math.cos(a) * f * rnd(.3, 1), e * f, Math.sin(a) * f * rnd(.3, 1), r * rnd(.5, 1.2), vida * rnd(.6, 1.2), cores[i % cores.length], g); } }
const gTraco = new T.CylinderGeometry(1, 1, 1, 6).rotateX(PI / 2), tracos = Array.from({ length: 40 }, () => { const m = new T.Mesh(gTraco, new T.MeshBasicMaterial({ transparent: true })); m.visible = false; m.v = 0; cena.add(m); return m; }); let it = 0;
function traco(a, b, cor, r = .025) { const m = tracos[it]; it = (it + 1) % tracos.length; const d = a.distanceTo(b); if (d < .3) return; m.position.copy(a).add(b).multiplyScalar(.5); m.lookAt(b); m.r = r; m.scale.set(r, r, d); m.material.color.set(cor); m.v = .1; m.visible = true; }
const texs = new Map();
function texto(t, cor, borda = 14) {
  const k = t + cor; if (texs.has(k)) return texs.get(k); if (texs.size > 160) { const [a, b] = texs.entries().next().value; b.dispose(); texs.delete(a); }
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), f = '64px "Lilita One", sans-serif'; c.font = f; cv.width = Math.ceil(c.measureText(t).width) + 44; cv.height = 96;
  c.font = f; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = borda; c.strokeStyle = '#1b1230'; c.strokeText(t, 22, 50); c.fillStyle = cor; c.fillText(t, 22, 50);
  const x = new T.CanvasTexture(cv); x.colorSpace = T.SRGBColorSpace; x.razao = cv.width / 96; texs.set(k, x); return x;
}
const falas = [];
function fala(t, x, y, z, cor = '#ffd23f', tam = .6, vida = .7) {
  if (falas.length > 24) { const f = falas.shift(); cena.remove(f); f.material.dispose(); }
  const tx = texto(t, cor), s = new T.Sprite(new T.SpriteMaterial({ map: tx, depthWrite: false, rotation: rnd(-.25, .25) })); s.position.set(x, y, z); s.tam = tam; s.v = s.t = vida; s.renderOrder = 5; cena.add(s); falas.push(s);
}
function fxTick(dt) {
  let mudou = false;
  for (let i = 0; i < NP; i++) { const p = part[i]; if (p.v <= 0) continue; mudou = true; p.v -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.r) { p.y = p.r; p.vy *= -.4; p.vx *= .7; p.vz *= .7; } temp.position.set(p.x, p.y, p.z); temp.scale.setScalar(p.v > 0 ? p.r * Math.min(1, p.v / p.t * 1.8) : 0); temp.updateMatrix(); pMesh.setMatrixAt(i, temp.matrix); }
  if (mudou) pMesh.instanceMatrix.needsUpdate = true;
  for (const m of tracos) if (m.visible) { m.v -= dt; m.visible = m.v > 0; m.scale.x = m.scale.y = m.r * Math.max(.01, m.v * 10); }
  for (let i = falas.length - 1; i >= 0; i--) { const s = falas[i]; s.v -= dt; const k = 1 - s.v / s.t, e = s.tam * (k < .18 ? k / .18 * 1.25 : k < .3 ? 1.25 - (k - .18) * 2 : k > .8 ? (1 - k) * 5 : 1); s.position.y += dt * .6; s.scale.set(e * s.material.map.razao, e, 1); if (s.v <= 0) { cena.remove(s); s.material.dispose(); falas.splice(i, 1); } }
}
function somEm(n, x, z, v = 1) { const dx = x - cam.position.x, dz = z - cam.position.z, d = Math.hypot(dx, dz), r = cam.rotation.y; Som.toca(n, v / (1 + d * d * .012), d < .5 ? 0 : lim((dx * Math.cos(r) - dz * Math.sin(r)) / d, -1, 1) * .7); }

// ---------- participantes ----------
let relogio = 0, jogando = false, pausa = false, rodada = 1, fim = null, eu = null, seq = 0;
const ents = new Map(), eventos = [];
const gSombra = new T.CircleGeometry(.4, 20).rotateX(-PI / 2), mSombra = new T.MeshBasicMaterial({ color: TINTA, transparent: true, opacity: .32, depthWrite: false });
const ev = (...a) => { eventos.push({ t: performance.now(), e: [++seq, ...a] }); if (eventos.length > 22) cortaEv(eventos, x => x.e, 60); };
// fila cheia: sai primeiro o que é só efeito de tiro; dano e morte ficam até o prazo
function cortaEv(l, f, max = 0) { const i = l.findIndex(x => !'hxqdufb'.includes(f(x)[1])); if (i >= 0) l.splice(i, 1); else if (l.length > max) l.shift(); }
class Ent {
  constructor(id, meu, nome, cor, visual) {
    Object.assign(this, { kit: [1, 0, 5], id, meu, nome, cor, visual, x: 49, y: 0, z: 17, vx: 0, vy: 0, vz: 0, yaw: 0, pit: 0, hp: 100, w: 1, mun: ARMAS.map(a => a.pente), prox: 0, rec: 0, k: 0, d: 0, morto: 0, prot: 0, chao: true, danca: false, tiro: 0, dor: 0, levou: -99, atirou: -99, duto: 0, corre: false, desliza: false, agacha: false, deslAte: 0, deslPode: 0, po: 0, vel: 0, frente: 0, lado: 0, snaps: [], passo: 0, time: 0, corT: cor, usa: false, milho: 0, avental: 0, luva: false, pip: [0, 0], cego: 0, faca: 0, golpes: 1, exibe: 0 });
    this.b = new Boneco(CORES[cor], visual); this.b.setArma(1); cena.add(this.b.raiz);
    this.sombra = new T.Mesh(gSombra, mSombra); cena.add(this.sombra);
    if (id !== EU + '.0') { this.tag = new T.Sprite(new T.SpriteMaterial({ map: texto(nome, '#ffffff', 12), depthWrite: false })); this.tag.scale.set(.26 * this.tag.material.map.razao, .26, 1); this.tag.position.y = corpoDe(visual) ? 2.12 : 1.98; this.b.raiz.add(this.tag); }
    ents.set(id, this);
  }
  some() { cena.remove(this.b.raiz, this.sombra); this.b.some(); this.tag?.material.dispose(); ents.delete(this.id); }
}
function nasce(e, quieto) {
  let m = null, mv = -1; for (let i = 0; i < 14; i++) { const p = modoB() ? lugarDaBase(e) : M.pontoSolto(); let d = 60; for (const o of ents.values()) if (o !== e && !o.morto) d = Math.min(d, Math.hypot(o.x - p.x, o.z - p.z)); if (d > mv) { mv = d; m = p; } }
  Object.assign(e, { x: m.x, z: m.z, y: 0, vx: 0, vy: 0, vz: 0, corre: false, desliza: false, agacha: false, hp: 100, morto: 0, prot: modoB() ? 0 : relogio + 1.8, guarda: 0, rec: 0, mun: ARMAS.map(a => a.pente), danca: false, levou: -99, alvo: null, rota: null, cego: 0, men: null, usa: false }); if (!modoB()) e.pip = PIPS.map(() => 1);
  e.yaw = Math.atan2(e.x - M.W * M.C / 2, e.z - M.H * M.C / 2); e.pit = 0; if (!quieto) nuvem(e.x, .8, e.z, 14, ['#fff', CORES[corDe(e)]], 3, .13, .4, 0);
  if (e === eu) { Som.toca('nasce'); olhoY = 0; limpaSetas(); }
  if (e === eu) { if (!modoB()) e.kit = [...cfg.armas]; if (!e.kit.includes(e.w)) e.w = e.kit[0]; trocaVM(); }
  if (e.bot && !modoB()) { const s = (...l) => l[Math.floor(rnd(0, l.length))]; e.kit = [s(2, 6), s(1, 3, 7), s(0, 4)]; e.w = e.kit[1]; } // perto, médio, longe
}
function mover(e, wx, wz, pula, dt) {
  const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; }
  const k = 1 - Math.exp(-dt * (e.chao ? 13 : 3.2)); if (e.desliza) { // no deslize o corpo segue reto e vai perdendo velocidade
    const at = Math.exp(-dt * .95); e.vx = e.vx * at + wx * dt * 5; e.vz = e.vz * at + wz * dt * 5; if (relogio > e.deslAte || Math.hypot(e.vx, e.vz) < 4 || pula) e.desliza = false;
  } else { const vm = VEL * (ARMAS[e.w].faca ? 1.14 : 1) * (e.corre ? 1.25 : e.agacha ? .5 : 1); e.vx += (wx * vm - e.vx) * k; e.vz += (wz * vm - e.vz) * k; }
  if (pula && e.chao) { e.vy = 7.4; e.chao = false; if (e === eu) Som.toca('pulo'); }
  e.vy -= 19 * dt; const n = Math.max(1, Math.ceil(Math.hypot(e.vx, e.vz) * dt / .2));
  for (let i = 0; i < n; i++) { e.x += e.vx * dt / n; e.z += e.vz * dt / n; M.empurra(e, RAIO, ALT); }
  const g = M.alturaChao(e.x, e.z, e.y, RAIO); e.y += e.vy * dt;
  if (e.y <= g) { if (!e.chao && e.vy < -4 && e === eu) { Som.toca('chao'); mao.queda = 1; } e.y = g; e.vy = 0; e.chao = true; } else if (e.chao && e.vy <= 0 && e.y - g < .4) { e.y = g; e.vy = 0; } else e.chao = false;
}

function desliza(e) {
  const v = Math.hypot(e.vx, e.vz); if (e.morto || e.desliza || !e.chao || v < 4.5 || relogio < e.deslPode || parada()) return;
  e.vx *= 11 / v; e.vz *= 11 / v; e.desliza = true; e.danca = false; e.deslAte = relogio + .85; e.deslPode = relogio + 1.3; if (e === eu) Som.toca('desliza');
}

// ---------- tiro ----------
const altOlho = e => e.desliza ? .72 : e.agacha ? .86 : OLHO, olho = e => new T.Vector3(e.x, e.y + altOlho(e), e.z);
const dirDe = (yaw, pit) => new T.Vector3(-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit));
function esfera(ox, oy, oz, dx, dy, dz, r) { // origem relativa ao centro; de dentro, conta se o tiro vai para o meio
  const B = ox * dx + oy * dy + oz * dz, K = ox * ox + oy * oy + oz * oz - r * r; if (K < 0) return B < 0 ? .001 : 1e9; const D = B * B - K; return D < 0 || B > 0 ? 1e9 : -B - Math.sqrt(D);
}
function capsula(ox, oy, oz, dx, dy, dz, p) { // raio contra cápsula, no espaço do boneco
  const r = p[6], ax = ox - p[0], ay = oy - p[1], az = oz - p[2], bx = p[3] - p[0], by = p[4] - p[1], bz = p[5] - p[2];
  const bb = bx * bx + by * by + bz * bz, bd = bx * dx + by * dy + bz * dz, ba = bx * ax + by * ay + bz * az, a = bb - bd * bd; let t = 1e9;
  if (a > 1e-9) { const b = bb * (ax * dx + ay * dy + az * dz) - ba * bd, h = b * b - a * (bb * (ax * ax + ay * ay + az * az - r * r) - ba * ba); if (h < 0) return 1e9; const q = (-b - Math.sqrt(h)) / a, y = ba + q * bd; if (q > 0 && y > 0 && y < bb) t = q; }
  return Math.min(t, esfera(ax, ay, az, dx, dy, dz, r), esfera(ox - p[3], oy - p[4], oz - p[5], dx, dy, dz, r));
}
function mira(quem, o, d, max) {
  let t = M.raio(o.x, o.y, o.z, d.x, d.y, d.z, max, true), alvo = null, cab = false, vital = false; const fim = t; // vital: pegou na cabeça ou no tronco; o braço só conta como tronco quando está na frente do miolo do corpo
  for (const e of ents.values()) {
    if (e === quem || e.morto) continue;
    const x = o.x - e.x, y = o.y - e.y, z = o.z - e.z; if (esfera(x, y - .8, z, d.x, d.y, d.z, 1.5) > t) continue;
    const s = Math.sin(e.yaw), c = Math.cos(e.yaw), lx = c * x - s * z, lz = s * x + c * z, dx = c * d.x - s * d.z, dz = s * d.x + c * d.z; // gira o tiro para o lado do boneco
    let perto = fim, zona = 0, braco = false, miolo = false, testa = false;
    for (const p of e.b.partes()) { const h = capsula(lx, y, lz, dx, d.y, dz, p); if (h < t) { t = h; alvo = e; cab = p[7]; } if (h >= fim) continue; if (p[8] === 1) braco = true; else if (p[8] === 3) miolo = true; else if (h < perto) { perto = h; zona = p[8]; testa = p[7]; } }
    if (alvo === e) vital = zona === 2 && (testa || miolo || !braco);
  }
  return { t, alvo, cab, vital };
}
function boca(e) {
  if (e === visto() && !terceira) { const A = ARMAS[e.w], k = mao.mira, q = Math.tan(cam.fov * PI / 360) / Math.tan(cam2.fov * PI / 360); return new T.Vector3(.24 * (1 - k), -.17 * (1 - k) + (.04 - (A.alvo || 0) - BAIXO) * q * k, -.75 + (.65 + A.vz + A.boca) * k).applyQuaternion(cam.quaternion).add(cam.position); }
  const d = dirDe(e.yaw, e.pit); return new T.Vector3(e.x + Math.cos(e.yaw) * .12 + d.x * .8, e.y + .74 + d.y * .8, e.z - Math.sin(e.yaw) * .12 + d.z * .8);
}
function clarao(e, w, fins) {
  const a = ARMAS[w], b = boca(e), limpo = e === visto() && !terceira ? 1 - mao.mira : 1; e.tiro = 1; somEm(a.faca ? FACAS[e.faca].som : a.som, e.x, e.z, .9);
  if (a.faca) { e.golpes++; e.exibe = 0; if (e !== visto()) fala(FACAS[e.faca].fala, b.x, b.y + .35, b.z, FACAS[e.faca].cor, .4, .4); return; } e.atirou = relogio;
  nuvem(b.x, b.y, b.z, limpo > .5 ? 3 : 1, ['#fff', a.cor], .3 + .9 * limpo, .03 + .03 * limpo, .12, 0); // mirando, fumaça e cápsula não passam na frente do alvo
  for (const f of fins) { traco(b, f, a.cor, w === 4 ? .05 : w === 1 ? .03 : .022); nuvem(f.x, f.y, f.z, w === 2 ? 2 : 4, ['#fff', a.cor], 2, .06, .25); }
  if (a.capsula) particula(b.x - (b.x - e.x) * .5, b.y, b.z - (b.z - e.z) * .5, Math.cos(e.yaw) * rnd(1.5, 2.5), rnd(2, 3) * (.2 + .8 * limpo), -Math.sin(e.yaw) * rnd(1.5, 2.5), .03, .8, '#e8b53a');
  if (e !== visto() && Math.random() < (a.auto ? .12 : .8)) fala(a.fala, b.x, b.y + .35, b.z, a.cor, .42, .45);
}
const granadas = [], gGranada = new Pecas().add(bola(.09, 12), '#c9d86a', 0, 0, -.05).add(tubo(.09, .13), '#6f7d45').geo();
const comContorno = g => { const m = new T.Mesh(g, matVert); m.add(new T.Mesh(g, matContorno)); return m; };
function lanca(e, o, d, meu) { const m = comContorno(gGranada); m.position.copy(o); cena.add(m); granadas.push({ m, p: o.clone(), v: d.clone().multiplyScalar(23).add(vA.set(0, 1.5, 0)), e, meu, t: 3 }); }
// abertura do tiro (rad): o primeiro sai quase reto e a rajada longa abre; agachar e aproximar a mira firmam. Robôs usam a abertura cheia.
const calor = e => Math.max(0, (e.calor || 0) - Math.max(0, relogio - (e.quente || 0) - .12) * 4);
function abertura(e) {
  const a = ARMAS[e.w]; if (e.bot) return a.luneta ? .0008 : a.esp * (e.vel > 3 ? 1.5 : 1); const z = mirando(e); if (a.luneta && z) return .0008;
  return a.esp * (1 + .4 * lim((e.vel - 2.5) / 3, 0, 1)) * (e.agacha ? .75 : 1) * (z && !a.luneta ? a.balas ? .8 : .6 : 1) * (a.auto ? .35 + .55 * calor(e) : 1);
}
// o tiro do jogador sai de onde a câmera está, que é de onde ele mirou (ela atrasa no pulo, ao agachar e no balanço do passo)
const saida = e => { const o = olho(e); return e === eu && !terceira && o.distanceTo(cam.position) < 1.2 ? cam.position.clone() : o; };
function atira(e, erro = 0) {
  const a = ARMAS[e.w]; if (relogio < e.prox || e.morto || parada() || e.usa) return false;
  if (e.rec) { if (e.w !== 2 || !e.mun[2]) return false; e.rec = 0; }
  if (e.mun[e.w] <= 0) { if (e === eu) Som.toca('seco'); recarrega(e); e.prox = relogio + .2; return false; }
  e.prox = relogio + a.cad; e.mun[e.w]--; e.novo?.delete(e.w); e.danca = false; e.prot = 0;
  const o = saida(e), n = e.id.split('.')[1] | 0, abre = abertura(e); if (a.auto) { e.calor = Math.min(1, calor(e) + .13); e.quente = relogio; }
  if (a.faca) { // golpe curto em leque; pelas costas vale o dobro
    let t = null; for (const g of [0, -.14, .14, -.3, .3]) { const h = mira(e, o, dirDe(e.yaw + g, e.pit * .6 - .12), 2.3); if (h.alvo) { t = h.alvo; break; } }
    clarao(e, e.w, []); ev('s', n, e.w); if (t) { const costas = Math.cos(e.yaw - t.yaw) > .45; somEm('corte', t.x, t.z); nuvem(t.x, t.y + .8, t.z, 6, ['#fff', CORES[t.cor]], 2.5, .07, .3); acerta(t, a.dano * (costas ? 2 : 1), e, e.w, false); }
    return true;
  }
  if (a.proj) { const d = dirDe(e.yaw + rnd(-erro, erro), e.pit + .03); const b = o.clone().addScaledVector(d, .4); lanca(e, b, d, true); ev('g', n, ...[b.x, b.y, b.z, d.x, d.y, d.z].map(v => +v.toFixed(2))); clarao(e, 3, []); }
  else {
    const fins = [], soma = new Map();
    for (let i = 0; i < (a.balas || 1); i++) {
      const s = abre + erro, r = Math.sqrt(Math.random()) * s, q = rnd(0, 2 * PI), d = dirDe(e.yaw + Math.cos(q) * r, lim(e.pit + Math.sin(q) * r, -1.55, 1.55)), h = mira(e, o, d, 90);
      fins.push(o.clone().addScaledVector(d, h.t));
      if (h.alvo) { const s = soma.get(h.alvo) || { d: 0, c: false, m: false }; s.d += a.dano * (h.cab && !(e.bot && nivelDe(e) === NIVEIS[0]) ? a.cabeca : 1) * (a.alc ? lim(a.alc(h.t), a.min, 1) : 1); s.c ||= h.cab; s.m ||= deUma(e, a, h); soma.set(h.alvo, s); }
    }
    clarao(e, e.w, fins); ev('s', n, e.w, ...fins.slice(0, 3).flatMap(f => [f.x, f.y, f.z].map(v => +v.toFixed(1))));
    for (const [t, s] of soma) acerta(t, s.m ? FATAL : s.d * (e.bot ? nivelDe(e).dano : 1), e, e.w, s.c);
  }
  if (e === eu) { coice += a.recuo; subida += a.recuo * .011; }
  if (!e.mun[e.w]) recarrega(e);
  return true;
}
function recarrega(e) { if (e.rec || e.mun[e.w] >= ARMAS[e.w].pente || e.morto) return; e.rec = relogio + ARMAS[e.w].rec; if (e === eu) Som.toca('recarga'); }
function marcaAcerto(t, dano, quem, cab) { if (t === quem || t.morto) return; fala(String(Math.min(dano, 100)), t.x + rnd(-.3, .3), t.y + 1.75, t.z + rnd(-.3, .3), cab ? '#ff7a3c' : '#fff', cab ? .55 : .38, .6); Som.toca(cab ? 'cabeca' : 'acerto', .8); marcaX = .18; Hud.acerto(false); }
function marcaDor(q, e, dano) { Som.toca('ai'); dorT = 1; if (q && q !== e) marcaDano(q, dano); }
function vistoDeFora(t, dano, quem, cab) { const q = ents.get(quem); if (!olhado || !t || dano <= 0 || amigos(t, q)) return; if (q === olhado) marcaAcerto(t, dano, q, cab); if (t === olhado && !t.meu) marcaDor(q, t, dano); } // acertos entre outros jogadores
// Fuzil e revólver na cabeça e sniper na cabeça ou no tronco matam de uma vez, de qualquer distância e mesmo com avental. Robô só tem essa força no nível insano.
const FATAL = 200, deUma = (e, a, h) => (a.mata === 'cab' ? h.cab : a.mata === 'vital' && h.vital) && (!e.bot || !!nivelDe(e).insano);
function acerta(t, dano, quem, w, cab, quando = performance.now()) {
  if (parada() || amigos(t, quem)) return; dano = Math.round(dano); if (dano <= 0) return;
  if (quem === visto()) marcaAcerto(t, dano, quem, cab);
  if (t.meu) { fere(t, dano, quem.id, w, cab); if (pares.size) ev('m', t.id, dano, quem.id, cab ? 1 : 0); } else { t.dor = 1; ev('h', t.id, dano, quem.id, w, cab ? 1 : 0, Math.round(quando)); }
}
// Quem atirou primeiro ganha: cada acerto leva a hora do disparo e cada morte leva a hora do tiro que matou.
// O que o morto disparou depois disso não vale, e a granada dele some no ar. As horas dos outros viram a nossa pela diferença medida na ida e volta (p.dif).
const anulados = new Map(); // quem morreu -> hora do tiro que matou, no relógio do dono dele
const anulado = (quem, bruto) => { const m = anulados.get(quem); return !!m && bruto > m && bruto < m + 2500; };
const fase = () => rodada + '/' + (pl ? pl.n : 0);
function marcaHora(p, s, ag) { // acerta o relógio com o do outro e guarda até onde ele já resolveu os nossos acertos
  if (!(s.h > 0)) return; p.h = s.h; p.em = ag; const l = Array.isArray(s.k) ? s.k.filter(Array.isArray) : [], k = l.find(x => x[0] === EU); p.oks = new Map(l.map(x => [x[0], nu(x[3], -1, 1e9)])); if (!k) return;
  p.ok = nu(k[3], -1, 1e9); const volta = ag - nu(k[1], 0, 1e12) - nu(k[2], 0, 1e6); if (volta < 0 || volta > 5000) return;
  p.volta = Math.min(volta, (p.volta ?? 1e9) + 2); if (p.volta === volta) p.dif = s.h + volta / 2 - ag;
}
const horas = ag => [...pares].filter(([, p]) => p.a && p.h).map(([i, p]) => { let q = p.seq; for (const e of ents.values()) if (e.espera) for (const h of e.espera) if (h.dono === i) q = Math.min(q, h.seq - 1); return [i, Math.round(p.h), Math.round(ag - p.em), q]; });
// há tiro de alguém nesse atacante, anterior ao dele, que ele ainda não respondeu? Então ele pode já estar morto sem saber.
const pendente = (e, h) => {
  const p = pares.get(h.dono); if (!p) return false; if (eventos.some(x => x.e[1] === 'h' && x.e[2] === h.quem && x.e[7] < h.quando && x.e[0] > (p.ok ?? -1))) return true;
  for (const [i, o] of pares) if (i !== h.dono && o.dif !== undefined && Array.isArray(o.s?.v)) { const ok = p.oks?.get(i) ?? -1; if (o.s.v.some(x => Array.isArray(x) && x[1] === 'h' && x[2] === h.quem && x[7] - o.dif < h.quando && x[0] > ok)) return true; }
  return false;
};
function leva(e, h) {
  if (anulado(h.quem, h.bruto)) return; const p = pares.get(h.dono), ag = performance.now(); h.quando = h.bruto > 0 && p?.dif !== undefined ? Math.min(ag, h.bruto - p.dif) : ag;
  if (!e.morto && h.dano >= e.hp && pendente(e, h)) { h.ate = ag + lim((p.volta || 0) * 1.5 + 200, 300, 1200); h.fase = fase(); (e.espera ||= []).push(h); } else aplica(e, h);
}
function aplica(e, h) { const v = e.hp, av = e.avental; fere(e, h.dano, h.quem, h.w, h.cab, false, h.quando); if (!e.morto && v > e.hp) { (e.marcas ||= []).push({ quem: h.quem, bruto: h.bruto, dano: v - e.hp, av: av - e.avental, t: relogio }); if (e.marcas.length > 24) e.marcas.shift(); } }
function esperaTick() { for (const e of ents.values()) if (e.espera?.length) { const l = e.espera; e.espera = []; for (const h of l) { if (e.morto || h.fase !== fase() || anulado(h.quem, h.bruto)) continue; if (performance.now() < h.ate && pendente(e, h)) e.espera.push(h); else aplica(e, h); } } }
function anula(id, hora) { // devolve a vida tirada por tiros que não valeram
  if (!(hora > 0)) return; anulados.set(id, hora); for (const e of ents.values()) if (e.meu && !e.morto && e.marcas) e.marcas = e.marcas.filter(m => { if (relogio - m.t > 3) return false; if (m.quem !== id || !anulado(id, m.bruto)) return true; e.hp = Math.min(100, e.hp + m.dano); e.avental += m.av; return false; });
}
function fere(e, dano, quem, w, cab, bomba, quando = performance.now()) {
  if (e.morto || relogio < e.prot || (parada() && !bomba) || amigos(e, ents.get(quem)) || (quem !== e.id && ents.get(quem)?.morto)) return; // morto não mata ninguém
  e.dor = 1; e.levou = relogio; const q = ents.get(quem); e.agressor = q; const fatal = !bomba && dano >= FATAL && !!ARMAS[w]?.mata;
  if (e.avental > 0 && !bomba && !fatal) { const a = Math.min(e.avental, Math.round(dano * .5)); e.avental -= a; dano -= a; } // o avental segura metade
  e.hp -= dano;
  if (e === visto()) marcaDor(q, e, Math.min(dano, 100));
  if (e.hp <= 0) { e.hp = 0; e.d++; ev('x', e.id, quem, w, cab ? 1 : 0, Math.round(quando)); e.marcas = null; if (modoB()) { const m = principal(e) ?? e.kit.find(i => i === 7); if (m !== undefined) solta(e, m, true); caemPips(e); } morre(e, quem, w, cab); }
}
function morre(e, quem, w, cab) {
  const q = ents.get(quem); w = nu(w, 0, W_ARD) | 0; e.morto = relogio || .001; e.danca = false; e.estourou = false; somEm('estouro', e.x, e.z);
  if (q && q.meu && q !== e) { q.k++; if (modoB()) ganha(q, w === 5 ? 6 : 3); if (q === eu) { Som.toca('mata'); aviso(cab ? 'Na cabeça!' : ['Estourou!', 'Pipocou!', 'Tchauzinho!', 'Foi pro espaço!'][Math.floor(rnd(0, 4))], e.nome, 1.4, 'kill'); Hud.acerto(true); } }
  if (q && q === olhado && q !== e) { Som.toca('mata'); aviso(q.nome + (cab ? ' acertou na cabeça!' : ' estourou!'), e.nome, 1.4, 'kill'); }
  if (e === eu) aviso('Você estourou', q && q !== e ? 'Culpa de ' + q.nome : quem === '' ? 'Foi a bomba' : 'Culpa sua mesmo', modoB() ? 1.8 : VOLTA, 'caiu');
  Hud.morte({ q: quem === '' ? undefined : q || e, e, w, cab, eu, cor: corDe });
}
function explode(x, y, z, ardida) { if (ardida) nuvem(x, y + .2, z, 22, ['#ff3b2a', '#ff8a3c', '#ffd23f', '#3f9b3a'], 12, .17, .45, 4); nuvem(x, y, z, 24, ['#ffd23f', '#ff7a3c', '#ff4d4d', '#fff3c0'], 7, .24, .5, 2); nuvem(x, y + .3, z, 14, ['#6d6790', '#8f8aa8', '#4a4468'], 2.4, .32, 1.1, -1.5); fala('CABUM!', x, y + .7, z, '#ff9d3c', 1.05, .8); somEm('explosao', x, z, 1.2); }
// Dano em volta de uma explosão: cheio no centro, cai com a distância, e parede entre 'de' e o corpo protege. Em quem jogou dói menos.
function atinge(p, de, quem, dano, raio, w) {
  for (const e of [...ents.values()]) {
    if (e.morto) continue; const d = Math.hypot(e.x - p.x, e.y + .7 - p.y, e.z - p.z); if (d > raio || !M.ve(de, { x: e.x, y: e.y + .8, z: e.z })) continue; const f = lim(1.25 - d / raio, .2, 1);
    if (e.meu) { e.vy = Math.max(e.vy, 0) + 7 * f; e.chao = false; e.vx += (e.x - p.x) * 3 * f; e.vz += (e.z - p.z) * 3 * f; }
    acerta(e, dano * f * (e === quem ? .35 : quem.bot ? nivelDe(quem).dano : 1), quem, w, false);
  }
}
function granadaTick(dt) {
  for (let i = granadas.length - 1; i >= 0; i--) {
    const g = granadas[i]; if (g.e.morto) { nuvem(g.p.x, g.p.y, g.p.z, 5, ['#b8b4cc', '#8f8aa8'], 1.5, .1, .4); cena.remove(g.m); granadas.splice(i, 1); continue; } g.t -= dt; const l = g.v.length() * dt; vA.copy(g.v).normalize(); const h = mira(g.e, g.p, vA, l + .15), bateu = h.t < l + .15;
    g.p.addScaledVector(vA, Math.min(h.t, l)); g.v.y -= 12 * dt; g.m.position.copy(g.p); g.m.rotation.set(relogio * 14, 0, relogio * 5);
    if (Math.random() < .5) particula(g.p.x, g.p.y, g.p.z, 0, 0, 0, .08, .4, '#b8b4cc', -1);
    if (!bateu && g.t > 0) continue; cena.remove(g.m); granadas.splice(i, 1); if (!g.meu) continue;
    const p = g.p; explode(p.x, p.y, p.z); ev('b', +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1));
    if (g.e.morto) continue; // quem já caiu não machuca ninguém, nem com a granada que deixou no ar
    atinge(p, { x: p.x - vA.x * .2, y: p.y + .1, z: p.z - vA.z * .2 }, g.e, ARMAS[3].dano, 2.9, 3);
  }
}

// ---------- pipocas de jogar: a queimada solta fumaça, a relâmpago dá um clarão, a ardida explode ----------
// Quem jogou simula e avisa onde abriu. A fumaça viaja no estado, para quem chega depois também ver a mesma; o clarão é um evento.
const PIPS = [{ n: 'Pipoca queimada', t: 1.5, max: 1 }, { n: 'Pipoca relâmpago', t: 1.35, max: 2 }, { n: 'Pipoca ardida', t: 1.6, max: 1 }], D_ARD = 80, R_ARD = 5, W_ARD = ARMAS.length, T_FUM = 12, R_FUM = 3.1; let nPip = 0;
const voando = [], fumacas = new Map(), livresF = [], gPip = [['#4a3428', '#2e2019', '#ff7a3c'], ['#fff6dc', '#ffe08a', '#8fe9ff'], ['#e8432c', '#ff8a3c', '#3f9b3a']].map(([a, b, c], k) => { const p = new Pecas(); for (let i = 0; i < 7; i++) p.add(bola(.075, 9), i % 3 ? a : b, Math.cos(i * 2.4) * .07, Math.sin(i * 1.7) * .06, Math.sin(i * 2.4) * .07); if (k === 2) p.add(tubo(.02, .1), c, .02, .17, 0, .3, 0, -.4); return p.add(bola(.05, 8), c, 0, .1, 0).geo(); }); // a ardida tem cabinho de pimenta
const gFum = (() => { const p = new Pecas().add(bola(2.5, 20), '#b5afc5', 0, 0, 0); for (let i = 0; i < 30; i++) { const y = 1 - (i + .5) / 15, q = Math.sqrt(1 - y * y), a = i * 2.4; p.add(bola(.85 + i % 4 * .12, 12), ['#cfcadb', '#b9b3c9', '#a79fbc'][i % 3], Math.cos(a) * q * 2.3, y * 2.1, Math.sin(a) * q * 2.3); } return p.geo(); })();
function jogaPip(e, k) {
  if (e.morto || parada() || e.usa || relogio < e.prox || !e.pip[k] || relogio < (e.pipEm || 0)) return false; e.pip[k]--; menosAchada(e, k); e.pipEm = relogio + .5; e.prox = Math.max(e.prox, relogio + .4); e.rec = 0; e.danca = false; if (e === eu) { sobe = .7; zoom = false; }
  const d = dirDe(e.yaw, e.pit), o = olho(e).addScaledVector(d, .35), v = d.multiplyScalar(14).add(vA.set(e.vx * .5, 3, e.vz * .5)), id = EU + '~' + ++nPip; soltaPip(k, id, e, o, v, true); ev('l', k, id, e.id, ...[o.x, o.y, o.z, v.x, v.y, v.z].map(n => +n.toFixed(2))); return true;
}
function soltaPip(k, id, e, p, v, meu) { const m = comContorno(gPip[k]); m.scale.setScalar(1.25); m.position.copy(p); cena.add(m); voando.push({ k, id, e, p: p.clone(), v: v.clone(), t: PIPS[k].t, meu, m, time: e?.time }); somEm('faca', p.x, p.z, .5); }
function pipTick(dt) {
  for (let i = voando.length - 1; i >= 0; i--) {
    const g = voando[i], p = g.p, v = g.v; g.t -= dt; v.y -= 14 * dt;
    if (g.k === 2 && (g.e.morto || ents.get(g.e.id) !== g.e)) { nuvem(p.x, p.y, p.z, 5, ['#b8b4cc', '#8f8aa8'], 1.5, .1, .4); tiraPip(i); continue; } // quem já caiu não machuca ninguém: a dele murcha
    for (const c of ['x', 'z']) { const s = Math.sign(v[c]) || 1, l = Math.abs(v[c] * dt); if (M.raio(p.x, p.y, p.z, c === 'x' ? s : 0, 0, c === 'z' ? s : 0, l + .14) < l + .13) { v[c] *= -.45; if (Math.abs(v[c]) > 1.5) somEm('chao', p.x, p.z, .6); } else p[c] += v[c] * dt; }
    p.y += v.y * dt; const h = M.alturaChao(p.x, p.z, p.y, .05) + .1; if (p.y < h) { if (v.y < -2.5) somEm('chao', p.x, p.z, .6); p.y = h; v.y *= -.38; v.x *= .72; v.z *= .72; }
    g.m.position.copy(p); g.m.rotation.x += dt * v.length(); g.m.rotation.y += dt * 4; if (Math.random() < .4) particula(p.x, p.y, p.z, 0, .4, 0, .05, .35, ['#8f8aa8', '#fff3b0', '#ff7a3c'][g.k], -1);
    if (g.t > (g.meu ? 0 : -1.5)) continue; tiraPip(i); if (!g.meu) continue; // os outros esperam o aviso de quem jogou
    if (g.k === 2) { explode(p.x, p.y, p.z, true); ev('b', +p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1), g.id); atinge(p, { x: p.x, y: p.y + .2, z: p.z }, g.e, D_ARD, R_ARD, W_ARD); }
    else if (g.k) { ev('f', g.id, +p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), g.e.id, g.time); claraoEm(p.x, p.y, p.z, g.e.id, g.time); } else abreFumaca({ id: g.id, x: p.x, y: p.y, z: p.z, idade: 0 }, true);
  }
  for (const [id, f] of fumacas) {
    f.t += dt; const k = grauF(f); if (f.t > T_FUM) { f.m.visible = false; livresF.push(f.m); fumacas.delete(id); continue; }
    f.m.scale.set(k * 1.12, k * .92, k * 1.12); f.m.rotation.y = f.t * .12; if (Math.random() < dt * 5) particula(f.x + rnd(-2, 2), 1 + rnd(0, 2), f.z + rnd(-2, 2), 0, .5, 0, .35, 1.2, '#cfcadb', -.4);
  }
}
const grauF = f => Math.max(.01, Math.min(1, f.t / .45, (T_FUM - f.t) / .9));
function tiraPip(i) { cena.remove(voando[i].m); voando.splice(i, 1); }
function abreFumaca(o, minha) {
  if (fumacas.has(o.id) || o.idade > T_FUM - .3) return; const i = voando.findIndex(g => g.id === o.id); if (i >= 0) tiraPip(i);
  let m = livresF.pop(); if (!m) { m = comContorno(gFum); cena.add(m); } m.visible = true; m.position.set(o.x, o.y + 1.25, o.z); fumacas.set(o.id, { x: o.x, y: o.y + 1.25, z: o.z, y0: o.y, t: o.idade, m, minha }); somEm('fumaca', o.x, o.z, 1.6);
}
function fumacaEntre(a, b) { // a linha de visão passa por dentro de alguma fumaça?
  for (const f of fumacas.values()) { const r = R_FUM * grauF(f), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, q = dx * dx + dy * dy + dz * dz || 1, t = lim(((f.x - a.x) * dx + (f.y - a.y) * dy + (f.z - a.z) * dz) / q, 0, 1); if (Math.hypot(a.x + dx * t - f.x, a.y + dy * t - f.y, a.z + dz * t - f.z) < r) return true; }
  return false;
}
function claraoEm(x, y, z, quem, time) { // cega quem olha para ele sem parede nem fumaça no meio; de costas quase nada. Parceiros não são afetados.
  const p = { x, y: y + .2, z }; nuvem(x, y + .3, z, 26, ['#ffffff', '#fff3b0', '#c9f4ff'], 9, .16, .35, 0); fala('PLIM!', x, y + .9, z, '#fff3b0', .9, .6); somEm('clarao', x, z, 1.8);
  for (const e of ents.values()) {
    if (e.morto || (modoB() && e.id !== quem && e.time === time)) continue; const o = olho(e), d = Math.hypot(x - o.x, p.y - o.y, z - o.z); if (d > 30 || !M.ve(o, p) || fumacaEntre(o, p)) continue;
    const v = dirDe(e.yaw, e.pit), c = (v.x * (x - o.x) + v.y * (p.y - o.y) + v.z * (z - o.z)) / (d || 1), f = lim(1.25 - d / 26, 0, 1) * (c > .4 ? 1 : c > -.1 ? .5 : .14), dur = f * 3.8; if (dur < .15) continue;
    e.cego = Math.max(e.cego, relogio + dur); if (e.bot) { e.alvo = null; e.rota = null; } if (e === visto() && f > .4) Som.toca('zumbido', f);
  }
}
const cegueira = e => lim((e.cego - relogio) / 1.7, 0, 1);
function limpaPips() { while (voando.length) tiraPip(0); for (const f of fumacas.values()) { f.m.visible = false; livresF.push(f.m); } fumacas.clear(); }

// ---------- robôs ----------
const vivos = e => [...ents.values()].filter(o => o !== e && !o.morto && !amigos(o, e));
function botTick(b, dt) {
  if (b.morto) return; if (nivelDe(b).insano) return botInsano(b, dt); b.corre = false; if (relogio < b.cego - .5) { b.alvo = null; b.usa = false; b.agacha = false; b.yaw += Math.sin(relogio * 5 + b.x) * dt * 2; return mover(b, 0, 0, false, dt); } b.usa = !b.alvo && podeUsar(b); if (b.usa) { b.agacha = true; mover(b, 0, 0, false, dt); if (relogio > (b.pensa || 0)) b.usou = 0; } else b.agacha = false; const o = olho(b), N = nivelDe(b);
  if (relogio > (b.pensa || 0)) {
    b.pensa = relogio + rnd(.18, .32); let m = null, md = N.ve;
    for (const e of vivos(b)) { const d = Math.hypot(e.x - b.x, e.z - b.z); if (d > md || relogio < e.prot) continue; const an = Math.abs(((Math.atan2(b.x - e.x, b.z - e.z) - b.yaw) % (2 * PI) + 3 * PI) % (2 * PI) - PI); if (an > 1.1 && d > 5 && e !== b.alvo && !(b.agressor === e && relogio - b.levou < 2)) continue; const c = { x: e.x, y: e.y + .9, z: e.z }; if (M.ve(o, c) && !(fumacas.size && fumacaEntre(o, c))) { m = e; md = d; } }
    if (m && m !== b.alvo) b.viu = relogio; if (!m && b.alvo) { b.rota = M.caminho(b.x, b.z, b.alvo.x, b.alvo.z); } b.alvo = m;
    if (m && relogio > (b.troca || 0)) { b.troca = relogio + rnd(2, 5); const w = modoB() ? armaDoBot(b, md) : b.kit[md < 6 ? 0 : md < 14 ? 1 : 2]; if (w !== b.w) { b.w = w; b.rec = 0; b.prox = relogio + .35; } }
    b.erro = rnd(-1, 1) * .05 * N.erro; b.erroP = rnd(-1, 1) * .035 * N.erro;
  }
  let wx = 0, wz = 0, pula = false, ay = b.yaw, ap = 0;
  if (b.alvo && !b.alvo.morto) {
    const e = b.alvo, d = Math.hypot(e.x - b.x, e.z - b.z), ad = b.w === 3 ? d / 23 : .05; ay = Math.atan2(b.x - e.x - e.vx * ad, b.z - e.z - e.vz * ad) + b.erro; ap = Math.atan2(e.y + (e.desliza ? .4 : e.agacha ? .55 : .75) - b.y - OLHO + (b.w === 3 ? d * .012 : 0), d) + b.erroP;
    if (relogio > (b.vira || 0)) { b.vira = relogio + rnd(.5, 1.3); b.lat = Math.random() < .5 ? -1 : 1; b.avanca = d > 11 ? 1 : d < 4 ? -1 : rnd(-.5, .7); pula = Math.random() < .18; }
    const fx = -Math.sin(ay), fz = -Math.cos(ay); wx = fx * b.avanca - fz * b.lat * .8; wz = fz * b.avanca + fx * b.lat * .8; if (!M.passa(b.x + wx, b.z + wz)) { b.lat *= -1; wx = fx * .6; wz = fz * .6; if (!M.passa(b.x + wx, b.z + wz)) wx = wz = 0; }
    wx *= .72; wz *= .72; const df = Math.abs(((ay - b.yaw) % (2 * PI) + 3 * PI) % (2 * PI) - PI);
    if (relogio - b.viu > N.reage && df < .1 && relogio > (b.folga || 0)) { if (atira(b, .012) && Math.random() < (ARMAS[b.w].auto ? .1 : .5)) b.folga = relogio + rnd(.35, .9) * N.pausa; }
  } else {
    if (!b.rota || !b.rota.length) { let p = M.pontoSolto(); if (b.hp < 55) { const k = kits.filter(k => k.volta < relogio).sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z))[0]; if (k) p = k; } else if (Math.random() < .5) { const v = vivos(b); if (v.length) p = v[Math.floor(rnd(0, v.length))]; } if (modoB() && pl) { if (b.guarda > relogio) p = null; else if (b.guarda) { b.guarda = 0; p = destinoBot(b); } else { p = destinoBot(b); if (Math.hypot(p.x - b.x, p.z - b.z) < 3 && pl.d !== b.id && pl.s !== 1) b.guarda = relogio + rnd(2, 5); } } b.rota = p ? M.caminho(b.x, b.z, p.x, p.z) : []; if (!p) ay = b.yaw + Math.sin(relogio * .9 + b.x) * .5; }
    while (b.rota.length > 1 && (Math.hypot(b.rota[0].x - b.x, b.rota[0].z - b.z) < .5)) b.rota.shift();
    let i = Math.min(7, b.rota.length - 1); while (i > 0 && !M.retaLivre(b.x, b.z, b.rota[i].x, b.rota[i].z)) i--; if (i > 0) b.rota.splice(0, i);
    const p = b.rota[0]; if (p) { const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < .45) b.rota.shift(); else { wx = (p.x - b.x) / d * .85; wz = (p.z - b.z) / d * .85; ay = Math.atan2(-wx, -wz); } }
    if (b.mun[b.w] < ARMAS[b.w].pente * .5) recarrega(b);
    if (relogio > (b.confere || 0)) { b.confere = relogio + 1; if (Math.hypot(b.x - (b.cx || 0), b.z - (b.cz || 0)) < .4) b.rota = null; b.cx = b.x; b.cz = b.z; }
  }
  const da = ((ay - b.yaw) % (2 * PI) + 3 * PI) % (2 * PI) - PI; b.yaw += lim(da, -dt * N.giro, dt * N.giro); b.pit += (ap - b.pit) * Math.min(1, dt * 8);
  if (b.usa) return; if (parada()) wx = wz = 0; mover(b, wx * N.passo, wz * N.passo, pula, dt);
}

// ---------- bots insanos ----------
// Jogam melhor, sem trapaça: só sabem o que viram (sem parede nem fumaça no meio), o que ouviram (com erro) e o que um parceiro avisou.
// b.men guarda o que cada um tem na cabeça e recomeça a cada vida: sabe (último lugar de um inimigo), foge (abrigo), joga (pipoca na mão).
const IDEAL = [9, 13, 5, 10, 22, 1.5, 7, 11], rumo = (a, b) => Math.atan2(a.x - b.x, a.z - b.z), longe = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const nivelDe = e => NIVEIS[e.nv ?? conf.nivel];
let tatica = { n: -1 };
function lembra(b, e, x, z, certo) {
  const s = { x, z, t: relogio, e, certo }; const o = b.men.sabe; if (!certo && o && o.certo && relogio - o.t < 1.5) return; b.men.sabe = s;
  if (certo && modoB()) for (const p of doTime(b.time)) if (p !== b && p.bot && p.men && !p.morto && !(p.men.sabe && relogio - p.men.sabe.t < 2)) p.men.sabe = { ...s, certo: false };
}
function percebe(b, N) { // devolve quem ele está vendo; o resto vai para a memória
  const o = olho(b); let m = null, md = 1e9;
  for (const e of vivos(b)) {
    const d = longe(e, b); if (relogio < e.prot) continue;
    if (d < N.ve && (d < 2.5 || Math.abs(volta2(rumo(b, e) - b.yaw)) < 1.05)) {
      const c = { x: e.x, y: e.y + (e.agacha || e.desliza ? .6 : .9), z: e.z }, t = { x: e.x, y: e.y + altOlho(e), z: e.z };
      if ((M.ve(o, c) || M.ve(o, t)) && !(fumacas.size && fumacaEntre(o, c))) { lembra(b, e, e.x, e.z, true); const q = d * (e === b.alvo ? .6 : 1); if (q < md) { m = e; md = q; } continue; }
    }
    const tiro = relogio - e.atirou < .3, passo = e.vel > 2 && e.chao && !e.agacha && !e.desliza; if (!tiro && !passo) continue;
    const ate = (tiro ? 34 : e.corre ? 17 : 12) * (M.ve(o, { x: e.x, y: e.y + 1, z: e.z }) ? 1 : .7); if (d < ate && !(b.men.ouviu > relogio)) { b.men.ouviu = relogio + .5; const r = .8 + d * .13; lembra(b, e, e.x + rnd(-r, r), e.z + rnd(-r, r), false); }
  }
  if (b.agressor && relogio - b.levou < .3 && !m && !b.agressor.morto) { const r = 1 + longe(b, b.agressor) * .15; lembra(b, b.agressor, b.agressor.x + rnd(-r, r), b.agressor.z + rnd(-r, r), false); } // sentiu de onde veio, como a seta vermelha do jogador
  const s = b.men.sabe; if (s && (s.e.morto || relogio - s.t > 12)) b.men.sabe = null;
  return m;
}
function abrigo(b, de) { // lugar perto que o inimigo não vê
  const o = { x: de.x, y: OLHO, z: de.z }; let m = null, md = 1e9;
  for (let i = 0; i < 22; i++) { const a = rnd(0, 2 * PI), r = rnd(1.5, 9), x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, p = { x, z }; if (!M.passa(x, z) || !M.retaLivre(b.x, b.z, x, z)) continue; const q = r + (longe(p, de) < longe(b, de) - 1 ? 5 : 0); if (q < md && !M.ve(o, { x, y: .9, z })) { m = p; md = q; } }
  return m;
}
function quina(b, p) { // até onde ele enxerga no caminho para p: é ali que alguém vai aparecer
  const r = M.caminho(b.x, b.z, p.x, p.z), o = olho(b); let u = null; for (let i = 1; i < r.length; i += 2) { if (!M.ve(o, { x: r[i].x, y: 1, z: r[i].z })) break; u = r[i]; } return u;
}
function preparaPip(b, k, p) { // calcula a força do arco: o alcance vem só da inclinação, como no jogador
  const d = longe(b, p); if (!b.pip[k] || d < 3 || d > 19 || b.men.joga) return false; let pit = 0, me = 1e9;
  for (let q = -.35; q < .8; q += .05) { const vy = Math.sin(q) * 14 + 3, t = (vy + Math.sqrt(vy * vy + 28 * 1.2)) / 14, e = Math.abs(Math.cos(q) * 14 * t * 1.25 - d); if (e < me) { me = e; pit = q; } }
  b.men.joga = { k, yaw: rumo(b, p), pit, ate: relogio + 1.2 }; return true;
}
const armaBoa = (b, d) => { let m, md = 1e9; for (const w of b.kit) { if (w === 5 || b.mun[w] <= 0) continue; const q = Math.abs(d - IDEAL[w]) + (ehPistola(w) ? 9 : 0) + (w === 4 && d < 6 ? 14 : 0) + (w === b.w ? -3 : 0); if (q < md) { m = w; md = q; } } return m; };
function trocaBot(b, w) { if (w === undefined || w === b.w) return; b.w = w; b.rec = 0; b.prox = Math.max(b.prox, relogio + .35); }
function preparaTatica() { // uma vez por rodada: onde o ataque se junta antes de entrar em cada lugar
  const S = M.atual.sitios, base = { x: (M.atual.bases[0][0] + M.atual.bases[0][2] / 2) * M.C, z: (M.atual.bases[0][1] + M.atual.bases[0][3] / 2) * M.C };
  tatica = { n: pl.n, mapa, base, reune: S.map(s => { const r = M.caminho(base.x, base.z, s.x, s.z); return r[Math.max(0, r.length - 20)] || base; }), entra: 0, trocou: false };
}
function pensaAtaque() { // o time entra junto; se o lugar estiver cheio ou custar caro, troca uma vez
  const bots = vivosDo(ladoAtaque()).filter(e => e.bot && e.men), c = ents.get(pl.d); if (!bots.length || pl.s === 2) return; const p = tatica.reune[plano];
  if (!tatica.entra) { const la = bots.filter(b => longe(b, p) < 7 || longe(b, M.atual.sitios[plano]) < 15).length; if (la >= bots.length || pl.t < 62) tatica.entra = relogio; }
  const s = M.atual.sitios[plano], vistos = new Set(bots.filter(b => b.men.sabe && relogio - b.men.sabe.t < 4 && longe(b.men.sabe, s) < 14).map(b => b.men.sabe.e)), perdeu = doTime(ladoAtaque()).length - vivosDo(ladoAtaque()).length;
  if (!tatica.trocou && pl.t > 48 && c && !noSitio(c) && longe(c, s) > 9 && (vistos.size >= 3 || (perdeu >= 1 && vistos.size >= 2 && vistos.size >= bots.length))) { tatica.trocou = true; tatica.entra = 0; plano = 1 - plano; for (const b of bots) { b.rota = null; b.guarda = 0; } }
}
const emVolta = (p, r0, r1, vendo) => { let u = p; for (let i = 0; i < 30; i++) { const a = rnd(0, 2 * PI), r = rnd(r0, r1), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (!M.passa(x, z)) continue; u = { x, z }; if (!vendo || M.ve({ x, y: OLHO, z }, { x: p.x, y: 1, z: p.z })) return u; } return u; };
function objetivo(b) { // { x, z, fica: segundos no lugar, olha: de onde o perigo vem }
  const c = b.men, s = c.sabe, S = M.atual.sitios;
  if (!modoB() || !pl) {
    if (b.hp < 60) { const k = kits.filter(k => k.volta < relogio).sort((a, q) => longe(a, b) - longe(q, b))[0]; if (k && longe(k, b) < 30) return { x: k.x, z: k.z }; }
    if (s && relogio - s.t < 9) return { x: s.x, z: s.z, caca: true }; return { ...M.pontoSolto(), fica: Math.random() < .25 ? rnd(1, 2.5) : 0 };
  }
  const at = ataca(b);
  if (pl.s === 2 && pl.t < 6.5 && longe(b, pl) < 19 && !(!at && pl.t > T_LUVA + longe(b, pl) / 6 && b.luva)) { const q = emVolta(b, 9, 20); if (longe(q, pl) > longe(b, pl)) return { ...q, corre: true }; } // vai estourar: sai de perto
  if (principal(b) === undefined && pl.s !== 2) { const i = todasSoltas().filter(i => !ehPistola(i.w) && longe(i, b) < 12 && M.passa(i.x, i.z)).sort((a, q) => longe(a, b) - longe(q, b))[0]; if (i) return { x: i.x, z: i.z }; }
  if (at) {
    if (pl.s === 1) { const l = vivosDo(b.time).filter(e => e.bot).sort((a, q) => longe(a, pl) - longe(q, pl)); return l[0] === b ? { x: pl.x, z: pl.z } : { ...emVolta(pl, 2, 6, true), fica: 1.5 }; }
    if (pl.s === 2) return { ...emVolta(pl, 5, 11, true), fica: rnd(5, 9), olha: s || S[1 - sitioPerto(pl)] };
    const q = ents.get(pl.d); if (q && !q.bot && !q.morto && longe(q, S[sitioPerto(q)]) >= 20) return { ...emVolta(q, 1.5, 5), fica: .6 };
    const i = q && !q.bot && !q.morto ? sitioPerto(q) : plano, l = S[i];
    if (!tatica.entra && !(q && !q.bot)) return { ...emVolta(tatica.reune[i], 0, 4), fica: 1, olha: l };
    if (q === b) return relogio - tatica.entra < 1.6 ? { ...emVolta(b, 0, 2), fica: .5, olha: l } : emVolta(l, 0, l.r - 1.2); // quem leva a bomba entra por último
    return { ...emVolta(l, 1.5, 7.5, true), fica: rnd(1.5, 3), olha: b.men.sabe };
  }
  if (pl.s === 2) { const perto = vivosDo(b.time).filter(e => longe(e, pl) < 16).length; if (longe(b, pl) > 14 && pl.t > 24 && perto < Math.min(2, vivosDo(b.time).length)) { const r = M.caminho(b.x, b.z, pl.x, pl.z), p = r[Math.max(0, r.length - 18)]; if (p && longe(p, b) > 2) return p; } const l = vivosDo(b.time).filter(e => e.bot).sort((a, q) => longe(a, pl) - (a.luva ? 5 : 0) - longe(q, pl) + (q.luva ? 5 : 0)); return l[0] === b || pl.t < 12 ? { x: pl.x, z: pl.z } : { ...emVolta(pl, 2, 6, true), fica: 2 }; }
  if (s && relogio - s.t < 4 && s.certo && longe(s, S[sitioPerto(s)]) < 22) { const q = ents.get(pl.d), n = new Set(doTime(b.time).filter(e => e.men?.sabe && relogio - e.men.sabe.t < 4).map(e => e.men.sabe.e)).size; if (s.e === q || n >= 2) alerta = { i: sitioPerto(s), t: relogio + 14 }; }
  const chama = relogio < alerta.t && ordemBot(b) % 3, i = chama ? alerta.i : (ordemBot(b) + pl.n) % 2; return { ...emVolta(S[i], 2, chama ? 7 : 9, true), fica: chama ? rnd(2, 4) : rnd(6, 12), olha: tatica.base };
}
function botInsano(b, dt) {
  const c = b.men ||= {}, N = nivelDe(b); if (relogio < b.cego - .5) { b.alvo = null; b.usa = false; c.joga = null; b.agacha = true; return mover(b, 0, 0, false, dt); } // cego: abaixa e espera
  if (modoB() && pl) { if (tatica.n !== pl.n || tatica.mapa !== mapa) preparaTatica(); if (relogio > (tatica.pensa || 0) && pl.f === 1) { tatica.pensa = relogio + .5; pensaAtaque(); } }
  if (relogio > (b.pensa || 0)) {
    b.pensa = relogio + rnd(.12, .22); const antes = c.sabe, m = percebe(b, N);
    if (m && m !== b.alvo) { b.viu = relogio - (antes?.e === m && relogio - antes.t < 1.2 ? N.reage * .4 : 0); c.cabeca = Math.random() < .3; c.valente = Math.random() < .3; }
    if (!m && b.alvo && !b.alvo.morto) { c.espreita = Math.random() < .5 ? relogio + rnd(1, 2.4) : 0; b.rota = null; b.guarda = 0; } b.alvo = m;
    const s = c.sabe, d = s ? longe(b, s) : 99;
    if (m) { if (relogio > (b.troca || 0) || b.mun[b.w] <= 0) { b.troca = relogio + 1.5; trocaBot(b, armaBoa(b, d)); } }
    const mal = b.hp < 38 && !c.valente || b.rec || b.mun[b.w] <= 0; // machucado ou sem munição: sai da mira
    if (m && mal && d > 3.5 && !c.foge && relogio > (c.fugiu || 0)) { c.fugiu = relogio + 5; const p = abrigo(b, m); if (p) { c.foge = { ...p, ate: relogio + rnd(2.2, 3.6) }; b.rota = null; if (b.hp < 38 && b.pip[0]) preparaPip(b, 0, { x: b.x + (m.x - b.x) / d * 4, z: b.z + (m.z - b.z) / d * 4 }); } }
    if (!m && s && !c.joga && b.pip[2] && relogio - s.t < 2.5 && d > 5.5 && d < 19 && relogio > (c.pip || 0) && !parada() && !b.rec) { // ardida onde o inimigo se escondeu, ou na quina ao lado dele
      const q = M.ve(olho(b), { x: s.x, y: 1.6, z: s.z }) ? s : quina(b, s); if (q && longe(q, s) < 3.5 && longe(q, b) > 5 && preparaPip(b, 2, q)) { c.pip = relogio + 5; c.foge = null; } }
    if (!m && s && !c.joga && b.pip[1] && relogio - s.t < 3 && d > 6 && d < 24 && relogio > (c.pip || 0) && !parada() && !b.rec) { c.pip = relogio + 6; const q = quina(b, s); if (q && !doTime2(b).some(o => longe(o, q) < 3) && preparaPip(b, 1, q)) c.foge = null; } // bang na quina antes de aparecer
    if (!m && modoB() && b.pip[0] && !c.joga && !parada() && relogio > (c.pip || 0)) { const S = M.atual.sitios; let p = null;
      if (ataca(b) && pl.s === 0 && tatica.entra) { const l = S[plano], r = M.atual.bases[1], q = { x: (r[0] + r[2] / 2) * M.C, z: (r[1] + r[3] / 2) * M.C }, k = longe(l, q) || 1; if (longe(b, l) < 17) p = { x: l.x + (q.x - l.x) / k * (l.r + 1), z: l.z + (q.z - l.z) / k * (l.r + 1) }; }
      else if (!ataca(b) && pl.s === 2 && longe(b, pl) < 13) p = pl; // fumaça para desarmar escondido
      if (p && ![...fumacas.values()].some(f => longe(f, p) < 4) && !voando.some(g => !g.k) && M.ve(olho(b), { x: p.x, y: 1.6, z: p.z })) { c.pip = relogio + 4; preparaPip(b, 0, p); } }
    b.erro = rnd(-1, 1) * .05 * N.erro; b.erroP = rnd(-1, 1) * .035 * N.erro;
  }
  const s = c.sabe, novo = s && relogio - s.t < 3; b.usa = !b.alvo && !c.joga && podeUsar(b) && !(novo && s.certo && relogio - s.t < .7);
  if (b.usa) { b.agacha = true; b.corre = false; return mover(b, 0, 0, false, dt); }
  let wx = 0, wz = 0, ay = b.yaw, ap = 0, abaixa = false, corre = false, giro = N.giro;
  const segue = () => { while (b.rota.length > 1 && longe(b.rota[0], b) < .5) b.rota.shift(); let i = Math.min(7, b.rota.length - 1); while (i > 0 && !M.retaLivre(b.x, b.z, b.rota[i].x, b.rota[i].z)) i--; if (i > 0) b.rota.splice(0, i); const p = b.rota[0]; if (!p) return false; const d = longe(p, b); if (d < .45) { b.rota.shift(); return b.rota.length > 0; } wx = (p.x - b.x) / d; wz = (p.z - b.z) / d; return true; };
  const e = b.alvo && !b.alvo.morto ? b.alvo : null;
  if (e) {
    const d = longe(e, b), ad = b.w === 3 ? d / 23 : .05, alto = c.cabeca && !e.desliza ? altOlho(e) : e.desliza ? .4 : e.agacha ? .55 : .8; ay = Math.atan2(b.x - e.x - e.vx * ad, b.z - e.z - e.vz * ad) + b.erro; ap = Math.atan2(e.y + alto - b.y - altOlho(b) + (b.w === 3 ? d * .012 : 0), d) + b.erroP;
    if (relogio > (b.vira || 0)) { b.vira = relogio + rnd(.35, .85); b.lat = Math.random() < .5 ? -1 : 1; const q = IDEAL[b.w], seg = modoB() && (ataca(b) ? pl.s === 2 : pl.s !== 2); b.avanca = d > q + 4 ? seg ? 0 : .8 : d < q - 4 ? -.8 : rnd(-.35, .35); c.baixo = d > 9 && Math.random() < .3; }
    if (!c.foge) { const fx = -Math.sin(ay), fz = -Math.cos(ay); wx = (fx * b.avanca - fz * b.lat) * .8; wz = (fz * b.avanca + fx * b.lat) * .8; if (!M.passa(b.x + wx, b.z + wz)) { b.lat *= -1; wx = -fz * b.lat * .8; wz = fx * b.lat * .8; if (!M.passa(b.x + wx, b.z + wz)) wx = wz = 0; } if (b.w === 4 && relogio > b.prox - .25) wx = wz = 0; abaixa = !!c.baixo; }
    if (relogio - b.viu > N.reage && Math.abs(volta2(ay - b.yaw)) < .08 && relogio > (b.folga || 0) && !c.joga) { if (atira(b, .005)) { c.serie = (c.serie || 0) + 1; if (c.serie >= (ARMAS[b.w].auto ? d > 14 ? 6 : 14 : 3)) { c.serie = 0; b.folga = relogio + rnd(.12, .35) * N.pausa; } } }
  } else {
    if (novo && longe(s, b) < 26) { ay = rumo(b, s); giro *= .8; } // mira onde o inimigo deve aparecer
    if (!c.foge) {
      if (c.espreita > relogio && s) abaixa = true;
      else if (b.guarda > relogio) { if (!novo) ay = c.olha ? rumo(b, c.olha) + Math.sin(relogio * .8 + b.x) * .25 : b.yaw + Math.sin(relogio * .9 + b.x) * .5; abaixa = b.guarda - relogio > 2.5; if (novo && s.certo && !modoB()) b.guarda = 0; }
      else { if (!b.rota) { const o = objetivo(b); c.obj = o; b.rota = M.caminho(b.x, b.z, o.x, o.z); }
        if (segue()) { corre = !novo && b.rota.length > 9 || !!c.obj?.corre; if (!novo || corre) ay = Math.atan2(-wx, -wz); if (novo && modoB() && longe(s, b) < 14 && !corre) { wx *= .75; wz *= .75; } if (c.obj?.caca && longe(b, c.obj) < 2) { c.sabe = null; b.rota = null; } }
        else { const o = c.obj; b.rota = null; if (o?.fica) { b.guarda = relogio + o.fica; c.olha = o.olha ? quina(b, o.olha) || o.olha : null; } } }
    }
    const w = principal(b) ?? b.kit[0]; if (!novo || c.foge) { if (b.w !== w && !b.rec && b.mun[b.w] >= ARMAS[b.w].pente * .5 && (!s || relogio - s.t > 2)) trocaBot(b, w); }
    if (b.mun[b.w] < ARMAS[b.w].pente * (novo ? .3 : .75)) recarrega(b);
  }
  if (c.foge) { if (!b.rota) b.rota = M.caminho(b.x, b.z, c.foge.x, c.foge.z); if (!segue()) { abaixa = true; if (!e && b.mun[b.w] < ARMAS[b.w].pente) recarrega(b); } if (relogio > c.foge.ate && !b.rec) { c.foge = null; b.rota = null; } }
  if (c.joga) { const j = c.joga; ay = j.yaw; ap = j.pit; giro = N.giro; wx *= .3; wz *= .3; if (Math.abs(volta2(ay - b.yaw)) < .07 && Math.abs(ap - b.pit) < .07 && jogaPip(b, j.k)) { if (j.k === 1) c.vira = { ate: relogio + 1.5, yaw: b.yaw + 2.4 }; c.joga = null; b.rota = null; } else if (relogio > j.ate) c.joga = null; }
  else if (c.vira && relogio < c.vira.ate) { if (!e) { ay = c.vira.yaw; wx = wz = 0; corre = false; } } // de costas para a própria bang
  if (relogio > (b.confere || 0)) { b.confere = relogio + 1; if ((wx || wz) && !e && longe(b, { x: b.cx || 0, z: b.cz || 0 }) < .4) { b.rota = null; c.foge = null; } b.cx = b.x; b.cz = b.z; }
  b.yaw += lim(volta2(ay - b.yaw), -dt * giro, dt * giro); b.pit += (ap - b.pit) * Math.min(1, dt * 9); if (parada()) wx = wz = 0;
  b.corre = corre && !abaixa && Math.abs(volta2(ay - b.yaw)) < .5 && !!(wx || wz); b.agacha = abaixa && b.chao; mover(b, wx * N.passo, wz * N.passo, false, dt);
}
const doTime2 = b => modoB() ? doTime(b.time).filter(e => e !== b && !e.morto) : [];
function compraInsano(b) { // guarda o milho quando não dá para se armar direito; na primeira rodada usa o que tem
  const ini = pl.n === 1 || pl.n === VIRA + 1, ult = pl.n === VIRA || Math.max(...pl.p) >= METAB - 1, tem = principal(b) !== undefined, m = b.milho;
  if (ini) { const q = Math.random(); if (q < .45) compra(b, 6); else if (q < .7) { compra(b, 10); compra(b, 8); } else { compra(b, 9); compra(b, 5); compra(b, 9); } return; }
  if (!tem) { const l = m >= 44 && Math.random() < .25 ? 4 : m >= 34 ? 2 : m >= 25 && Math.random() < .5 ? 1 : ult || m >= 22 ? 0 : -1; if (l < 0) return; compra(b, l); }
  compra(b, 6); if (!ataca(b) && ordemBot(b) % 2 === 0) compra(b, 7); compra(b, 9); compra(b, 10); compra(b, 8); if (b.milho > 30) compra(b, 9);
}

// ---------- kits e dutos ----------
const gKit = new Pecas().add(caixa(.55, .42, .3), '#fff6e2').add(caixa(.12, .3, .34, .02), '#ff4d4d').add(caixa(.3, .12, .34, .02), '#ff4d4d').add(tubo(.03, .24), '#4a4468', 0, .25, 0, 0, 0, PI / 2).geo();
let kits = [];
// ---------- troca de mapa ----------
// A escolha vale para a sala: { m: mapa, v: versão, t: hora, q: quem }. Vence a maior versão, depois a mais antiga.
let mapa = -1, voto = null; const grupos = [], minis = [];
const vence = (a, b) => a.v !== b.v ? a.v > b.v : a.t !== b.t ? a.t < b.t : a.q < b.q;
// partida em que estou; todas as partidas de um mesmo link passam pela mesma sala de rede
let partida = null, conf = { n: 0, nivel: 0, v: 0, t: 0, q: EU, p: null }; // conf.p: bots de cada time, quando alguém escolheu; null reparte sozinho
const lerTimes = (p, n) => Array.isArray(p) && p.length === 2 && p.every(k => Number.isInteger(k) && k >= 0) && p[0] + p[1] === n && n <= MAXBOTS ? [p[0], p[1]] : null;
const lerConf = c => Array.isArray(c) ? { n: nu(c[0], 0, MAXBOTS) | 0, nivel: nu(c[1], 0, NIVEIS.length - 1) | 0, v: nu(c[2], 0, 1e6), t: nu(c[3], 0, 1e14), q: String(c[4]).slice(0, 12), p: lerTimes(c[5], c[0]) } : null;
const lerPartida = g => Array.isArray(g) && typeof g[0] === 'string' && g[0] ? { id: g[0].slice(0, 12), nome: String(g[1] || 'Partida').slice(0, 30), modo: g[2] === 1 ? 1 : 0 } : null;
const melhor = (id, k) => { let m = null; for (const p of pares.values()) if (p.g?.id === id && p[k] && (!m || vence(p[k], m))) m = p[k]; return m; };
function partidas() { const l = new Map(); for (const p of pares.values()) if (p.g) { let x = l.get(p.g.id); if (!x) l.set(p.g.id, x = { ...p.g, gente: [], voto: melhor(p.g.id, 'voto'), conf: melhor(p.g.id, 'conf') }); x.gente.push(p.nome); } return [...l.values()].sort((a, b) => b.gente.length - a.gente.length || (a.id < b.id ? -1 : 1)); }
const lerVoto = v => Array.isArray(v) && M.MAPAS[v[0]] ? { m: v[0], v: nu(v[1], 0, 1e6), t: nu(v[2], 0, 1e14), q: String(v[3]).slice(0, 12) } : null;
function poeMapa(k) {
  if (mapa === k) return; mapa = k; M.usa(k); limpaPips(); granadas.splice(0).forEach(g => cena.remove(g.m));
  if (!grupos[k]) {
    const g = grupos[k] = new T.Group(); M.constroi(g); M.preparaCaminhos(); cena.add(g); g.bordas = []; g.traverse(o => { if (o.userData.longe) { o.updateWorldMatrix(true, false); o.userData.longe = o.userData.longe.clone().applyMatrix4(o.matrixWorld); g.bordas.push(o); } }); g.kits = M.KITS.map(k => { const m = comContorno(gKit); m.position.set(k.x, .6, k.z); g.add(m); return { ...k, m, volta: 0 }; });
    minis[k] = [376, 1128].map(w => { const c = document.createElement('canvas'); c.width = w; c.height = w * 240 / 376; M.desenhaMapa(c.getContext('2d'), w / M.W, w > 400); return c; });
  }
  grupos.forEach((g, i) => { g.visible = i === k; }); kits = grupos[k].kits; for (const q of kits) q.volta = 0; fundo.set(M.atual.ceu);
  const cx = M.W * M.C / 2, cz = M.H * M.C / 2, r = (k === 1 ? 54 : 58) * M.C / 2; sol.color.set(M.atual.luz); sol.intensity = M.atual.forca; nevoa.value.set(M.atual.nevoa); amb.color.set(M.atual.ambiente[0]); amb.groundColor.set(M.atual.ambiente[1]); amb.intensity = M.atual.ambiente[2]; sol.position.set(cx - 25, 62, cz - 44); sol.target.position.set(cx, 0, cz); Object.assign(sol.shadow.camera, { left: -r, right: r, top: r * .76, bottom: -r * .76 }); sol.shadow.camera.updateProjectionMatrix(); render.shadowMap.needsUpdate = true;
}
function mudaMapa(v, quem) { // no meio da partida: todos recomeçam no mapa novo
  voto = v; if (v.m === mapa) return; poeMapa(v.m); fim = null; if (modoB() && pl) { soltas = []; pipsChao = []; loja = false; vi = {}; if (lidera()) { pl.v++; pl.p = [0, 0]; comecaRodada(1); } } for (const e of ents.values()) { e.snaps?.splice(0); if (e.meu) { e.k = e.d = 0; nasce(e, true); } } $('tabela').hidden = true; aviso(M.atual.nome, quem ? quem === 'votação' ? 'Mapa escolhido na votação' : 'Mapa escolhido por ' + quem : 'Mapa trocado, placar zerado', 2.4); pMapa();
}
function confereMapa() { // segue as escolhas da partida
  if (!voto) return; const c = melhor(partida.id, 'conf'); if (c && vence(c, conf)) { conf = c; ajustaBots(); pPausa(); }
  const s = melhor(partida.id, 'voto'); if (s && vence(s, voto)) mudaMapa(s, [...pares.entries()].find(([i]) => i === s.q)?.[1].nome);
}

function pegaKit(i) { const k = kits[i]; if (!k) return; k.volta = relogio + 16; nuvem(k.x, .6, k.z, 10, ['#fff', '#ff4d4d'], 2, .08, .4, 0); somEm('kit', k.x, k.z); }
const dutoPerto = e => M.DUTOS.findIndex(d => Math.hypot(d.x - e.x, d.z - e.z) < 1.25 && e.y < .4);
function usaDuto() {
  if (podeUsar(eu)) return; // perto da bomba, E planta ou desarma
  const i = dutoPerto(eu); if (i < 0 || eu.morto || relogio < eu.duto || parada()) return; const d = M.DUTOS[i], g = M.DUTOS.filter(o => o.g === d.g), n = g[(g.indexOf(d) + 1) % g.length];
  for (const p of [d, n]) nuvem(p.x, .3, p.z, 12, ['#cfd8ea', '#8fa0b8'], 3, .16, .5, 0); somEm('duto', d.x, d.z); ev('v', d.x, d.z, n.x, n.z);
  Object.assign(eu, { x: n.x, z: n.z, y: 0, vx: 0, vy: 0, vz: 0, duto: relogio + 2.5 }); const c = M.KITS[0]; fade = 1; olhoY = 0;
  let mb = -1; for (let a = 0; a < 16; a++) { const y = a * PI / 8, r = M.raio(n.x, 1.2, n.z, -Math.sin(y), 0, -Math.cos(y), 40); if (r > mb) { mb = r; eu.yaw = y; } } eu.pit = 0;
}

// ---------- rede ----------
let rede = new SemRede(), codigo = ''; const pares = new Map();
const nu = (v, a, b) => { v = +v; return v === v ? lim(v, a, b) : 0; };
function estado() {
  const s = { i: EU, a: jogando && !document.hidden ? 1 : 0, r: rodada, n: cfg.nome, z: VERSAO }; if (partida) { s.g = [partida.id, partida.nome, partida.modo]; if (modoB() && pl) s.j = escPl(); s.c = [conf.n, conf.nivel, conf.v, conf.t, conf.q, conf.p]; } if (voto) s.o = [voto.m, voto.v, voto.t, voto.q]; if (votando() && meuVoto >= 0) s.b = [rodada, meuVoto]; if (!s.a) return s; const l = [...ents.values()].filter(e => e.meu), ag = performance.now();
  s.m = l.map(e => [e.id.split('.')[1] | 0, e.nome, e.cor, e.visual, e.time, ARMAS[e.w].faca ? 0 : e.mun[e.w], Math.ceil(e.avental), e.kit.join(''), ...e.pip, e.faca]);
  s.e = l.map(e => [e.id.split('.')[1] | 0, +e.x.toFixed(2), +e.y.toFixed(2), +e.z.toFixed(2), +(e.yaw % (2 * PI)).toFixed(3), +e.pit.toFixed(3), (e.chao ? 1 : 0) | (e.danca ? 2 : 0) | (e.morto ? 4 : 0) | (e.rec ? 8 : 0) | (relogio < e.prot ? 16 : 0) | (e.corre ? 32 : 0) | (e.desliza ? 64 : 0) | (e.agacha ? 128 : 0) | (e.usa ? 256 : 0) | (e.luva ? 512 : 0) | (mirando(e) ? 4096 : 0) | (exibindo(e) >= 0 ? 8192 : 0), Math.ceil(e.hp), e.w, e.k, e.d, e.milho]);
  if (soltas.length) s.w = soltas.map(i => [i.id, i.w, i.mun, +i.x.toFixed(1), +i.y.toFixed(1), +i.z.toFixed(1), i.de]);
  if (pipsChao.length) s.u = pipsChao.map(i => [+i.id.split('-').at(-1), i.k, +i.x.toFixed(1), +i.y.toFixed(1), +i.z.toFixed(1), i.de.split('.')[1] | 0]);
  const fu = [...fumacas].filter(([, f]) => f.minha); if (fu.length) s.f = fu.map(([id, f]) => [id, +f.x.toFixed(1), +f.y0.toFixed(1), +f.z.toFixed(1), +f.t.toFixed(1), fase()]);
  s.h = Math.round(ag); s.l = Math.round(ag - passoEm); s.k = horas(ag);
  s.v = eventos.filter(x => ag - x.t < 1500).map(x => x.e); while (s.v.length && JSON.stringify(s).length > 3400) cortaEv(s.v, x => x); return s;
}
function recebe() {
  const ag = performance.now();
  for (const { s, lento } of rede.outros()) {
    if (!s || typeof s.i !== 'string' || s.i === EU || s.i.length > 12) continue;
    let p = pares.get(s.i); if (!p) pares.set(s.i, p = { seq: -1 }); p.visto = ag; if (p.s === s) continue; p.s = s; const quando = ritmo(p, s, ag, lento); p.z = nu(s.z, 0, 1e6); p.g = p.z === VERSAO ? lerPartida(s.g) : null; p.conf = lerConf(s.c); p.pl = lerPl(s.j); p.soltas = lerSoltas(s.w); p.pips = lerPips(s.u, s.i); p.a = !!s.a && !!partida && p.g?.id === partida.id; p.r = nu(s.r, 1, 1e6); p.nome = String(s.n || 'Alguém').slice(0, 14); p.voto = lerVoto(s.o); p.b = Array.isArray(s.b) ? s.b : null;
    if (!jogando) continue; if (!p.a) { tira(s.i); p.seq = -1; continue; }
    const tem = new Set(), info = new Map((Array.isArray(s.m) ? s.m : []).slice(0, 8).filter(Array.isArray).map(m => [m[0], m]));
    for (const e of (Array.isArray(s.e) ? s.e : []).slice(0, 8)) {
      if (!Array.isArray(e)) continue; const id = s.i + '.' + nu(e[0], 0, 99), m = info.get(e[0]) || []; tem.add(id); let o = ents.get(id);
      const nome = String(m[1] || 'Alguém').slice(0, 14), cor = nu(m[2], 0, CORES.length - 1) | 0, ch = nu(m[3], 0, 30 * CORPOS.length - 1) | 0;
      if (o && (o.nome !== nome || o.cor !== cor || o.visual !== ch)) { o.some(); o = null; } if (!o) o = new Ent(id, false, nome, cor, ch); poeTime(o, m[4] === 1 ? 1 : 0);
      const f = e[6] | 0, us = o.snaps[o.snaps.length - 1]; o.atraso = p.atraso; o.alvoAtraso = p.alvoAtraso; if (!us || quando > us.t) o.snaps.push({ f, t: quando, x: nu(e[1], 0, LX), y: nu(e[2], 0, 20), z: nu(e[3], 0, LZ), yaw: nu(e[4], -7, 7), pit: nu(e[5], -1.6, 1.6) }); if (o.snaps.length > 20) o.snaps.shift();
      o.usa = !!(f & 256); if (f & 8) o.rec ||= relogio + ARMAS[o.w].rec; else o.rec = 0; o.prot = f & 16 ? relogio + .3 : 0; if (f & 4) { o.morto ||= relogio; } else if (o.morto && relogio - o.morto > .5) { o.morto = 0; o.snaps.splice(0, o.snaps.length - 1); }
      o.hp = nu(e[7], 0, 100); o.w = nu(e[8], 0, ARMAS.length - 1) | 0; o.k = nu(e[9], 0, 999) | 0; o.d = nu(e[10], 0, 999) | 0; o.milho = nu(e[11], 0, MILHO_MAX) | 0; o.luva = !!(f & 512); o.zoom = !!(f & 4096); o.faca = nu(m[8 + PIPS.length], 0, FACAS.length - 1) | 0; if (f & 8192) o.exibe ||= relogio; else o.exibe = 0; o.mun[o.w] = nu(m[5], 0, 99) | 0; o.avental = nu(m[6], 0, 100) | 0; o.pip = PIPS.map((_, k) => nu(m[8 + k], 0, 9) | 0); if (m[7]) o.kit = [...String(m[7])].map(Number).filter(i => ARMAS[i]).slice(0, 3);
    }
    for (const e of [...ents.values()]) if (e.id.startsWith(s.i + '.') && !tem.has(e.id)) e.some();
    const v = (Array.isArray(s.v) ? s.v : []).slice(-60).filter(Array.isArray); if (p.seq < 0) p.seq = v.length ? v[v.length - 1][0] : 0; else { for (const x of v) if (x[0] > p.seq && x[1] === 'x' && String(x[2]).startsWith(s.i + '.')) anula(String(x[2]), nu(x[6], 0, 1e12)); for (const x of v) if (x[0] > p.seq) { p.seq = x[0]; evento(s.i, x); } }
    if (Array.isArray(s.f)) for (const f of s.f.slice(0, 8)) if (Array.isArray(f) && f[5] === fase()) abreFumaca({ id: String(f[0]).slice(0, 24), x: nu(f[1], 0, LX), y: nu(f[2], 0, 20), z: nu(f[3], 0, LZ), idade: nu(f[4], 0, T_FUM) });
    marcaHora(p, s, ag); if (p.r > rodada) novaRodada(p.r);
  }
  for (const [i, p] of pares) if (ag - p.visto > 2500) { tira(i); pares.delete(i); }
  if (jogando && eu) confereMapa();
}
// Cada estado traz a hora em que foi tirado no relógio de quem mandou. Assim o que chega aos trancos é desenhado no ritmo certo.
// O atraso de desenho segue a oscilação da rede de cada um: o intervalo entre estados, mais o quanto o pior deles costuma demorar.
function ritmo(p, s, ag, lento) {
  if (!(s.h > 0)) { p.alvoAtraso = p.atraso = lento ? 280 : 110; return ag; } const tirado = s.h - nu(s.l, 0, 400), o = ag - tirado;
  if (p.base === undefined || Math.abs(o - p.base) > 4000) { p.base = o; p.osc = 20; p.cada = lento ? 150 : 70; p.tirado = 0; }
  const d = tirado - p.tirado; if (p.tirado && d > 0 && d < 1000) p.cada += (d - p.cada) * .1; p.tirado = tirado; p.base = Math.min(p.base + .4, o); p.osc = Math.max(p.osc * .985, Math.min(400, o - p.base));
  p.alvoAtraso = lim(p.cada + p.osc + 22, 90, 480); p.atraso ??= p.alvoAtraso; return tirado + p.base;
}
function tira(i) { for (const e of [...ents.values()]) if (e.id.startsWith(i + '.')) e.some(); }
const qualPip = k => nu(k, 0, PIPS.length - 1) | 0;
function evento(dono, x) {
  const n = i => nu(x[i], -100, 200), e = ents.get(dono + '.' + (x[2] | 0));
  if (x[1] === 's' && e && ARMAS[e.w].auto) { e.calor = Math.min(1, calor(e) + .13); e.quente = relogio; }
  if (x[1] === 's' && e) { const f = []; for (let i = 4; i + 2 < x.length && f.length < 3; i += 3) f.push(new T.Vector3(n(i), n(i + 1), n(i + 2))); clarao(e, nu(x[3], 0, ARMAS.length - 1) | 0, f); }
  if (x[1] === 'g' && e) { lanca(e, new T.Vector3(n(3), n(4), n(5)), new T.Vector3(n(6), n(7), n(8)), false); clarao(e, 3, []); }
  if (x[1] === 'b') { const i = x[5] ? voando.findIndex(g => g.id === x[5]) : -1; if (i >= 0) tiraPip(i); explode(n(2), n(3), n(4), !!x[5]); }
  if (x[1] === 'h' || x[1] === 'm') { const m = x[1] === 'm'; vistoDeFora(ents.get(String(x[2])), nu(x[3], 0, 200), String(x[4]), !!x[m ? 5 : 6]); }
  if (x[1] === 'h') { const t = ents.get(String(x[2])); if (t && t.meu) leva(t, { dano: nu(x[3], 0, 200), quem: String(x[4]), w: x[5] | 0, cab: !!x[6], bruto: nu(x[7], 0, 1e12), seq: x[0], dono }); }
  if (x[1] === 'x') { const t = ents.get(String(x[2])); if (t && !t.meu && t.id.startsWith(dono + '.')) morre(t, String(x[3]), x[4] | 0, !!x[5]); }
  if (x[1] === 'q' && String(x[3]).startsWith(dono + '.')) entrega(String(x[2]), String(x[3]));
  if (x[1] === 'd') { const t = ents.get(String(x[2])); if (t && t.meu && modoB()) recebeArma(t, nu(x[3], 0, ARMAS.length - 1) | 0, nu(x[4], 0, 99) | 0, x[5]); }
  if (x[1] === 'u') { const t = ents.get(String(x[2])); if (t && t.meu && modoB()) recebePip(t, qualPip(x[3]), x[4]); }
  if (x[1] === 'l' && ents.get(String(x[4]))) soltaPip(qualPip(x[2]), String(x[3]), ents.get(String(x[4])), new T.Vector3(n(5), n(6), n(7)), new T.Vector3(n(8), n(9), n(10)), false);
  if (x[1] === 'f') { const i = voando.findIndex(g => g.id === x[2]); if (i >= 0) tiraPip(i); claraoEm(n(3), n(4), n(5), String(x[6]), x[7]); }
  if (x[1] === 'p') pegaKit(x[2] | 0);
  if (x[1] === 'v') { nuvem(n(2), .3, n(3), 12, ['#cfd8ea', '#8fa0b8'], 3, .16, .5, 0); nuvem(n(4), .3, n(5), 12, ['#cfd8ea', '#8fa0b8'], 3, .16, .5, 0); somEm('duto', n(4), n(5)); }
}
let nb = 0;
function ajustaBots() { // só um jogador (o de menor código) controla os robôs
  const at = [...pares].filter(([, p]) => p.a).map(([i]) => i), lider = at.every(i => EU < i), meus = t => [...ents.values()].filter(e => e.bot && (t === undefined || e.time === t));
  const acerta = (n, t) => { let l = meus(t); while (l.length > n) { saiBot(l); l = meus(t); } for (let i = l.length; i < n; i++) novoBot(t); };
  if (lider && modoB() && conf.p) { acerta(conf.p[0], 0); acerta(conf.p[1], 1); } else acerta(lider ? conf.n : 0);
}
function saiBot(l) { // sai primeiro quem já caiu; quem leva a bomba fica por último
  const peso = e => (e.morto ? 0 : 2) + (pl && pl.d === e.id ? 1 : 0); l.reduce((a, b) => peso(b) <= peso(a) ? b : a).some();
}
function novoBot(t) {
  const us = [...ents.values()].map(e => e.nome), nm = NOMES.filter(n => !us.includes(n)), cs = CORES.map((_, i) => i).filter(i => ![...ents.values()].some(e => e.cor === i));
  const e = new Ent(EU + '.' + (1 + nb++ % 90), true, nm[Math.floor(rnd(0, nm.length))] || 'Robô', cs[Math.floor(rnd(0, cs.length))] ?? 0, Math.floor(rnd(0, 30 * CORPOS.length))); e.bot = true; e.faca = Math.floor(rnd(0, FACAS.length));
  if (!modoB()) return nasce(e);
  e.time = -1; poeTime(e, t ?? (doTime(0).length > doTime(1).length ? 1 : 0)); nasce(e); equipa(e, true); if (!pl) return;
  const andando = vi.n === pl.n, so = !doTime(e.time).some(o => o !== e); // time vazio: o primeiro já entra jogando, senão a rodada acabaria na hora
  if (pl.f === 0 ? andando : pl.f === 1 && andando && so) botCompra(e); else if (pl.f) espera(e);
}
setInterval(() => { if (jogando) rede.publica(estado()); }, 70); setInterval(() => { if (!jogando) rede.publica(estado()); }, 700);

// ---------- rodada ----------
// votação do próximo mapa, entre o fim de uma partida e o começo da outra
let meuVoto = -1; const votando = () => !!fim || (modoB() && !!pl && pl.f === 3);
function contaVotos() { const n = M.MAPAS.map(() => 0); if (meuVoto >= 0) n[meuVoto]++; for (const p of pares.values()) if (p.a && p.b && p.b[0] === rodada && n[p.b[1]] >= 0) n[p.b[1]]++; return n; }
function mapaEleito() { const n = contaVotos(), mx = Math.max(...n); return n[mapa] === mx ? mapa : n.indexOf(mx); } // empate ou ninguém votando: fica o atual
function proximaPartida() {
  const m = mapaEleito(); if (m !== mapa) mudaMapa({ m, v: voto.v + 1, t: Date.now(), q: EU }, 'votação'); novaRodada(rodada + 1);
}
function novaRodada(r) { limpaPips(); rodada = r; fim = null; meuVoto = -1; for (const e of ents.values()) if (e.meu) { e.k = e.d = 0; nasce(e, true); } $('tabela').hidden = true; aviso('Valendo!', 'Primeiro a ' + META + ' pontos', 1.6); }
function placar() { return [...ents.values()].sort((a, b) => modoB() && a.time !== b.time ? a.time - b.time : b.k - a.k || a.d - b.d); }
function rodadaTick(dt) {
  if (modoB()) return bombaTick(dt);
  if (fim) { if (relogio > fim.ate) proximaPartida(); else if (relogio - fim.t > 2 && $('tabela').hidden) { avisoAte = 0; tabela(); $('tabela').hidden = false; } return; }
  for (const e of ents.values()) if (e.k >= META && (e.meu || pares.get(e.id.split('.')[0])?.r === rodada)) { fim = { ate: relogio + 12, e, t: relogio }; meuVoto = -1; Som.toca('fim'); aviso(e === eu ? 'Você venceu!' : e.nome + ' venceu!', 'Já vem a votação do mapa', 2); if (e.meu) { e.danca = true; e.morto = 0; } for (const o of ents.values()) if (o.meu && o.morto) nasce(o, true); break; }
}

// ---------- modo bomba ----------
// Dois times em rodadas: um leva a panela de pressão cheia de milho até um dos dois lugares do mapa, o Sol ou a Lua, e o outro impede.
// Quem tem o menor código conduz a rodada (pl) e todos publicam a última cópia; vale a de maior versão.
const TIMES = [{ n: 'Time Laranja', cor: 1 }, { n: 'Time Verde', cor: 4 }], METAB = 5, VIRA = 4, T_PREP = 9, T_ROD = 115, T_PAVIO = 35, T_PLANTA = 3, T_DESARMA = 5, T_LUVA = 3;
const MOTIVO = ['todo o outro time caiu', 'o tempo acabou', 'a panela estourou', 'a panela foi desarmada'];
let pl = null, vi = {}, bipEm = 0, timeProx = -1;
const modoB = () => !!partida && partida.modo === 1, parada = () => !!fim || (modoB() && (!pl || pl.f === 0 || pl.f === 3));
const ladoAtaque = () => pl && pl.inv ? 1 : 0, ataca = e => e.time === ladoAtaque(), amigos = (a, b) => modoB() && a && b && a !== b && a.time === b.time;
const corDe = e => modoB() ? TIMES[e.time].cor : e.cor;
const novaPl = v => ({ v, n: 1, f: 0, t: T_PREP, p: [0, 0], inv: 0, s: 0, x: 0, z: 0, d: '', pg: 0, pq: '', m: 0 });
const lerPl = a => Array.isArray(a) ? { v: nu(a[0], 0, 1e9), n: nu(a[1], 1, 99) | 0, f: nu(a[2], 0, 3) | 0, t: nu(a[3], 0, 200), p: [nu(a[4], 0, 99) | 0, nu(a[5], 0, 99) | 0], inv: a[6] ? 1 : 0, s: nu(a[7], 0, 4) | 0, x: nu(a[8], 0, LX), z: nu(a[9], 0, LZ), d: String(a[10]).slice(0, 12), pg: nu(a[11], 0, 1), pq: String(a[12]).slice(0, 12), m: nu(a[13], 0, 3) | 0, g: a[14] ? 1 : 0 } : null;
const escPl = () => [pl.v, pl.n, pl.f, +pl.t.toFixed(1), ...pl.p, pl.inv, pl.s, +pl.x.toFixed(1), +pl.z.toFixed(1), pl.d, +pl.pg.toFixed(2), pl.pq, pl.m, pl.g || 0];
const lidera = () => [...pares].every(([i, p]) => !p.a || EU < i);
function poeTime(e, t) {
  if (e.time === t && e.corT === corDe(e)) return; e.time = t; e.corT = corDe(e); e.b.setCor(CORES[e.corT]); if (e === eu) { vmK = -1; trocaVM(); }
  if (e.tag) { const m = texto(e.nome, !modoB() || !eu ? '#ffffff' : amigos(e, eu) ? '#9dffcf' : '#ff9a9a', 12); e.tag.material.map = m; }
}
const doTime = t => [...ents.values()].filter(e => e.time === t), vivosDo = t => doTime(t).filter(e => !e.morto);
function menorTime(gente) { const n = [0, 1].map(t => doTime(t).filter(e => e !== eu && (!gente || e.id.endsWith('.0'))).length); return n[0] === n[1] ? (gente ? menorTime(false) : 0) : n[0] < n[1] ? 0 : 1; }
function lugarDaBase(e) { const q = M.atual.bases[ataca(e) ? 0 : 1]; for (let i = 0; i < 200; i++) { const x = (q[0] + rnd(0, q[2])) * M.C, z = (q[1] + rnd(0, q[3])) * M.C; if (M.passa(x, z) && (i > 60 || ![...ents.values()].some(o => o !== e && !o.morto && Math.hypot(o.x - x, o.z - z) < 1.2))) return { x, z }; } return M.pontoSolto(); }
const LUGAR = [{ n: 'Sol', o: 'o Sol', no: 'no Sol', cor: '#ffb52e' }, { n: 'Lua', o: 'a Lua', no: 'na Lua', cor: '#8f7bff' }]; // os mesmos sinais em todos os mapas
const noSitio = e => e.y < .7 && M.atual.sitios.some(s => Math.hypot(e.x - s.x, e.z - s.z) < s.r);
const sitioPerto = e => { const [a, b] = M.atual.sitios.map(s => Math.hypot(e.x - s.x, e.z - s.z)); return a <= b ? 0 : 1; };
const nomeSitio = i => LUGAR[i].n + ' (' + M.atual.sitios[i].n + ')';
const podeUsar = e => modoB() && pl.f === 1 && !e.morto && e.chao && (pl.s === 0 ? pl.d === e.id && ataca(e) && noSitio(e) : pl.s === 2 && !ataca(e) && Math.hypot(e.x - pl.x, e.z - pl.z) < 1.8);
function espera(e) { e.morto = relogio - 1; e.estourou = true; e.hp = 0; } // chegou no meio da rodada: assiste até a próxima
function acabaRodada(t, m) { pl.f = 2; pl.t = 5; pl.p[t]++; pl.g = t; pl.m = m; pl.pg = 0; pl.pq = ''; }
function comecaRodada(n) {
  pl.n = n; pl.f = 0; pl.t = T_PREP; pl.inv = n > VIRA ? 1 : 0; pl.s = 0; pl.d = ''; pl.pg = 0; pl.pq = '';
  if (!conf.p) for (let k = 0; k < 8; k++) { const a = doTime(0), b = doTime(1), g = a.length > b.length ? a : b, r = g.find(e => e.bot); if (Math.abs(a.length - b.length) < 2 || !r) break; poeTime(r, 1 - r.time); }
}
function conduz(dt) {
  pl.v++; pl.t -= dt; const at = ladoAtaque();
  if (pl.f === 0) { if (pl.t <= 0) { pl.f = 1; pl.t = T_ROD; } }
  else if (pl.f === 2) { if (pl.t <= 0) { if (Math.max(...pl.p) >= METAB) { pl.f = 3; pl.t = 10; } else comecaRodada(pl.n + 1); } return; }
  else if (pl.f === 3) { if (pl.t <= 0) { const m = mapaEleito(); pl.p = [0, 0]; if (m !== mapa) mudaMapa({ m, v: voto.v + 1, t: Date.now(), q: EU }, 'votação'); comecaRodada(1); } return; }
  if (pl.s === 0) {
    let e = ents.get(pl.d); if (e && e.time !== at) e = null;
    if (pl.f === 1 && pl.d && !ents.has(pl.d)) pl.s = 1; // quem levava saiu da partida: a bomba fica onde estava
    else if (e && e.morto && pl.f === 1) { pl.s = 1; pl.x = e.x; pl.z = e.z; }
    else if (e) { pl.x = e.x; pl.z = e.z; }
    else { const l = vivosDo(at), h = l.filter(o => !o.bot && o.id.endsWith('.0')), q = h.length ? h : l; pl.d = q.length ? q[Math.floor(rnd(0, q.length))].id : ''; }
  } else if (pl.s === 1) { const e = vivosDo(at).find(o => Math.hypot(o.x - pl.x, o.z - pl.z) < 1.2); if (e) { pl.s = 0; pl.d = e.id; } }
  if (pl.f !== 1) return;
  const u = [...ents.values()].filter(e => e.usa && podeUsar(e)), q = u.find(e => e.id === pl.pq) || u[0];
  if (!q) { pl.pg = 0; pl.pq = ''; } else {
    if (pl.pq !== q.id) { pl.pq = q.id; pl.pg = 0; } pl.pg += dt / (pl.s === 0 ? T_PLANTA : q.luva ? T_LUVA : T_DESARMA);
    if (pl.pg >= 1) { pl.pg = 0; pl.pq = ''; if (pl.s === 0) { pl.s = 2; pl.t = T_PAVIO; pl.x = q.x - Math.sin(q.yaw) * .5; pl.z = q.z - Math.cos(q.yaw) * .5; } else { pl.s = 3; return acabaRodada(1 - at, 3); } }
  }
  if (pl.t <= 0) { if (pl.s === 2) { pl.s = 4; return acabaRodada(at, 2); } return acabaRodada(1 - at, 1); }
  if (pl.s === 2 || pl.t < T_ROD - 1.5) { // dá tempo de todo mundo aparecer renascido
    if (doTime(1 - at).length && !vivosDo(1 - at).length) return acabaRodada(at, 0);
    if (pl.s !== 2 && doTime(at).length && !vivosDo(at).length) return acabaRodada(1 - at, 0);
  }
}
function bombaTick(dt) {
  let m = null; for (const p of pares.values()) if (p.a && p.pl && (!m || p.pl.v > m.v)) m = p.pl;
  if (m && m.v > pl.v) pl = { ...m, p: [...m.p] }; else if (!lidera()) pl.t = Math.max(0, pl.t - dt);
  if (lidera()) conduz(dt);
  if (vi.n !== pl.n || (pl.f === 0 && vi.f !== 0)) {
    plano = Math.random() < .5 ? 0 : 1; alerta = { i: 0, t: 0 }; meuVoto = -1;
    if (vi.f === 3) for (const e of ents.values()) if (e.meu) e.k = e.d = 0;
    if (timeProx >= 0) { poeTime(eu, timeProx); timeProx = -1; pPausa(); }
    limpaPips(); soltas = []; pipsChao = []; const zera = !vi.n || pl.n === 1 || pl.n === VIRA + 1; for (const e of ents.values()) { poeTime(e, e.time); if (e.meu && (pl.f === 0 || !vi.n)) { equipa(e, zera); nasce(e, true); if (e.bot && pl.f === 0) botCompra(e); if (pl.f !== 0) espera(e); } } $('tabela').hidden = !tecla.Tab; granadas.splice(0).forEach(g => cena.remove(g.m)); for (const k of kits) k.volta = 0;
    if (pl.f === 0) aviso(pl.n === VIRA + 1 ? 'Troca de lado!' : 'Rodada ' + pl.n, ataca(eu) ? `Plante no ${nomeSitio(0)} ou na ${nomeSitio(1)}` : `Defenda o ${nomeSitio(0)} e a ${nomeSitio(1)}`, T_PREP); else aviso('Rodada em andamento', 'Você entra na próxima', 4);
    loja = pl.f === 0; pintaLoja();
  }
  if (vi.f === 0 && pl.f === 1) { loja = false; pintaLoja(); aviso('Valendo!', pl.d === eu.id ? 'Você está com a bomba' : '', 1.8); Som.toca('pronto'); }
  if (vi.s !== pl.s) {
    for (const e of ents.values()) if (e.bot) { e.rota = null; e.guarda = 0; }
    if (pl.s === 2) { const q = ents.get(pl.d); if (q && q.meu) ganha(q, 5); aviso('Bomba plantada ' + LUGAR[sitioPerto(pl)].no + '!', ataca(eu) ? 'Proteja até estourar' : 'Desarme antes de estourar', 2.6); Som.toca('plantou'); }
    if (pl.s === 1 && ataca(eu) && !eu.morto) aviso('A bomba caiu!', 'Passe por cima para pegar', 1.8);
    if (pl.s === 0 && pl.d === eu.id && pl.f === 1 && vi.s === 1) aviso('Você pegou a bomba', 'Leve até o Sol ou a Lua', 1.8);
    if (pl.s === 3) { const q = ents.get(vi.pq); if (q && q.meu) ganha(q, 5); }
    if (pl.s === 4) { for (let i = 0; i < 4; i++) nuvem(pl.x, 1 + i * .6, pl.z, 40, ['#fff6dc', '#ffe9a8', '#ffffff', '#ffd23f'], 11 + i * 3, .24, 1.7, 7); explode(pl.x, 1, pl.z); fala('POC POC POC!', pl.x, 3, pl.z, '#fff0cf', 2.2, 1.6); somEm('explosao', pl.x, pl.z, 3); for (const e of ents.values()) if (e.meu && !e.morto && Math.hypot(e.x - pl.x, e.z - pl.z) < 13) { e.prot = 0; fere(e, 500, '', 3, false, true); } }
  }
  if (vi.f === 1 && pl.f === 2) for (const e of ents.values()) if (e.meu) ganha(e, premio(e.time), true);
  if (vi.f !== pl.f && pl.f === 2) { const g = pl.g === eu.time; aviso(g ? 'Seu time venceu a rodada!' : 'O outro time venceu a rodada', 'Porque ' + MOTIVO[pl.m] + '. Você ganhou ' + premio(eu.time) + ' milhos', 4.6); Som.toca(g ? 'ganhou' : 'perdeu'); }
  if (vi.f !== pl.f && pl.f === 3) { avisoAte = 0; tabela(); $('tabela').hidden = false; Som.toca('fim'); for (const e of ents.values()) if (e.meu && !e.morto && e.time === pl.g) e.danca = true; }
  if (pl.s === 2 && pl.f === 1 && relogio > bipEm) { bipEm = relogio + lim(pl.t / T_PAVIO, .1, 1); somEm(pl.t < 10 ? 'bipFim' : 'bip', pl.x, pl.z, 2.4); }
  if (loja && !podeComprar(eu)) { loja = false; pintaLoja(); }
  vi = { n: pl.n, f: pl.f, s: pl.s, pq: pl.pq };
}
// ---------- economia do modo bomba ----------
// A moeda é o milho. Cada dono cuida do milho dos seus bonecos; quem cai perde o que comprou.
const MILHO_INI = 14, MILHO_MAX = 90, AVENTAL = 50;
const LOJA = [
  { w: 6, p: 12 }, { w: 2, p: 15 }, { w: 1, p: 24, nota: 'Um tiro na cabeça mata' }, { w: 3, p: 30 }, { w: 4, p: 34, nota: 'Um tiro no tronco ou na cabeça mata' }, { w: 7, p: 10, nota: 'Um tiro na cabeça mata' },
  { x: 'avental', n: 'Avental acolchoado', p: 10, nota: 'Segura metade do dano' }, { x: 'luva', n: 'Luva térmica', p: 6, nota: 'Desarma em ' + T_LUVA + ' s' },
  { g: 0, n: PIPS[0].n, p: 6, nota: 'Smoke: joga com Q' }, { g: 1, n: PIPS[1].n, p: 4, nota: 'Bang: joga com F' }, { g: 2, n: PIPS[2].n, p: 8, nota: 'Granada: joga com X' }
];
let loja = false, vendendo = false;
const premio = t => t === pl.g ? 20 : 12 + Math.min(9, 3 * Math.max(0, pl.p[1 - t] - pl.p[t])); // quem está atrás no placar recebe uma ajuda
function ganha(e, n, quieto) { e.milho = Math.min(MILHO_MAX, e.milho + n); if (e === eu && !quieto) fala('+' + n + ' milhos', e.x - Math.sin(e.yaw) * 2, e.y + 1.1, e.z - Math.cos(e.yaw) * 2, '#ffd23f', .22, .9); }
function equipa(e, zera) { // começo de rodada
  if (zera) e.milho = MILHO_INI + 8 * ((pl.n - 1) % VIRA); // quem chega no meio não começa tão atrás
  if (!e.kit.some(ehPistola)) e.kit.splice(-1, 0, 0);
  if (e.w === 5) e.w = e.kit[0];
  if (zera || e.morto) { e.kit = [0, 5]; e.w = 0; e.avental = 0; e.luva = false; e.pip = PIPS.map(() => 0); }
  e.pipComp = PIPS.map(() => 0); e.pipAch = PIPS.map(() => 0); e.pediuPip = new Map(); e.novo = new Set();
}
const naBase = e => { const q = M.atual.bases[ataca(e) ? 0 : 1], x = e.x / M.C, z = e.z / M.C; return x > q[0] && x < q[0] + q[2] && z > q[1] && z < q[1] + q[3]; };
const podeComprar = e => modoB() && !!pl && !e.morto && (pl.f === 0 || (pl.f === 1 && pl.s === 0 && pl.t > T_ROD - 12 && naBase(e)));
const situaItem = (e, i) => { const l = LOJA[i]; if (l.g !== undefined) return Math.max(e.pip[l.g], e.pipComp?.[l.g] || 0) >= PIPS[l.g].max ? 'tem' : e.milho < l.p ? 'caro' : ''; return (l.x ? l.x === 'avental' ? e.avental >= AVENTAL : e.luva : e.kit.includes(l.w)) ? 'tem' : l.x === 'luva' && ataca(e) ? 'defesa' : e.milho < l.p ? 'caro' : ''; };
function compra(e, i) {
  const l = LOJA[i]; if (!l || !podeComprar(e)) return false; if (situaItem(e, i)) { if (e === eu) Som.toca('seco'); return false; }
  e.milho -= l.p; (e.novo ||= new Set()).add(l.x || l.w); if (l.x === 'avental') e.avental = AVENTAL; else if (l.x) e.luva = true; else if (l.g !== undefined) { e.pip[l.g]++; e.pipComp[l.g]++; }
  else { const v = noLugar(e, l.w); if (v !== undefined && v) solta(e, v); encaixa(e, l.w, ARMAS[l.w].pente, true); e.novo.add(l.w); } // a arma antiga fica no chão, para um parceiro
  if (e === eu) { Som.toca('kit'); pintaLoja(); } return true;
}
// Venda: o que foi comprado nesta rodada e não foi usado (e.novo) volta inteiro; o resto, e o que foi achado no chão, volta pela metade. Pistola inicial e faca não se vendem.
function valorVenda(e, i) { // 0: não tem o que vender
  const l = LOJA[i], meio = Math.floor(l.p / 2), novo = e.novo?.has(l.x || l.w); if (l.g !== undefined) return e.pip[l.g] ? e.pipComp?.[l.g] > 0 && e.pip[l.g] > (e.pipAch?.[l.g] || 0) ? l.p : meio : 0;
  if (l.x === 'avental') return e.avental <= 0 ? 0 : novo && e.avental >= AVENTAL ? l.p : Math.max(1, Math.floor(meio * e.avental / AVENTAL));
  return (l.x ? e.luva : e.kit.includes(l.w)) ? novo ? l.p : meio : 0;
}
function vende(e, i) {
  const l = LOJA[i]; if (!l || !podeComprar(e)) return false; const v = Math.min(valorVenda(e, i), MILHO_MAX - e.milho); if (v <= 0) { if (e === eu) Som.toca('seco'); return false; }
  if (l.g !== undefined) { e.pip[l.g]--; menosAchada(e, l.g); e.pipComp[l.g] = Math.max(0, e.pipComp[l.g] - 1); } else if (l.x === 'avental') e.avental = 0; else if (l.x) e.luva = false;
  else { e.kit = e.kit.filter(w => w !== l.w); if (!e.kit.some(ehPistola)) { e.kit.splice(-1, 0, 0); e.mun[0] = ARMAS[0].pente; } if (e.w === l.w) { e.w = e.kit[0]; e.rec = 0; e.prox = relogio + .28; if (e === eu) { zoom = false; trocaVM(); } } }
  e.novo?.delete(l.x || l.w); ganha(e, v); if (e === eu) { Som.toca('kit'); pintaLoja(); } return true;
}
const usaItem = i => vendendo ? vende(eu, i) : compra(eu, i);
function botCompra(b) {
  if (nivelDe(b).insano) return compraInsano(b);
  if (principal(b) === undefined) { const l = [2, 2, 0, 1, 4, 3].filter(i => LOJA[i].p <= b.milho), caras = l.filter(i => LOJA[i].p >= 24), q = caras.length ? caras : l; if (q.length && (caras.length || pl.n === 1 || pl.n === VIRA + 1 || Math.random() < .6)) compra(b, q[Math.floor(rnd(0, q.length))]); }
  if (Math.random() < .8) compra(b, 6); if (!ataca(b) && Math.random() < .5) compra(b, 7); if (principal(b) === undefined && Math.random() < .3) compra(b, 5);
}
// ---------- armas no chão ----------
// Cada arma solta pertence a quem a soltou, e só ele a entrega: quem quer pegar pede ('q') e o dono responde ('d').
// Assim, se dois jogadores passam juntos, só o primeiro pedido leva.
let soltas = [], nSolta = 0; const ehPistola = w => w === 0 || w === 7, principal = e => e.kit.find(w => w !== 5 && !ehPistola(w)), noLugar = (e, w) => ehPistola(w) ? e.kit.find(ehPistola) : principal(e);
const lerSoltas = l => Array.isArray(l) ? l.slice(0, 16).filter(Array.isArray).map(i => ({ id: String(i[0]).slice(0, 24), w: nu(i[1], 0, ARMAS.length - 1) | 0, x: nu(i[3], 0, LX), y: nu(i[4], 0, 20), z: nu(i[5], 0, LZ), de: String(i[6]).slice(0, 16) })) : [];
const todasSoltas = () => { const l = [...soltas]; for (const p of pares.values()) if (p.a && p.soltas) l.push(...p.soltas); return l; };
function encaixa(e, w, mun, usa) { // põe a arma no lugar dela: principal, pistola, faca
  const p = ehPistola(w) ? principal(e) : w, q = ehPistola(w) ? w : e.kit.find(ehPistola); e.kit = [p, q, 5].filter(i => i !== undefined); e.mun[w] = mun;
  if (usa || !e.kit.includes(e.w)) { e.w = usa ? w : e.kit[0]; e.rec = 0; e.prox = relogio + .28; if (e === eu) { zoom = false; trocaVM(); } }
}
function solta(e, w, caiu) { // na frente; se houver um parceiro na direção da mira, cai no pé dele
  let x = e.x, z = e.z; const s = -Math.sin(e.yaw), c = -Math.cos(e.yaw);
  if (!caiu) {
    const a = [...ents.values()].filter(o => amigos(o, e) && !o.morto).map(o => ({ o, d: Math.hypot(o.x - e.x, o.z - e.z) })).filter(({ o, d }) => d > .3 && d < 7 && ((o.x - e.x) * s + (o.z - e.z) * c) / d > .92 && M.ve({ x: e.x, y: e.y + 1, z: e.z }, { x: o.x, y: o.y + 1, z: o.z })).sort((a, b) => a.d - b.d)[0];
    if (a) { const k = Math.max(0, a.d - .6) / a.d; x += (a.o.x - e.x) * k; z += (a.o.z - e.z) * k; } else { const d = Math.max(0, Math.min(2.8, M.raio(e.x, e.y + .5, e.z, s, 0, c, 3.4) - .5)); x += s * d; z += c * d; }
  }
  const id = EU + '-' + ++nSolta; soltas.push({ id, w, mun: e.mun[w], x, y: M.alturaChao(x, z, e.y + .3, .2), z, de: e.id }); e.novo?.delete(w); if (soltas.length > 12) soltas.shift(); e.evita = id; somEm('recarga', e.x, e.z, .7);
}
function largaArma() { // tecla G
  const w = eu.w; if (!modoB() || !pl || pl.f === 3 || eu.morto || eu.usa) return; if (w === 5) return void Som.toca('seco'); solta(eu, w); eu.kit = eu.kit.filter(i => i !== w); eu.w = eu.kit[0]; eu.rec = 0; eu.prox = relogio + .28; zoom = false; trocaVM();
}
function entrega(id, quem) { if (pipsChao.some(o => o.id === id)) return entregaPip(id, quem); const i = soltas.findIndex(o => o.id === id), e = ents.get(quem); if (i < 0 || !e || !pl) return; const [o] = soltas.splice(i, 1); if (e.meu) recebeArma(e, o.w, o.mun, pl.n); else ev('d', quem, o.w, o.mun, pl.n); }
function recebeArma(e, w, mun, n) {
  if (!pl || n !== pl.n) return; if (e.morto) { e.mun[w] = mun; return solta(e, w, true); } // caiu enquanto pegava: volta para o chão
  const v = noLugar(e, w); if (v !== undefined) solta(e, v, true); encaixa(e, w, mun, v !== undefined || e.bot || (!ehPistola(w) && relogio - e.atirou > 1)); somEm('kit', e.x, e.z); if (e === eu) fala(ARMAS[w].nome, e.x - Math.sin(e.yaw) * 2, e.y + 1.1, e.z - Math.cos(e.yaw) * 2, ARMAS[w].cor, .22, .9);
}
function armaPerto(e, r) { let m = null, d = r; for (const i of todasSoltas()) { const q = Math.hypot(i.x - e.x, i.z - e.z); if (q < d && Math.abs(i.y - e.y) < 1.2) { d = q; m = i; } } return m; }
function pede(e, i) { if (e.pediu === i.id && relogio < e.pediuAte) return; e.pediu = i.id; e.pediuAte = relogio + .7; if (soltas.includes(i)) entrega(i.id, e.id); else ev('q', i.id, e.id); }
function pegaArmas(e) { // passando por cima, pega sozinho se o lugar da arma está vazio
  if (e.morto || !modoB() || !pl || pl.f === 3) return; if (e.evita) { const i = todasSoltas().find(i => i.id === e.evita); if (!i || Math.hypot(i.x - e.x, i.z - e.z) > 1.6) e.evita = ''; }
  const i = armaPerto(e, 1.1); if (i && i.id !== e.evita && noLugar(e, i.w) === undefined) pede(e, i);
}
const paraTrocar = () => { if (!modoB() || !pl || pl.f === 3 || eu.morto || podeUsar(eu)) return null; const i = armaPerto(eu, 1.6); return i && !eu.kit.includes(i.w) ? i : null; };
// Pipocas de jogar de quem cai: mesma regra de dono das armas, com a entrega pelo evento 'u'. Passando por cima, pega até o limite.
let pipsChao = []; const COR_PIP = ['#cfcadb', '#ffe08a', '#ff7a4c'];
const lerPips = (l, i) => Array.isArray(l) ? l.slice(0, 24).filter(Array.isArray).map(p => ({ id: i + '-' + (p[0] | 0), k: qualPip(p[1]), x: nu(p[2], 0, LX), y: nu(p[3], 0, 20), z: nu(p[4], 0, LZ), de: i + '.' + (p[5] | 0) })) : [];
const todasPips = () => { const l = [...pipsChao]; for (const p of pares.values()) if (p.a && p.pips) l.push(...p.pips); return l; };
const menosAchada = (e, k) => { if (e.pipAch) e.pipAch[k] = Math.min(e.pipAch[k], e.pip[k]); }; // a comprada sai primeiro, e a achada nunca é vendida pelo preço inteiro
function caiPip(e, k, lado) { // em volta do corpo, sem atravessar parede
  const a = e.yaw + lado, s = -Math.sin(a), c = -Math.cos(a), d = Math.max(0, Math.min(.8, M.raio(e.x, e.y + .4, e.z, s, 0, c, 1.2) - .3)), x = e.x + s * d, z = e.z + c * d;
  pipsChao.push({ id: EU + '-' + ++nSolta, k, x, y: M.alturaChao(x, z, e.y + .3, .1), z, de: e.id }); if (pipsChao.length > 24) pipsChao.shift();
}
function caemPips(e) { let n = 0; for (const k of PIPS.keys()) for (; e.pip[k] > 0; e.pip[k]--) caiPip(e, k, [PI / 2, -PI / 2, PI, 0][n++ % 4]); e.pipAch = PIPS.map(() => 0); }
function entregaPip(id, quem) { const e = ents.get(quem); if (!e || !pl) return; const [o] = pipsChao.splice(pipsChao.findIndex(o => o.id === id), 1); if (e.meu) recebePip(e, o.k, pl.n); else ev('u', quem, o.k, pl.n); }
function recebePip(e, k, n) {
  if (!pl || n !== pl.n) return; if (e.morto || e.pip[k] >= PIPS[k].max) return caiPip(e, k, PI); // caiu ou encheu enquanto pegava: volta para o chão
  e.pip[k]++; (e.pipAch ||= PIPS.map(() => 0))[k]++; somEm('kit', e.x, e.z); if (e === eu) { fala(PIPS[k].n, e.x - Math.sin(e.yaw) * 2, e.y + 1.1, e.z - Math.cos(e.yaw) * 2, COR_PIP[k], .22, .9); if (loja) pintaLoja(); }
}
function pegaPips(e) { // dos bots, só o insano sabe jogar: os outros deixam no chão para quem usa
  if (e.morto || !modoB() || !pl || pl.f === 3 || (e.bot && !nivelDe(e).insano) || !PIPS.some((p, k) => e.pip[k] < p.max)) return;
  const perto = todasPips().map(i => ({ i, d: Math.hypot(i.x - e.x, i.z - e.z) })).filter(({ i, d }) => d < 1.1 && Math.abs(i.y - e.y) < 1.2).sort((a, b) => a.d - b.d), ja = e.pediuPip ||= new Map();
  PIPS.forEach((p, k) => { for (const { i } of perto.filter(q => q.i.k === k).slice(0, p.max - e.pip[k])) { if (relogio < ja.get(i.id)) continue; ja.set(i.id, relogio + .7); if (pipsChao.includes(i)) entregaPip(i.id, e.id); else ev('q', i.id, e.id); } });
}
// desenho: a arma deitada, girando devagar, com um anel da cor dela
const vistas = new Map(), guardadas = [...ARMAS, ...PIPS].map(() => []), modeloDe = i => i.k === undefined ? i.w : ARMAS.length + i.k; // depois das armas vêm as pipocas de jogar
function armaNoChao(w) { const g = new T.Group(); const a = fazArma(w, true); a.rotation.z = PI / 2; a.position.y = .16; a.scale.setScalar(1.15); const n = new T.Mesh(new T.RingGeometry(.5, .6, 32), new T.MeshBasicMaterial({ color: ARMAS[w].cor, transparent: true, opacity: .8, depthWrite: false })); n.rotation.x = -PI / 2; n.position.y = .035; g.add(a, n); g.userData = { a, n }; cena.add(g); return g; }
const gAnelPip = new T.RingGeometry(.27, .34, 28), mAnelPip = COR_PIP.map(color => new T.MeshBasicMaterial({ color, transparent: true, opacity: .8, depthWrite: false }));
function pipNoChao(k) { const g = new T.Group(), a = comContorno(gPip[k]), n = new T.Mesh(gAnelPip, mAnelPip[k]); a.scale.setScalar(1.7); a.position.y = .24; n.rotation.x = -PI / 2; n.position.y = .035; g.add(a, n); g.userData = { a, n }; cena.add(g); return g; }
function mostraSoltas() {
  const l = modoB() && jogando ? [...todasSoltas(), ...todasPips()] : [], ids = new Set(l.map(i => i.id));
  for (const [id, v] of vistas) if (!ids.has(id)) { v.g.visible = false; guardadas[v.w].push(v.g); vistas.delete(id); }
  for (const i of l) {
    let v = vistas.get(i.id);
    if (!v) {
      const g = guardadas[modeloDe(i)].pop() || (i.k === undefined ? armaNoChao(i.w) : pipNoChao(i.k));
      const d = ents.get(i.de); g.visible = true; vistas.set(i.id, v = { g, w: modeloDe(i), t: relogio, x: d ? d.x : i.x, y: d ? d.y + .7 : i.y, z: d ? d.z : i.z });
    }
    const k = lim((relogio - v.t) / .4, 0, 1), { a, n } = v.g.userData; v.g.position.set(v.x + (i.x - v.x) * k, v.y + (i.y - v.y) * k + Math.sin(k * PI) * .6, v.z + (i.z - v.z) * k); a.rotation.y = (1 - k) * 9 + relogio * .7; n.visible = k === 1; n.scale.setScalar(1 + Math.sin(relogio * 4) * .08);
  }
}
const armaDoBot = (b, d) => b.kit.length < 3 ? b.kit[0] : b.kit[0] === 4 && d < 5 ? b.kit[1] : b.kit[0];
function pintaLoja() {
  const on = loja && jogando && !!eu && podeComprar(eu); $('loja').hidden = !on; if (!on) { vendendo = false; return; } $('lmilho').textContent = eu.milho; $('loja').className = vendendo ? 'placa vender' : 'placa'; $('ltit').textContent = vendendo ? 'Vender' : 'Loja'; $('lajuda').textContent = vendendo ? 'Aperte a tecla do item para vender. V volta para comprar, B fecha.' : 'Aperte a tecla do item para comprar. V é para vender, B fecha.';
  if (vendendo) return itensLoja.forEach((b, i) => { const l = LOJA[i], v = valorVenda(eu, i), cheio = v > MILHO_MAX - eu.milho; b.className = v && eu.milho < MILHO_MAX ? 'tem' : 'caro'; b.lastChild.textContent = v ? '+' + Math.min(v, MILHO_MAX - eu.milho) : '-'; b.querySelector('small').textContent = !v ? 'Você não tem' : cheio ? 'Limite de ' + MILHO_MAX + ' milhos' : v === l.p ? 'Volta o valor inteiro' : l.x === 'avental' && eu.avental < AVENTAL ? 'Volta menos, está gasto' : 'Volta a metade'; });
  itensLoja.forEach((b, i) => { const s = situaItem(eu, i), l = LOJA[i]; b.className = s; b.lastChild.textContent = l.p; b.querySelector('small').textContent = s === 'tem' ? l.g === undefined ? 'Você já tem' : 'Limite da rodada' : s === 'defesa' ? 'Só para quem defende' : s === 'caro' ? 'Falta ' + (l.p - eu.milho) : l.nota || 'Tecla ' + TECLA_LOJA(i); });
}
function fotosLoja() { // aproveita os retratos já tirados
  LOJA.forEach((l, i) => { const c = itensLoja[i].querySelector('canvas').getContext('2d'); if (l.g !== undefined) { const cs = [['#4a3428', '#6b4a38'], ['#fff6dc', '#ffe08a'], ['#e8432c', '#ff8a3c']][l.g]; c.lineWidth = 4; c.strokeStyle = '#1b1230'; for (let k = 0; k < 7; k++) { c.fillStyle = cs[k % 2]; c.beginPath(); c.arc(80 + Math.cos(k * 1.05) * (k ? 15 : 0), 38 + Math.sin(k * 1.05) * (k ? 14 : 0), 12, 0, 7); c.stroke(); c.fill(); } c.fillStyle = ['#cfcadb', '#8fe9ff', '#3f9b3a'][l.g]; for (const [x, y, q] of [[[70, 14, 8], [88, 9, 9], [104, 16, 7]], [[80, 8, 5], [112, 38, 5], [48, 38, 5], [80, 69, 5]], [[80, 16, 8], [86, 7, 5]]][l.g]) { c.beginPath(); c.arc(x, y, q, 0, 7); c.stroke(); c.fill(); } return; }
    if (!l.x) return c.drawImage(cartas[l.w].cv, 0, 0, 160, 75);
    c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#1b1230'; c.beginPath();
    if (l.x === 'avental') { c.fillStyle = '#5b8def'; c.moveTo(62, 10); c.lineTo(98, 10); c.lineTo(100, 28); c.lineTo(116, 34); c.lineTo(112, 68); c.lineTo(48, 68); c.lineTo(44, 34); c.lineTo(60, 28); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffd23f'; c.beginPath(); c.roundRect(64, 40, 32, 16, 5); c.fill(); c.stroke(); }
    else { c.fillStyle = '#ff7a3c'; c.roundRect(62, 8, 34, 42, 16); c.fill(); c.stroke(); c.beginPath(); c.roundRect(92, 24, 18, 20, 9); c.fill(); c.stroke(); c.fillStyle = '#fff6e2'; c.beginPath(); c.roundRect(58, 48, 42, 20, 6); c.fill(); c.stroke(); } });
}
let plano = 0, alerta = { i: 0, t: 0 }; const ordemBot = b => doTime(b.time).filter(e => e.bot).indexOf(b);
function destinoBot(b) { // para onde o robô vai quando não está vendo ninguém
  const S = M.atual.sitios, em = (x, z, r) => { for (let i = 0; i < 40; i++) { const a = rnd(0, 7), q = rnd(0, r), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (M.passa(X, Z)) return { x: X, z: Z }; } return { x, z }; };
  if (principal(b) === undefined && pl.s !== 2) { const i = todasSoltas().filter(i => !ehPistola(i.w)).map(i => ({ i, d: Math.hypot(i.x - b.x, i.z - b.z) })).sort((a, c) => a.d - c.d)[0]; if (i && i.d < 14 && M.passa(i.i.x, i.i.z)) return { x: i.i.x, z: i.i.z }; }
  if (pl.s === 1 && ataca(b)) return { x: pl.x, z: pl.z };
  if (pl.s === 2) return ataca(b) ? em(pl.x, pl.z, 7) : { x: pl.x, z: pl.z };
  const c = ents.get(pl.d); if (ataca(b)) { // o time vai junto para o lugar escolhido na rodada; um ou outro distrai no outro. Quem leva a bomba sendo gente, os bots acompanham
    let i = plano; if (c && c !== b && !c.bot) { const q = sitioPerto(c); if (Math.hypot(c.x - S[q].x, c.z - S[q].z) < 20) i = q; else if (Math.random() < .5 && !c.morto) return em(c.x, c.z, 5); }
    if (c !== b && pl.t > 45 && ordemBot(b) % 4 === 3) i = 1 - i; const s = S[i]; return c === b ? em(s.x, s.z, s.r - 1.2) : em(s.x, s.z, 8);
  }
  if (c && c.time !== b.time && doTime(b.time).some(o => o.bot && o.alvo === c)) alerta = { i: sitioPerto(c), t: relogio + 14 }; // viram a bomba: o resto corre para lá
  const s = S[relogio < alerta.t && (ordemBot(b) % 3 || S.length < 2) ? alerta.i : (ordemBot(b) + pl.n) % 2]; return em(s.x, s.z, Math.random() < .65 ? 6 : 13);
}
const gPanela = new Pecas().add(tubo(.3, .34, .32, 20), '#e0483f', 0, .19, 0).add(tubo(.34, .06, .34, 20), '#cfd4e6', 0, .38, 0).add(tubo(.3, .05, .22, 20), '#cfd4e6', 0, .43, 0).add(caixa(.16, .07, .1, .02), '#3b3650', .4, .3, 0).add(caixa(.16, .07, .1, .02), '#3b3650', -.4, .3, 0).add(caixa(.3, .16, .06, .02), '#3b3650', 0, .2, .3);
for (let i = 0; i < 9; i++) gPanela.add(bola(.075, 8), i % 2 ? '#fff6dc' : '#ffe08a', Math.cos(i * 2.4) * .06 * (i % 4), .5 + (i % 3) * .05, Math.sin(i * 2.4) * .06 * (i % 4));
const panela = gPanela.malha(); panela.visible = false; cena.add(panela); const luzP = new T.Mesh(bola(.05, 10), new T.MeshBasicMaterial({ color: '#ff2f4d' })); luzP.position.set(0, .2, .35); panela.add(luzP);
// sinais dos lugares de plantar: Sol amarelo e Lua roxa, no chão, no ar, no mapa e na tela
function sinal(c, x, y, r, i) {
  c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineWidth = Math.max(2, r * .16); c.strokeStyle = '#1b1230'; c.fillStyle = LUGAR[i].cor; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff6dc'; c.beginPath();
  if (i) { c.arc(-r * .06, 0, r * .6, .75, 2 * PI - .75); c.arc(r * .3, 0, r * .46, 2 * PI - 1.15, 1.15, true); c.closePath(); } else { for (let k = 0; k < 16; k++) { const a = k * PI / 8, q = r * (k % 2 ? .4 : .7); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }
  c.lineWidth *= .7; c.fill(); c.stroke(); c.restore();
}
for (const i of [0, 1]) sinal($('s' + i).querySelector('canvas').getContext('2d'), 32, 32, 27, i);
const marcas = LUGAR.map((l, i) => {
  const g = new T.Group(), cv = document.createElement('canvas'); cv.width = cv.height = 256; sinal(cv.getContext('2d'), 128, 128, 116, i); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
  const anel = new T.Mesh(new T.RingGeometry(.94, 1, 56), new T.MeshBasicMaterial({ color: l.cor, transparent: true, opacity: .85, depthWrite: false })), disco = new T.Mesh(new T.CircleGeometry(.94, 48), new T.MeshBasicMaterial({ color: l.cor, transparent: true, opacity: .16, depthWrite: false })); for (const m of [anel, disco]) { m.rotation.x = -PI / 2; g.add(m); } anel.position.y = .055; disco.position.y = .05;
  const pl4 = [0, 1, 2, 3].map(() => { const m = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; g.add(m); return m; });
  const placa = new T.Sprite(new T.SpriteMaterial({ map: tx })); placa.scale.setScalar(1.15); g.add(placa); g.visible = false; cena.add(g); return { g, anel, disco, pl4, placa };
}); let marcaDe = -1;
function mostraSitios(on) {
  if (marcaDe !== mapa) { marcaDe = mapa; M.atual.sitios.forEach((s, i) => { const m = marcas[i]; m.g.position.set(s.x, 0, s.z); m.anel.scale.setScalar(s.r); m.disco.scale.setScalar(s.r); m.pl4.forEach((p, k) => { const a = k * PI / 2 + PI / 4, q = s.r * .72, x = Math.cos(a) * q, z = Math.sin(a) * q; p.position.set(x, .06, z); p.visible = M.passa(s.x + x, s.z + z); }); }); }
  marcas.forEach((m, i) => { m.g.visible = on; if (on) { m.placa.position.y = 3.05 + Math.sin(relogio * 1.6 + i) * .12; m.placa.visible = pl.s < 2 || sitioPerto(pl) === i; } });
}
// facho e ondas que mostram a bomba de longe: amarelo para quem ataca quando ela cai, vermelho para todos depois de plantada
const mFacho = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { cor: { value: new T.Color() }, f: { value: 1 } }, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 cor;uniform float f;varying float h;void main(){gl_FragColor=vec4(cor,pow(1.-h,1.6)*f);}' });
const facho = new T.Mesh(new T.CylinderGeometry(.34, .5, 16, 20, 1, true).translate(0, 8, 0), mFacho); facho.visible = false; cena.add(facho);
const ondas = [0, 1].map(() => { const m = new T.Mesh(new T.RingGeometry(.86, 1, 40), new T.MeshBasicMaterial({ transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.visible = false; cena.add(m); return m; });
const halo = new T.Mesh(bola(.17, 12), new T.MeshBasicMaterial({ color: '#ff2f4d', transparent: true, opacity: .4, depthWrite: false })); luzP.add(halo); luzP.scale.setScalar(1.7);
function brilhaBomba() {
  const on = modoB() && !!pl && jogando && pl.f === 1 && (pl.s === 2 || (pl.s === 1 && ataca(eu))), v = pl && pl.s === 2, acende = v ? lim((bipEm - relogio) * 6, 0, 1) : .6 + Math.sin(relogio * 4) * .3;
  facho.visible = on; ondas.forEach((o, i) => { o.visible = on; if (!on) return; const q = (relogio * (v ? 1.1 + (1 - pl.t / T_PAVIO) * 1.6 : .8) + i * .5) % 1; o.position.set(pl.x, .06 + i * .01, pl.z); o.scale.setScalar(.6 + q * (v ? 3.4 : 1.8)); o.material.color.set(v ? '#ff2f4d' : '#ffd23f'); o.material.opacity = (1 - q) * .85; });
  if (on) { facho.position.set(pl.x, 0, pl.z); mFacho.uniforms.cor.value.set(v ? '#ff2f4d' : '#ffd23f'); mFacho.uniforms.f.value = .25 + acende * .5; }
}
// marcador na tela, preso na borda quando a bomba está fora da vista. Quem defende só vê depois de plantada.
const vM = new T.Vector3();
function prende(m, x, y, z) { // ponto do mundo na tela, preso na borda se estiver fora da vista
  vM.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const tras = vM.z > 0; vM.applyMatrix4(cam.projectionMatrix); let px = vM.x, py = vM.y; if (tras) { px = -px; py = -1; const k = Math.max(Math.abs(px), 1e-3); if (k < .9) px = Math.sign(px || 1) * .95; }
  const X = lim((px + 1) / 2 * innerWidth, 70, innerWidth - 70), u = lim(8 + innerHeight * .011, 12, 28), Y = lim((1 - py) / 2 * innerHeight, u * 9, innerHeight - u * (X > innerWidth - u * 20 ? 19 : 11)); m.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`;
}
function marcaTela() {
  const m = $('alvo'), v = visto(); let x, z, y, t = '', c = ''; mostra('comigo', modoB() && pl && pl.f < 2 && pl.s === 0 && !eu.morto && pl.d === eu.id);
  if (modoB() && pl && pl.f === 1 && !fim) {
    if (pl.s === 2) { x = pl.x; z = pl.z; y = 2.4; t = String(Math.ceil(pl.t)); c = pl.t < 10 ? 'pavio fim' : 'pavio'; }
    else if (ataca(eu) && pl.s === 1) { x = pl.x; z = pl.z; y = 1.5; t = 'Pegue a bomba'; }
    else if (ataca(eu) && pl.s === 0) { const e = ents.get(pl.d); if (e && e !== v && !e.morto) { x = e.x; z = e.z; y = e.y + 2.35; t = e.nome; c = 'leva'; } }
  }
  // os dois lugares aparecem para quem leva a bomba o tempo todo, e para todos enquanto a rodada se prepara
  const leva = pl && ents.get(pl.d) === v && pl.s === 0, tam = pl && modoB() && !fim && !v.morto && (pl.f === 0 || (pl.f === 1 && pl.s === 0 && (ataca(eu) || pl.t > T_ROD - 8)));
  [0, 1].forEach(i => { const e = $('s' + i), s = M.atual.sitios[i], on = !!tam && !loja && !(leva && Math.hypot(s.x - v.x, s.z - v.z) < s.r); muda('sh' + i, !on, h => { e.hidden = h; }); if (!on) return; prende(e, s.x, 2.2, s.z); muda('sc' + i, leva, q => { e.className = q ? 'sitio leva' : 'sitio'; }); poeTx('sn' + i, M.atual.sitios[i].n); poeTx('sd' + i, Math.round(Math.hypot(s.x - v.x, s.z - v.z)) + ' m'); });
  muda('alvoh', x === undefined, h => { m.hidden = h; }); if (x === undefined) return; muda('alvoc', c, () => { m.className = c; }); prende(m, x, y, z);
  poeTx('alvot', t); poeTx('alvod', Math.round(Math.hypot(x - v.x, z - v.z)) + ' m');
}
function mostraBomba() {
  brilhaBomba(); mostraSoltas();
  const on = modoB() && !!pl && jogando; mostraSitios(on);
  panela.visible = false; if (!on) return; let x = pl.x, y = 0, z = pl.z, k = pl.s === 1 ? 1.5 : 1.7, r = relogio * .8;
  if (pl.s === 0) { const e = ents.get(pl.d); if (!e || e.morto || e === (olhado || eu) && !terceira) return; x = e.x + Math.sin(e.yaw) * .32; z = e.z + Math.cos(e.yaw) * .32; y = e.y + (e.agacha || e.desliza ? .25 : .45); k = .95; r = e.yaw; } else if (pl.s === 4) return;
  panela.visible = true; panela.position.set(x, y + (pl.s === 1 ? .1 + Math.sin(relogio * 3) * .06 : 0), z); panela.rotation.y = pl.s === 2 || pl.s === 3 ? 0 : r; panela.scale.setScalar(k * (pl.s === 2 ? 1 + Math.max(0, bipEm - relogio) * .06 : 1)); luzP.visible = pl.s !== 3 && (pl.s !== 2 || bipEm - relogio > .05);
}
function hudBomba() {
  const on = modoB() && !!pl; mostra('bomba', on); const q = on && pl.pq ? ents.get(pl.pq) : null, faz = !!q && (q === eu || amigos(q, eu)) && pl.pg > 0; mostra('prog', faz); if (!on) return; const t = Math.max(0, Math.ceil(pl.t)), at = ataca(eu);
  [0, 1].forEach(i => { poeTx('bp' + i, pl.p[i]); Hud.times(i, doTime(i), eu); }); poeTx('btempo', pl.f === 1 && pl.s === 2 ? t + ' s' : Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')); muda('btc', pl.s === 2 && pl.f === 1 ? pl.t < 10 ? 'pavio fim' : 'pavio' : '', c => { $('btempo').className = c; });
  const d = ents.get(pl.d);
  poeTx('bsit', eu.morto && pl.f < 3 ? 'Você volta na próxima rodada' : pl.f !== 1 ? (at ? 'Seu time planta' : 'Seu time defende') : pl.s === 2 ? (at ? 'Proteja a bomba ' : 'Desarme a bomba ') + LUGAR[sitioPerto(pl)].no : !at ? 'Defenda o Sol e a Lua' : pl.s === 1 ? 'A bomba está no chão' : pl.d === eu.id ? 'Você está com a bomba' : d ? d.nome + ' está com a bomba' : '');
  if (podeUsar(eu)) dica = pl.s === 0 ? 'Segure [E] para plantar a bomba' : 'Segure [E] para desarmar';
  if (faz) $('prog').firstElementChild.style.transform = `scaleX(${pl.pg})`;
}

// ---------- arma na mão ----------
// faca: segundos de exibição (tecla R), ou -1. Golpe, troca de arma, dança e bomba interrompem
const exibindo = e => { if (!e.exibe) return -1; const t = relogio - e.exibe; if (e.morto || e.danca || e.usa || !ARMAS[e.w].faca || (e.meu && t >= FACAS[e.faca].exibe.dur)) { e.exibe = 0; return -1; } return t; };
function exibe(e) { if (!ARMAS[e.w].faca || e.morto || e.danca || e.usa || e.tiro > 0 || exibindo(e) >= 0) return; e.exibe = relogio; if (e === eu) Som.toca(FACAS[e.faca].saque, .5); }
const punho = new Punho(), somDeTroca = e => ARMAS[e.w].faca ? FACAS[e.faca].saque : 'recarga', chaveArma = (w, f) => ARMAS[w].faca ? ARMAS.length + f : w;
const vm = new T.Group(); cena2.add(vm); let vmArma = null, vmN = -1, vmK = -1, pegou = 9, coice = 0, subida = 0, sobe = 1; const balanco = { x: 0, y: 0 };
const braco = () => { const v = eu ? visto().visual : cfg.visual, corpo = CORPOS[corpoDe(v)], cr = corMao(), c2 = new T.Color(cr).multiplyScalar(.6), c3 = new T.Color(cr).lerp(new T.Color('#ffffff'), .62), pele = corpo.mao || PELES[peleDe(v)], p = new Pecas().add(bola(.056, 16), pele, 0, 0, 0, 0, 0, 0, 1, .95, 1.15); if (!corpo.manga) p.add(tubo(.062, .055), c2, 0, -.025, .06, PI / 2 + .5).add(tubo(.062, .9, .11), cr, 0, -.24, .45, PI / 2 + .5);
  for (let i = 0; i < 4; i++) p.add(bola(.0195, 10), pele, -.043 + i * .0285, .012 - Math.abs(i - 1.5) * .006, -.052 + Math.abs(i - 1.5) * .007, .5, 0, 0, .8, 1.5, 1.15); const naManga = (g, c) => p.add(g, c, 0, -.24, .45, PI / 2 + .5); if (corpo.manga) corpo.manga(naManga, { cr, c2, c3 }); else if (corpo === CORPOS[1]) p.add(gomos(.06, .108, .9, 7, .014, 20), cr, 0, -.24, .45, PI / 2 + .5); else for (const y of [.16, .23]) p.add(tubo(.0665 + y * .05, .03, .0685 + y * .05, 20), c3, 0, -.012 - y * .479, .0 + y * .878 + .03, PI / 2 + .5); return p.malha(); }; // dedos e listras da manga
// depois de morrer, 'olhado' é o jogador por cujos olhos se vê; no modo bomba só gente do próprio time
let olhado = null, antesDele = null; const visto = () => olhado || eu, naLuneta = v => !!(ARMAS[v.w].luneta && !terceira && !v.rec && mao.zoom > .6), mirando = e => e === eu ? zoom : e.meu ? !!(e.bot && e.alvo && ARMAS[e.w].luneta && !e.rec) : !!e.zoom;
const assistiveis = () => [...ents.values()].filter(e => e !== eu && !e.morto && (!modoB() || e.time === eu.time)).sort((a, b) => a.id < b.id ? -1 : 1);
function escolheOlhado(passo = 0) {
  const antes = olhado; olhado = null;
  if (eu.morto && !fim && relogio - eu.morto > (modoB() ? 1.8 : 1.1)) { const l = assistiveis(), i = l.findIndex(e => e.id === eu.assiste); if (l.length) olhado = l[i < 0 ? 0 : (i + passo + l.length) % l.length]; }
  if (olhado === antes) return; if (olhado) { eu.assiste = olhado.id; olhoY = olhado.y; olhado.tiroAnt = 1; limpaSetas(); marcaX = dorT = 0; antesDele = null; if (antes) Som.toca('recarga', .4); } vmK = -1; coice = 0; trocaVM();
}
function segueOlhado(v) { // sons e avisos do que ele faz, percebidos pela mudança de um quadro para o outro
  const a = antesDele, n = antesDele = { w: v.w, ex: exibindo(v) >= 0, rec: !!v.rec, chao: v.chao, kit: v.kit.join(''), milho: v.milho, desl: v.desliza, av: v.avental, luva: v.luva, pip: [...v.pip] }; if (!a) return;
  if (n.w !== a.w) Som.toca(somDeTroca(v), .5); else if (n.ex && !a.ex) Som.toca(FACAS[v.faca].saque, .5); else if (n.rec && !a.rec) Som.toca('recarga'); else if (!n.rec && a.rec) Som.toca('pronto'); if (a.chao && !n.chao) Som.toca('pulo', .8); else if (!a.chao && n.chao) Som.toca('chao', .8); if (n.desl && !a.desl && v.meu) Som.toca('desliza');
  if (!modoB()) return; const diz = (t, c, y) => fala(t, v.x - Math.sin(v.yaw) * 2, v.y + y, v.z - Math.cos(v.yaw) * 2, c, .22, 1.1), nova = v.kit.find(w => !a.kit.includes(w)); if (nova !== undefined) { diz(ARMAS[nova].nome, ARMAS[nova].cor, 1.1); Som.toca('kit', .6); }
  PIPS.forEach((p, k) => { if (n.pip[k] > a.pip[k]) { diz(p.n, COR_PIP[k], 1.1); Som.toca('kit', .6); } });
  const dif = n.milho - a.milho, foi = dif <= 0 ? undefined : LOJA.find(l => l.g !== undefined ? n.pip[l.g] < a.pip[l.g] : l.x === 'avental' ? a.av > 0 && !(n.av > 0) : l.x ? a.luva && !n.luva : a.kit.includes(l.w) && !v.kit.includes(l.w) && (dif === l.p || dif === Math.floor(l.p / 2)) && !todasSoltas().some(i => i.w === l.w && i.de === v.id)); // vendeu na loja
  if (foi) { diz('Vendeu: ' + (foi.n || ARMAS[foi.w].nome), '#9dffcf', 1.1); Som.toca('kit', .6); }
  if (n.milho !== a.milho) diz((n.milho > a.milho ? '+' : '') + (n.milho - a.milho) + ' milhos', '#ffd23f', .85);
}
let l1, l2, peso = 0; const corMao = () => CORES[eu ? corDe(visto()) : cfg.cor]; const mL = new T.Vector3();
const armasVM = [], bracos = new Map(); // cada arma e cada cor de braço são montadas uma vez só
function parDeBracos() { const k = corMao() + Math.floor((eu ? visto().visual : cfg.visual) / 6); let b = bracos.get(k); if (!b) { const m = braco(); bracos.set(k, b = [m, m.clone()]); } return b; }
function trocaVM() { const { w, faca } = visto(), k = chaveArma(w, faca); if (vmK === k && l1) return; vmK = k; vmN = w; sobe = 1; pegou = 0; punho.id = -1; vm.clear(); vmArma = armasVM[k] ||= fazArma(w, false, faca); vm.add(vmArma); l1?.removeFromParent(); l2?.removeFromParent(); [l1, l2] = parDeBracos(); poeMao(l1, w); l2.rotation.y = -.5; vmArma.add(l1, l2); }
const poeMao = (l, w) => { l.position.set(.006, w === 5 ? -.02 : -.085, ARMAS[w].maoD + .008); l.rotation.y = .25; };
function escolhe(i) { if (eu.morto || i === undefined || i === eu.w) return; zoom = false; eu.w = i; eu.rec = 0; eu.prox = relogio + .28; eu.danca = false; eu.exibe = 0; trocaVM(); Som.toca(somDeTroca(eu), .5); }

// ---------- entrada ----------
const tecla = {}; let botao = false, botaoD = false, zoom = false, semTrava = false, terceira = false, olhoY = 0, marcaX = 0, dorT = 0, fade = 0, avisoAte = 0, gatilho = false;
const travado = () => document.pointerLockElement === $('tela');
async function trava() {
  if (semTrava) return; const t = async () => { // mouse direto: sem a aceleração do sistema, a mira anda sempre o mesmo tanto. Onde não há suporte, vai o comum
    if (cfg.direto) try { return await $('tela').requestPointerLock({ unadjustedMovement: true }); } catch (e) { if (e?.name !== 'NotSupportedError') throw e; } await $('tela').requestPointerLock();
  };
  try { await t(); } catch (e) { await new Promise(r => setTimeout(r, 1400)); if (!jogando || pausa || travado()) return; try { await t(); } catch (e2) { semTrava = true; } }
}
document.addEventListener('pointerlockchange', () => { if (!travado() && jogando && !semTrava) abrePausa(); });
// Ctrl+W fecha a aba, e só a tela cheia do Chrome e do Edge deixa o jogo segurar esse atalho
async function telaCheia() {
  if (!cfg.cheia || document.fullscreenElement || TESTE) return;
  try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await navigator.keyboard?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyE', 'KeyT', 'KeyM', 'KeyC', 'Tab', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'KeyB', 'KeyG', 'KeyQ', 'KeyF', 'KeyX', 'KeyV', 'Minus', 'ControlLeft', 'ControlRight', 'ShiftLeft', 'Space']); } catch (e) { /* o navegador não deixou: fica o aviso antes de fechar */ }
}
addEventListener('beforeunload', e => { if (jogando && !pausa && !TESTE) { e.preventDefault(); e.returnValue = ''; } });
function abrePausa() { pausa = true; botao = botaoD = zoom = false; for (const k in tecla) tecla[k] = false; pPausa(); $('pausa').hidden = false; }
function fechaPausa() { pausa = false; $('pausa').hidden = true; Som.liga(); trava(); telaCheia(); }
// O Chrome às vezes manda um salto falso, sozinho no meio de movimentos pequenos. Puxada rápida de verdade vem crescendo e vale inteira.
let mouseAnt = 0, mouseEm = 0;
const saltoFalso = e => { const d = Math.hypot(e.movementX, e.movementY), falso = d > 400 && e.timeStamp - mouseEm < 60 && d > mouseAnt * 8 + 100; mouseAnt = falso ? d / 8 : d; mouseEm = e.timeStamp; return falso; };
addEventListener('mousemove', e => { if (!jogando || pausa || !eu || olhado && !rato || !(travado() || semTrava) || saltoFalso(e)) return; if (rato) return andaRato(e); const s = .0022 * cfg.sens * freio(); eu.yaw -= e.movementX * s; eu.pit = lim(eu.pit - e.movementY * s, -1.5, 1.5); balanco.x += e.movementX * .0002; balanco.y += e.movementY * .0002; });
addEventListener('mousedown', e => { if (!jogando || pausa) return; if (!travado() && !semTrava) { trava(); return; } if (abaBots()) { if (rato && e.button === 0) return clicaRato(); if (e.button === 2) return pegaRato(e); } if (olhado) { if (e.button !== 1) escolheOlhado(e.button === 2 ? -1 : 1); return; } if (e.button === 0) botao = gatilho = true; if (e.button === 2) { botaoD = true; zoom = !ARMAS[eu.w].faca; } });
addEventListener('mouseup', e => { if (e.button === 0) botao = false; if (e.button === 2) botaoD = zoom = false; });
addEventListener('contextmenu', e => { if (jogando) e.preventDefault(); });
addEventListener('wheel', e => { if (jogando && !pausa) escolhe(eu.kit[(eu.kit.indexOf(eu.w) + (e.deltaY > 0 ? 1 : eu.kit.length - 1)) % eu.kit.length]); }, { passive: true });
addEventListener('blur', () => { for (const k in tecla) tecla[k] = false; botao = botaoD = zoom = false; });
addEventListener('keydown', e => {
  if (!jogando) return; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && !pausa || e.ctrlKey && !pausa) e.preventDefault(); if (e.repeat) return;
  if (e.code === 'Escape' && semTrava) { pausa ? fechaPausa() : abrePausa(); return; } if (votando() && /^(Digit|Numpad)[1-9]$/.test(e.code)) { const v = +e.code.slice(-1) - 1; if (M.MAPAS[v]) { meuVoto = v; Som.toca('kit'); tabela(); } return; } if (pausa) return; tecla[e.code] = true;
  if (e.code === 'KeyB' && modoB()) { loja = !loja && podeComprar(eu); pintaLoja(); if (!loja && !podeComprar(eu)) Som.toca('seco'); }
  if (e.code === 'KeyV' && loja) { vendendo = !vendendo; pintaLoja(); }
  if (loja && /^(Digit|Numpad)[0-9]$/.test(e.code)) return void usaItem((+e.code.slice(-1) + 9) % 10);
  if (loja && (e.code === 'Minus' || e.code === 'NumpadSubtract')) return void usaItem(10); // a tecla ao lado do 0
  if (/^Digit[1-3]$/.test(e.code)) escolhe(eu.kit[+e.code[5] - 1]); if (e.code === 'KeyC') desliza(eu); if (e.code === 'KeyR') { recarrega(eu); exibe(eu); } if (e.code === 'KeyE') { const i = paraTrocar(); if (i) pede(eu, i); else usaDuto(); } if (e.code === 'KeyG') largaArma(); const k = ['KeyQ', 'KeyF', 'KeyX'].indexOf(e.code); if (k >= 0 && !jogaPip(eu, k) && !eu.morto && !eu.pip[k]) Som.toca('seco'); if (e.code === 'KeyT' && !eu.morto) eu.danca = !eu.danca;
  if (e.code === 'KeyM') { $('grande').hidden = !$('grande').hidden; } if (e.code === 'Tab') { $('tabela').hidden = false; tabela(); }
});
addEventListener('keyup', e => { tecla[e.code] = false; if (e.code === 'Tab') { soltaRato(); if (!votando()) $('tabela').hidden = true; } });
addEventListener('blur', () => { soltaRato(); if (!votando()) $('tabela').hidden = true; });
// ---------- bots pelo Tab ----------
// O mouse fica preso à mira durante a partida. Com o Tab aberto, o botão direito empresta o mouse a um cursor desenhado, até soltar o Tab.
let rato = null; const abaBots = () => !!tecla.Tab && !$('tabela').hidden && !votando();
const botaoDoRato = () => rato && document.elementFromPoint(rato.x, rato.y)?.closest('#tabela button:not(:disabled)');
function poeRato() { mostra('rato', !!rato && travado()); if (!rato) return; $('rato').style.transform = `translate(${rato.x}px,${rato.y}px)`; const q = botaoDoRato(); for (const b of $('tabela').querySelectorAll('button')) b.classList.toggle('sobre', b === q); }
function pegaRato(e) { if (rato) return; const r = $('tabela').getBoundingClientRect(); rato = travado() ? { x: r.left + r.width * .7, y: r.top + r.height * .5 } : { x: e.clientX, y: e.clientY }; botao = botaoD = gatilho = zoom = false; tabela(); }
function andaRato(e) { rato = travado() ? { x: lim(rato.x + e.movementX, 0, innerWidth - 1), y: lim(rato.y + e.movementY, 0, innerHeight - 1) } : { x: e.clientX, y: e.clientY }; poeRato(); }
function clicaRato() { const b = botaoDoRato(); if (!b) return; Som.toca('kit'); b.faz(); tabela(); }
function seguraRato() { // a tabela cresce e encolhe: o cursor acompanha o botão em que estava, para dar para clicar várias vezes
  const b = rato && travado() && document.elementFromPoint(rato.x, rato.y)?.closest('#tabela button'); if (!b) return () => { }; const nome = b.getAttribute('aria-label'), q = b.getBoundingClientRect();
  return () => { const n = [...$('tabela').querySelectorAll('button')].find(o => o.getAttribute('aria-label') === nome); if (!n) return; const m = n.getBoundingClientRect(); rato.x += m.left - q.left; rato.y += m.top - q.top; };
}
function soltaRato() { if (!rato) return; rato = null; poeRato(); }
const botsDe = t => conf.p ? conf.p[t] : doTime(t).filter(e => !e.id.endsWith('.0')).length;
function mudaBots(d, t) { // sem dizer o time: põe no menor e tira do maior
  if (!modoB() || (t === undefined && !conf.p)) return mudaConf(conf.n + d, conf.nivel);
  const p = [botsDe(0), botsDe(1)], n = i => p[i] + doTime(i).filter(e => e.id.endsWith('.0')).length;
  if (t === undefined) t = d > 0 ? +(n(1) < n(0)) : !p[0] ? 1 : !p[1] ? 0 : +(n(1) > n(0));
  if (p[t] + d < 0 || p[0] + p[1] + d > MAXBOTS) return; p[t] += d; mudaConf(p[0] + p[1], conf.nivel, p);
}
function contaBots(t) { // "3 bots − +", de um time ou da partida toda
  const n = t === undefined ? conf.n : botsDe(t), total = t === undefined || conf.p ? conf.n : botsDe(0) + botsDe(1), d = document.createElement('div'), onde = t === undefined ? '' : ' no ' + TIMES[t].n; d.className = 'pobots';
  const faz = (x, nome, f, nao) => { const b = el('button', x); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', nome + onde); b.disabled = nao; b.faz = f; return b; };
  d.append(el('b', plural(n, 'bot', 'bots')), faz('−', 'Tirar um bot', () => mudaBots(-1, t), n < 1), faz('+', 'Colocar um bot', () => mudaBots(1, t), total >= MAXBOTS)); return d;
}
function peTabela() {
  const d = document.createElement('div'); d.className = 'petab'; if (!rato) { d.append(el('kbd', 'Botão direito'), el('span', 'libera o mouse para pôr e tirar bots')); return d; }
  d.append(el('span', conf.n >= MAXBOTS ? `Já são ${MAXBOTS} bots, o máximo da sala` : modoB() && pl && pl.f ? 'Bot novo entra na próxima rodada' : 'Vale para todos na sala'));
  if (modoB() && conf.p) { const b = el('button', 'Equilibrar na próxima rodada'); b.type = 'button'; b.tabIndex = -1; b.faz = () => mudaConf(conf.n, conf.nivel, null); d.append(b); } return d;
}

// ---------- interface ----------
function aviso(t, s, dur, tipo) { Hud.aviso(t, s, tipo); avisoAte = relogio + dur; }
const bolinha = c => { const s = document.createElement('span'); s.className = 'cor'; s.style.background = CORES[c]; return s; }, el = (t, x) => { const e = document.createElement(t); e.textContent = x; return e; };
const TECLA_LOJA = i => i < 10 ? String((i + 1) % 10) : '-';
const itensLoja = LOJA.map((l, i) => { const b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'); b.type = 'button'; b.onclick = () => usaItem(i); c.width = 160; c.height = 75; t.append(el('b', l.n || ARMAS[l.w].nome), el('small', '')); b.append(el('kbd', TECLA_LOJA(i)), c, t, el('em', l.p)); $('itens').append(b); return b; });
function cedula() { // os mapas e os votos de cada um
  const n = contaVotos(), q = mapaEleito(), v = document.createElement('div'); v.id = 'votos';
  M.MAPAS.forEach((m, i) => { const d = document.createElement('div'), c = document.createElement('canvas'); c.width = 94; c.height = 60; c.getContext('2d').drawImage(minis[i][0], 0, 0, 94, 60); d.className = (i === q ? 'vai ' : '') + (i === meuVoto ? 'meu' : ''); d.append(el('kbd', i + 1), c, el('b', m.nome), el('small', n[i] === 1 ? '1 voto' : n[i] + ' votos')); v.append(d); });
  return v;
}
function tabela() {
  const segue = seguraRato();
  const t = document.createElement('table'), h = document.createElement('tr'); h.append(el('th', ''), el('th', 'Jogador'), el('th', 'Kills'), el('th', 'Mortes')); if (modoB()) h.append(el('th', 'Milho')); t.append(h);
  if (ents.size > 9) t.className = 'junta'; const comBots = abaBots(), linha = i => { const r = document.createElement('tr'), c = document.createElement('td'), d = document.createElement('div'); r.className = 'time'; c.colSpan = 5; if (modoB()) d.append(bolinha(TIMES[i].cor), el('b', TIMES[i].n)); else d.append(el('b', 'Bots')); if (comBots) d.append(contaBots(modoB() ? i : undefined)); c.append(d); r.append(c); t.append(r); };
  let feito = 0; if (!modoB() && comBots) linha();
  for (const e of placar()) {
    while (modoB() && feito <= e.time) linha(feito++);
    const r = document.createElement('tr'), c = document.createElement('td'), n = el('td', e.nome), nota = [e === eu && 'você', !e.id.endsWith('.0') && 'bot', e.morto && 'morto'].filter(Boolean).join(', ');
    c.append(bolinha(corDe(e))); if (nota) n.append(el('small', nota)); r.append(c, n, el('td', e.k), el('td', e.d)); if (modoB()) r.append(el('td', e === eu || amigos(e, eu) ? e.milho : '?')); r.className = (e === eu ? 'eu ' : '') + (e.morto ? 'fora' : ''); t.append(r);
  }
  while (modoB() && feito < 2) linha(feito++); const pe = comBots ? [peTabela()] : [];
  if (modoB() && pl) $('tabela').replaceChildren(el('h2', pl.f === 3 ? TIMES[pl.g || 0].n + ' venceu!' : `${TIMES[0].n} ${pl.p[0]} x ${pl.p[1]} ${TIMES[1].n}`), el('p', pl.f === 3 ? `Placar final: ${pl.p[0]} x ${pl.p[1]}. Aperte 1, 2 ou 3 para votar no próximo mapa (${Math.ceil(pl.t)})` : 'Ganha o time que vencer ' + METAB + ' rodadas primeiro'), t, ...(pl.f === 3 ? [cedula()] : pe));
  else if (!fim) $('tabela').replaceChildren(el('h2', 'Placar'), el('p', 'Ganha quem fizer ' + META + ' kills primeiro'), t, ...pe);
  else $('tabela').replaceChildren(el('h2', fim.e === eu ? 'Você venceu!' : fim.e.nome + ' venceu!'), t, el('h3', `Aperte 1, 2 ou 3 para votar no próximo mapa (${Math.max(0, Math.ceil(fim.ate - relogio))})`), cedula());
  segue(); poeRato();
}
function pintaMapa(cv, base) {
  const c = cv.getContext('2d'), gr = cv.width > 400, z = cv.width / M.W, e = gr ? 24 : 8; c.clearRect(0, 0, cv.width, cv.height); c.drawImage(base, 0, 0); const k = z / M.C;
  if (gr) for (const d of M.DUTOS) { c.fillStyle = '#1b1230'; c.fillRect(d.x * k - 7, d.z * k - 6, 14, 12); }
  if (modoB() && pl) {
    M.atual.sitios.forEach((s, i) => { c.strokeStyle = LUGAR[i].cor; c.lineWidth = gr ? 7 : 5; c.beginPath(); c.arc(s.x * k, s.z * k, s.r * k, 0, 7); c.stroke(); sinal(c, s.x * k, s.z * k, gr ? 30 : 15, i); });
    for (const o of ents.values()) if (amigos(o, eu) && !o.morto) { c.fillStyle = CORES[corDe(o)]; c.strokeStyle = '#1b1230'; c.lineWidth = 3; c.beginPath(); c.arc(o.x * k, o.z * k, e * .5, 0, 7); c.fill(); c.stroke(); }
    if (pl.s === 2 || (pl.s < 2 && ataca(eu))) { c.fillStyle = '#ffd23f'; c.strokeStyle = '#1b1230'; c.lineWidth = 3; const q = gr ? 15 : 11, X = pl.x * k, Z = pl.z * k, a = relogio * 1.3 % 1; if (pl.s) { c.strokeStyle = pl.s === 2 ? '#ff2f4d' : '#ffd23f'; c.lineWidth = 5; c.globalAlpha = 1 - a; c.beginPath(); c.arc(X, Z, q + a * q * 2.2, 0, 7); c.stroke(); c.globalAlpha = 1; } c.strokeStyle = '#1b1230'; c.lineWidth = 3; c.fillStyle = pl.s === 2 ? '#ff2f4d' : '#ffd23f'; c.beginPath(); c.roundRect(X - q, Z - q * .6, q * 2, q * 1.6, q * .4); c.fill(); c.stroke(); c.fillStyle = '#fff6dc'; for (const i of [-1, 0, 1]) { c.beginPath(); c.arc(X + i * q * .55, Z - q * .75, q * .42, 0, 7); c.fill(); c.stroke(); } }
  }
  for (const o of ents.values()) if (o !== eu && !amigos(o, eu) && !o.morto && relogio - o.atirou < 1.5) { c.fillStyle = '#ff2f4d'; c.strokeStyle = '#1b1230'; c.lineWidth = 3; c.beginPath(); c.arc(o.x * k, o.z * k, e * .55, 0, 7); c.fill(); c.stroke(); }
  const u = visto(); c.save(); c.translate(u.x * k, u.z * k); c.rotate(-u.yaw); const r = Math.max(10, e * .7); c.beginPath(); c.moveTo(0, -r); c.lineTo(r * .75, r * .8); c.lineTo(0, r * .4); c.lineTo(-r * .75, r * .8); c.closePath(); c.fillStyle = '#fff'; c.strokeStyle = '#1b1230'; c.lineWidth = 4; c.stroke(); c.fill(); c.restore();
}
// de onde veio o dano: um arco por atacante em volta da mira, que segue o atacante e gira com o jogador
const setas = new Map();
function marcaDano(q, dano) {
  let s = setas.get(q.id);
  if (!s) { const d = document.createElement('div'); d.className = 'seta'; d.innerHTML = '<svg viewBox="-190 -190 380 380"><path class="b"/><path class="v"/></svg><span></span>'; d.lastChild.textContent = q.nome; $('setas').append(d); setas.set(q.id, s = { d, dano: 0 }); }
  s.dano = Math.min(100, (s.t > 0 ? s.dano : 0) + dano); s.t = 2.2; s.x = q.x; s.z = q.z;
  const g = .2 + s.dano / 100 * .34, e = 15 + s.dano * .13, R = 150, p = (r, a) => (Math.sin(a) * r).toFixed(1) + ' ' + (-Math.cos(a) * r).toFixed(1); // mais dano, arco maior
  const c = `M${p(R, -g)}A${R} ${R} 0 0 1 ${p(R, -.09)}L${p(R + 26, 0)}L${p(R, .09)}A${R} ${R} 0 0 1 ${p(R, g)}L${p(R - e, g * .92)}A${R - e} ${R - e} 0 0 0 ${p(R - e, -g * .92)}Z`; for (const k of s.d.querySelectorAll('path')) k.setAttribute('d', c);
}
function limpaSetas() { for (const s of setas.values()) s.d.remove(); setas.clear(); }
function setasTick(dt) {
  const v = visto();
  for (const [id, s] of setas) {
    s.t -= dt; if (s.t <= 0) { s.d.remove(); setas.delete(id); continue; }
    const q = ents.get(id); if (q && !q.morto) { s.x = q.x; s.z = q.z; } const a = v.yaw - Math.atan2(v.x - s.x, v.z - s.z), k = 1 + Math.max(0, s.t - 2) * .9;
    s.d.style.opacity = Math.min(1, s.t * 1.4); s.d.firstChild.style.transform = `rotate(${a}rad) scale(${k})`; s.d.lastChild.style.transform = `translate(-50%,-50%) translate(${Math.sin(a) * 205}px,${-Math.cos(a) * 200}px)`;
  }
}
let hudEm = 0;
const emTela = (ang, fov = cam.fov) => Math.tan(ang) * innerHeight / 2 / Math.tan(fov * PI / 360); // de ângulo para px
const { muda, poeTx, mostra } = Hud;
let dica = '', miniEm = 0, tabEm = 0;
function hud(dt) {
  const v = visto(), a = ARMAS[v.w], at = performance.now(); marcaX -= dt; dorT = Math.max(0, dorT - dt * 2.5); fade = Math.max(0, fade - dt * 3);
  $('dor').style.opacity = Math.max(dorT * .8, v.hp < 30 && !v.morto ? .35 + Math.sin(relogio * 6) * .15 : 0); $('fade').style.opacity = fade; const lun = naLuneta(v); $('luneta').hidden = !lun; if (lun) { $('luneta').style.opacity = lim((mao.zoom - .6) / .3, 0, 1); $('luneta').style.scale = 1 + Math.min(.08, coice * .05); } $('mira').hidden = terceira || lun; Mira.abre((a.faca || a.proj ? 0 : emTela(abertura(v))) + coice * 5);
  $('clarao').style.opacity = v.morto ? 0 : cegueira(v) * (cfg.suave ? .96 : 1); let fu = 0; for (const f of fumacas.values()) fu = Math.max(fu, lim((R_FUM * grauF(f) + .55 - Math.hypot(cam.position.x - f.x, cam.position.y - f.y, cam.position.z - f.z)) / .5, 0, 1)); $('nafumaca').style.opacity = fu * .97;
  setasTick(dt);
  if (relogio > avisoAte && $('aviso').firstChild) Hud.aviso('');
  if (at >= miniEm) { miniEm = at + 30; pintaMapa($('mini').firstElementChild, minis[mapa][0]); if (!$('grande').hidden) pintaMapa($('grande').firstElementChild, minis[mapa][1]); }
  if (at < hudEm) return; hudEm = at + 90;
  Hud.vida(v.hp, modoB() ? v.avental : 0, modoB() && v.luva); Hud.arma({ w: v.w, kit: v.kit, mun: v.mun[v.w], rec: fracRec(v), pip: v.pip, faca: v.faca });
  poeTx('sala', M.salaEm(v.x, v.z)); mostra('milho', modoB()); if (modoB()) poeTx('gmilho', v.milho);
  dica = dutoPerto(eu) >= 0 && relogio > eu.duto && !eu.morto ? '[E] Entrar no duto' : ''; if (modoB() && !loja && podeComprar(eu)) dica = '[B] Abrir a loja'; hudBomba();
  const troca = paraTrocar(); if (troca) dica = (noLugar(eu, troca.w) === undefined ? '[E] Pegar: ' : '[E] Trocar por: ') + ARMAS[troca.w].nome;
  if (olhado) dica = 'Você está vendo ' + olhado.nome + (olhado.usa && pl ? pl.s === 0 ? ', plantando a bomba' : ', desarmando a bomba' : '') + (assistiveis().length > 1 ? '. Clique para trocar' : '');
  if (eu.morto && !modoB() && !fim) { const s = 'Você volta em ' + Math.max(1, Math.ceil(VOLTA - relogio + eu.morto)); dica = dica ? dica + '. ' + s : s; }
  mostra('rank', !modoB()); mostra('meta', !modoB()); if (!modoB()) { // empate divide a posição
    const lp = placar(), i = lp.indexOf(eu), vis = lp.slice(0, 4); if (i > 3) vis[3] = eu; for (const e of vis) e.pos = 1 + lp.filter(o => o.k > e.k).length; Hud.placar(vis, eu, META, corDe); poeTx('meta', 'Primeiro a ' + META + ' kills');
  }
  Hud.dica(dica); if (!$('tabela').hidden && at > tabEm) { tabEm = at + 250; tabela(); }
}

// ---------- menu ----------
const modelo = new Boneco(CORES[cfg.cor], cfg.visual); modelo.setArma(cfg.armas[0], cfg.faca); modelo.raiz.position.set(26.25, 1.18, 37.5); cena.add(modelo.raiz);
const figur = [[43.2, 0, 11.2, 5, 2, 0], [54.5, 0, 9.9, 7, 126, 2], [46.2, 0, 7.4, 3, 96, 4]].map(([x, y, z, c, h, w]) => { const b = new Boneco(CORES[c], h); b.setArma(w); b.raiz.position.set((x - 28) * 1.25, y, (z + 18) * 1.25); b.raiz.rotation.y = rnd(2.6, 3.7); cena.add(b.raiz); return b; });
$('nome').value = cfg.nome; $('nome').addEventListener('input', () => { cfg.nome = $('nome').value.trim().slice(0, 14) || 'Tripulante'; guarda('nome', cfg.nome); });
$('cores').append(...CORES.map((c, i) => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', 'Cor ' + (i + 1)); b.onclick = () => { cfg.cor = i; guarda('cor', i); modelo.setCor(c); modelo.amassa = 1; pinta(); }; return b; }));
const visual = (c, p, k = corpoDe(cfg.visual)) => { cfg.visual = c + 6 * p + 30 * k; guarda('visual', cfg.visual); modelo.setVisual(cfg.visual); modelo.amassa = 1; pinta(); };
$('peles').append(...PELES.map((c, i) => { const b = document.createElement('button'); b.style.background = c; b.setAttribute('aria-label', 'Pele ' + (i + 1)); b.onclick = () => visual(cfg.visual % 6, i); return b; }));
$('corpos').append(...CORPOS.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = c.nome; b.onclick = () => { if (i !== corpoDe(cfg.visual)) visual(0, peleDe(cfg.visual), i); }; return b; }));
const opcoes = () => CORPOS[corpoDe(cfg.visual)].cabelos;
const pinta = () => { [...$('cores').children].forEach((b, i) => b.setAttribute('aria-pressed', i === cfg.cor)); $('chn').textContent = opcoes()[cfg.visual % 6 % opcoes().length]; $('peles').hidden = !!CORPOS[corpoDe(cfg.visual)].semPele; [...$('corpos').children].forEach((b, i) => b.setAttribute('aria-pressed', i === corpoDe(cfg.visual))); [...$('peles').children].forEach((b, i) => b.setAttribute('aria-pressed', i === peleDe(cfg.visual))); };
for (const [b, d] of [['cha', -1], ['chp', 1]]) $(b).onclick = () => visual((cfg.visual % 6 + d + opcoes().length) % opcoes().length, peleDe(cfg.visual));
pinta(); if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) $('toque').hidden = false;
function entra(em) { // em: uma partida da lista; sem ela, cria uma nova
  if (jogando) return;
  Som.liga(); jogando = true; modelo.raiz.visible = false; figur.forEach(b => b.raiz.visible = false); $('menu').hidden = $('ajuda').hidden = true; $('hud').hidden = false; l1 = null; fim = null;
  partida = em ? { id: em.id, nome: em.nome, modo: em.modo } : { id: Math.random().toString(36).slice(2, 10), nome: 'Partida de ' + cfg.nome, modo: cfg.modo };
  pl = null; vi = {}; timeProx = -1; if (partida.modo) { for (const p of pares.values()) if (p.g?.id === partida.id && p.pl && (!pl || p.pl.v > pl.v)) pl = { ...p.pl, p: [...p.pl.p] }; pl ||= novaPl(em ? 0 : 1); }
  let r = 0; for (const p of pares.values()) { if (p.g?.id === partida.id) r = Math.max(r, p.r); p.s = null; p.seq = -1; } rodada = r || 1; const base = { v: 1, t: Date.now(), q: EU };
  voto = melhor(partida.id, 'voto') || em?.voto || { m: cfg.mapa, ...base }; conf = melhor(partida.id, 'conf') || em?.conf || { n: cfg.nbots, nivel: cfg.nivel, p: null, ...base }; poeMapa(voto.m); pPausa();
  eu = new Ent(EU + '.0', true, cfg.nome, cfg.cor, cfg.visual); eu.faca = cfg.faca; recebe(); eu.time = -1; poeTime(eu, modoB() ? menorTime(true) : 0); for (const e of ents.values()) { e.corT = -1; poeTime(e, e.time); } nasce(eu, true); if (modoB()) { equipa(eu, true); trocaVM(); if (pl.f) espera(eu); } ajustaBots(); if (!modoB()) aviso('Valendo!', 'Primeiro a ' + META + ' pontos', 2); trava(); telaCheia(); document.activeElement?.blur();
}
function sai() { Mira.fecha(); soltaRato(); jogando = false; pausa = false; botaoD = zoom = false; $('escolha').hidden = true; $('pausa').hidden = $('hud').hidden = true; $('grande').hidden = $('tabela').hidden = true; for (const e of [...ents.values()]) e.some(); limpaSetas(); granadas.splice(0).forEach(g => cena.remove(g.m)); eventos.length = 0; eu = null; voto = null; partida = null; pl = null; loja = false; soltas = []; pipsChao = []; limpaPips(); olhado = null; pintaLoja(); mostraBomba(); for (const p of pares.values()) p.a = false; listaEra = ''; if (document.fullscreenElement) document.exitFullscreen(); poeMapa(0); modelo.raiz.visible = true; figur.forEach(b => b.raiz.visible = true); $('menu').hidden = $('ajuda').hidden = false; if (travado()) document.exitPointerLock(); rede.publica(estado()); }
// ---------- escolha das 3 armas ----------
let esc = [...cfg.armas]; const cartas = ARMAS.map((a, i) => {
  const b = document.createElement('button'), cv = document.createElement('canvas'), n = el('b', a.nome), s = el('span', ''), st = document.createElement('div'); cv.width = 320; cv.height = 150; s.className = 'vez'; st.className = 'notas';
  ['Dano', 'Cadência', 'Alcance'].forEach((t, k) => { const m = document.createElement('i'); m.style.setProperty('--n', Math.max(a.nota[k], .35) * 20 + '%'); st.append(el('span', t), m); });
  b.append(cv, n, st, s); b.onclick = () => { const k = esc.indexOf(i); if (k >= 0) esc.splice(k, 1); else { if (esc.length === 3) esc.pop(); esc.push(i); } pintaEsc(); }; $('cartas').append(b); return { b, cv, s };
});
function pintaEsc() { cartas.forEach(({ b, s }, i) => { const k = esc.indexOf(i); b.setAttribute('aria-pressed', k >= 0); s.textContent = k >= 0 ? k + 1 : ''; }); const f = soFaca() ? 0 : 3 - esc.length; $('levar').disabled = f > 0; $('levar').textContent = f > 0 ? (f === 1 ? 'Falta 1 arma' : `Faltam ${f} armas`) : 'Pronto'; }
const pArmas = () => { $('armas').textContent = 'Armas: ' + cfg.armas.map(i => i === 5 ? FACAS[cfg.faca].nome : ARMAS[i].nome).join(', '); };
const soFaca = () => jogando && modoB(); // no modo Bomba as armas vêm da loja
function abreEsc() { esc = [...cfg.armas]; facaEsc = cfg.faca; const so = soFaca(); $('escolha').className = so ? 'sofaca' : ''; $('esctit').textContent = so ? 'Escolha a sua faca' : 'Escolha 3 armas'; pFacas(); $('escnota').textContent = so ? 'Todas têm a mesma força. Muda o desenho e o movimento.' : jogando ? 'As novas armas chegam quando você renascer.' : 'Você leva 3 para a partida. O número é a tecla de cada uma.'; pintaEsc(); $('escolha').hidden = false; }
const recortes = [], recorteFaca = []; // o mesmo retrato sobre rosa, para a HUD tirar a silhueta
function fotos() { // retrato de cada arma e de cada faca, tirado com o próprio motor do jogo
  const c = new T.Scene(), k = new T.OrthographicCamera(-1, 1, 1, -1, .1, 10), BR = new T.Color('#ffffff'), RO = new T.Color('#ff00ff'); luzes(c).position.set(3, 4, -2); render.setPixelRatio(1); render.setSize(640, 300, false);
  const foto = (g, cv) => {
    c.add(g); const x = new T.Box3().setFromObject(g), m = x.getCenter(new T.Vector3()), t = x.getSize(new T.Vector3()), h = Math.max(t.z / 2 / 2.133, t.y / 2) * 1.16; Object.assign(k, { left: -h * 2.133, right: h * 2.133, top: h, bottom: -h }); k.updateProjectionMatrix(); k.position.set(5, m.y + .7, m.z - .5); k.lookAt(m);
    const tira = (cor, d) => { c.background = cor; render.clear(); render.render(c, k); d.getContext('2d').drawImage(render.domElement, 0, 0, 320, 150); return d; }, r = document.createElement('canvas'); r.width = 320; r.height = 150; tira(BR, cv); tira(RO, r); c.remove(g); return r;
  };
  ARMAS.forEach((a, i) => { recortes.push(foto(fazArma(i), cartas[i].cv)); }); FACAS.forEach((f, i) => { recorteFaca.push(foto(fazArma(5, false, i), botFaca[i].firstChild)); });
}
// ---------- escolha da faca, com uma prévia que mostra os movimentos ----------
let facaEsc = cfg.faca; const botFaca = FACAS.map((f, i) => { const b = document.createElement('button'), cv = document.createElement('canvas'); cv.width = 320; cv.height = 150; b.type = 'button'; b.append(cv, el('b', f.nome)); b.onclick = () => { facaEsc = i; pFacas(); }; $('facas').append(b); return b; });
function pFacas() { botFaca.forEach((b, i) => b.setAttribute('aria-pressed', i === facaEsc)); $('fnome').textContent = FACAS[facaEsc].nome; $('fnota').textContent = FACAS[facaEsc].nota; cartas[5].cv.getContext('2d').drawImage(botFaca[facaEsc].firstChild, 0, 0); cartas[5].b.querySelector('b').textContent = FACAS[facaEsc].nome; prev.t = 0; }
const prev = { t: 0, f: -1, cor: '', g: new T.Group(), armas: [], cena: new T.Scene(), cam: new T.PerspectiveCamera(44, 16 / 9, .01, 10), punho: new Punho() }; luzes(prev.cena).position.set(-1, 2, 1.4); prev.cena.background = new T.Color('#6d5fb0'); prev.cena.add(prev.g); prev.cam.position.set(.1, -.09, .06);
function previa(dt) { // sacar, os dois golpes e a exibição, em seguida
  if ($('escolha').hidden) return; const F = FACAS[facaEsc], cor = corMao() + (eu ? visto().visual : cfg.visual), P = prev, dG = 1 / ARMAS[5].decai;
  if (P.f !== facaEsc || P.cor !== cor) { P.g.clear(); const a = P.armas[facaEsc] ||= fazArma(5, false, facaEsc); P.mao?.removeFromParent(); P.mao = parDeBracos()[0].clone(); poeMao(P.mao, 5); a.add(P.mao); P.g.add(a); P.f = facaEsc; P.cor = cor; P.punho.id = -1; }
  P.t += dt; let t = P.t, s = 9, tiro = 0, n = 0, ex = -1; const a = F.saca.dur + .35, b = a + dG + .12, c = b + dG + .5, d = c + F.exibe.dur + .5; if (t >= d) { P.t = t = 0; P.punho.id = -1; } if (t < a) s = t; else if (t < b) tiro = Math.max(0, 1 - (t - a) / dG); else if (t < c) { n = 1; tiro = Math.max(0, 1 - (t - b) / dG); } else ex = t - c;
  const p = P.punho.passo(dt, facaEsc, { saca: s, tiro, golpe: n, exibe: ex }), arma = P.armas[facaEsc]; animaArma(arma, tiro, -1, null, 1, p, n); P.g.position.set(.25, -.235, ARMAS[5].vz); P.g.rotation.set(0, .05, 0); empunha(P.g, facaEsc, p);
  const cv = $('previa'), pr = render.getPixelRatio(), el = render.domElement, w = Math.min(cv.width, el.width), h = Math.min(cv.height, el.height); render.setViewport(0, 0, w / pr, h / pr); render.setScissor(0, 0, w / pr, h / pr); render.setScissorTest(true); render.clear(); render.render(P.cena, P.cam); cv.getContext('2d').drawImage(el, 0, el.height - h, w, h, 0, 0, cv.width, cv.height); render.setScissorTest(false); render.setViewport(0, 0, el.width / pr, el.height / pr);
}
$('levar').onclick = () => { if (!soFaca()) { cfg.armas = [...esc]; guarda('armas', JSON.stringify(esc)); } cfg.faca = facaEsc; guarda('faca', facaEsc); if (eu) { if (eu.faca !== facaEsc) eu.exibe = 0; eu.faca = facaEsc; } $('escolha').hidden = true; pArmas(); if (!jogando) modelo.setArma(cfg.armas[0], cfg.faca); }; pArmas(); $('armas').onclick = abreEsc; $('desiste').onclick = () => { $('escolha').hidden = true; }; $('trocar').onclick = abreEsc;
const pCheia = () => { $('cheia').textContent = 'Tela cheia: ' + (cfg.cheia ? 'sim' : 'não'); }; pCheia(); $('cheia').onclick = () => { cfg.cheia = !cfg.cheia; guarda('cheia', cfg.cheia ? 1 : 0); pCheia(); if (!cfg.cheia && document.fullscreenElement) document.exitFullscreen(); };
const pSuave = () => { $('suave').textContent = 'Clarão da bang: ' + (cfg.suave ? 'escuro' : 'branco'); $('clarao').className = cfg.suave ? 'suave' : ''; }; pSuave(); $('suave').onclick = () => { cfg.suave = !cfg.suave; guarda('suave', cfg.suave ? 1 : 0); pSuave(); };
const pDireto = () => { $('direto').textContent = 'Mouse: ' + (cfg.direto ? 'direto' : 'igual ao do Windows'); }; pDireto(); $('direto').onclick = () => { cfg.direto = !cfg.direto; guarda('direto', cfg.direto ? 1 : 0); pDireto(); };
const pQuali = () => { $('quali').textContent = 'Gráficos: ' + QUALI[cfg.quali]; }; pQuali(); $('quali').onclick = () => { cfg.quali = (cfg.quali + 1) % 4; guarda('quali', cfg.quali); auto.i = 0; auto.trava = 0; pQuali(); poeQuali(); };
Mira.monta({ texto: guarda('mira'), salva: t => guarda('mira', t), medida: c => { const a = ARMAS[eu ? eu.w : cfg.armas[0]]; return a.faca || a.proj ? 0 : emTela(a.esp * (a.auto ? .35 + .55 * c : 1), 73); } }); $('miramenu').onclick = $('mirapausa').onclick = Mira.abreTela;
$('volta').onclick = fechaPausa; $('sair').onclick = sai; $('sens').value = cfg.sens; $('sens').oninput = () => { cfg.sens = +$('sens').value; guarda('sens', cfg.sens); }; $('sensm').value = cfg.sensm; $('sensm').oninput = () => { cfg.sensm = +$('sensm').value; guarda('sensm', cfg.sensm); };
$('mudo').onclick = () => { $('mudo').textContent = Som.alternaMudo() ? 'Som desligado' : 'Som ligado'; };
// ---------- menu de partidas ----------
const DESC = ['Grande, com dutos', 'Grande, ao ar livre', 'Equilibrado, à beira-mar'], botao2 = (t, f, r) => { const b = el('button', t); b.type = 'button'; b.onclick = f; if (r) b.setAttribute('aria-label', r); return b; };
const plural = (n, u, v) => n + ' ' + (n === 1 ? u : v);
const botMapa = M.MAPAS.map((m, i) => { const b = botao2('', () => { cfg.mapa = i; guarda('mapa', i); pCriar(); }), c = document.createElement('canvas'); c.width = 188; c.height = 120; b.append(c, el('b', m.nome), el('small', DESC[i])); $('mapas').append(b); return b; });
const botNivel = NIVEIS.map((n, i) => { const b = botao2(n.n[0].toUpperCase() + n.n.slice(1), () => { cfg.nivel = i; guarda('nivel', i); pCriar(); }); $('niveis').append(b); return b; });
const MODOS = [['Todos contra todos', 'Quem fizer 15 kills ganha'], ['Bomba', 'Dois times, rodadas e loja']], botModo = MODOS.map(([n, d], i) => { const b = botao2('', () => { cfg.modo = i; guarda('modo', i); pCriar(); }); b.append(el('b', n), el('small', d)); $('modos').append(b); return b; });
function pCriar() { botModo.forEach((b, i) => b.setAttribute('aria-pressed', i === cfg.modo)); botMapa.forEach((b, i) => { b.setAttribute('aria-pressed', i === cfg.mapa); }); botNivel.forEach((b, i) => { b.setAttribute('aria-pressed', i === cfg.nivel); b.disabled = !cfg.nbots; }); $('cbots').textContent = plural(cfg.nbots, 'bot', 'bots'); $('cmenos').disabled = !cfg.nbots; $('cmais').disabled = cfg.nbots >= MAXBOTS; }
const mudaCfgBots = d => { cfg.nbots = lim(cfg.nbots + d, 0, MAXBOTS); guarda('nbots', cfg.nbots); pCriar(); }; $('cmenos').onclick = () => mudaCfgBots(-1); $('cmais').onclick = () => mudaCfgBots(1); pCriar();
$('jogar').onclick = () => { pCriar(); $('criar').hidden = false; }; $('naocria').onclick = () => { $('criar').hidden = true; }; $('cria').onclick = () => { $('criar').hidden = true; entra(); };
let listaEra = '';
function pLista() {
  const l = partidas(), ch = JSON.stringify([l.map(p => [p.id, p.nome, p.voto?.m, p.conf?.n, p.gente, p.modo]), rede.situacao]); if (ch === listaEra) return; listaEra = ch;
  $('lista').replaceChildren(...(l.length ? l.map(p => {
    const b = botao2('', () => entra(p)), c = document.createElement('canvas'), k = p.voto?.m ?? 0, t = document.createElement('span'); c.width = 94; c.height = 60; if (minis[k]) c.getContext('2d').drawImage(minis[k][0], 0, 0, 94, 60);
    t.append(el('b', p.nome), el('small', `${p.modo ? 'Bomba, ' : ''}${M.MAPAS[k].nome} · ${p.gente.slice(0, 5).join(', ')}${p.gente.length > 5 ? '…' : ''}`), el('small', plural(p.gente.length, 'jogador', 'jogadores') + (p.conf?.n ? ' + ' + plural(p.conf.n, 'bot', 'bots') : ', sem bots'))); b.className = 'partida'; b.append(c, t, el('em', 'Entrar')); return b;
  }) : [el('p', rede.situacao === 'conectando' ? 'Procurando partidas…' : rede.situacao === 'online' ? 'Nenhuma partida aberta agora. Crie uma e seus amigos vão ver aqui.' : 'Sem conexão com os amigos. Você ainda pode criar uma partida contra bots.')]));
}
// na pausa: bots e mapa valem para a partida toda
function pPausa() { if (!partida) return; $('pnome').textContent = partida.nome; $('trocar').textContent = modoB() ? 'Trocar a faca' : 'Trocar armas'; $('trocatime').hidden = !modoB(); if (modoB() && eu) $('trocatime').textContent = timeProx >= 0 ? 'Na próxima rodada: ' + TIMES[timeProx].n : 'Mudar para o ' + TIMES[1 - eu.time].n; $('trocamapa').textContent = 'Mapa: ' + M.atual.nome; $('pbots').textContent = plural(conf.n, 'bot', 'bots') + (modoB() && conf.p ? ` (${conf.p[0]} x ${conf.p[1]})` : ''); $('pmenos').disabled = !conf.n; $('pmais').disabled = conf.n >= MAXBOTS; $('nivel').textContent = 'Bots: ' + NIVEIS[conf.nivel].n; $('nivel').disabled = !conf.n; }
const pMapa = pPausa;
function mudaConf(n, nivel, p = conf.p) { if (!partida) return; conf = { n: lim(n, 0, MAXBOTS), nivel, p, v: conf.v + 1, t: Date.now(), q: EU }; ajustaBots(); pPausa(); }
$('pmenos').onclick = () => mudaBots(-1); $('pmais').onclick = () => mudaBots(1); $('nivel').onclick = () => mudaConf(conf.n, (conf.nivel + 1) % NIVEIS.length);
$('trocatime').onclick = () => { timeProx = timeProx >= 0 ? -1 : 1 - eu.time; pPausa(); };
$('trocamapa').onclick = () => { if (!voto) return; mudaMapa({ m: (voto.m + 1) % M.MAPAS.length, v: voto.v + 1, t: Date.now(), q: EU }); };
function mostraRede() {
  if (!jogando) pLista(); $('velha').hidden = ![...pares.values()].some(p => p.z > VERSAO);
  const n = [...pares.values()].map(p => p.nome), s = rede.situacao, e = $('estado'); e.style.setProperty('--cor', s === 'online' ? '#3ecb7a' : s === 'conectando' ? '#ffd23f' : '#bbb');
  const t = s === 'online' ? (n.length ? 'Online agora: ' + n.slice(0, 6).join(', ') : 'Conectado. Nenhum amigo online ainda.') : s === 'conectando' ? 'Conectando…' : s === 'negado' ? 'Não deu para conectar. Sua internet ou um bloqueador está barrando o jogo. Tente recarregar, desligar VPN e bloqueador, ou usar outra rede. Seguimos tentando.' : 'Você joga contra bots.'; if (e.textContent !== t) e.textContent = t;
  const so = s === 'negado' && !!window.claude?.use; $('sozinho').hidden = !so;
  const j = [...pares.values()].filter(p => p.a).length, on = $('online'); on.textContent = s === 'online' ? (j ? `Online com ${j} ${j > 1 ? 'amigos' : 'amigo'}` : 'Online, só você nesta partida') : s === 'conectando' ? 'Conectando…' : 'Jogando sozinho, sem conexão'; if (j && rede.reserva) on.textContent += ' (conexão reserva)'; on.style.color = s === 'online' ? '#8dffb5' : '#ffd23f';
}
const limpaCod = t => t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
async function conecta() {
  if (window.claude?.use) { rede.situacao = 'conectando'; mostraRede(); setTimeout(() => { if (rede instanceof SemRede && rede.situacao === 'conectando') { rede.situacao = 'negado'; mostraRede(); } }, 9000); const r = await SalaClaude.abre(mostraRede).catch(() => null); if (r) rede = r; else rede.situacao = 'negado'; mostraRede(); return; }
  if (!/^https?:$/.test(location.protocol)) return mostraRede();
  $('direta').hidden = false; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = ok; setTimeout(ok, 15000); document.head.append(s); });
  let padrao = ''; const abre = c => { codigo = c; $('codigo').value = c; history.replaceState(null, '', c === padrao ? location.pathname + location.search : '#' + c); rede.sai(); rede = new SalaMista(c, EU, mostraRede, window.PEER_OPCOES, window.RELES || (TESTE ? [] : undefined)); mostraRede(); };
  // sem código no link, a sala sai do endereço do site: todo mundo que abre o mesmo site cai junto
  let h = 7; for (const c of location.host) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  padrao = Array.from({ length: 5 }, (_, i) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(h / 31 ** i) % 31]).join('');
  abre(limpaCod(location.hash) || padrao);
  $('entrar').onclick = () => { const c = limpaCod($('codigo').value); if (c && c !== codigo) abre(c); }; addEventListener('hashchange', () => { const c = limpaCod(location.hash) || padrao; if (c !== codigo) abre(c); });
  $('convite').onclick = async () => { try { await navigator.clipboard.writeText(location.href); $('convite').textContent = 'Link copiado!'; } catch (e) { $('convite').textContent = 'Copie o endereço da página'; } setTimeout(() => $('convite').textContent = 'Copiar link', 2500); };
}
conecta().catch(() => { rede.situacao = 'negado'; mostraRede(); }); setInterval(mostraRede, 800);
document.addEventListener('visibilitychange', () => rede.publica(estado()));

// ---------- laço principal ----------
const volta2 = a => ((a % (2 * PI)) + 3 * PI) % (2 * PI) - PI; // ângulo entre -PI e PI
function remoto(e, dt) { // desenha um pouco no passado, entre duas posições recebidas; se faltar notícia, segue em frente por até 0,18 s
  const s = e.snaps; if (!s.length) return; e.at ??= e.alvoAtraso || 110; e.at += lim((e.alvoAtraso || 110) - e.at, -dt * 60, dt * 150);
  const t = performance.now() - e.at; let i = s.length - 1; while (i > 0 && s[i].t > t) i--; const a = s[i], b = s[i + 1], ox = e.x, oy = e.y, oz = e.z; let x = a.x, y = a.y, z = a.z, yaw = a.yaw, pit = a.pit, pulou = false;
  if (b) {
    const k = lim((t - a.t) / (b.t - a.t || 1), 0, 1); if (Math.hypot(a.x - b.x, a.z - b.z) > 4) { x = b.x; y = b.y; z = b.z; pulou = true; } else {
      const p = s[i - 1], n = s[i + 2], h = b.t - a.t, liga = (c, d) => { // curva que passa pelos pontos com velocidade contínua
        const m = b[c] - a[c], v0 = p && a.t - p.t < 300 ? (b[c] - p[c]) / (b.t - p.t) * h : m, v1 = n && n.t - b.t < 300 ? (n[c] - a[c]) / (n.t - a.t) * h : m, q = Math.abs(m) * 1.6 + .02, k2 = k * k, k3 = k2 * k;
        return a[c] * (2 * k3 - 3 * k2 + 1) + b[c] * (3 * k2 - 2 * k3) + lim(v0, -q, q) * (k3 - 2 * k2 + k) + lim(v1, -q, q) * (k3 - k2);
      };
      const perto = (!p || Math.hypot(p.x - a.x, p.z - a.z) < 4) && (!n || Math.hypot(n.x - b.x, n.z - b.z) < 4); if (perto) { x = liga('x'); z = liga('z'); } else { x += (b.x - a.x) * k; z += (b.z - a.z) * k; } y += (b.y - a.y) * k;
    }
    yaw = a.yaw + volta2(b.yaw - a.yaw) * k; pit = a.pit + (b.pit - a.pit) * k;
  } else if (i && t > a.t && !e.morto) { // passou da última notícia
    const p = s[i - 1], h = a.t - p.t, q = Math.min(t - a.t, 180) / h; if (h > 0 && h < 400 && Math.hypot(a.x - p.x, a.z - p.z) < 4) { const c = { x: x + (a.x - p.x) * q, y, z: z + (a.z - p.z) * q }; M.empurra(c, RAIO, ALT); x = c.x; z = c.z; e.adiante = true; }
  }
  if (e.adiante && (b || a !== e.ultimo)) { const dx = ox - x, dz = oz - z; e.adiante = !b && e.adiante; if (Math.hypot(dx, dz) < 2.5) { e.ex = dx; e.ez = dz; } } e.ultimo = a; // chegou notícia: o que faltava some aos poucos
  if (pulou || Math.hypot(x - ox, z - oz) > 4) e.ex = e.ez = 0; const some = Math.exp(-dt * 11); e.ex = (e.ex || 0) * some; e.ez = (e.ez || 0) * some; e.x = x + e.ex; e.y = y; e.z = z + e.ez; e.yaw = yaw; e.pit = pit;
  const f = a.f; e.chao = !!(f & 1); e.danca = !!(f & 2); e.corre = !!(f & 32); if (f & 64 && !e.desliza) somEm('desliza', e.x, e.z); e.desliza = !!(f & 64); e.agacha = !!(f & 128);
  return pulou || Math.hypot(e.x - ox, e.z - oz) > 3 ? [0, 0] : [e.x - ox, e.z - oz];
}
function simula(dt) {
  relogio += dt; esperaTick(); rodadaTick(dt); if (!eu) return;
  if (subida) { const s = subida < 1e-5 ? subida : subida * (1 - Math.exp(-dt * 38)); subida -= s; eu.pit = lim(eu.pit + s, -1.5, 1.5); } // o coice levanta a mira em uns 0,06 s, sem pulo
  if (eu.morto) { subida = 0; eu.usa = false; if (relogio - eu.morto > VOLTA && !modoB()) nasce(eu); }
  else {
    const f = (tecla.KeyW || tecla.ArrowUp ? 1 : 0) - (tecla.KeyS || tecla.ArrowDown ? 1 : 0), l = (tecla.KeyD || tecla.ArrowRight ? 1 : 0) - (tecla.KeyA || tecla.ArrowLeft ? 1 : 0), s = Math.sin(eu.yaw), c = Math.cos(eu.yaw); if (f || l || tecla.Space) eu.danca = eu.danca && !!fim;
    if (botaoD) zoom = !ARMAS[eu.w].faca && sobe < .35; // com o botão apertado, volta a mirar sozinho depois de trocar de arma ou jogar granada
    eu.usa = !!tecla.KeyE && podeUsar(eu); const z = parada() || eu.usa ? 0 : zoom ? .6 : 1; eu.agacha = !!(tecla.ControlLeft || tecla.ControlRight || tecla.KeyC || eu.usa) && eu.chao && !eu.desliza && !fim; if (eu.agacha) eu.danca = false; eu.corre = !eu.agacha && !!(tecla.ShiftLeft || tecla.ShiftRight) && f > 0 && !zoom && !botao && !fim; mover(eu, (-s * f + c * l) * z, (-c * f - s * l) * z, tecla.Space && !parada() && !eu.usa, dt);
    if ((botao && ARMAS[eu.w].auto) || gatilho) { const falta = eu.prox - relogio; if (atira(eu) || !botao && !(falta > 0 && falta < .15)) gatilho = false; } // clique um pouco adiantado espera a arma ficar pronta
  }
  for (const e of [...ents.values()]) {
    if (!e.meu) continue; if (e.bot) { if (e.morto) { e.usa = false; if (relogio - e.morto > VOLTA && !modoB()) nasce(e); } else botTick(e, dt); }
    pegaArmas(e); pegaPips(e); if (e.rec && relogio > e.rec) { e.rec = 0; e.mun[e.w] = ARMAS[e.w].pente; if (e === eu) Som.toca('pronto'); }
    if (!e.morto && !modoB() && relogio - e.levou > 6 && e.hp < 100) e.hp = Math.min(100, e.hp + dt * 7);
    if (!e.morto && e.hp < 100) kits.forEach((k, i) => { if (k.volta < relogio && Math.hypot(k.x - e.x, k.z - e.z) < .95 && e.y < 1) { e.hp = Math.min(100, e.hp + 50); pegaKit(i); ev('p', i); } });
  }
  granadaTick(dt); pipTick(dt);
}
const estAnim = {}, fracRec = e => e.rec ? lim(1 - (e.rec - relogio) / ARMAS[e.w].rec, 0, 1) : -1;
function pisa(e, dt) { // passos: agachado e no deslize não faz barulho, correndo faz mais, parede no meio abafa
  if (e.morto || e.vel < 2 || !e.chao || e.desliza || e.agacha || (e.passo += e.vel * dt) < (e.corre ? 3 : 2.6)) return; e.passo = 0; if (e === visto()) return Som.toca(e.corre ? 'passoCorre' : 'passo');
  const c = cam.position, d = Math.hypot(e.x - c.x, e.z - c.z); if (d > 26) return; const forte = (e.corre ? 1.5 : .95) * (amigos(e, eu) ? .35 : 1) * (M.ve({ x: c.x, y: c.y, z: c.z }, { x: e.x, y: e.y + 1, z: e.z }) ? 1 : .6); somEm(e.corre ? 'pisaCorre' : 'pisa', e.x, e.z, forte);
}
function desenhaEnts(dt) {
  for (const e of ents.values()) {
    let dx = e.vx * dt, dz = e.vz * dt; if (!e.meu) { const r = remoto(e, dt); if (r) [dx, dz] = r; if (dt > 0) { e.vx = lim(dx / dt, -14, 14); e.vz = lim(dz / dt, -14, 14); } }
    const v = dt > 0 ? Math.min(14, Math.hypot(dx, dz) / dt) : 0; e.vel += (v - e.vel) * Math.min(1, dt * 14); const s = Math.sin(e.yaw), c = Math.cos(e.yaw), n = v || 1; const fr = v > .3 ? (-s * dx - c * dz) / dt / n : 0, la = v > .3 ? (c * dx - s * dz) / dt / n : 0; e.frente += (fr - e.frente) * Math.min(1, dt * 12); e.lado += (la - e.lado) * Math.min(1, dt * 12);
    pisa(e, dt); e.tiro = Math.max(0, e.tiro - dt * ARMAS[e.w].decai); e.dor = Math.max(0, e.dor - dt * 4.5); const b = e.b, r = b.raiz; b.setArma(e.w, e.faca); r.position.set(e.x, e.y, e.z); r.rotation.y = e.yaw;
    const mt = e.morto ? relogio - e.morto : -1; let vis = e !== visto() || terceira, esc = 1;
    if (mt >= 0) { if (mt < .16) { esc = 1 + mt * 3.2; r.rotation.z = Math.sin(mt * 60) * .15; } else { vis = false; if (!e.estourou && mt < 1) { e.estourou = true; nuvem(e.x, e.y + .8, e.z, 34, [CORES[corDe(e)], '#fff', '#ffd23f', '#ff5ca8', '#3fe0ff'], 6, .15, .9); fala('PUF!', e.x, e.y + 1.3, e.z, CORES[corDe(e)], 1.1, .8); } } } else { r.rotation.z = 0; e.estourou = false; }
    if (vis) { const d = Math.hypot(e.x - cam.position.x, e.z - cam.position.z) * cam.fov / 80, l = b.longe ? d > 9 : d > 11; if (l !== !!b.longe) b.detalhe(l); }
    if (relogio < e.prot && Math.floor(relogio * 10) % 2) vis = vis && e === eu; r.visible = vis; r.scale.setScalar(esc);
    if (vis || mt < 0) { estAnim.vel = e.vel; estAnim.frente = e.frente; estAnim.lado = e.lado; estAnim.chao = e.chao; estAnim.corre = e.corre && e.vel > 5; estAnim.desliza = e.desliza; estAnim.agacha = e.agacha; estAnim.mira = e.pit; estAnim.danca = e.danca; estAnim.tiro = e.tiro; estAnim.dor = e.dor; estAnim.rec = fracRec(e); estAnim.golpe = e.golpes; estAnim.exibe = exibindo(e); b.anima(dt, relogio + (e.cor * .013), estAnim); }
    if (e.desliza && mt < 0 && (e.po -= dt) < 0) { e.po = .035; nuvem(e.x, e.y + .08, e.z, 2, ['#fff', '#cfd8ea'], 1.4, .11, .35, -1); }
    e.sombra.visible = mt < 0; if (mt < 0) { const g = M.alturaChao(e.x, e.z, e.y + .1, .2); e.sombra.position.set(e.x, g + .025, e.z); e.sombra.scale.setScalar(lim(1 - (e.y - g) * .3, .4, 1)); }
  }
  mostraBomba();
}
function recuaCam(px, py, pz, yaw, pit, dist) { const d = dirDe(yaw, pit).negate(), t = Math.min(dist, M.raio(px, py, pz, d.x, d.y, d.z, dist) - .25); cam.position.set(px + d.x * t, Math.max(.3, py + d.y * t), pz + d.z * t); cam.rotation.set(pit, yaw, 0); }
// tudo que balança segue uma fase que só anda para a frente, e cada mudança de estado entra aos poucos: nada pula na tela
const suave = x => x * x * (3 - 2 * x), T_MIRA = .17; // segundos para a arma chegar no olho
const freio = () => { const k = Math.min(1, Math.tan(cam.fov * PI / 360) / Math.tan(73 * PI / 360)); return k * (1 + (cfg.sensm - 1) * mao.mira); }; // o mouse acompanha a aproximação: a mesma mão anda o mesmo tanto na tela
const mao = { fase: 0, corre: 0, chao: 1, desl: 0, zoom: 0, mira: 0, rec: 0, vy: 0, queda: 0, baque: 0 }, deMorte = { p: new T.Vector3(), q: new T.Quaternion(), t: 0 };
function camera(dt) {
  const era3 = terceira;
  const v = visto(), zoom = mirando(v); terceira = !!(v.danca || (eu.morto && !olhado) || fim); trocaVM(); const li = k => 1 - Math.exp(-dt * k), vai = (k, a, q) => { mao[k] += (a - mao[k]) * li(q); };
  vai('corre', v.corre && v.vel > 5 && !v.desliza ? 1 : 0, 9); vai('chao', v.chao ? 1 : 0, 14); vai('desl', v.desliza ? 1 : 0, 13); mao.zoom = lim(mao.zoom + (zoom && !v.rec && !terceira ? dt : -dt) / T_MIRA, 0, 1); const mk = mao.mira = suave(mao.zoom), solto = 1 - mk; vai('vy', v.vy || 0, 18); vai('queda', 0, 9); vai('baque', mao.queda, 26); mao.fase += dt * (11 + 4 * mao.corre);
  if (terceira && !era3) { deMorte.p.copy(cam.position); deMorte.q.copy(cam.quaternion); deMorte.t = 1; } else if (!terceira && era3) { deMorte.p.copy(cam.position); deMorte.q.copy(cam.quaternion); deMorte.t = v === eu && !fim && cam.position.distanceTo(v) < 5 ? 1 : 0; } const lun = naLuneta(v); let fov = terceira ? 74 : v.desliza ? 84 : v.corre && v.vel > 5 ? 80 : 73;
  if (fim && ents.has(fim.e.id)) { const e = fim.e; recuaCam(e.x, e.y + 1.1, e.z, (relogio - fim.t) * .5 + e.yaw + PI, -.18, 3.4); fov = 62; }
  else if (eu.morto && modoB() && !olhado && relogio - eu.morto > VOLTA - .4) { // o time todo caiu
    if (pl && pl.s >= 1) recuaCam(pl.x, 1.2, pl.z, relogio * .25, -.35, 5); else recuaCam(eu.x, eu.y + 1.3, eu.z, eu.yaw, -.3, 3.5);
  }
  else if (eu.morto && !olhado) { const q = eu.agressor; if (q && q !== eu) { const a = Math.atan2(eu.x - q.x, eu.z - q.z), d = ((a - eu.yaw) % (2 * PI) + 3 * PI) % (2 * PI) - PI; eu.yaw += d * Math.min(1, dt * 4); } recuaCam(eu.x, eu.y + 1.3, eu.z, eu.yaw, -.3, 3.5); }
  else if (v.danca) recuaCam(v.x, v.y + 1.25, v.z, v.yaw + PI + Math.sin(relogio * .6) * .5, -.15, 3.1);
  else { olhoY += (v.y - olhoY) * Math.min(1, dt * (Math.abs(v.y - olhoY) > .5 ? 40 : 18)); olhoA += (altOlho(v) - olhoA) * Math.min(1, dt * 14); const bob = Math.sin(mao.fase) * (.025 + .02 * mao.corre) * Math.min(1, v.vel / 5) * mao.chao * (1 - mao.desl) * (1 - .6 * mk); cam.position.set(v.x, olhoY + olhoA + bob, v.z); cam.rotation.set(v.pit, v.yaw, -v.lado * .012 + (OLHO - olhoA) * .16); }
  if (deMorte.t > 0) { deMorte.t = Math.max(0, deMorte.t - dt / (terceira ? .35 : .16)); const k = deMorte.t * deMorte.t * (3 - 2 * deMorte.t); cam.position.lerp(deMorte.p, k); cam.quaternion.slerp(deMorte.q, k); } // entra e sai da visão de fora sem corte
  fovBase += (fov - fovBase) * Math.min(1, dt * 12); const fm = ARMAS[v.w].aprox || fovBase; fovMira = mk ? fovMira + (fm - fovMira) * li(16) : fm; cam.fov = fovBase + (fovMira - fovBase) * mk; cam.clearViewOffset(); cam.updateProjectionMatrix();
  // arma na mão: balanço, coice, recarga girando
  if (olhado) { if (v.tiro > v.tiroAnt + .1) coice += ARMAS[v.w].recuo * .7; v.tiroAnt = v.tiro; segueOlhado(v); }
  coice = Math.max(0, coice - coice * dt * 11 - dt * .2); sobe = Math.max(0, sobe - dt * 4.5); balanco.x += (0 - balanco.x) * Math.min(1, dt * 9); balanco.y += (0 - balanco.y) * Math.min(1, dt * 9); vm.visible = !terceira && !(lun && mao.zoom >= .9);
  const q = mao.fase * .5, a = Math.min(1, v.vel / 5) * (.3 + .7 * mao.chao), rr0 = fracRec(v); vai('rec', rr0 >= 0 ? Math.min(1, Math.sin(rr0 * PI) * 1.6) : 0, 22); const ab = mao.rec, A = ARMAS[vmN], firme = 1 - .85 * mk, bx = lim(balanco.x, -.06, .06) * firme;
  const sb = sobe * (vmN === 5 ? .45 : 1); // a faca já tem o seu saque
  // mirando, a linha de mira da arma (`alvo`) sobe até o meio da tela, onde a bala acerta
  vm.position.set(.25 * solto + Math.cos(q) * .018 * a * firme - bx, -.235 * solto - ((A.alvo || 0) + BAIXO) * mk + Math.sin(q) ** 2 * .022 * a * firme - sb * sb * .35 + ab * .05 + (lim(balanco.y - mao.baque * .09, -.07, .05) + lim(-mao.vy * .006, -.05, .05)) * firme, A.vz - .1 * mk + coice * .1);
  vm.rotation.set(coice * .16 * firme + ab * .35 - sb * .7, (.05 + lim(balanco.x, -.1, .1) * 2) * firme * solto, -v.lado * .06 * firme + ab * .45); peso += ((v.corre && v.vel > 5 && !v.desliza && !v.rec ? 1 : 0) - peso) * Math.min(1, dt * 11); const bal = Math.sin(q); vm.position.x += peso * (-.07 + bal * .035); vm.position.y += peso * (-.05 + bal * bal * .03); vm.rotation.x -= peso * .28; vm.rotation.y += peso * (.62 + bal * .1); vm.rotation.z += peso * .22 + .35 * mao.desl * solto; const fp = vmN === 5 ? punho.passo(dt, v.faca, { saca: pegou += dt, tiro: v.tiro, golpe: v.golpes, exibe: exibindo(v) }) : null; animaArma(vmArma, v.tiro, rr0, mL, .6 * (1 - .6 * mk), fp, v.golpes); l2.position.copy(mL); l2.position.y -= .01; l2.visible = !fp; if (fp) empunha(vm, v.faca, fp);
}
const BAIXO = .017; // a arma fica logo abaixo do ponto, para não tapar o alvo
 let fovBase = 73, fovMira = 73;
const empunha = (g, f, p) => { const b = FACAS[f].base, q = g.position, r = g.rotation; q.x += (b.x || 0) + p[0]; q.y += b.y + p[1]; q.z += (b.z || 0) + p[2]; r.x += b.rx + p[3]; r.y += b.ry + p[4]; r.z += b.rz + p[5]; };
let ant = 0, olhoA = OLHO, passoEm = 0;
function quadro(ms) {
  requestAnimationFrame(quadro); const bruto = ms - ant; ant = ms; passo(Math.min(.05, bruto / 1000 || 0)); if (!document.hidden) ajustaQuali(bruto, ms);
}
let am = 0;
function passo(dt) {
  passoEm = performance.now();
  if (jogando) {
    recebe(); if (!eu) return; const parado = pausa && ![...pares.values()].some(p => p.a), d = parado ? 0 : dt; if (d) { simula(d); if ((am += d) > .5) { am = 0; ajustaBots(); } } if (!eu) return; escolheOlhado(); desenhaEnts(d || 1e-6); camera(d); cam.updateMatrixWorld(); marcaTela(); fxTick(d); hud(dt);
  } else {
    recebe(); relogio += dt; fxTick(dt); const larg = innerWidth > 900, t = relogio; modelo.raiz.rotation.y = PI + .25 + Math.sin(t * .5) * .35; const p = t % 9, tm = p > 1 && p < 2.4 ? 1 - (p * 6 % 1) : 0;
    modelo.anima(dt, t, { vel: 0, frente: 0, lado: 0, chao: true, mira: Math.sin(t) * .12, danca: p > 6, tiro: tm, dor: 0, rec: p > 2.6 && p < 4.4 ? (p - 2.6) / 1.8 : -1 });
    figur.forEach((b, i) => b.anima(dt, t + i * .7, { vel: 0, frente: 0, lado: 0, chao: true, mira: 0, danca: (t + i * 3) % 8 > 4, tiro: 0, dor: 0, rec: -1 }));
    cam.fov = 46; const a = Math.sin(t * .15) * .16; cam.position.set(26.25 + Math.sin(a) * 4.7, 2.5, 37.5 + Math.cos(a) * 4.7); cam.lookAt(26.25, 1.95, 37.5); if (larg) cam.setViewOffset(innerWidth, innerHeight, -innerWidth * .16, 0, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix();
  }
  for (const k of kits) { k.m.visible = k.volta < relogio; k.m.rotation.y = relogio * 1.5; k.m.position.y = .6 + Math.sin(relogio * 2.5) * .08; } for (const f of M.animados) f(relogio);
  desenha(dt);
}
const vL = new T.Vector3();
function contornoPerto() { for (const b of grupos[mapa].bordas) { const e = b.userData.longe; b.visible = contornoAte === Infinity || !jogando || vL.copy(e.center).sub(cam.position).length() - e.radius < contornoAte; } }
// Mostra uma vez, atrás do menu, tudo que pode aparecer no jogo. A placa de vídeo prepara cada coisa agora, e não no meio de um tiroteio.
function aquece() {
  const extra = [comContorno(gGranada), ...gPip.map(comContorno)], sp = new T.Sprite(new T.SpriteMaterial({ map: texto('PUF!', '#ffd23f'), depthWrite: false })); cena.add(...extra, sp); for (const a of ARMAS) if (!a.faca) texto(a.fala, a.cor); for (const f of FACAS) texto(f.fala, f.cor); for (const [t, c] of [['CABUM!', '#ff9d3c'], ['PLIM!', '#fff3b0'], ['POC POC POC!', '#fff0cf']]) texto(t, c); for (const x of texs.values()) render.initTexture(x);
  for (let i = 0; i < 3; i++) { const m = comContorno(gFum); cena.add(m); livresF.push(m); } ARMAS.forEach((_, i) => { if (i !== 5) guardadas[i].push(armaNoChao(i)); armasVM[i] ||= fazArma(i); }); PIPS.forEach((p, k) => { texto(p.n, COR_PIP[k]); for (let i = 0; i < 3; i++) guardadas[ARMAS.length + k].push(pipNoChao(k)); }); FACAS.forEach((_, f) => { extra.push(fazArma(5, true, f)); cena.add(extra.at(-1)); armasVM[ARMAS.length + f] ||= fazArma(5, false, f); }); CORPOS.forEach((p, c) => p.cabelos.forEach((_, h) => modelo.setVisual(h + 30 * c))); modelo.setVisual(cfg.visual); vm.add(...Object.values(armasVM), ...parDeBracos());
  const era = []; for (const c of [cena, cena2]) c.traverse(o => { era.push([o, o.visible, o.frustumCulled]); if (!grupos.includes(o)) o.visible = true; o.frustumCulled = false; });
  render.setPixelRatio(1); render.setSize(160, 90, false); for (const k of [2, 1, 0]) { poeMapa(k); render.shadowMap.needsUpdate = true; render.clear(); render.render(cena, cam); } render.clearDepth(); render.render(cena2, cam2);
  for (const [o, v, f] of era) { if (!grupos.includes(o)) o.visible = v; o.frustumCulled = f; } for (const l of guardadas) for (const g of l) g.visible = false; for (const m of livresF) m.visible = false; cena.remove(...extra, sp); vm.clear(); vmK = -1; l1 = null;
}
function desenha(dt = 0) { if (window.SEM_DESENHO) return; previa(dt); contornoPerto(); medePlaca(() => { render.clear(); render.render(cena, cam); if (jogando) { render.clearDepth(); render.render(cena2, cam2); } }); }

async function comeca() {
  const fl = $('fonte'); if (!fl.sheet) await new Promise(r => { fl.addEventListener('load', r); fl.addEventListener('error', r); setTimeout(r, 3000); }); fl.media = 'all';
  try { await Promise.race([document.fonts.load('40px "Lilita One"', 'Áçã'), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* segue com a fonte padrão */ }
  for (const k of [2, 1, 0]) { poeMapa(k); const c = botMapa[k].firstChild; c.getContext('2d').drawImage(minis[k][0], 0, 0, c.width, c.height); } fotos(); Hud.perfis(recortes, recorteFaca); fotosLoja(); aquece(); esqueceFormas(); poeQuali(); tamanho(); render.shadowMap.needsUpdate = true;
  if (TESTE) Object.assign(window, { J: { vm, exibe, exibindo, FACAS, Boneco, trocaVM, terceira: () => terceira, desliza, M, render, auto, placa, ajustaQuali, mao, aquece, bomba: { get soltas() { return todasSoltas(); }, get pips() { return todasPips(); }, jogaPip, claraoEm, destinoBot, noSitio, get plano() { return plano; }, set plano(v) { plano = v; }, fumacas, fumacaEntre, cegueira, voando, get olhado() { return olhado; }, get marcas() { return [marcaX > 0, dorT > 0, setas.size]; }, solta, pede, largaArma, compra, vende, valorVenda, LOJA, podeComprar, conduz, comecaRodada, podeUsar, ataca, poeTime, doTime }, get pl() { return pl; }, set pl(v) { pl = v; }, mudaMapa, mudaConf, mudaBots, get rato() { return rato; }, partidas, get conf() { return conf; }, get partida() { return partida; }, get mapa() { return mapa; }, get voto() { return voto; }, ents, pares, cam, passo, entra, desenha, atira, fere, acerta, granadas, mira, eventos, estado, tecla, sai, cfg, set zoom(v) { zoom = v; }, get eu() { return eu; }, get rede() { return rede; }, get EU() { return EU; }, get relogio() { return relogio; }, set danca(v) { eu.danca = v; }, get fim() { return fim; }, get rodada() { return rodada; } } });
  if (!window.SEM_LACO) requestAnimationFrame(quadro);
}
comeca();
