// Efeitos sonoros sintetizados na hora, sem arquivos.
let ac, saida, ruido;
export let mudo = false;
export function alternaMudo() { mudo = !mudo; if (saida) saida.gain.value = mudo ? 0 : .5; return mudo; }
export function liga() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); saida = ac.createGain(); saida.gain.value = mudo ? 0 : .5;
      const c = ac.createDynamicsCompressor(); saida.connect(c); c.connect(ac.destination);
      ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ac.resume();
  } catch (e) { ac = null; }
}
function sai(v, pan) { const g = ac.createGain(); g.gain.value = v; if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(saida); } else g.connect(saida); return g; }
function nota(o, tipo, f0, f1, dur, v, q = 0) {
  const t = ac.currentTime + q, s = ac.createOscillator(), g = ac.createGain(); s.type = tipo; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(g); g.connect(o); s.start(t); s.stop(t + dur + .02);
}
function chiado(o, f0, f1, dur, v, q = 0) {
  const t = ac.currentTime + q, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(g); g.connect(o); s.start(t, Math.random() * .5, dur + .02);
}
const S = {
  pistola: o => { chiado(o, 3200, 500, .13, 1.1); nota(o, 'triangle', 520, 70, .11, .8); nota(o, 'square', 1900, 900, .02, .15, .07); },
  fuzil: o => { chiado(o, 2400, 420, .09, .85); nota(o, 'triangle', 380, 70, .08, .6); },
  bum: o => { nota(o, 'triangle', 240, 42, .3, 1); chiado(o, 1800, 160, .32, 1.2); chiado(o, 2600, 1600, .05, .35, .38); chiado(o, 1800, 2800, .05, .35, .52); },
  tum: o => { nota(o, 'sine', 260, 60, .2, .9); chiado(o, 700, 200, .12, .5); },
  sniper: o => { chiado(o, 4200, 260, .4, 1.4); nota(o, 'triangle', 700, 45, .28, 1); chiado(o, 900, 200, .7, .35, .06); chiado(o, 2600, 1600, .05, .3, .5); chiado(o, 1700, 2700, .05, .3, .78); },
  sub: o => { chiado(o, 3000, 700, .06, .7); nota(o, 'triangle', 460, 110, .05, .45); },
  revolver: o => { chiado(o, 2800, 280, .24, 1.3); nota(o, 'triangle', 430, 48, .22, 1); nota(o, 'square', 1500, 1100, .02, .15, .3); },
  faca: o => { chiado(o, 900, 4200, .13, .6); },
  cutelo: o => { chiado(o, 500, 1900, .17, .8); nota(o, 'sine', 190, 80, .14, .35); },
  fina: o => { chiado(o, 2200, 7000, .1, .55); nota(o, 'sine', 2600, 3400, .08, .06); },
  gancho: o => { chiado(o, 3600, 900, .16, .65); },
  plasma: o => { nota(o, 'sawtooth', 130, 330, .16, .22); nota(o, 'sawtooth', 340, 120, .2, .2, .1); chiado(o, 1500, 5200, .2, .3); },
  saque: o => { chiado(o, 2600, 6200, .12, .35); nota(o, 'triangle', 2100, 2500, .16, .12, .05); },
  saquePesado: o => { chiado(o, 900, 2600, .14, .4); nota(o, 'triangle', 760, 700, .24, .22, .16); nota(o, 'sine', 180, 90, .1, .3, .2); },
  saqueLongo: o => { chiado(o, 2400, 7800, .24, .32); nota(o, 'triangle', 2700, 3100, .3, .1, .1); },
  saqueDobra: o => { for (const [q, f] of [[.04, 1700], [.18, 2100], [.32, 1700], [.47, 2400]]) { nota(o, 'square', f, f * .8, .025, .12, q); chiado(o, 3800, 2200, .03, .3, q); } },
  saqueGira: o => { for (let i = 0; i < 4; i++) chiado(o, 1400, 3400, .07, .28, i * .1); nota(o, 'triangle', 1900, 2300, .16, .14, .42); },
  saquePlasma: o => { nota(o, 'sawtooth', 70, 420, .16, .24, .2); nota(o, 'sine', 420, 380, .3, .16, .34); chiado(o, 900, 5600, .2, .35, .2); },
  corte: o => { chiado(o, 5000, 1400, .09, .9); nota(o, 'sawtooth', 700, 150, .09, .3); },
  explosao: o => { nota(o, 'sine', 190, 30, .55, 1.1); chiado(o, 1400, 90, .6, 1.3); chiado(o, 400, 80, .8, .5, .08); },
  acerto: o => { nota(o, 'triangle', 1300, 1700, .06, .4); },
  cabeca: o => { nota(o, 'triangle', 1500, 2400, .1, .5); nota(o, 'triangle', 2200, 2900, .1, .35, .06); },
  ai: o => { nota(o, 'square', 420, 170, .14, .22); },
  estouro: o => { nota(o, 'sine', 260, 1300, .16, .5); chiado(o, 3000, 500, .16, .9, .15); nota(o, 'triangle', 700, 90, .3, .5, .16); },
  mata: o => { [660, 880, 1320].forEach((f, i) => nota(o, 'triangle', f, f, .13, .35, i * .07)); },
  pulo: o => { nota(o, 'sine', 260, 560, .13, .25); },
  chao: o => { nota(o, 'sine', 170, 70, .1, .35); },
  desliza: o => { chiado(o, 1600, 380, .6, .55); nota(o, 'sine', 300, 120, .3, .15); },
  passo: o => { chiado(o, 500, 220, .05, .16); },
  passoCorre: o => { chiado(o, 620, 240, .06, .24); },
  pisa: o => { chiado(o, 420, 170, .08, .75); nota(o, 'sine', 125, 62, .09, .5); },
  pisaCorre: o => { chiado(o, 720, 220, .09, .95); nota(o, 'sine', 150, 58, .11, .7); chiado(o, 1900, 900, .035, .22, .03); },
  fumaca: o => { chiado(o, 900, 2600, .25, .7); chiado(o, 2400, 700, 1.1, .5, .15); nota(o, 'sine', 210, 90, .2, .4); },
  clarao: o => { nota(o, 'triangle', 900, 2800, .1, .9); chiado(o, 5200, 1200, .22, 1.1); nota(o, 'sine', 240, 70, .18, .6); },
  zumbido: o => { nota(o, 'sine', 2900, 2700, 1.6, .09); },
  recarga: o => { nota(o, 'square', 300, 420, .05, .12); nota(o, 'square', 500, 700, .05, .12, .14); },
  pronto: o => { nota(o, 'triangle', 700, 1100, .08, .25); },
  seco: o => { nota(o, 'square', 190, 150, .04, .15); },
  kit: o => { [520, 660, 780, 1040].forEach((f, i) => nota(o, 'sine', f, f * 1.02, .14, .35, i * .06)); },
  duto: o => { chiado(o, 300, 2400, .25, .5); nota(o, 'sine', 200, 800, .22, .3); },
  bip: o => { nota(o, 'triangle', 1180, 1180, .07, .3); nota(o, 'sine', 590, 590, .07, .2); },
  bipFim: o => { nota(o, 'square', 1480, 1480, .06, .2); nota(o, 'triangle', 740, 740, .08, .3); chiado(o, 2600, 3400, .05, .16); },
  plantou: o => { [392, 523, 392, 659].forEach((f, i) => nota(o, 'square', f, f, .12, .16, i * .11)); chiado(o, 700, 2200, .4, .3, .1); },
  ganhou: o => { [440, 554, 659, 880].forEach((f, i) => nota(o, 'triangle', f, f, .2, .35, i * .1)); },
  perdeu: o => { [440, 392, 330, 262].forEach((f, i) => nota(o, 'triangle', f, f, .22, .3, i * .13)); },
  nasce: o => { nota(o, 'sine', 300, 900, .25, .3); },
  fim: o => { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => nota(o, 'triangle', f, f, .24, .4, i * .13)); }
};
export function toca(n, v = 1, pan = 0) { if (!ac || mudo || v < .02) return; try { S[n](sai(v, pan)); } catch (e) { /* som é opcional */ } }
