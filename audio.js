// 소리: 녹음된 악기를 불러와 연주하고, 같은 길로 음악 파일(WAV)을 만든다.
import { build, secsOf, TAIL } from './theory.js?v=1.0';
const HOLD = { strings: 1, flute: 1, violin: 1 }; // 활·숨으로 음을 끄는 악기
const REL = { piano: 0.35, nylon: 0.3, steel: 0.25, bass: 0.12, pizz: 0.6, musicbox: 1.6, marimba: 0.6 };
const TRACK = { mel: [1.0, 0, 0.28], dbl: [0.8, 0.25, 0.4], chord: [0.62, -0.18, 0.2], pad: [0.62, 0.2, 0.45], bass: [0.8, 0, 0.04], drum: [1.15, 0.06, 0.1] };
const TRIM = { piano: 1.35, nylon: 0.95, steel: 1.15, musicbox: 1, flute: 0.68, violin: 0.7, strings: 0.78, marimba: 0.9, pizz: 0.85 };
const GAIN = 5; // 원본 녹음이 작게 들어 있다
const VOLKEY = { dbl: 'mel', pad: 'chord' };
let ctx, bus, banks = {}, loading = {};

export function wake() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} // 아이폰 무음 스위치에도 들리게
  }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}
export function load(name) {
  return loading[name] ||= (async () => {
    const r = await fetch(`sounds/${name}.bin`); if (!r.ok) throw new Error(name);
    const ab = await r.arrayBuffer(), n = new DataView(ab).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n)));
    const dec = new OfflineAudioContext(1, 1, 44100);
    const list = await Promise.all(head.map(async ([k, o, l]) => {
      const buf = await new Promise((ok, no) => dec.decodeAudioData(ab.slice(4 + n + o, 4 + n + o + l), ok, no));
      // 압축 때문에 생긴 앞쪽 빈 시간을 건너뛴다 (브라우저마다 길이가 다름)
      const a = buf.getChannelData(0); let pk = 0; for (let i = 0; i < a.length; i++) pk = Math.max(pk, Math.abs(a[i]));
      let on = 0; while (on < a.length && Math.abs(a[on]) < pk * 0.02) on++;
      return { k, buf, on: Math.max(0, on / buf.sampleRate - 0.002) };
    }));
    banks[name] = name === 'drums' ? Object.fromEntries(list.map(x => [x.k, x])) : list;
  })().catch(e => { delete loading[name]; throw e; });
}
export const need = song => [...new Set([song.inst.mel, song.inst.chord, 'bass', 'strings', 'drums'])];
export const ready = song => Promise.all(need(song).map(load));

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function impulse(c) {
  seed = 7; const n = Math.round(c.sampleRate * 1.7), b = c.createBuffer(2, n, c.sampleRate);
  for (let h = 0; h < 2; h++) { const d = b.getChannelData(h); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (rnd() * 2 - 1 - lp) * (0.55 - 0.4 * t); d[i] = lp * Math.pow(1 - t, 3.2) * (i < c.sampleRate * 0.012 ? 0 : 1); } }
  return b;
}
function mixer(c, vol) {
  const out = c.createGain(), rev = c.createConvolver(), tr = {}; rev.buffer = impulse(c); rev.connect(out); out.connect(c.destination); out.gain.value = 0.7;
  for (const k in TRACK) {
    const [g, pan, send] = TRACK[k], n = c.createGain(), s = c.createGain(), p = c.createStereoPanner(); n._g = g; n._v = VOLKEY[k] || k;
    n.gain.value = g * (vol[n._v] ?? 1); p.pan.value = pan; s.gain.value = send; n.connect(p); p.connect(out); p.connect(s); s.connect(rev); tr[k] = n;
  }
  return { out, tr };
}
export function setVol(vol) { if (bus) for (const n of Object.values(bus.tr)) n.gain.setTargetAtTime(n._g * vol[n._v], ctx.currentTime, 0.02); }

const live = new Set();
function voice(c, m, e, t, dur) {
  const bank = banks[e.inst]; if (!bank) return;
  const src = c.createBufferSource(), g = c.createGain(); let smp, rate = 1, peak = e.v ** 1.6;
  if (e.inst === 'drums') { smp = bank[e.m]; }
  else { smp = bank.reduce((a, b) => (Math.abs(b.k - e.m) < Math.abs(a.k - e.m) ? b : a)); rate = 2 ** ((e.m - smp.k) / 12); peak = e.v ** 1.4 * GAIN * (TRIM[e.inst] || 1); }
  src.buffer = smp.buf; src.playbackRate.value = rate; src.connect(g); g.connect(m.tr[e.tr]);
  const max = (smp.buf.duration - smp.on) / rate;
  if (e.inst === 'drums') { g.gain.value = peak; src.start(t, smp.on); }
  else {
    const att = HOLD[e.inst] ? (e.tr === 'pad' ? 0.18 : 0.035) : 0.002, rel = HOLD[e.inst] ? (e.tr === 'pad' ? 0.35 : 0.14) : REL[e.inst] || 0.3;
    const hold = Math.max(att + 0.02, Math.min(dur, max - rel - 0.02)), end = t + hold + rel;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + att); g.gain.setValueAtTime(peak, t + hold); g.gain.linearRampToValueAtTime(0, end);
    src.start(t, smp.on); src.stop(end + 0.02);
  }
  if (c === ctx) { live.add(src); src.onended = () => { live.delete(src); g.disconnect(); }; }
}
// 사람이 치는 것처럼 아주 조금 어긋나게. 같은 자리는 늘 같은 값이라 저장해도 똑같다.
const human = e => { const x = Math.sin(e.t * 12.9898 + (e.tr.length * 78.233) + (typeof e.m === 'number' ? e.m : 3)) * 43758.5453; return (x - Math.floor(x)) * 0.009; };

