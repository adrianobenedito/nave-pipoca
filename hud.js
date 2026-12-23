// O que aparece na tela durante a partida. Recebe valores prontos do jogo.js e só mexe na página quando algum deles muda.
import { ARMAS, FACAS, CORES } from './arte.js';

const $ = i => document.getElementById(i), NS = 'http://www.w3.org/2000/svg', calmo = matchMedia('(prefers-reduced-motion:reduce)');
const escritos = new Map();
export const muda = (k, v, f) => { if (escritos.get(k) === v) return; escritos.set(k, v); f(v); };
export const poeTx = (id, t) => muda(id, String(t), v => { $(id).textContent = v; });
export const mostra = (id, on) => muda('m:' + id, !!on, v => { $(id).hidden = !v; });
const cria = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const figura = id => { const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#' + id); s.setAttribute('aria-hidden', 'true'); s.append(u); return s; };
const pulo = (e, k = 1.25, ms = 180) => { if (!calmo.matches) e.animate([{ transform: `scale(${k})` }, { transform: 'none' }], { duration: ms, easing: 'ease-out' }); };
const perfil = (w, f = 0) => { const e = cria('span', 'perfil'); e.style.setProperty('--g', `var(--g${ARMAS[w].faca ? 'f' + f : w})`); return e; };

// f: qual faca. O contorno de cada arma vira uma máscara, que o CSS pinta da cor que quiser
export function perfis(armas, facas) { // retratos com fundo rosa puro
  for (const [cv, i] of [...armas.map((c, i) => [c, i]), ...facas.map((c, i) => [c, 'f' + i])]) {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.drawImage(cv, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let k = 0; k < p.length; k += 4) p[k + 3] = Math.max(0, Math.min(255, (300 - Math.min(p[k], p[k + 2]) + p[k + 1] * 2 - 90) * 4));
    x.putImageData(d, 0, 0); $('hud').style.setProperty('--g' + i, `url(${c.toDataURL()})`);
  }
}

// ---------- vida: o balde perde uma pipoca a cada 10 pontos ----------
const graos = [...document.querySelectorAll('#balde .g')];
export function vida(hp, avental, luva) {
  const n = Math.max(0, Math.ceil(hp));
  muda('hp', n, () => { $('hp').textContent = n; graos.forEach((g, i) => g.classList.toggle('foi', i >= Math.ceil(n / 10))); $('barra').style.setProperty('--v', n / 100); $('vida').className = n <= 28 ? 'pouca' : n <= 55 ? 'media' : ''; });
  const a = Math.ceil(avental || 0); mostra('avental', a > 0); muda('av', a, () => { $('avental').lastElementChild.textContent = a; }); mostra('luva', luva);
}

// ---------- arma, munição e granadas ----------
export function arma({ w, kit, mun, rec, pip, faca }) {
  const a = ARMAS[w], recarrega = rec >= 0;
  muda('kit', kit.join() + '/' + w + '/' + faca, () => $('slots').replaceChildren(...kit.map((k, i) => { const s = cria('div', k === w ? 'on' : ''); s.style.setProperty('--c', ARMAS[k].cor); s.append(cria('kbd', '', i + 1), perfil(k, faca)); return s; })));
  poeTx('an', recarrega ? 'Recarregando' : a.faca ? FACAS[faca].nome : a.nome); muda('faca', !!a.faca, f => { $('arma').classList.toggle('faca', f); });
  if (a.faca) return granadas(pip);
  muda('mun', w + '/' + mun, () => { $('mun').textContent = mun; $('pente').textContent = a.pente; $('arma').classList.toggle('acaba', mun <= Math.ceil(a.pente * .25)); });
  muda('pente', a.pente, n => $('balas').style.setProperty('--n', n)); muda('recarrega', recarrega, r => $('arma').classList.toggle('rec', r));
  muda('balas', ((recarrega ? rec : mun / a.pente) * 100).toFixed(0), v => $('balas').style.setProperty('--v', v + '%')); granadas(pip);
}
function granadas(pip) { muda('pips', pip.join(), () => pip.forEach((_, i) => { $('pip' + i).className = pip[i] ? '' : 'sem'; $('pip' + i).lastElementChild.textContent = pip[i]; })); }

// ---------- placar ----------
export function placar(lista, eu, meta, cor) { // todos contra todos: a faixa de cada um enche até a meta
  muda('rank', lista.map(e => [e.id, e.k, e.nome, cor(e), e.pos]).join('/'), () => $('rank').replaceChildren(...lista.map(e => {
    const d = cria('div', e === eu ? 'eu' : ''); d.style.setProperty('--c', CORES[cor(e)]); d.style.setProperty('--v', Math.min(1, e.k / meta)); d.append(cria('i', '', e.pos + 'º'), cria('span', '', e.nome), cria('b', '', e.k)); return d;
  })));
}
export function times(i, gente, eu) { // uma cabecinha por jogador; quem morreu fica riscado, na ponta de fora
  muda('time' + i, gente.map(e => e.id + (e.morto ? 'x' : '')).join() + (gente.includes(eu) ? eu.id : ''), () => {
    const v = gente.filter(e => !e.morto).length, t = $('bv' + i); t.setAttribute('aria-label', v === 1 ? '1 vivo' : v + ' vivos');
    t.replaceChildren(...[...gente].sort((a, b) => (!!a.morto - !!b.morto) * (i ? 1 : -1)).map(e => { const s = figura('cabeca'); s.setAttribute('class', (e.morto ? 'fora ' : '') + (e === eu ? 'eu' : '')); return s; }));
  });
}

// ---------- avisos ----------
export function morte({ q, e, w, cab, eu, cor }) { // quem, com que arma, em quem
  const f = cria('div', q === eu && e !== eu ? 'minha' : e === eu ? 'meu' : ''), nome = p => { const s = cria('b', '', p.nome); s.style.setProperty('--c', CORES[cor(p)]); return s; };
  if (q && q !== e) { f.append(nome(q), ARMAS[w] ? perfil(w, q.faca) : figura('ardida')); if (cab) f.append(figura('alvinho')); f.append(nome(e)); } else f.append(nome(e), cria('span', '', q === undefined ? 'foi pego pela bomba' : 'se estourou'));
  $('feed').append(f); while ($('feed').children.length > 5) $('feed').firstChild.remove(); setTimeout(() => f.remove(), 5000);
}
export function aviso(t, s, tipo = '') {
  const a = $('aviso'); a.className = tipo; a.textContent = t; if (s) a.append(cria('small', '', s)); if (t) pulo(a, tipo ? 1.3 : 1.12, 200);
}
export function dica(t) { // [E] no texto vira uma tecla desenhada
  mostra('dica', t); if (t) muda('dicaT', t, () => $('dica').replaceChildren(...t.split(/\[(.+?)\]/).map((p, i) => i % 2 ? cria('kbd', '', p) : cria('span', '', p)).filter(p => p.textContent)));
}
export function acerto(matou) { const x = $('x'); x.setAttribute('class', matou ? 'mata' : ''); x.getAnimations().forEach(a => a.cancel()); x.animate([{ opacity: 1, transform: `scale(${calmo.matches ? 1 : matou ? 1.7 : 1.35})` }, { opacity: 1, transform: 'none', offset: .45 }, { opacity: 0, transform: 'none' }], { duration: matou ? 420 : 200, easing: 'ease-out' }); }
