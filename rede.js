// Rede: cada jogador publica o próprio estado inteiro, ~15 vezes por segundo.
// Dois transportes com a mesma cara: a sala do claude.ai ou WebRTC (PeerJS) em qualquer site.
//   publica(estado) | outros() -> [{id, s}] | situacao
export class SemRede { constructor() { this.situacao = 'solo'; } publica() { } outros() { return []; } sai() { } }

export class SalaClaude {
  static async abre(aoMudar) {
    const room = await window.claude.use('room'); if (!room) return null;
    const r = new SalaClaude(); r.room = room; r.situacao = room.connected() ? 'online' : 'conectando';
    room.onConnection(c => { r.situacao = c ? 'online' : 'conectando'; aoMudar(); }, () => { r.situacao = 'negado'; aoMudar(); });
    return r;
  }
  publica(s) { if (this.situacao !== 'negado') this.room.presence({ j: s }).catch(() => { }); }
  outros() { return this.room.peers().filter(p => !p.sameTab && p.kind === 'viewer' && p.presence.j).map(p => ({ id: p.peer, s: p.presence.j })); }
  sai() { }
}

const PREFIXO = 'nave-pipoca-v3-';
export class SalaDireta { // quem chega primeiro vira o anfitrião e repassa o estado de todos
  constructor(codigo, eu, aoMudar, opcoes) { this.codigo = codigo; this.eu = eu; this.muda = aoMudar; this.op = opcoes; this.est = new Map(); this.con = new Map(); this.situacao = 'conectando'; this.fim = false; this.tent = 0; this.entra(); }
  marca(s) { if (this.situacao !== s) { this.situacao = s; this.muda(); } }
  limpa() { clearInterval(this.tique); clearTimeout(this.prazo); const p = this.peer; this.peer = null; this.anf = null; this.sou = false; this.con.clear(); this.est.clear(); if (p) p.destroy(); }
  refaz(ms) { if (this.fim || this.espera) return; this.limpa(); this.marca(++this.tent > 3 ? 'negado' : 'conectando'); if (this.tent > 3) ms = Math.max(ms, Math.min(30000, this.tent * 3000)); this.espera = setTimeout(() => { this.espera = 0; this.entra(); }, ms); }
  entra() {
    const p = this.peer = new window.Peer(this.op); let abriu = false; this.prazo = setTimeout(() => { if (p === this.peer) this.refaz(500); }, 12000);
    p.on('open', () => {
      if (p !== this.peer) return; clearTimeout(this.prazo);
      const c = this.anf = p.connect(PREFIXO + this.codigo, { reliable: false, serialization: 'json' });
      this.prazo = setTimeout(() => { if (!abriu) this.refaz(500); }, 12000);
      c.on('open', () => { abriu = true; this.tent = 0; clearTimeout(this.prazo); this.visto = Date.now(); this.marca('online'); });
      c.on('data', d => { if (p !== this.peer || !Array.isArray(d)) return; this.visto = Date.now(); this.est.clear(); for (const [id, s] of d) if (id !== this.eu) this.est.set(id, s); });
      c.on('close', () => { if (p === this.peer) this.refaz(300 + Math.random() * 1500); });
      this.tique = setInterval(() => { if (abriu && Date.now() - this.visto > 7000) this.refaz(300 + Math.random() * 1500); }, 1000);
    });
    p.on('error', e => { if (p !== this.peer) return; if (e.type === 'peer-unavailable') this.hospeda(); else if (!abriu) this.refaz(2500); });
  }
  hospeda() {
    this.limpa(); const p = this.peer = new window.Peer(PREFIXO + this.codigo, this.op); this.prazo = setTimeout(() => { if (p === this.peer && !this.sou) this.refaz(500); }, 12000);
    p.on('open', () => {
      this.sou = true; this.tent = 0; this.marca('online');
      this.tique = setInterval(() => {
        const ag = Date.now(); for (const [c, o] of this.con) if (ag - o.t > 9000) { this.con.delete(c); c.close(); }
        const l = []; if (this.meu) l.push([this.eu, this.meu]); for (const o of this.con.values()) if (o.s) l.push([o.id, o.s]);
        for (const c of this.con.keys()) if (c.open && !(c.dataChannel && c.dataChannel.bufferedAmount > 60000)) c.send(l);
      }, 66);
    });
    p.on('connection', c => {
      const o = { t: Date.now() }; c.on('open', () => this.con.set(c, o)); c.on('close', () => this.con.delete(c));
      c.on('data', d => { if (Array.isArray(d) && typeof d[0] === 'string') { o.id = d[0].slice(0, 12); o.s = d[1]; o.t = Date.now(); } });
    });
    p.on('disconnected', () => { if (p === this.peer && !this.fim) setTimeout(() => { if (p === this.peer && !p.destroyed) p.reconnect(); }, 2000); });
    p.on('error', e => { if (p === this.peer && e.type === 'unavailable-id') this.refaz(600 + Math.random() * 1200); else if (p === this.peer && !this.sou) this.refaz(2500); });
  }
  publica(s) { this.meu = s; if (this.anf && this.anf.open) this.anf.send([this.eu, s]); }
  outros() { if (this.sou) return [...this.con.values()].filter(o => o.s).map(o => ({ id: o.id, s: o.s })); return [...this.est].map(([id, s]) => ({ id, s })); }
  sai() { this.fim = true; clearTimeout(this.espera); this.limpa(); }
}

