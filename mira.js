// A mira do jogador: formato, cor e medidas que ele escolhe. Só muda o desenho; quem decide onde o tiro vai é o jogo.js.
const $ = i => document.getElementById(i), NS = 'http://www.w3.org/2000/svg', TINTA = '#1b1230', lim = (v, a, b) => Math.max(a, Math.min(b, v));

// Medidas em px da tela. `braco`: usa tamanho, espessura e vão. `anel`: círculo. `giros`: um braço para cada ângulo.
const FORMATOS = [
  { n: 'Cruz', giros: [0, 90, 180, 270], braco: true },
  { n: 'Sem topo', giros: [90, 180, 270], braco: true },
  { n: 'Xis', giros: [45, 135, 225, 315], braco: true },
  { n: 'Seta', giros: [135, 225], braco: true },
  { n: 'Anel', giros: [], anel: true },
  { n: 'Alvo', giros: [0, 90, 180, 270], braco: true, anel: true },
  { n: 'Cantos', giros: [0, 90, 180, 270], braco: true, canto: true },
  { n: 'Só ponto', giros: [] }
];
const CORES = [['Branco', '#ffffff'], ['Amarelo', '#ffe14d'], ['Verde', '#4dff6a'], ['Ciano', '#3df2ff'], ['Rosa', '#ff6ad5'], ['Laranja', '#ff9d3c'], ['Vermelho', '#ff3b4e'], ['Preto', '#1b1230']];
// [campo, nome, mínimo, máximo, passo]
const MEDIDAS = [['tam', 'Tamanho', 2, 30, 1], ['esp', 'Espessura', 1, 10, 1], ['vao', 'Espaço no meio', 0, 25, .5], ['ponto', 'Ponto no centro', 0, 12, 1], ['borda', 'Contorno escuro', 0, 4, .5], ['forca', 'Opacidade', 20, 100, 5]];
const PADRAO = { f: 0, cor: '#ffffff', tam: 11, esp: 3, vao: 5.5, ponto: 0, borda: 1.5, forca: 100, abre: true, redonda: true };
const PONTO_MIN = 2, FUNDOS = [['Nave', 'nave'], ['Oásis', 'oasis'], ['Porto', 'porto']];

function confere(o) { // o que veio do navegador pode estar velho ou estragado
  const m = { ...PADRAO }; if (!o || typeof o !== 'object') return m;
  if (FORMATOS[o.f]) m.f = +o.f; if (/^#[0-9a-f]{6}$/i.test(o.cor)) m.cor = o.cor;
  for (const [k, , a, b] of MEDIDAS) if (Number.isFinite(o[k])) m[k] = lim(o[k], a, b);
  for (const k of ['abre', 'redonda']) if (typeof o[k] === 'boolean') m[k] = o[k];
  return m;
}
const usa = (m, k) => { const F = FORMATOS[m.f]; return k === 'esp' || k === 'tam' || k === 'abre' ? !!(F.braco || F.anel) : k === 'vao' || k === 'redonda' ? !!F.braco : true; };

// ---------- desenho ----------
const n = v => +v.toFixed(2);
function circulo(r, volta) { return `M${n(r)} 0A${n(r)} ${n(r)} 0 1 ${volta ? 0 : 1} ${n(-r)} 0A${n(r)} ${n(r)} 0 1 ${volta ? 0 : 1} ${n(r)} 0Z`; }
function poligono(pts, giro) { const a = giro * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return 'M' + pts.map(([x, y]) => n(x * c - y * s) + ' ' + n(x * s + y * c)).join('L') + 'Z'; }
function braco(m, vao, giro) { // apontado para cima, a `vao` do centro
  const e = m.esp / 2, a = -vao, b = -vao - m.tam;
  if (!m.redonda || m.esp < 2) return poligono([[-e, a], [-e, b], [e, b], [e, a]], giro);
  const r = Math.min(e, m.tam / 2), pts = []; for (const [x, y, q] of [[-e + r, a - r, 90], [-e + r, b + r, 180], [e - r, b + r, 270], [e - r, a - r, 0]]) for (let i = 0; i <= 4; i++) { const t = (q + i * 22.5) * Math.PI / 180; pts.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); }
  return poligono(pts, giro);
}
function contorno(m, abre) { // tudo num traço só, para o contorno nunca passar por cima de outro pedaço
  const F = FORMATOS[m.f], s = m.abre ? abre : 0, vao = m.vao + s; let d = '';
  if (F.canto) { const c = vao + m.tam, i = c - m.esp; for (const g of F.giros) d += poligono([[vao, -c], [c, -c], [c, -vao], [i, -vao], [i, -i], [vao, -i]], g); } else for (const g of F.giros) d += braco(m, vao, g);
  if (F.anel) { const r = F.braco ? vao + m.tam / 2 : m.tam + s, e = Math.min(m.esp / 2, r); d += circulo(r + e) + (r - e > .3 ? circulo(r - e, true) : ''); }
  const p = F.braco || F.anel ? m.ponto : Math.max(PONTO_MIN, m.ponto); return p ? d + circulo(p / 2) : d;
}
const escura = c => { const v = parseInt(c.slice(1), 16); return (v >> 16) * .3 + (v >> 8 & 255) * .59 + (v & 255) * .11 < 70; };
class Desenho {
  constructor(onde) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('aria-hidden', 'true'); this.s = s; this.p = document.createElementNS(NS, 'path'); s.append(this.p); onde.prepend(s); }
  estilo(m) {
    const p = this.p, meio = m.esp % 2 ? .5 : 0; this.m = m; // traço ímpar fica nítido no meio do pixel
    p.setAttribute('fill', m.cor); p.setAttribute('stroke', escura(m.cor) ? '#fff' : TINTA); p.setAttribute('stroke-width', m.borda * 2); p.setAttribute('stroke-linejoin', m.redonda ? 'round' : 'miter'); p.setAttribute('transform', `translate(${meio} ${meio})`); this.s.style.opacity = m.forca / 100;
  }
  abre(v) { this.p.setAttribute('d', contorno(this.m, v)); }
}

