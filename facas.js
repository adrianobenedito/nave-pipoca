// As facas: nome, desenho e movimentos de cada uma. Todas têm o mesmo dano, alcance e velocidade; muda só a aparência.
// Um movimento é uma lista de poses [t de 0 a 1, {canais}], somadas à pose de descanso (base). A primeira e a última são o descanso.
// Canais: x, y, z, rx, ry, rz movem a mão com a faca. giro: roda a faca no dedo. rola: roda no próprio comprimento. solta: sobe da mão. abre: 0 pronta, -1 fechada ou apagada.
const CANAIS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'giro', 'abre', 'solta', 'rola'], N = CANAIS.length, GIRA = [3, 4, 5, 6, 9], V = Math.PI * 2;
const filme = (dur, ...ps) => { // a velocidade em cada pose sai das vizinhas: o movimento passa por elas sem parar e sem passar do ponto
  const k = ps.map(([t, o]) => ({ t, v: CANAIS.map(c => o[c] || 0), d: null }));
  k.forEach((p, i) => { const a = k[i - 1], b = k[i + 1]; p.d = p.v.map((v, c) => !a || !b || (v - a.v[c]) * (b.v[c] - v) <= 0 ? 0 : (b.v[c] - a.v[c]) / (b.t - a.t)); }); return { dur, k };
};
function amostra({ k }, t, o) {
  let i = 1; while (i < k.length - 1 && k[i].t < t) i++; const a = k[i - 1], b = k[i], h = b.t - a.t, s = Math.max(0, Math.min(1, (t - a.t) / h)), s2 = s * s, s3 = s2 * s;
  for (let c = 0; c < N; c++) o[c] = (2 * s3 - 3 * s2 + 1) * a.v[c] + (s3 - 2 * s2 + s) * h * a.d[c] + (3 * s2 - 2 * s3) * b.v[c] + (s3 - s2) * h * b.d[c];
}
// golpe: plano = inclinação do rastro; lado = para onde ele varre; fura = estocada, com rastro reto
const golpe = (plano, lado, ...ps) => ({ plano, lado, ...filme(1, ...ps) }), fura = (...ps) => ({ fura: true, plano: 0, lado: 1, ...filme(1, ...ps) });
const O = {};
export const FACAS = [
  { nome: 'Faca de Combate', nota: 'Corte cruzado, vai e volta', fala: 'ZÁS!', cor: '#a9bcff', som: 'faca', saque: 'saque', raio: .36, base: { y: .05, rx: .45, ry: -.25, rz: -.25 },
    saca: filme(.42, [0, { y: -.12, ry: .9, giro: -3.6 }], [.7, { giro: .25, y: .015 }], [1, O]),
    golpes: [golpe(0, 1, [0, O], [.1, { x: .05, ry: -.3, rx: .15 }], [.36, { x: -.32, y: .03, z: -.16, rx: -.4, ry: 1.1, rz: -.5 }], [.52, { x: -.37, y: -.03, z: -.1, rx: -.45, ry: 1.35, rz: -.55 }], [1, O]),
      golpe(.5, -1, [0, O], [.13, { x: -.3, y: .03, z: -.06, rx: -.2, ry: 1.35, rz: .7 }], [.42, { x: .04, y: .02, z: -.2, rx: -.35, ry: -.5, rz: .6 }], [.58, { x: .08, z: -.12, rx: -.2, ry: -.6, rz: .5 }], [1, O])],
    exibe: filme(2.3, [0, O], [.14, { x: -.17, y: .06, z: -.03, rx: -.35, ry: 1.2, rz: .35 }], [.36, { x: -.18, y: .07, z: -.03, rx: -.3, ry: 1.32, rz: .5 }], [.56, { x: -.14, y: .05, rx: -.1, ry: .8, rz: .1, giro: V }], [.68, { x: -.15, y: .07, rx: -.35, ry: 1.1, rz: -.35, giro: V, rola: 2.6 }], [.84, { x: -.16, y: .07, rx: -.35, ry: 1.2, rz: -.35, giro: V, rola: 3.14 }], [1, { giro: V, rola: V }]) },
  { nome: 'Cutelo', nota: 'Machadada de cima para baixo', fala: 'TCHÁ!', cor: '#ff9d7a', som: 'cutelo', saque: 'saquePesado', raio: .33, base: { y: .035, rx: .62, ry: -.05, rz: -.38 },
    saca: filme(.5, [0, { y: .1, rx: 1.3, rz: .5 }], [.5, { y: -.05, rx: -.35 }], [.75, { y: .012, rx: .1 }], [1, O]),
    golpes: [golpe(1.1, 1, [0, O], [.17, { x: -.04, y: .15, z: .05, rx: .75, rz: .3 }], [.38, { x: -.17, y: -.02, z: -.2, rx: -1, ry: .2, rz: .3 }], [.52, { x: -.17, y: -.05, z: -.18, rx: -.88, ry: .2, rz: .3 }], [1, O]),
      golpe(.75, 1, [0, O], [.17, { x: .08, y: .1, rx: .45, ry: -.45, rz: -.3 }], [.4, { x: -.3, y: -.03, z: -.18, rx: -.75, ry: .95, rz: -.45 }], [.55, { x: -.33, y: -.06, z: -.14, rx: -.8, ry: 1.05, rz: -.4 }], [1, O])],
    exibe: filme(2.2, [0, O], [.1, { y: -.05, rx: -.25 }], [.2, { x: -.12, y: .05, rx: -.2, ry: .5, solta: .03, giro: .6 }], [.36, { x: -.14, y: .02, rx: -.4, ry: .6, solta: .25, giro: V }], [.5, { x: -.14, rx: -.4, ry: .6, solta: 0, giro: V * 2 }], [.57, { x: -.14, y: -.05, rx: -.55, ry: .6, giro: V * 2 }], [.7, { x: -.16, y: .06, rx: -.6, ry: 1.25, rz: .3, giro: V * 2 }], [.85, { x: -.17, y: .06, rx: -.6, ry: 1.35, rz: .42, giro: V * 2 }], [1, { giro: V * 2 }]) },
  { nome: 'Peixeira', nota: 'Risca o ar em X', fala: 'VUPT!', cor: '#ffd23f', som: 'fina', saque: 'saqueLongo', raio: .42, base: { x: -.01, y: .045, rx: .3, ry: .12, rz: -.7 },
    saca: filme(.52, [0, { x: -.36, y: -.14, z: .06, ry: 1.3, rz: 1 }], [.55, { x: .05, y: .05, z: -.1, rx: .2, ry: -.5 }], [1, O]),
    golpes: [golpe(.8, -1, [0, O], [.13, { x: -.26, y: -.1, rx: -.55, ry: .95, rz: 1.1 }], [.4, { x: .05, y: .1, z: -.2, rx: .35, ry: -.45, rz: 1.2 }], [.55, { x: .08, y: .12, z: -.12, rx: .5, ry: -.6, rz: 1 }], [1, O]),
      golpe(-.6, 1, [0, O], [.13, { x: .05, y: .13, rx: .5, ry: -.6 }], [.4, { x: -.3, y: -.05, z: -.2, rx: -.55, ry: .9, rz: -.1 }], [.55, { x: -.34, y: -.09, z: -.12, rx: -.65, ry: 1.1 }], [1, O])],
    exibe: filme(2.5, [0, O], [.16, { x: -.22, y: .09, z: -.06, rx: -.3, ry: 1.15, rz: .7 }], [.32, { x: -.23, y: .1, z: -.06, rx: -.28, ry: 1.25, rz: .75 }], [.5, { x: -.2, y: .1, z: -.06, rx: -.3, ry: 1.1, rz: .7, rola: 3.14 }], [.66, { x: -.22, y: .1, z: -.06, rx: -.28, ry: 1.25, rz: .7, rola: 3.14 }], [.84, { x: -.04, y: .04, rx: .1, ry: .1, rz: .2, rola: V }], [1, { rola: V }]) },
  { nome: 'Gafanhoto', nota: 'Abre e fecha no dedo', fala: 'TLEC!', cor: '#8df07a', som: 'faca', saque: 'saqueDobra', raio: .34, base: { y: .05, rx: .5, ry: -.05, rz: -.45 },
    saca: filme(.62, [0, { y: -.05, rx: -.2, ry: .5, abre: -1 }], [.3, { y: .03, rx: .25, ry: .4, abre: 0 }], [.52, { y: -.01, rx: -.1, ry: .35, abre: -1 }], [.82, { y: .02, rx: .12, abre: 0 }], [1, O]),
    golpes: [golpe(-.35, 1, [0, O], [.1, { x: .05, y: .04, ry: -.35, rx: .1 }], [.36, { x: -.3, y: -.02, z: -.17, rx: -.55, ry: 1.05, rz: .1 }], [.6, { x: -.22, z: -.08, rx: -.3, ry: .7, abre: -.45 }], [1, O]),
      fura([0, O], [.12, { z: .06, rx: -.25, ry: .1, rz: .4 }], [.34, { x: -.17, y: .06, z: -.27, rx: -.5, ry: .22, rz: .9 }], [.5, { x: -.16, y: .06, z: -.22, rx: -.45, ry: .22, rz: .9 }], [1, O])],
    exibe: filme(2.7, [0, O], [.12, { x: -.12, y: .05, rx: -.2, ry: .7, rz: .3, abre: -1 }], [.25, { x: -.14, y: .07, rx: .1, ry: .8, rz: .35, abre: 0 }], [.37, { x: -.14, y: .05, rx: -.2, ry: .8, rz: .3, abre: -1 }], [.5, { x: -.15, y: .08, rx: .15, ry: .9, rz: .35, abre: 0 }], [.68, { x: -.16, y: .07, rx: -.3, ry: 1.25, rz: .5, giro: V }], [.84, { x: -.17, y: .07, rx: -.32, ry: 1.32, rz: .55, giro: V }], [1, { giro: V }]) },
  { nome: 'Foicinha', nota: 'Gancho que puxa, gira no anel', fala: 'RASG!', cor: '#ffb347', som: 'gancho', saque: 'saqueGira', raio: .3, base: { x: -.02, y: .05, rx: .3, ry: .45, rz: -.5 },
    saca: filme(.6, [0, { y: -.05, ry: .3, giro: -V * 2 }], [.75, { y: .02, giro: -.35 }], [1, O]),
    golpes: [golpe(.2, 1, [0, O], [.14, { x: .08, y: .03, z: -.12, ry: -.75, rx: .1 }], [.36, { x: -.26, y: .02, z: -.15, rx: -.3, ry: .75, rz: -.35 }], [.52, { x: -.26, y: -.02, z: .02, rx: -.3, ry: .9, rz: -.3, giro: 1.2 }], [1, { giro: V }]),
      golpe(1.2, 1, [0, O], [.15, { x: -.05, y: .15, z: -.06, rx: .7, ry: -.2, rz: .35 }], [.38, { x: -.14, y: -.03, z: -.2, rx: -.8, ry: -.1, rz: .45 }], [.52, { x: -.12, y: -.08, z: -.04, rx: -.9, ry: -.1, rz: .4 }], [1, O])],
    exibe: filme(2.4, [0, O], [.1, { x: -.1, y: .06, rx: -.1, ry: .35, rz: .3, giro: .8 }], [.52, { x: -.14, y: .08, rx: -.15, ry: .6, rz: .4, giro: V * 3.9 }], [.6, { x: -.15, y: .06, rx: -.3, ry: .75, rz: .5, giro: V * 4 }], [.78, { x: -.17, y: .07, rx: -.2, ry: .85, rz: .1, giro: V * 4, rola: .5 }], [1, { giro: V * 4 }]) },
  { nome: 'Maçarico', nota: 'Lâmina de luz que acende', fala: 'VZZZ!', cor: '#46d8ff', som: 'plasma', saque: 'saquePlasma', raio: .42, base: { y: .035, rx: .55, ry: .05, rz: -.2 },
    saca: filme(.55, [0, { y: -.04, rx: -.3, abre: -1 }], [.4, { y: .01, rx: .1, abre: -1 }], [.68, { rx: .16, abre: .22 }], [.84, { rx: .02, abre: -.06 }], [1, O]),
    golpes: [golpe(0, 1, [0, O], [.12, { x: .09, y: .02, rx: -.3, ry: -.6, rz: -.3 }], [.4, { x: -.3, y: .03, z: -.12, rx: -.6, ry: 1.25, rz: -.3, abre: .25 }], [.55, { x: -.34, y: .02, z: -.08, rx: -.6, ry: 1.45, rz: -.25, abre: .1 }], [1, O]),
      golpe(1.5, -1, [0, O], [.14, { x: -.12, y: -.09, rx: -1, ry: .25, rz: .3 }], [.42, { x: -.12, y: .13, z: -.17, rx: .5, ry: .15, rz: .3, abre: .25 }], [.56, { x: -.1, y: .15, z: -.1, rx: .65, ry: .1, rz: .25 }], [1, O])],
    exibe: filme(2.6, [0, O], [.1, { x: -.08, y: .03, rx: -.2, ry: .4, abre: -1 }], [.18, { x: -.12, y: .04, rx: -.2, ry: .6, abre: -1, giro: .6 }], [.4, { x: -.13, y: .05, rx: -.2, ry: .7, abre: -1, giro: V * 2 }], [.5, { x: -.15, y: .06, rx: -.25, ry: .9, rz: .2, abre: .3, giro: V * 2 }], [.6, { x: -.16, y: .06, rx: -.3, ry: 1.1, rz: .3, giro: V * 2 }], [.76, { x: -.16, y: .06, rx: .05, ry: .5, rz: -.3, giro: V * 2 }], [.88, { x: -.14, y: .05, rx: -.2, ry: 1, giro: V * 2 }], [1, { giro: V * 2 }]) },
  { nome: 'Espeto', nota: 'Estocada dupla, com pipoca', fala: 'TCHUC!', cor: '#fff0b0', som: 'fina', saque: 'saqueLongo', raio: .4, base: { x: -.03, y: .06, z: .02, rx: .12, ry: .28, rz: 0 },
    saca: filme(.56, [0, { y: -.1, rx: .5, giro: V }], [.7, { z: -.08, rx: -.06, giro: 0 }], [1, O]),
    golpes: [fura([0, O], [.13, { x: .03, z: .1, rx: .06 }], [.34, { x: -.17, y: .06, z: -.3, rx: -.06, ry: -.06 }], [.48, { x: -.16, y: .06, z: -.27, rx: -.05, ry: -.06 }], [1, O]),
      fura([0, O], [.09, { z: .06 }], [.24, { x: -.12, y: .03, z: -.24, ry: -.1, rola: 1 }], [.38, { x: -.08, y: .03, z: -.04, ry: -.05, rola: 2.2 }], [.56, { x: -.18, y: .08, z: -.31, rx: -.05, ry: -.1, rola: 4 }], [1, { rola: V }])],
    exibe: filme(2.5, [0, O], [.12, { x: -.1, y: .06, rx: .1, ry: .5, giro: -.8 }], [.44, { x: -.13, y: .08, rx: .05, ry: .7, giro: -V * 2.9 }], [.54, { x: -.14, y: .07, rx: .1, ry: .9, giro: -V * 3 }], [.7, { x: -.18, y: .1, rx: .15, ry: 1, giro: -V * 3, rola: 3 }], [.86, { x: -.18, y: .1, rx: .15, ry: 1.05, giro: -V * 3, rola: V }], [1, { giro: -V * 3, rola: V }]) }
];

