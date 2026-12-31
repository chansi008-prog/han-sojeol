// 작곡 규칙: 음계, 코드, 가락 제안. 음은 '음계 몇 번째'(0 = 으뜸음)로 저장해 조를 바꿔도 그대로 쓴다.
export const SPB = 8, BARS = 4, LEN = 32, LOW = -3, HIGH = 11;
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };
const mod = (a, n) => ((a % n) + n) % n;
export const midiOf = (song, d) => 57 + song.key + SCALE[song.mode][mod(d, 7)] + 12 * Math.floor(d / 7);
const SOL = ['도', '레', '미', '파', '솔', '라', '시'];
export const solIndex = (song, d) => mod(d + (song.mode === 'minor' ? 5 : 0), 7);
export const solName = (song, d) => SOL[solIndex(song, d)];
const NOTE = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const QUAL = { major: ['', 'm', 'm', '', '', 'm', '°'], minor: ['m', '°', '', 'm', 'm', '', ''] };
export const chordName = (song, c) => NOTE[mod(midiOf(song, c), 12)] + QUAL[song.mode][c];
export const inChord = (d, c) => [0, 2, 4].includes(mod(d - c, 7));

export const FEEL = {
  major: { 0: '편안함', 5: '그리움', 3: '탁 트임', 4: '두근거림', 1: '기대', 2: '아련함' },
  minor: { 0: '쓸쓸함', 5: '넓은 하늘', 2: '햇살', 6: '나아감', 3: '한숨', 4: '긴장' },
};
export const FLOWS = {
  major: [['설레는', [0, 4, 5, 3]], ['추억의', [0, 5, 3, 4]], ['애틋한', [3, 4, 2, 5]], ['힘찬', [5, 3, 0, 4]], ['담백한', [0, 3, 0, 4]], ['차오르는', [0, 2, 3, 4]]],
  minor: [['영화 같은', [0, 5, 2, 6]], ['달려가는', [0, 6, 5, 6]], ['비 오는', [0, 3, 6, 2]], ['가라앉는', [0, 5, 3, 4]], ['결심하는', [5, 6, 0, 0]], ['헤매는', [0, 2, 3, 4]]],
};
export const MOODS = [
  { id: 'warm', name: '따뜻한 오후', desc: '일상, 가족, 카페', mode: 'major', bpm: 90, key: 3, dense: 1, inst: { mel: 'piano', chord: 'nylon' }, acc: 'arp', drum: 'light', flow: [1, 0], sev: 1 },
  { id: 'spring', name: '설레는 봄날', desc: '산책, 만남, 시작', mode: 'major', bpm: 106, key: 5, dense: 1, inst: { mel: 'musicbox', chord: 'steel' }, acc: 'strum', drum: 'mid', flow: [0, 5], sev: 0 },
  { id: 'night', name: '잔잔한 밤', desc: '풍경, 휴식, 자장가', mode: 'major', bpm: 74, key: 1, dense: 0, inst: { mel: 'flute', chord: 'piano' }, acc: 'arp', drum: 'none', flow: [4, 2], sev: 1 },
  { id: 'trip', name: '신나는 여행', desc: '드라이브, 축제, 놀이', mode: 'major', bpm: 122, key: 5, dense: 2, inst: { mel: 'marimba', chord: 'steel' }, acc: 'strum', drum: 'party', flow: [3, 0], sev: 0 },
  { id: 'rain', name: '비 오는 창가', desc: '이별, 그리움, 회상', mode: 'minor', bpm: 78, key: 0, dense: 0, inst: { mel: 'violin', chord: 'piano' }, acc: 'arp', drum: 'none', flow: [2, 0], sev: 0 },
  { id: 'quest', name: '모험의 시작', desc: '게임, 도전, 달리기', mode: 'minor', bpm: 124, key: 5, dense: 2, inst: { mel: 'violin', chord: 'pizz' }, acc: 'pulse', drum: 'march', flow: [1, 0], sev: 0 },
];