export async function tap(song, midi, inst, len = 0.5) {
  const c = wake(); bus ||= mixer(c, song.vol); await load(inst || song.inst.mel);
  voice(c, bus, { inst: inst || song.inst.mel, tr: 'mel', m: midi, v: 0.8 }, c.currentTime + 0.01, len);
}
export async function strike(song, notes) {
  const c = wake(); bus ||= mixer(c, song.vol); await load(song.inst.chord);
  notes.forEach((m, i) => voice(c, bus, { inst: song.inst.chord, tr: 'chord', m, v: 0.8 }, c.currentTime + 0.01 + i * 0.02, 1.2));
}

// ── 바로 듣기 ──
let P = null;
export const playing = () => !!P;
export async function play(getSong, only, onStop, from = 0) {
  stop(); const c = wake(), me = (P = { only, cues: [] });
  await ready(getSong()); if (P !== me) return;
  bus?.out.disconnect(); bus = mixer(c, getSong().vol);
  Object.assign(me, { getSong, onStop, pos: from, next: c.currentTime + 0.08, plan: build(getSong(), only) });
  me.timer = setInterval(pump, 30); pump();
}
export async function refresh() { if (!P || !P.getSong) return; const me = P; await ready(P.getSong()); if (P === me) { P.plan = build(P.getSong(), P.only); if (P.pos >= P.plan.total && P.only) P.pos = 0; } }
function pump() {
  if (!P) return;
  const me = P, song = me.getSong(), st = 30 / song.bpm, ends = !me.only && song.use === 'reel';
  if (me.next < ctx.currentTime - 0.3) me.next = ctx.currentTime + 0.05; // 화면이 잠들었다 깬 경우
  while (me.next < ctx.currentTime + 0.18) {
    if (me.pos >= me.plan.total) {
      if (ends) { if (me.pos === me.plan.total) emit(me, st, 1); if (me.pos * st > (me.plan.total * st) + TAIL) { const cb = me.onStop; stop(true); cb && cb(); return; } me.pos++; me.next += st; continue; }
      me.pos = 0;
    }
    emit(me, st, 0); me.cues.push([me.next, me.pos]); me.pos++; me.next += st;
  }
}
function emit(me, st, end) { for (const e of me.plan.ev) if (e.t >= me.pos && (e.t < me.pos + 1 || end)) voice(ctx, bus, e, me.next + (e.t - me.pos) * st + human(e), e.l * st); }
export function where() { if (!P || !P.plan) return null; const now = ctx.currentTime - (ctx.outputLatency || 0); while (P.cues.length > 1 && P.cues[1][0] <= now) P.cues.shift(); const q = P.cues[0]; if (!q || q[0] > now) return null; const pos = Math.min(q[1] + (now - q[0]) / (30 / P.getSong().bpm), q[1] + 1); return { pos, mark: P.plan.marks.find(m => pos >= m.t && pos < m.t + m.len) }; }
export function stop(soft) {
  if (!P) return; clearInterval(P.timer); P = null; if (soft || !bus) return;
  const b = bus, now = ctx.currentTime; b.out.gain.setTargetAtTime(0, now, 0.03); bus = null;
  const old = [...live]; setTimeout(() => { old.forEach(s => { try { s.stop(); } catch {} }); b.out.disconnect(); }, 250);
}

// ── 음악 파일 만들기 ──
export async function render(song, raw) {
  await ready(song);
  const sr = 44100, st = 30 / song.bpm, plan = build(song), loop = song.use === 'loop', body = Math.round((loop ? plan.total * st : secsOf(song)) * sr), extra = loop ? Math.min(body, sr * 4) : 0;
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new Off(2, body + extra, sr), m = mixer(c, song.vol);
  for (const e of plan.ev) voice(c, m, e, e.t * st + human(e), e.l * st);
  const buf = await c.startRendering(), ch = [0, 1].map(i => { const a = buf.getChannelData(i), o = a.slice(0, body); for (let k = 0; k < extra; k++) o[k] += a[body + k]; return o; }); // 끝의 여운을 처음에 겹쳐 이음새를 없앤다
  if (raw) return { ch, sr };
  if (!loop) { const f = Math.round(sr * 1.2); for (const o of ch) for (let i = 0; i < f; i++) o[body - f + i] *= 1 - i / f; }
  // 소리 크기 맞추기: 평균 크기를 올리고 튀는 곳만 부드럽게 누른다
  let sum = 0; for (const o of ch) for (let i = 0; i < body; i++) sum += o[i] * o[i];
  const g = Math.min(12, 0.13 / Math.sqrt(sum / (2 * body) || 1)), T = 0.6;
  for (const o of ch) for (let i = 0; i < body; i++) { const x = o[i] * g, a = Math.abs(x); o[i] = a <= T ? x : Math.sign(x) * (T + (0.95 - T) * Math.tanh((a - T) / (0.95 - T))); }
  return { ch, sr, secs: body / sr };
}
export function wav({ ch, sr }) {
  const n = ch[0].length, v = new DataView(new ArrayBuffer(44 + n * 4)), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0, o = 44; i < n; i++) for (const c of ch) { v.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 32767, true); o += 2; }
  return new Blob([v.buffer], { type: 'audio/wav' });
}