// ---------- na partida ----------
let atual = confere(null), salva = () => {}, naTela = null, aberta = -1;
export function abre(v) { v = Math.round(v * 10) / 10; if (v === aberta) return; aberta = v; if (atual.abre || naTela.novo) { naTela.abre(v); naTela.novo = false; } }

// ---------- tela de ajuste ----------
let previa, minis = [], pinta = () => {}, calor = 0, coice = 0, prox = 0, puxa = false, antes = 0, quem = null;
function muda(o) { atual = confere({ ...atual, ...o }); salva(JSON.stringify(atual)); aplica(); }
function aplica() { naTela.estilo(atual); naTela.novo = true; aberta = -1; previa.estilo(atual); minis.forEach((d, f) => { d.estilo({ ...atual, f, forca: 100, tam: 9, vao: f === 6 ? 3 : 4, esp: 3, borda: 1.5, ponto: f === 7 ? 6 : 0 }); d.abre(f === 4 ? 2 : 0); }); pinta(); }
export const estaAberta = () => !$('ajmira').hidden;
export function fecha() { if (!estaAberta()) return; $('ajmira').hidden = true; puxa = false; quem?.focus(); }
export function abreTela() { quem = document.activeElement; fundo(0); $('ajmira').hidden = false; calor = coice = 0; antes = performance.now(); $('mpronto').focus(); requestAnimationFrame(quadro); }
function fundo(i) { $('mcena').style.backgroundImage = `url(fundos/${FUNDOS[i][1]}.jpg)`; [...$('mfundos').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }
let medida = () => 0;
function quadro(t) { // a prévia abre e fecha como na partida
  if (!estaAberta()) return; const dt = Math.min(.05, Math.max(0, (t - antes) / 1000)); antes = t;
  if (puxa && t >= prox) { prox = t + 95; calor = Math.min(1, calor + .14); coice = Math.min(1, coice + .35); } else if (!puxa) calor = Math.max(0, calor - dt * 4);
  coice = Math.max(0, coice - dt * 9); previa.abre(medida(calor) + coice * 5); requestAnimationFrame(quadro);
}

// o: {texto salvo, salva(texto), medida(calor) => abertura da arma em px}
export function monta(o) {
  let lido = null; try { lido = JSON.parse(o.texto); } catch (e) { /* fica com o padrão */ }
  atual = confere(lido); salva = o.salva; medida = o.medida; naTela = new Desenho($('mira')); previa = new Desenho($('mcentro'));
  const botao = (pai, nome, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = nome; b.onclick = f; $(pai).append(b); return b; };
  const forma = FORMATOS.map((F, f) => { const b = botao('mformas', F.n, () => muda({ f })), c = document.createElement('span'); b.prepend(c); minis.push(new Desenho(c)); return b; });
  const cor = CORES.map(([nome, c]) => { const b = botao('mcores', '', () => muda({ cor: c })); b.style.background = c; b.setAttribute('aria-label', nome); b.title = nome; return b; });
  const linha = MEDIDAS.map(([k, nome, min, max, step]) => { const l = document.createElement('label'), i = document.createElement('input'), v = document.createElement('output'); Object.assign(i, { type: 'range', min, max, step }); i.oninput = () => muda({ [k]: +i.value }); l.append(nome, i, v); $('mmedidas').append(l); return { k, l, i, v }; });
  const chave = [['abre', 'Abre quando atira'], ['redonda', 'Pontas redondas']].map(([k, nome]) => { const b = botao('mchaves', '', () => muda({ [k]: !atual[k] })); return { k, nome, b }; });
  FUNDOS.forEach(([nome], i) => botao('mfundos', nome, () => fundo(i)));
  $('moutra').oninput = () => muda({ cor: $('moutra').value }); $('mpadrao').onclick = () => muda(PADRAO); $('mpronto').onclick = fecha;
  $('mcena').onpointerdown = e => { if (e.button) return; puxa = true; prox = 0; }; addEventListener('pointerup', () => { puxa = false; }); addEventListener('blur', () => { puxa = false; });
  addEventListener('keydown', e => { if (!estaAberta()) return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); fecha(); } }, true);
  pinta = () => {
    forma.forEach((b, i) => b.setAttribute('aria-pressed', i === atual.f)); cor.forEach((b, i) => b.setAttribute('aria-pressed', CORES[i][1] === atual.cor));
    $('moutra').value = atual.cor; $('moutra').parentElement.classList.toggle('on', !CORES.some(c => c[1] === atual.cor));
    for (const { k, l, i, v } of linha) { const x = k === 'ponto' && !FORMATOS[atual.f].braco && !FORMATOS[atual.f].anel ? Math.max(PONTO_MIN, atual.ponto) : atual[k]; i.value = x; v.textContent = k === 'forca' ? x + '%' : x === 0 && k !== 'vao' ? 'sem' : String(x).replace('.', ','); i.disabled = !usa(atual, k); l.classList.toggle('nao', i.disabled); }
    for (const { k, nome, b } of chave) { b.textContent = nome + ': ' + (atual[k] ? 'sim' : 'não'); b.disabled = !usa(atual, k); }
  };
  aplica(); abre(0);
}