const RH = [
  [[[0, 4], [4, 4]], [[0, 6], [6, 2]], [[0, 4], [4, 2], [6, 2]], [[0, 3], [3, 5]], [[0, 2], [2, 2], [4, 4]]],
  [[[0, 2], [2, 2], [4, 4]], [[0, 3], [3, 1], [4, 4]], [[0, 2], [2, 1], [3, 1], [4, 4]], [[0, 3], [3, 3], [6, 2]], [[0, 4], [4, 1], [5, 1], [6, 2]], [[1, 1], [2, 2], [4, 3], [7, 1]], [[0, 2], [2, 2], [4, 2], [6, 2]]],
  [[[0, 1], [1, 1], [2, 2], [4, 1], [5, 1], [6, 2]], [[0, 2], [2, 1], [3, 2], [5, 1], [6, 2]], [[0, 1], [1, 2], [3, 2], [5, 3]], [[0, 1], [1, 1], [2, 1], [3, 1], [4, 4]], [[0, 3], [3, 3], [6, 1], [7, 1]], [[0, 1], [2, 1], [3, 2], [5, 1], [6, 2]]],
];
const END = [[[0, 8]], [[0, 6]], [[0, 2], [2, 6]], [[0, 1], [1, 1], [2, 5]], [[0, 3], [3, 5]], [[0, 5], [6, 1], [7, 1]]];
const pick = a => a[Math.floor(Math.random() * a.length)];
const strong = n => n.s % 4 === 0 || n.l >= 3;
const clamp = d => Math.max(LOW, Math.min(HIGH, d));
export const near = (d, c) => { for (const k of [0, -1, 1, -2, 2]) if (inChord(d + k, c) && d + k >= LOW && d + k <= HIGH) return d + k; return d; };