// Quem segura a faca: escolhe o movimento do momento e passa de um para o outro sem pulo.
const REPOUSO = filme(1, [0, O], [1, O]);
export class Punho {
  constructor() { this.p = new Float32Array(N); this.de = new Float32Array(N); this.id = -1; this.mix = 0; }
  passo(dt, f, { saca, tiro, golpe, exibe }) { // saca: segundos desde que pegou a faca; tiro: 1 no golpe e cai a 0; golpe: quantos já deu; exibe: segundos de exibição ou -1
    const F = FACAS[f], p = this.p; let id = 0, c = REPOUSO, t = 0;
    if (tiro > 0) { id = 10 + golpe; c = F.golpes[golpe % F.golpes.length]; t = 1 - tiro; } else if (exibe >= 0 && exibe < F.exibe.dur) { id = 2; c = F.exibe; t = exibe / c.dur; } else if (saca < F.saca.dur) { id = 1; c = F.saca; t = saca / c.dur; }
    id += f * 1e6; if (id !== this.id) { if (this.id >= 0 && id % 1e6 !== 1) { this.de.set(p); for (const i of GIRA) this.de[i] -= Math.round(this.de[i] / V) * V; this.mix = 1; } else this.mix = 0; this.id = id; }
    this.mix = Math.max(0, this.mix - dt / .07); amostra(c, t, p); if (this.mix > 0) for (let i = 0; i < N; i++) p[i] += (this.de[i] - p[i]) * this.mix; return p;
  }
}
export function mexeFaca(g, p, tiro, qual) { // põe as peças da faca na pose p
  const { p: q, f } = g.userData, F = FACAS[f], G = F.golpes[qual % F.golpes.length], a = 1 + p[7], u = 1 - tiro, c = q.corpo, o = c.userData.o;
  c.rotation.set(p[6], 0, p[9]); c.position.set(o.x, o.y + p[8], o.z);
  if (q.cabo) { q.lam.rotation.x = Math.PI * (1 - a); q.cabo.rotation.x = Math.PI * (1 - a); } // dois cabos em volta da lâmina
  else if (q.lam) { q.lam.visible = a > .03; q.lam.scale.set(1, .7 + .3 * Math.min(1, a), Math.max(.01, a)); }
  const on = tiro > 0 && u > .14 && u < .56; q.clarao.visible = on && !G.fura; q.risco.visible = on && !!G.fura;
  if (on) { q.clarao.rotation.set(0, G.lado * (u - .38) * 2.6, G.plano); q.clarao.scale.set(G.lado, 1, 1); q.risco.scale.set(1, 1, .5 + u); }
}