// ---------- caminho reserva ----------
// Quando a internet de alguém bloqueia a conexão direta, o estado passa por um servidor público de mensagens (MQTT),
// embaralhado com uma chave tirada da sala. É mais lento, então só vai rápido por ali quem alguém não enxerga direto.
const RELES = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const txt = new TextEncoder(), dtxt = new TextDecoder();
class Rele {
  constructor(url, topico, aoReceber, aoMudar) { Object.assign(this, { url, topico, aoReceber, aoMudar, aberto: false, fim: false, tent: 0 }); this.liga(); }
  liga() {
    if (this.fim) return; const str = s => { const b = txt.encode(s); return [b.length >> 8, b.length & 255, ...b]; }, pac = (t, b) => new Uint8Array([t, b.length, ...b]);
    let w; try { w = this.w = new WebSocket(this.url, 'mqtt'); } catch (e) { return; } w.binaryType = 'arraybuffer'; let resto = new Uint8Array(0);
    const prazo = setTimeout(() => { if (!this.aberto) w.close(); }, 12000);
    w.onopen = () => w.send(pac(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str('np' + Math.random().toString(36).slice(2, 14))]));
    w.onmessage = e => {
      const n = new Uint8Array(e.data), b = new Uint8Array(resto.length + n.length); b.set(resto); b.set(n, resto.length); let i = 0;
      for (;;) {
        let k = i + 1, tam = 0, m = 1, c = 128; while (c & 128 && k < b.length && k < i + 5) { c = b[k++]; tam += (c & 127) * m; m *= 128; }
        if (c & 128 || k + tam > b.length) break; const t = b[i] >> 4, d = b.subarray(k, k + tam); i = k + tam;
        if (t === 2) { if (d[1]) { w.close(); break; } w.send(pac(0x82, [0, 1, ...str(this.topico), 0])); }
        else if (t === 9) { this.aberto = true; this.tent = 0; this.aoMudar(); }
        else if (t === 3) this.aoReceber(d.slice(2 + (d[0] << 8 | d[1])), this);
      }
      resto = b.slice(i);
    };
    w.onclose = () => { clearTimeout(prazo); clearInterval(this.bate); if (this.aberto) { this.aberto = false; this.aoMudar(); } if (!this.fim) setTimeout(() => this.liga(), Math.min(30000, 1500 * ++this.tent) + Math.random() * 800); };
    this.bate = setInterval(() => { if (w.readyState === 1) w.send(new Uint8Array([0xc0, 0])); }, 25000);
  }
  manda(corpo) {
    if (!this.aberto || this.w.bufferedAmount > 40000) return; const t = txt.encode(this.topico), n = 2 + t.length + corpo.length, tam = []; let r = n; do { let c = r % 128; r = r >> 7; if (r) c |= 128; tam.push(c); } while (r);
    const p = new Uint8Array(1 + tam.length + n); p[0] = 0x30; p.set(tam, 1); let i = 1 + tam.length; p[i++] = t.length >> 8; p[i++] = t.length & 255; p.set(t, i); p.set(corpo, i + t.length); this.w.send(p);
  }
  sai() { this.fim = true; if (this.w) this.w.close(); }
}
export class SalaMista { // conexão direta quando dá, caminho reserva quando não dá
  constructor(codigo, eu, aoMudar, opcoes, reles = RELES) {
    this.eu = eu; this.muda = aoMudar; this.inicio = Date.now(); this.seq = 0; this.gente = new Map(); this.direto = new Map(); this.reles = []; this.batida = 0; this.rapido = 0;
    this.d = window.Peer ? new SalaDireta(codigo, eu, aoMudar, opcoes) : new SemRede(); this.prepara(location.host + '/' + codigo, reles).catch(() => { });
  }
  async prepara(sala, reles) {
    if (!globalThis.crypto?.subtle) return; const h = new Uint8Array(await crypto.subtle.digest('SHA-256', txt.encode('nave-pipoca/' + sala))), top = 'npk3/' + [...h.slice(0, 10)].map(b => b.toString(16).padStart(2, '0')).join('');
    this.chave = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', txt.encode('chave/' + sala)), 'AES-GCM', false, ['encrypt', 'decrypt']);
    if (!this.fim) this.reles = reles.map(u => new Rele(u, top, (c, r) => this.recebe(c, r), this.muda));
  }
  async recebe(c, r) {
    if (c.length > 20000) return; let m; try { m = JSON.parse(dtxt.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: c.slice(0, 12) }, this.chave, c.slice(12)))); } catch (e) { return; }
    if (!m || typeof m.i !== 'string' || m.i === this.eu || m.i.length > 12) return; let g = this.gente.get(m.i); if (!g) this.gente.set(m.i, g = { q: -1, por: new Map() });
    g.por.set(r, Date.now()); if (!(m.q > g.q)) return; Object.assign(g, { q: m.q, s: m.s, t: Date.now(), ve: Array.isArray(m.ve) ? m.ve : [] });
  }
  vistos() { const ag = Date.now(), l = this.d.outros(); for (const o of l) { const v = this.direto.get(o.id); if (!v || v.s !== o.s) this.direto.set(o.id, { s: o.s, t: ag }); } for (const [i, v] of this.direto) if (ag - v.t > 2500) this.direto.delete(i); return this.direto; }
  get situacao() { return this.d.situacao === 'online' || this.reles.some(r => r.aberto) ? 'online' : Date.now() - this.inicio < 25000 ? 'conectando' : 'negado'; }
  set situacao(v) { }
  get reserva() { const v = this.vistos(); return [...this.gente].filter(([i, g]) => Date.now() - g.t < 4000 && !v.has(i)).length; }
  publica(s) {
    this.d.publica(s); const ag = Date.now(), v = this.vistos(), ab = this.reles.filter(r => r.aberto); if (!ab.length || !this.chave) return;
    let por = null; if (ag - this.batida > 1000) { this.batida = ag; por = ab; }
    else if (s.a && ag - this.rapido > 95) { const x = ab.find(r => [...this.gente.values()].some(g => ag - (g.por.get(r) || 0) < 4000 && !g.ve.includes(this.eu))); if (x) por = [x]; }
    if (!por) return; this.rapido = ag; const iv = crypto.getRandomValues(new Uint8Array(12));
    crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.chave, txt.encode(JSON.stringify({ i: this.eu, q: ++this.seq, s, ve: [...v.keys()] }))).then(c => { const b = new Uint8Array(12 + c.byteLength); b.set(iv); b.set(new Uint8Array(c), 12); for (const r of por) r.manda(b); });
  }
  outros() { const ag = Date.now(), v = this.vistos(), l = [...v].map(([id, o]) => ({ id, s: o.s })); for (const [id, g] of this.gente) { if (ag - g.t > 12000) this.gente.delete(id); else if (ag - g.t < 4000 && !v.has(id)) l.push({ id, s: g.s, lento: true }); } return l; }
  sai() { this.fim = true; this.d.sai(); this.reles.forEach(r => r.sai()); }
}