function choose(prev, prev2, target, c, isStrong) {
  const ds = [], ws = [];
  for (let d = LOW + 1; d <= HIGH; d++) {
    const deg = mod(d, 7);
    let w = inChord(d, c) ? 1 : isStrong ? 0.03 : (deg === 3 || deg === 6) ? 0.22 : 0.55;
    if (prev != null) {
      const iv = d - prev;
      w *= [0.45, 1, 0.8, 0.35, 0.28, 0.12, 0.04, 0.06][Math.abs(iv)] || 0.005;
      if (prev2 != null) {
        const p = prev - prev2;
        if (iv === 0 && p === 0) w *= 0.1;
        if (Math.abs(p) >= 3) w *= iv * p > 0 ? 0.15 : 1.3; // 크게 뛰면 되돌아온다
      }
    }
    w *= Math.exp(-(((d - target) / 2.6) ** 2));
    ds.push(d); ws.push(w);
  }
  let r = Math.random() * ws.reduce((a, b) => a + b);
  for (let i = 0; i < ds.length; i++) if ((r -= ws[i]) <= 0) return ds[i];
  return ds[ds.length - 1];
}
function fillBar(rh, bar, c, prev, prev2, target) {
  return rh.map(([s, l]) => {
    const d = choose(prev, prev2, target, c, strong({ s, l }));
    prev2 = prev; prev = d;
    return { s: s + bar * SPB, l, d };
  });
}
// 앞마디의 모양을 새 코드에 맞춰 따라 한다
function follow(src, from, to, c) {
  let best = 0, bs = -1;
  for (const sh of [0, 1, -1, 2, -2]) {
    const ok = src.filter(n => strong(n) && inChord(n.d + sh, c)).length - Math.abs(sh) * 0.1;
    if (ok > bs) { bs = ok; best = sh; }
  }
  return src.map(n => ({ s: n.s + (to - from) * SPB, l: n.l, d: strong(n) ? near(clamp(n.d + best), c) : clamp(n.d + best) }));
}
const last = a => a[a.length - 1];
function endBar(bar, c, prev, closed) {
  const rh = pick(END), out = fillBar(rh, bar, c, prev, null, closed ? 3 : 5);
  const main = out.reduce((a, b) => (b.l > a.l ? b : a));
  main.d = closed && inChord(0, c) ? (prev > 4 ? 7 : 0) : near(main.d, c);
  return out;
}
function draft(chords, dense, high) {
  const c0 = 3 + (high ? 2.5 : 0) + Math.random() * 1.5;
  const lv = Math.min(2, dense + (high && Math.random() < 0.5 ? 1 : 0));
  const r1 = pick(RH[lv]), r2 = pick(RH[Math.random() < 0.6 ? lv : Math.max(0, lv - 1)]);
  const b0 = fillBar(r1, 0, chords[0], null, null, c0);
  const form = Math.random();
  const b1 = form < 0.65 ? follow(b0, 0, 1, chords[1]) : fillBar(r2, 1, chords[1], last(b0).d, null, c0 + 0.5);
  const b2 = form > 0.4 && form < 0.8 ? follow(b0, 0, 2, chords[2]) : fillBar(form < 0.4 ? r2 : r1, 2, chords[2], last(b1).d, null, c0 + 2);
  return [...b0, ...b1, ...b2, ...endBar(3, chords[3], last(b2).d, !high)];
}
function score(m) {
  const ds = m.map(n => n.d), hi = Math.max(...ds), lo = Math.min(...ds), span = hi - lo;
  let s = -Math.abs(span - 7) * 0.6 - Math.abs(new Set(ds).size - 6) * 0.3;
  if (ds.filter(d => d === hi).length <= 2) s += 1;
  for (let i = 1; i < ds.length; i++) { const j = Math.abs(ds[i] - ds[i - 1]); if (j > 4) s -= (j - 4) * 0.7; if (i > 1 && ds[i] === ds[i - 1] && ds[i] === ds[i - 2]) s -= 1; }
  return s + Math.random() * 0.5;
}
const differ = (a, b) => { const f = m => { const g = Array(LEN).fill(null); m.forEach(n => (g[n.s] = n.d)); return g; }, x = f(a), y = f(b); return x.filter((v, i) => v !== y[i]).length; };
export function suggest(chords, dense, high, count, avoid = []) {
  const pool = Array.from({ length: 40 }, () => fixClash({ mel: draft(chords, dense, high), chords })).map(m => [score(m), m]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const out = [];
  for (const m of pool) if (out.length < count && [...avoid, ...out].every(o => differ(o, m) >= 5)) out.push(m);
  for (const m of pool) if (out.length < count && !out.includes(m)) out.push(m);
  return out;
}
export function suggestBar(part, bar, dense, count) {
  const before = part.mel.filter(n => n.s < bar * SPB), rest = part.mel.filter(n => n.s < bar * SPB || n.s >= (bar + 1) * SPB);
  const next = part.mel.find(n => n.s >= (bar + 1) * SPB), prev = before.length ? last(before).d : null;
  const near0 = [prev, next && next.d].filter(x => x != null);
  const tgt = near0.length ? near0.reduce((a, b) => a + b) / near0.length : 4;
  const old = part.mel.filter(n => n.s >= bar * SPB && n.s < (bar + 1) * SPB);
  const seen = new Set([JSON.stringify(old)]), out = [];
  for (let i = 0; i < 80 && out.length < count; i++) {
    const lv = Math.max(0, Math.min(2, dense + pick([-1, 0, 0, 1])));
    const b = bar === 3 && Math.random() < 0.6 ? endBar(3, part.chords[3], prev, Math.random() < 0.5) : fillBar(pick(RH[lv]), bar, part.chords[bar], prev, null, tgt + pick([-1, 0, 1, 2]));
    const k = JSON.stringify(b);
    if (seen.has(k) || (next && Math.abs(last(b).d - next.d) > 5)) continue;
    seen.add(k); out.push(fixClash({ mel: clean([...rest, ...b]), chords: part.chords }));
  }
  return out;
}

// 한 번에 한 음만: 겹치면 앞 음을 줄이고 완전히 덮인 음은 지운다
export function clean(mel) {
  const a = mel.filter(n => n.s >= 0 && n.s < LEN).sort((x, y) => x.s - y.s), out = [];
  for (const n of a) {
    const p = last(out);
    if (p && p.s === n.s) continue;
    if (p && p.s + p.l > n.s) p.l = n.s - p.s;
    out.push({ s: n.s, l: Math.max(1, Math.min(n.l, LEN - n.s)), d: clamp(n.d) });
  }
  return out;
}
const barOf = n => Math.floor(n.s / SPB);
export const isClash = (n, chords) => strong(n) && n.l >= 2 && !inChord(n.d, chords[barOf(n)]);
export const TOOLS = {
  up: { name: '더 높게', f: p => p.mel.map(n => shift(n, 2, p)) },
  down: { name: '더 낮게', f: p => p.mel.map(n => shift(n, -2, p)) },
  less: { name: '음 줄이기', f: p => { const o = []; for (const n of p.mel) { const q = last(o); if (q && n.s % 2 && n.s % SPB && barOf(q) === barOf(n)) q.l = n.s + n.l - q.s; else if (q && n.s % 4 === 2 && !p.mel.some(m => m.s % 2) && barOf(q) === barOf(n)) q.l = n.s + n.l - q.s; else o.push({ ...n }); } return o; } },
  more: { name: '음 늘리기', f: p => p.mel.flatMap((n, i) => { if (n.l < 2 || (n.l < 4 && i % 2)) return [{ ...n }]; const nx = p.mel[i + 1], h = n.l >= 4 ? n.l - 2 : 1, dir = nx && nx.d < n.d ? -1 : 1; return [{ s: n.s, l: h, d: n.d }, { s: n.s + h, l: n.l - h, d: near(clamp(n.d + dir * 2), p.chords[barOf(n)]) }]; }) },
  echo: { name: '첫 마디 되풀이', f: p => { const a = p.mel.filter(n => n.s < SPB); return a.length ? [...a, ...follow(a, 0, 1, p.chords[1]), ...p.mel.filter(n => n.s >= 2 * SPB)] : p.mel; } },
  end: { name: '편안하게 끝맺기', f: p => { const o = p.mel.filter(n => n.s < 3 * SPB), q = o.length ? last(o).d : 4; const c = p.chords[3]; return [...o, { s: 24, l: 2, d: near(clamp(q > 3 ? 4 : 2), c) }, { s: 26, l: 6, d: inChord(0, c) ? (q > 4 ? 7 : 0) : near(clamp(q > 4 ? 6 : 1), c) }]; } },
};
function shift(n, k, p) { const d = clamp(n.d + k); return { ...n, d: strong(n) ? near(d, p.chords[barOf(n)]) : d }; }
export const fixClash = p => p.mel.map(n => (isClash(n, p.chords) ? { ...n, d: near(n.d, p.chords[barOf(n)]) } : { ...n }));

// ── 곡 구성 ─────────────────────────────
export const TAIL = 2.6; // 영상용 곡의 마지막 여운(초)
export const barsOf = song => song.order.reduce((a, o) => a + o.bars, 0);
export const secsOf = song => (barsOf(song) * 240) / song.bpm + (song.use === 'reel' ? TAIL : 0);
const PLAN = { 1: [['A', 2]], 2: [['A', 1], ['B', 3]], 3: [['A', 1], ['B', 3], ['A', 2]], 4: [['A', 1], ['A', 2], ['B', 3], ['A', 2]], 5: [['A', 1], ['A', 2], ['B', 3], ['A', 2], ['B', 3]], 6: [['A', 1], ['A', 2], ['B', 3], ['A', 1], ['A', 2], ['B', 3]], 7: [['A', 1], ['A', 2], ['B', 3], ['A', 1], ['A', 2], ['B', 3], ['B', 3]], 8: [['A', 1], ['A', 2], ['B', 3], ['A', 1], ['A', 2], ['B', 3], ['B', 3], ['A', 1]] };
export function planFor(secs, moodBpm) {
  let best = null;
  for (let n = 4; n <= 34; n += 2) { const bpm = (n * 240) / (secs - TAIL), e = Math.abs(Math.log(bpm / moodBpm)); if (bpm >= 60 && bpm <= 160 && (!best || e < best.e)) best = { n, bpm, e }; }
  const full = Math.floor(best.n / 4), order = (PLAN[full] || PLAN[8]).map(([p, lv]) => ({ p, lv, bars: 4 }));
  if (best.n % 4) order.push({ p: last(order).p === 'A' ? 'B' : 'A', lv: 2, bars: 2 });
  return { order, bpm: best.bpm };
}
export const loopPlan = n => PLAN[n].map(([p, lv]) => ({ p, lv: Math.max(2, lv), bars: 4 }));
export function newSong(use, moodId, size) {
  const m = MOODS.find(x => x.id === moodId), plan = use === 'reel' ? planFor(size, m.bpm) : { order: loopPlan(size), bpm: m.bpm };
  const mk = (i, high) => { const chords = [...FLOWS[m.mode][m.flow[i]][1]]; return { chords, mel: suggest(chords, m.dense, high, 1)[0] }; };
  return { v: 1, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: m.name, use, size, mood: m.id, mode: m.mode, key: m.key, sev: m.sev, bpm: plan.bpm, order: plan.order, parts: { A: mk(0, false), B: mk(1, true) }, inst: { ...m.inst }, acc: m.acc, drum: m.drum, vol: { mel: 1, chord: 0.8, bass: 0.8, drum: 0.7 }, at: Date.now() };
}

// ── 연주 목록 만들기 (시간 단위: 반 박 = 1) ──────────
const into = (m, lo) => lo + mod(m - lo, 12);
export function voicing(song, c) {
  const ds = [c, c + 2, c + 4]; if (song.sev) ds.push(c + 6);
  return [...new Set(ds.map(d => into(midiOf(song, d), 54)))].sort((a, b) => a - b);
}
export const bassNote = (song, c) => into(midiOf(song, c), 31);
export function build(song, only) {
  const ev = [], add = (t, tr, inst, m, l, v) => ev.push({ t, tr, inst, m, l, v });
  const loud = { hold: 1.25, arp: 1.2, strum: 0.9, pulse: 0.8, bounce: 1.25 }[song.acc];
  const order = only ? [{ p: only, lv: 3, bars: 4 }] : song.order;
  let at = 0; const marks = [];
  order.forEach((o, oi) => {
    const part = song.parts[o.p], off = o.bars === 2 ? 2 : 0; // 반쪽은 끝맺는 뒤 두 마디
    marks.push({ t: at, len: o.bars * SPB, p: o.p, i: oi, off: off * SPB });
    for (const n of part.mel) {
      if (n.s < off * SPB) continue;
      const t = at + n.s - off * SPB, v = (n.s % 4 === 0 ? 0.95 : n.s % 2 ? 0.74 : 0.84) * (o.lv === 1 ? 0.88 : 1);
      add(t, 'mel', song.inst.mel, midiOf(song, n.d), n.l, v);
      if (o.lv === 3) add(t, 'dbl', 'strings', midiOf(song, n.d) - 12, n.l, v * 0.42);
    }
    const nextLv = (order[oi + 1] || order[0]).lv;
    for (let b = 0; b < o.bars; b++) {
      const c = part.chords[b + off], t = at + b * SPB, V = voicing(song, c), B = bassNote(song, c), k = (o.lv === 1 ? 0.8 : 1) * loud, I = song.inst.chord;
      const ch = (s, l, v, up) => (up ? [...V].reverse() : V).forEach((m, i) => add(t + s + (I === 'steel' || I === 'nylon' ? i * 0.045 : 0), 'chord', I, m, l, v * k));
      if (song.acc === 'hold') ch(0, 8, 0.7);
      if (song.acc === 'arp') { const top = V.length > 3 ? [0, 1, 2, 3, 2, 1, 2, 1] : [0, 1, 2, 1, 0, 1, 2, 1]; top.forEach((x, i) => add(t + i, 'chord', I, V[x] + (V.length < 4 && i === 4 ? 12 : 0), 8 - i, (i === 0 ? 0.78 : i % 2 ? 0.5 : 0.6) * k)); add(t, 'chord', I, B + 12, 8, 0.6 * k); }
      if (song.acc === 'strum') [[0, 2, 0.8], [2, 1, 0.62], [3, 2, 0.42, 1], [5, 1, 0.55, 1], [6, 1, 0.65], [7, 1, 0.4, 1]].forEach(a => (o.lv > 1 || a[0] % 2 === 0) && ch(...a));
      if (song.acc === 'pulse') for (let i = 0; i < 8; i++) (o.lv > 1 || i % 2 === 0) && ch(i, 0.8, i % 3 === 0 && i < 7 ? 0.78 : 0.45);
      if (song.acc === 'bounce') { add(t, 'chord', I, B + 12, 2, 0.7 * k); add(t + 4, 'chord', I, into(midiOf(song, c + 4), 43), 2, 0.6 * k); ch(2, 1, 0.55); ch(6, 1, 0.55); }
      const fifth = into(midiOf(song, c + 4), 31);
      const bp = o.lv === 1 || song.drum === 'none' ? [[0, 7.5, B, 0.7]] : song.drum === 'light' ? [[0, 4, B, 0.8], [4, 3, fifth, 0.62], [7, 1, B, 0.5]] : song.drum === 'mid' ? [[0, 3, B, 0.85], [3, 1, B, 0.6], [4, 3, B, 0.75], [7, 1, fifth, 0.6]] : [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i, 0.9, i === 6 ? fifth : B, i % 2 ? 0.55 : 0.8]);
      bp.forEach(([s, l, m, v]) => add(t + s, 'bass', 'bass', m, l, v));
      if (o.lv === 3) V.slice(0, 3).forEach(m => add(t, 'pad', 'strings', m, 8, 0.34));
      drums(song.drum, o.lv, b === o.bars - 1 && nextLv >= 2, (s, n, v) => add(t + s, 'drum', 'drums', n, 1, v));
    }
    at += o.bars * SPB;
  });
  if (!only && song.use === 'reel') { // 마지막 한 음: 으뜸 코드로 끝맺기
    const I = song.inst.chord; voicing({ ...song, sev: 0 }, 0).forEach((m, i) => add(at + i * 0.06, 'chord', I, m, 12, 0.72));
    add(at, 'bass', 'bass', bassNote(song, 0), 12, 0.8);
    const lm = song.parts[last(order).p].mel, d = lm.length && last(lm).d > 3 ? 7 : 0;
    add(at, 'mel', song.inst.mel, midiOf(song, d), 12, 0.85);
    if (song.drum !== 'none') add(at, 'drum', 'drums', 'kick', 1, 0.7);
  }
  return { ev: ev.sort((a, b) => a.t - b.t), total: at, marks };
}
function drums(kind, lv, fill, hit) {
  if (kind === 'none' || lv === 1) return;
  const full = lv === 3 ? 1 : 0.8, h = (s, n, v) => hit(s, n, v * full);
  if (kind === 'light') { for (let i = 0; i < 8; i++) h(i, i % 2 ? 'shk_u' : 'shk_d', i % 2 ? 0.2 : 0.34); h(0, 'cajon_lo', 0.8); h(3, 'cajon_lo', 0.45); h(4, 'cajon_lo', 0.65); h(2, 'cajon_md', 0.4); h(6, 'cajon_md', 0.45); if (fill) { h(7, 'cajon_hi', 0.3); h(7.5, 'cajon_md', 0.35); } return; }
  if (kind === 'mid') { for (let i = 0; i < 8; i++) if (!(fill && i === 7)) h(i, i % 4 === 0 ? 'hat' : 'hat2', i % 2 ? 0.2 : 0.36); h(0, 'kick', 0.85); h(3, 'kick', 0.5); h(4, 'kick', 0.75); h(2, lv === 3 ? 'snare' : 'rim', 0.5); h(6, lv === 3 ? 'snare' : 'rim', 0.55); if (fill) h(7, 'hato', 0.32); return; }
  if (kind === 'party') { for (const i of [0, 2, 4, 6]) h(i, 'kick', 0.8); for (const i of [1, 3, 5, 7]) h(i, 'tamb', 0.3); for (let i = 0; i < 8; i++) h(i + 0.5, 'shk_u', 0.14); h(2, 'clap', 0.55); h(6, 'clap', 0.6); if (lv === 3) { h(2, 'snare', 0.35); h(6, 'snare', 0.38); } if (fill) { h(7, 'snare', 0.4); h(7.5, 'snare', 0.5); } return; }
  h(0, 'kick', 0.9); h(4, 'kick', 0.75); h(0, 'tom', 0.6); h(3, 'tom', 0.4); h(5, 'tom', 0.35); h(6, 'tom', 0.5); if (lv === 3) { h(2, 'snare', 0.3); h(6, 'snare', 0.42); } for (const i of [1, 3, 5, 7]) h(i, 'hat', 0.2); if (fill) { h(6.5, 'snare', 0.28); h(7, 'snare', 0.36); h(7.5, 'snare', 0.46); }
}