// ---------- desenho ----------
// L: cabo e lâmina apontam para -Z; a mão fecha perto de z = .05. ponto = [quanto para a frente, altura].
export function montaFaca(f, { T, TINTA, P, poe, p, bola, tubo, rosca, caixa, caixaLeve, leve, C }) {
  const H = Math.PI / 2, n = leve ? 7 : 16, { ACO, ESC, CLARO, MAD, MAD2, LATAO, ZIG, CORDAO, DAMASCO } = C;
  const lamina = (topo, fio, e, b) => { // chapa e gume: o gume afina até o fio e pega a luz em outro ângulo
    const l = [[], []], a = new T.Vector3(), q = new T.Vector3(), r = new T.Vector3();
    const tri = (k, A, B, D, x, y, z) => { a.set(...B).sub(q.set(...A)); r.set(...D).sub(q); a.cross(r); if (a.lengthSq() < 1e-13) return; if (a.x * x + a.y * y + a.z * z < 0) [B, D] = [D, B]; l[k].push(...A, ...B, ...D); }, quad = (k, A, B, D, E, ...d) => { tri(k, A, B, D, ...d); tri(k, B, E, D, ...d); };
    const sec = i => { const t = i / n, p = topo(t), g = fio(t), h = e / 2 * (1 - .45 * t), m = [g[0] + (p[0] - g[0]) * b, g[1] + (p[1] - g[1]) * b]; return { p: s => [s * h, p[1], -p[0]], m: s => [s * h, m[1], -m[0]], g: [0, g[1], -g[0]] }; };
    for (let i = 0; i < n; i++) { const A = sec(i), B = sec(i + 1); for (const s of [-1, 1]) { quad(0, A.p(s), A.m(s), B.p(s), B.m(s), s, 0, 0); quad(1, A.m(s), A.g, B.m(s), B.g, s, 0, 0); } quad(0, A.p(-1), A.p(1), B.p(-1), B.p(1), 0, 1, 0); }
    const F = sec(n); quad(0, F.p(-1), F.p(1), F.m(-1), F.m(1), 0, 0, -1); tri(1, F.m(-1), F.m(1), F.g, 0, 0, -1);
    return l.map(v => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; });
  };
  const parte = (px, py, pz) => { const pc = P(), s = { pc, add: (g, c, x = 0, y = 0, z = 0, ...r) => { pc.add(g, c, x - px, y - py, z - pz, ...r); return s; }, det: (g, c, x = 0, y = 0, z = 0, ...r) => { pc.det(g, c, x - px, y - py, z - pz, ...r); return s; } }; return s; };
  const rebites = (s, c, ...ps) => { for (const [z, y] of ps) s.det(tubo(.0065, .006, .0065, 10), c, .0195, y, z, 0, 0, H).det(tubo(.0065, .006, .0065, 10), c, -.0195, y, z, 0, 0, H); };
  let piv = [0, .01, .03], s = parte(...piv); const pronto = () => poe('corpo', s.pc, ...piv), sobe = t => t * t * (3 - 2 * t);
  if (f === 0) {
    const fim = t => Math.max(0, (t - .62) / .38), [ch, gu] = lamina(t => [.045 + .29 * t, .042 - .02 * fim(t) - .018 * Math.sin(Math.PI * fim(t)) * .6], t => [.045 + .29 * t, -.02 + .042 * Math.max(0, (t - .6) / .4) ** 2.2], .011, .42);
    s.add(ch, DAMASCO).add(gu, '#eef3ff/10'); for (const l of [-1, 1]) s.det(caixaLeve(.002, .007, .15, .001), '#59607a/10', l * .0055, .025, -.14); // canal da lâmina
    for (let k = 0; k < 6; k++) s.det(caixaLeve(.0115, .007, .008, .001), '#59607a/10', 0, .043, -.075 - k * .017); // serra no dorso
    s.add(caixa(.034, .098, .022, .008), ACO, 0, .008, -.036).det(bola(.01, 8), LATAO, 0, .058, -.036).det(bola(.01, 8), LATAO, 0, -.042, -.036).add(caixa(.036, .05, .145, .016), ZIG, 0, .01, .048); for (const z of [-.005, .025, .055, .085]) s.det(caixaLeve(.039, .054, .008, .004), ESC, 0, .01, z);
    s.add(caixa(.04, .058, .026, .01), LATAO, 0, .01, .128).det(rosca(.012, .004, 12), ACO, 0, .004, .15, 0, H); pronto();
  } else if (f === 1) {
    const f1 = new T.Shape(); [[0, -.066], [.255, -.072], [.262, .03], [.24, .05], [.02, .046], [0, .03]].forEach((a, i) => f1[i ? 'lineTo' : 'moveTo'](...a)); const furo = new T.Path(); furo.absarc(.222, .02, .014, 0, V, true); f1.holes.push(furo);
    const [, gu] = lamina(t => [.047 + .255 * t, -.04], t => [.047 + .255 * t, -.096 - .008 * Math.sin(Math.PI * t)], .014, .62);
    s.add(new T.ExtrudeGeometry(f1, { depth: .009, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 1, curveSegments: leve ? 6 : 14 }), '#aab3c9/10', -.0045, 0, -.045, 0, H).add(gu, '#f2f6ff/10');
    for (const l of [-1, 1]) s.det(caixaLeve(.002, .004, .17, .001), '#59607a/10', l * .008, .03, -.14).det(caixaLeve(.002, .004, .15, .001), '#59607a/10', l * .008, .02, -.13);
    s.add(caixa(.03, .05, .03, .008), ACO, 0, .008, -.033).add(caixa(.037, .046, .15, .016), MAD, 0, .008, .05).add(caixa(.04, .058, .03, .012), MAD2, 0, .003, .125); rebites(s, LATAO, [.0, .01], [.045, .01], [.09, .01]); s.det(rosca(.014, .004, 12), LATAO, 0, .0, .15, 0, H); pronto();
  } else if (f === 2) {
    const [ch, gu] = lamina(t => [.045 + .365 * t, .03 + .012 * t * t], t => [.045 + .365 * t, -.014 + .056 * t ** 4.5], .008, .3);
    s.add(ch, '#c9d2e6/10').add(gu, '#f6f9ff/10'); for (const l of [-1, 1]) { for (let k = 0; k < 7; k++) s.det(caixaLeve(.002, .0085, .0085, .001), k % 2 ? '#c0392f/10' : '#59607a/10', l * .0042, .017, -.075 - k * .021, .785); s.det(caixaLeve(.002, .003, .16, .001), '#59607a/10', l * .0044, .027, -.14); } // losangos de cordel gravados
    s.add(caixa(.03, .044, .018, .006), LATAO, 0, .008, -.036).add(caixa(.033, .04, .1, .013), '#f3e7cf/3', 0, .009, .022).add(caixa(.036, .043, .02, .008), '#c0392f/12', 0, .009, .008).add(caixa(.036, .043, .02, .008), '#c0392f/12', 0, .009, .05).add(caixa(.035, .042, .05, .014), MAD2, 0, .009, .096).add(caixa(.039, .05, .02, .009), LATAO, 0, .006, .128); rebites(s, LATAO, [.03, .01], [.096, .01]); pronto();
  } else if (f === 3) {
    const VERDE = '#4fae5a/14', V2 = '#2f7a4a/14', punho = (q, y) => { q.add(caixa(.026, .021, .185, .008), VERDE, 0, y, .058); for (const l of [-1, 1]) for (let k = 0; k < 5; k++) q.det(tubo(.0062, .003, .0062, 10), ESC, l * .0125, y, -.004 + k * .031, 0, 0, H); q.add(caixa(.029, .024, .018, .006), V2, 0, y, .148); };
    piv = [0, -.004, .03]; s = parte(...piv); punho(s, -.004); s.det(caixaLeve(.012, .008, .03, .003), LATAO, 0, .006, .158); pronto();
    const L = parte(0, 0, 0), [ch, gu] = lamina(t => [.012 + .245 * t, .032 + .008 * Math.sin(Math.PI * t) - .014 * t ** 6], t => [.012 + .245 * t, -.006 - .008 * Math.sin(Math.PI * t * .9) + .024 * t ** 5], .01, .45);
    L.add(ch, '#b7c1d8/10').add(gu, '#f2f7ff/10').add(caixa(.014, .046, .036, .006), ACO, 0, .013, .004); for (const l of [-1, 1]) L.det(tubo(.008, .02, .008, 12), LATAO, l * .006, 0, 0, 0, 0, H).det(tubo(.008, .02, .008, 12), LATAO, l * .006, .026, 0, 0, 0, H).det(caixaLeve(.002, .01, .1, .001), '#4fae5a/14', l * .005, .02, -.1); for (let k = 0; k < 4; k++) L.det(caixaLeve(.0105, .006, .007, .001), '#59607a/10', 0, .036, -.03 - k * .014); // olhos nos pinos, perna no dorso
    const lam = poe('lam', L.pc, 0, 0, -.068); lam.userData.pai = p.corpo; const B = parte(0, 0, -.038); punho(B, 0); const cb = poe('cabo', B.pc, 0, .026, 0); cb.userData.pai = lam;
  } else if (f === 4) {
    piv = [0, .012, -.012]; s = parte(...piv); const [ch, gu] = lamina(t => { const a = 2.45 - 2.65 * t; return [.142 + .128 * Math.cos(a), -.045 + .128 * Math.sin(a)]; }, t => { const a = 2.45 - 2.65 * t, r = .128 - .05 * (1 - t) ** .75; return [.142 + r * Math.cos(a), -.045 + r * Math.sin(a)]; }, .011, .4);
    s.add(ch, DAMASCO).add(gu, '#fff1d8/10').add(caixa(.024, .036, .03, .008), ACO, 0, .02, -.042).add(rosca(.026, .0085, leve ? 12 : 22), LATAO, 0, .012, -.012, 0, H).add(caixa(.032, .038, .1, .014), CORDAO, 0, .01, .068, .1).add(caixa(.034, .042, .026, .011), MAD, 0, .004, .126, .1).det(bola(.011, 8), LATAO, 0, .002, .144); for (const z of [.03, .098]) s.det(caixaLeve(.0345, .0405, .007, .003), LATAO, 0, .012 - (z - .03) * .09, z, .1); pronto();
  } else if (f === 5) {
    s.add(caixa(.04, .05, .15, .013), '#e9e4d6/14', 0, .01, .045).add(caixa(.043, .04, .07, .012), ZIG, 0, .002, .06).add(caixa(.046, .056, .02, .007), ESC, 0, .01, -.028).add(caixa(.043, .053, .02, .009), ESC, 0, .01, .125).add(tubo(.013, .1, .013, 12), '#ff7a3c/14', 0, -.026, .045, H).det(tubo(.0145, .012), LATAO, 0, -.026, .085, H).det(tubo(.0145, .012), LATAO, 0, -.026, .005, H);
    for (let k = 0; k < 3; k++) s.det(caixaLeve(.0415, .012, .009, .002), ESC, 0, .029, .015 + k * .022, 0); for (const l of [-1, 1]) s.add(caixa(.018, .013, .06, .004), ACO, 0, .01 + l * .027, -.062).det(caixaLeve(.003, .006, .04, .001), '#7be8ff/b', l * .0205, .026, .09); s.det(caixaLeve(.012, .008, .02, .003), '#ff4d4d/b', 0, .038, .08); pronto();
    const L = P(), folha = (c, w, h) => { const g = new T.Shape(); [[0, -h], [c * .86, -h], [c, 0], [c * .86, h], [0, h]].forEach((a, i) => g[i ? 'lineTo' : 'moveTo'](...a)); return new T.ExtrudeGeometry(g, { depth: w, bevelEnabled: false }); }; L.add(folha(.31, .007, .019), '#35bdf5/b', -.0035, 0, 0, 0, H).det(folha(.29, .012, .0095), '#e9fdff/b', -.006, 0, 0, 0, H); if (leve) L.add(folha(.29, .012, .0095), '#e9fdff/b', -.006, 0, 0, 0, H);
    poe('lam', L, 0, .01, -.045).userData.pai = p.corpo;
  } else {
    s.add(tubo(.0075, .4, .0075, 8), '#b4bdd2/10', 0, .01, -.225, H).add(new T.ConeGeometry(.0085, .05, 8), '#eef3ff/10', 0, .01, -.448, -H); for (let k = 0; k < 6; k++) s.det(rosca(.0085, .003, 10), LATAO, 0, .01, -.045 - k * .0095, k * .3 - .7); s.det(rosca(.0085, .003, 10), ACO, 0, .01, -.4);
    const milho = (z, r, a) => { for (let k = 0; k < 5; k++) { const t = a + k * 1.257, q = r * .62; s.add(bola(r * .62, 10), k % 2 ? '#ffe39a/3' : '#fff6dc/3', Math.cos(t) * q, .01 + Math.sin(t) * q, z + (k % 3 - 1) * r * .35); } s.add(bola(r * .6, 10), '#fff6dc/3', 0, .01, z - r * .55); s.det(bola(r * .24, 8), '#c98a3a/3', Math.cos(a + .6) * r, .01 + Math.sin(a + .6) * r, z); }; milho(-.16, .036, 0); milho(-.235, .032, 1); milho(-.3, .027, 2.2);
    s.add(tubo(.016, .15, .019, 12), MAD, 0, .01, .05, H).add(tubo(.021, .02, .021, 12), LATAO, 0, .01, -.028, H).add(tubo(.022, .018, .02, 12), LATAO, 0, .01, .128, H).add(rosca(.02, .005, leve ? 10 : 16), ACO, 0, .01, .157, 0, H); for (const z of [.02, .05, .08]) s.det(rosca(.0178, .0028, 14), MAD2, 0, .01, z); pronto();
  }
  // rastro do golpe: arco para o corte, risco para a estocada
  const F = FACAS[f], par = (g, m, z, rx) => { m.position.y = z; m.rotation.x = rx; g.add(m); if (z) { const v = m.clone(); v.position.y = -z; g.add(v); } }, chapado = c => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide });
  const arco = new T.Group(), risco = new T.Group(), R = F.raio, meia = (l, w) => { const g = new T.Shape(); g.moveTo(-w, 0); g.lineTo(0, l); g.lineTo(w, 0); g.lineTo(0, -l * .5); return new T.ShapeGeometry(g); };
  const lua = (fora, dentro, a0, a1) => { const v = [], m = 18; for (let i = 0; i < m; i++) { const q = j => { const t = j / m, a = a0 + (a1 - a0) * t, g = Math.sin(Math.PI * t) ** .7; return [[Math.cos(a) * fora, Math.sin(a) * fora, 0], [Math.cos(a) * (fora - dentro * g), Math.sin(a) * (fora - dentro * g), 0]]; }, [A, B] = q(i), [D, E] = q(i + 1); v.push(...A, ...D, ...B, ...B, ...D, ...E); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
  for (const [c, a, d, z] of [[TINTA, R, .115, 0], [F.cor, R - .008, .092, .003], ['#ffffff', R - .012, .05, .006]]) par(arco, new T.Mesh(lua(a, d, .35, 2.5), chapado(c)), z, -H);
  for (const t of [.7, -.7]) { const x = new T.Group(); x.rotation.z = t; risco.add(x); for (const [c, l, w, z] of [[TINTA, .5, .075, 0], [F.cor, .46, .06, .003], ['#ffffff', .4, .032, .006]]) par(x, new T.Mesh(meia(l, w), chapado(c)), z, -H); } risco.position.set(0, .01, -R * .6); // duas pás cruzadas, para aparecer de qualquer lado
  arco.visible = risco.visible = false; return { clarao: arco, risco };
}
