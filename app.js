import * as T from './theory.js?v=1.0';
import * as S from './audio.js?v=1.0';
const VERSION = '1.0';
const $ = (q, r = document) => r.querySelector(q), app = $('#app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const copy = o => JSON.parse(JSON.stringify(o));
const COLORS = ['#dc3f45', '#e57a1f', '#e8b90c', '#36975a', '#1c8ea8', '#3b5fd9', '#8a4bc4'];
const INST = { piano: '피아노', nylon: '클래식 기타', steel: '통기타', musicbox: '오르골', marimba: '마림바', flute: '플루트', violin: '바이올린', pizz: '퉁기는 현', strings: '현악 합주' };
const MELS = ['piano', 'musicbox', 'flute', 'violin', 'marimba', 'nylon', 'pizz'], CHS = ['piano', 'nylon', 'steel', 'pizz', 'strings', 'marimba'];
const ACC = { hold: ['길게 깔기', '차분하게 받쳐 줌'], arp: ['펼쳐 치기', '한 음씩 흐르듯'], strum: ['기타 치듯', '리듬을 타며'], bounce: ['쿵짝쿵짝', '걷는 듯 가볍게'], pulse: ['통통통통', '달리는 느낌'] };
const DRUM = { none: '없음', light: '살랑살랑', mid: '또박또박', party: '신나게', march: '둥둥 행진' };
const LV = { 1: '잔잔', 2: '보통', 3: '가득' };
const ICON = {
  play: '<path d="M7 4.5v15l12-7.5z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  undo: '<path d="M9 7 4.5 11.5 9 16M5 11.5h9a5 5 0 0 1 0 10h-2" class="l"/>', redo: '<path d="m15 7 4.5 4.5L15 16M19 11.5h-9a5 5 0 0 0 0 10h2" class="l"/>',
  back: '<path d="m15 5-7 7 7 7" class="l"/>', close: '<path d="m6 6 12 12M18 6 6 18" class="l"/>', plus: '<path d="M12 5v14M5 12h14" class="l"/>',
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

// ── 저장 ──
const KEY = 'sojeol-songs';
let songs = []; try { songs = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
function keep() { if (song) { song.at = Date.now(); const i = songs.findIndex(s => s.id === song.id); i < 0 ? songs.unshift(song) : (songs[i] = song); } try { localStorage.setItem(KEY, JSON.stringify(songs)); } catch { toast('저장 공간이 부족해요. 안 쓰는 곡을 지워 주세요.'); } }

let song = null, tab = 'mel', part = 'A', bar = null, page = 0, cand = null, undo = [], redo = [], setup = { use: 'reel', size: 30 }, whole = false, busy = false, told = false;
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (e.hidden = true), 2600); }
const P = () => song.parts[part];
const mood = () => T.MOODS.find(m => m.id === song.mood);
const fail = () => toast('악기 소리를 불러오지 못했어요. 인터넷을 확인해 주세요.');

// 곡을 바꾸는 일은 모두 여기로: 되돌리기 기록 + 저장 + 듣는 중이면 바로 반영
function change(fn, { keepCand } = {}) {
  undo.push(JSON.stringify(song)); if (undo.length > 80) undo.shift(); redo = [];
  fn(); if (!keepCand) cand = null; after();
}
function after() { keep(); S.refresh().catch(fail); S.setVol(song.vol); draw(); }
function step(from, to) { if (!from.length) return; to.push(JSON.stringify(song)); song = JSON.parse(from.pop()); cand = null; after(); }
function setMel(mel) { P().mel = T.clean(mel); }

// ── 첫 화면 ──
const fmt = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function mini(mel, cls = '') {
  const ds = mel.map(n => n.d), hi = Math.max(...ds, 5), lo = Math.min(...ds, 0), h = hi - lo + 1;
  return `<svg class="mini ${cls}" viewBox="0 0 32 ${h}" preserveAspectRatio="none" aria-hidden="true">${mel.map(n => `<rect x="${n.s + 0.08}" y="${hi - n.d + 0.1}" width="${n.l - 0.16}" height=".8" fill="${COLORS[T.solIndex(song || { mode: 'major' }, n.d)]}"/>`).join('')}</svg>`;
}
function home() {
  S.stop(); song = null; cand = null; closeSheet();
  app.className = 'home';
  app.innerHTML = `<header class="top"><h1>한 소절</h1><span class="ver">v${VERSION}</span></header>
  <p class="lead">가락을 제안받아 고르고, 고쳐서 내 곡으로 만듭니다.</p>
  <section class="new"><h2>어디에 쓸 곡인가요?</h2>
    <div class="seg" role="group"><button data-use="reel" aria-pressed="${setup.use === 'reel'}">릴스·영상</button><button data-use="loop" aria-pressed="${setup.use === 'loop'}">게임·앱</button></div>
    <p class="note">${setup.use === 'reel' ? '고른 길이에 딱 맞게 끝나는 곡' : '끝과 처음이 이어져 계속 반복되는 곡'}</p>
    <div class="seg" role="group">${(setup.use === 'reel' ? [[15, '15초'], [30, '30초'], [60, '60초']] : [[2, '짧게'], [4, '보통'], [8, '길게']]).map(([v, n]) => `<button data-size="${v}" aria-pressed="${setup.size === v}">${n}</button>`).join('')}</div>
    <h2>어떤 분위기인가요?</h2>
    <div class="moods">${T.MOODS.map(m => `<button data-mood="${m.id}" class="mood m-${m.id}"><b>${m.name}</b><span>${m.desc}</span></button>`).join('')}</div>
  </section>
  <section class="mine"><h2>내 곡 <small>${songs.length ? songs.length + '곡' : ''}</small></h2>
    ${songs.length ? `<ul>${songs.sort((a, b) => b.at - a.at).map(s => { song = s; const m = mini(s.parts.A.mel); song = null; return `<li><button class="open" data-open="${s.id}">${m}<b>${esc(s.name)}</b><span>${s.use === 'reel' ? '영상' : '반복'} ${fmt(T.secsOf(s))}</span></button><button class="del" data-del="${s.id}" aria-label="${esc(s.name)} 지우기">${ic('close')}</button></li>`; }).join('')}</ul>` : '<p class="note">아직 만든 곡이 없어요. 위에서 분위기를 고르면 바로 시작합니다.</p>'}
    <label class="btn ghost">작곡 파일 불러오기<input type="file" id="imp" accept=".json,application/json" hidden></label>
  </section>
  <footer>악기 소리: FluidR3 GM (Frank Wen, CC BY 3.0), Versilian Community Sample Library (CC0)</footer>`;
}

// ── 작곡 화면 ──
function open(s) { song = s; tab = 'mel'; part = 'A'; bar = null; page = 0; undo = []; redo = []; cand = null; whole = false; keep(); draw(); scrollTo(0, 0); S.ready(song).catch(fail); }
function draw() {
  if (!song) return home();
  app.className = 'work tab-' + tab;
  const secs = T.secsOf(song);
  app.innerHTML = `<header class="bar"><button class="icon" data-act="home" aria-label="처음으로">${ic('back')}</button>
    <input id="name" value="${esc(song.name)}" maxlength="30" aria-label="곡 이름">
    <button class="icon" data-act="undo" aria-label="되돌리기" ${undo.length ? '' : 'disabled'}>${ic('undo')}</button><button class="icon" data-act="redo" aria-label="다시 하기" ${redo.length ? '' : 'disabled'}>${ic('redo')}</button></header>
  <nav class="tabs">${[['mel', '가락'], ['acc', '반주'], ['form', '구성'], ['save', '저장']].map(([k, n]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</nav>
  <div class="cols"><div class="main">${melView()}</div><div class="side"><section class="p-acc">${accView()}</section><section class="p-form">${formView()}</section><section class="p-save">${saveView(secs)}</section></div></div>
  <div class="transport"><button class="go" data-act="play">${ic(S.playing() ? 'stop' : 'play')}<span>${S.playing() ? '멈추기' : '듣기'}</span></button>
    <div class="seg small" role="group"><button data-whole="0" aria-pressed="${!whole}">${part} 부분만</button><button data-whole="1" aria-pressed="${whole}">곡 전체</button></div>
    <div class="prog"><i id="prog"></i><span>${fmt(secs)}</span></div></div>`;
}
function partTabs() { return `<div class="seg parts" role="group"><button data-part="A" aria-pressed="${part === 'A'}"><b>A</b> 이야기</button><button data-part="B" aria-pressed="${part === 'B'}"><b>B</b> 절정</button></div>`; }
const ROWS = T.HIGH - T.LOW + 1;
function rollView() {
  const p = P();
  const rows = Array.from({ length: ROWS }, (_, i) => T.HIGH - i);
  return `<div class="rollwrap" style="--page:${page}">
    <div class="keys" aria-hidden="true">${rows.map(d => `<span style="--c:${COLORS[T.solIndex(song, d)]}" class="${T.solIndex(song, d) === 0 ? 'do' : ''}">${T.solName(song, d)}</span>`).join('')}</div>
    <div class="view"><div class="wide">
      <div class="chords">${p.chords.map((c, b) => `<button data-bar="${b}" aria-pressed="${bar === b}"><b>${T.FEEL[song.mode][c]}</b><small>${T.chordName(song, c)}</small></button>`).join('')}</div>
      <div class="roll" id="roll" role="application" aria-label="가락 그림판">
        ${p.chords.map((c, b) => rows.map((d, i) => (T.inChord(d, c) ? `<i class="good" style="left:${b * 25}%;top:${(i / ROWS) * 100}%"></i>` : '')).join('')).join('')}
        <div class="lines"></div>${bar != null ? `<div class="pick" style="left:${bar * 25}%"></div>` : ''}
        ${p.mel.map((n, i) => `<div class="n${T.isClash(n, p.chords) ? ' clash' : ''}" data-n="${i}" style="${pos(n)}">${T.solName(song, n.d)}</div>`).join('')}
        <div class="cursor" id="cursor" hidden></div>
      </div></div></div></div>`;
}
const pos = n => `left:${(n.s / 32) * 100}%;width:${(n.l / 32) * 100}%;top:${((T.HIGH - n.d) / ROWS) * 100}%;--c:${COLORS[T.solIndex(song, n.d)]}${T.solIndex(song, n.d) === 2 ? ';color:#1b2340' : ''}`;
function melView() {
  const p = P(), clash = p.mel.filter(n => T.isClash(n, p.chords)).length;
  if (!cand) cand = { bar, base: copy(p.mel), list: [], sel: 0 };
  const cards = [cand.base, ...cand.list];
  return `<div class="heads">${partTabs()}
  <div class="pager seg" role="group"><button data-page="0" aria-pressed="${page === 0}">1·2마디</button><button data-page="1" aria-pressed="${page === 1}">3·4마디</button></div></div>
  ${rollView()}
  ${clash ? `<button class="fix" data-act="fix">튀는 음 ${clash}개 어울리게 맞추기</button>` : ''}
  <div class="sug"><div class="row"><h2>${bar == null ? '가락 제안' : `${bar + 1}마디 제안`}</h2><button class="btn" data-act="more">${cand.list.length ? '다른 제안 받기' : '제안 받기'}</button></div>
    ${bar == null ? '' : `<div class="row barrow"><button class="btn ghost" data-act="feel">이 마디 느낌 바꾸기</button><button class="btn ghost" data-act="nobar">전체로 돌아가기</button></div>`}
    ${cand.list.length ? `<div class="cards">${cards.map((m, i) => `<button data-cand="${i}" aria-pressed="${cand.sel === i}">${mini(m)}<span>${i ? '제안 ' + i : '원래'}</span></button>`).join('')}</div>` : ''}
    <p class="note how">빈칸을 누르면 음이 생기고, 음을 누르면 지워집니다. 끌면 옮겨지고 오른쪽 끝을 끌면 길어집니다. 색칠된 칸이 잘 어울리는 자리예요. 위의 마디 이름을 누르면 그 마디만 제안받거나 느낌을 바꿀 수 있어요.</p>
  </div>
  <div class="tools"><h2>한 번에 다듬기</h2><div class="chips">${Object.entries(T.TOOLS).map(([k, t]) => `<button data-tool="${k}">${t.name}</button>`).join('')}</div></div>`;
}
const chips = (list, cur, attr) => `<div class="chips">${list.map(([k, n]) => `<button data-${attr}="${k}" aria-pressed="${k === cur}">${n}</button>`).join('')}</div>`;
function accView() {
  const f = T.FLOWS[song.mode], cur = JSON.stringify(P().chords);
  return `<h2>${part} 부분의 흐름</h2><p class="note">반주가 어떤 순서로 바뀌는지가 곡의 감정을 정합니다. 음악에서는 '코드 진행'이라고 불러요.</p>
  <div class="flows">${f.map(([n, c], i) => `<button data-flow="${i}" aria-pressed="${JSON.stringify(c) === cur}"><b>${n}</b><span>${c.map(x => T.chordName(song, x)).join(' ')}</span></button>`).join('')}</div>
  <h2>반주 모양</h2><div class="flows two">${Object.entries(ACC).map(([k, [n, d]]) => `<button data-acc="${k}" aria-pressed="${song.acc === k}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>
  <h2>가락 악기</h2>${chips(MELS.map(k => [k, INST[k]]), song.inst.mel, 'imel')}
  <h2>반주 악기</h2>${chips(CHS.map(k => [k, INST[k]]), song.inst.chord, 'ichord')}
  <h2>타악기</h2>${chips(Object.entries(DRUM), song.drum, 'drum')}
  <h2>소리 크기</h2><div class="vols">${[['mel', '가락'], ['chord', '반주'], ['bass', '베이스'], ['drum', '타악기']].map(([k, n]) => `<label>${n}<input type="range" min="0" max="1.4" step="0.05" value="${song.vol[k]}" data-vol="${k}"></label>`).join('')}</div>`;
}
function formView() {
  const secs = T.secsOf(song), fit = song.use === 'reel' && Math.abs(secs - song.size) > 0.05;
  return `<h2>곡의 순서</h2><p class="note">조각을 누르면 A·B와 악기 양을 바꿀 수 있어요. 잔잔하게 시작해 가득 채우면 이야기가 생깁니다.</p>
  <div class="order">${song.order.map((o, i) => `<button data-ord="${i}" class="lv${o.lv}${o.bars === 2 ? ' half' : ''}"><b>${o.p}</b><span>${LV[o.lv]}</span></button>`).join('')}<button class="add" data-act="addpart" aria-label="조각 더하기" ${song.order.length >= 16 ? 'disabled' : ''}>${ic('plus')}</button></div>
  <label class="tempo"><span>빠르기 <b id="bpm">${Math.round(song.bpm)}</b></span><input type="range" min="60" max="160" step="1" value="${Math.round(song.bpm)}" data-bpm></label>
  <p class="len">지금 길이 <b>${secs.toFixed(1)}초</b></p>
  ${fit ? `<button class="btn" data-act="fit">${song.size}초에 딱 맞추기</button>` : ''}
  <h2>높이</h2><p class="note">곡 전체를 함께 올리거나 내립니다.</p>
  <div class="row keyrow"><button class="btn ghost" data-key="-1" ${song.key <= -4 ? 'disabled' : ''}>낮게</button><b>${T.chordName(song, 0)}</b><button class="btn ghost" data-key="1" ${song.key >= 8 ? 'disabled' : ''}>높게</button></div>`;
}
function saveView(secs) {
  const sh = !!navigator.canShare;
  return `<h2>음악 파일로 저장</h2><p class="note">${song.use === 'reel' ? `${secs.toFixed(1)}초에 끝나는 음악 파일입니다. 영상 편집 앱에 넣어 쓰세요.` : `${secs.toFixed(1)}초마다 이음새 없이 반복되는 음악 파일입니다.`}</p>
  <div class="row"><button class="btn big" data-act="wav" ${busy ? 'disabled' : ''}>${busy ? '만드는 중' : '음악 파일 저장'}</button>${sh ? `<button class="btn ghost big" data-act="share" ${busy ? 'disabled' : ''}>공유하기</button>` : ''}</div>
  <h2>다른 기기에서 이어서 만들기</h2><p class="note">작곡 파일을 받아 다른 기기의 첫 화면에서 불러오면 됩니다. 곡은 이 기기에만 자동 저장돼요.</p>
  <button class="btn ghost" data-act="json">작곡 파일 저장</button>`;
}

// ── 아래에서 올라오는 창 ──
function sheet(html) { const s = $('#sheet'); s.innerHTML = `<div class="box" role="dialog" aria-modal="true"><button class="icon x" data-act="close" aria-label="닫기">${ic('close')}</button>${html}</div>`; s.hidden = false; }
function closeSheet() { $('#sheet').hidden = true; }
function feelSheet() {
  const c = P().chords[bar];
  sheet(`<h2>${bar + 1}마디 느낌</h2><p class="note">누르면 바로 들려 드려요.</p><div class="flows two">${Object.entries(T.FEEL[song.mode]).map(([k, n]) => `<button data-chord="${k}" aria-pressed="${+k === c}"><b>${n}</b><span>${T.chordName(song, +k)}</span></button>`).join('')}</div>`);
}
function ordSheet(i) {
  const o = song.order[i];
  sheet(`<h2>${i + 1}번째 조각</h2><h3>가락</h3>${chips([['A', 'A 이야기'], ['B', 'B 절정']], o.p, 'op')}<h3>악기 양</h3>${chips(Object.entries(LV), String(o.lv), 'olv')}<h3>길이</h3>${chips([['4', '네 마디'], ['2', '두 마디']], String(o.bars), 'obars')}
  <div class="row"><button class="btn ghost" data-act="ordleft" ${i ? '' : 'disabled'}>앞으로</button><button class="btn ghost" data-act="ordright" ${i < song.order.length - 1 ? '' : 'disabled'}>뒤로</button><button class="btn ghost" data-act="orddel" ${song.order.length > 1 ? '' : 'disabled'}>빼기</button></div>`);
  $('#sheet').dataset.i = i;
}

// ── 듣기 ──
async function listen(on = !S.playing()) {
  if (!on) { S.stop(); draw(); return; }
  S.wake(); const pr = S.play(() => song, whole ? null : part, () => song && draw()); draw();
  try { await pr; } catch { S.stop(); draw(); fail(); }
}
let lastBar = -1;
(function tick() {
  requestAnimationFrame(tick); if (!song) return;
  const w = S.where(), cur = $('#cursor'), pg = $('#prog'); if (!cur) return;
  const m = w && w.mark, here = m && m.p === part;
  cur.hidden = !here; if (pg) pg.style.width = w ? Math.min(100, (w.pos / (whole ? T.barsOf(song) * 8 : 32)) * 100) + '%' : '0';
  if (here) { const x = w.pos - m.t + m.off; cur.style.left = (x / 32) * 100 + '%'; const b = Math.floor(x / 16); if (b !== lastBar && !drag) { lastBar = b; if (b !== page && matchMedia('(max-width:899px)').matches && tab === 'mel') setPage(b); } }
  document.querySelectorAll('.order button[data-ord]').forEach((e, i) => e.classList.toggle('now', !!m && whole && m.i === i));
})();
function setPage(b) { page = b; $('.rollwrap')?.style.setProperty('--page', b); document.querySelectorAll('[data-page]').forEach(e => e.setAttribute('aria-pressed', +e.dataset.page === b)); }

// ── 저장 파일 ──
const fname = ext => (song.name.replace(/[\\/:*?"<>|]/g, '').trim() || '내 곡') + ext;
function down(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
let made = null; // 만들어 둔 파일: 공유 창은 누른 직후에만 열리므로 두 번째 누름에서 바로 쓴다
async function makeWav() {
  const k = JSON.stringify({ ...song, at: 0, name: '' }); if (made?.k === k) return made.blob;
  busy = true; draw();
  try { const blob = S.wav(await S.render(song)); made = { k, blob }; return blob; } finally { busy = false; draw(); }
}

// ── 누르기 ──
const ACT = {
  home, undo: () => step(undo, redo), redo: () => step(redo, undo), close: closeSheet, play: () => listen(),
  fix: () => change(() => setMel(T.fixClash(P()))), nobar: () => { bar = null; cand = null; draw(); }, feel: feelSheet,
  more() {
    const dense = mood().dense, now = copy(P().mel);
    const list = bar == null ? T.suggest(P().chords, dense, part === 'B', 3, [now]) : T.suggestBar({ ...P(), mel: now }, bar, dense, 3);
    if (!list.length) return toast('이 자리에 맞는 제안을 못 찾았어요. 다시 눌러 주세요.');
    cand = { bar, base: now, list, sel: 0 }; draw(); if (!told) { told = true; toast('제안을 누르면 바로 바꿔 들려 드려요.'); }
  },
  addpart: () => change(() => song.order.push({ p: song.order.at(-1).p === 'A' ? 'B' : 'A', lv: 2, bars: 4 }), { keepCand: true }),
  fit: () => change(() => { const b = (T.barsOf(song) * 240) / (song.size - T.TAIL); if (b >= 60 && b <= 160) song.bpm = b; else { const p = T.planFor(song.size, song.bpm); song.order = p.order; song.bpm = p.bpm; toast('빠르기만으로는 맞출 수 없어 순서도 새로 짰어요.'); } }, { keepCand: true }),
  ordleft: () => move(-1), ordright: () => move(1),
  orddel() { const i = +$('#sheet').dataset.i; closeSheet(); change(() => song.order.splice(i, 1), { keepCand: true }); },
  async wav() { try { down(await makeWav(), fname('.wav')); toast('음악 파일을 저장했어요.'); } catch { fail(); } },
  async share() {
    try {
      const b = await makeWav(), f = new File([b], fname('.wav'), { type: 'audio/wav' });
      if (!navigator.canShare({ files: [f] })) return toast('이 브라우저는 파일 공유가 안 돼요. 저장을 눌러 주세요.');
      try { await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'NotAllowedError') toast('파일이 준비됐어요. 공유하기를 한 번 더 눌러 주세요.'); }
    } catch { fail(); }
  },
  json() { down(new Blob([JSON.stringify(song)], { type: 'application/json' }), fname('.한소절.json')); },
};
function move(k) { const i = +$('#sheet').dataset.i; change(() => { const [o] = song.order.splice(i, 1); song.order.splice(i + k, 0, o); }, { keepCand: true }); ordSheet(i + k); }
function setChords(fn) { change(fn); if (!S.playing()) listen(true); const n = P().mel.filter(x => T.isClash(x, P().chords)).length; if (n) toast(`새 느낌에 튀는 음이 ${n}개 있어요. 가락 화면에서 맞출 수 있어요.`); }
document.addEventListener('click', async e => {
  $('#toast').hidden = true;
  if (e.target.id === 'sheet') return closeSheet();
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, kc = { keepCand: true };
  if (d.act) return ACT[d.act]();
  if (d.use) { setup = { use: d.use, size: d.use === 'reel' ? 30 : 4 }; return home(); }
  if (d.size) { setup.size = +d.size; return home(); }
  if (d.mood) { S.wake(); open(T.newSong(setup.use, d.mood, setup.size)); ACT.more(); return listen(true); }
  if (d.open) return open(songs.find(s => s.id === d.open));
  if (d.del) { const s = songs.find(x => x.id === d.del); if (confirm(`"${s.name}"을(를) 지울까요? 되돌릴 수 없어요.`)) { songs = songs.filter(x => x !== s); keep(); home(); } return; }
  if (d.tab) { const w = d.tab === 'form' || d.tab === 'save'; tab = d.tab; scrollTo(0, 0); if (w !== whole) { whole = w; if (S.playing()) return listen(true); } return draw(); }
  if (d.part) { if (part === d.part) return; part = d.part; bar = null; cand = null; draw(); if (S.playing() && !whole) listen(true); return; }
  if (d.page) return setPage(+d.page);
  if (d.whole) { whole = d.whole === '1'; if (S.playing()) return listen(true); return draw(); }
  if (d.bar) { bar = bar === +d.bar ? null : +d.bar; cand = null; draw(); if (bar != null && !S.playing()) S.strike(song, T.voicing(song, P().chords[bar])).catch(fail); return; }
  if (d.cand) { const i = +d.cand, c = cand; change(() => { c.sel = i; P().mel = copy(i ? c.list[i - 1] : c.base); }, kc); if (!S.playing()) listen(true); return; }
  if (d.tool) { change(() => setMel(T.TOOLS[d.tool].f(P()))); if (!S.playing()) listen(true); return; }
  if (d.flow) return setChords(() => { P().chords = [...T.FLOWS[song.mode][+d.flow][1]]; });
  if (d.chord) { const c = +d.chord; change(() => { P().chords[bar] = c; }); feelSheet(); if (!S.playing()) S.strike(song, T.voicing(song, c)).catch(fail); return; }
  if (d.acc) { change(() => { song.acc = d.acc; }, kc); if (!S.playing()) listen(true); return; }
  if (d.imel || d.ichord) { change(() => { d.imel ? (song.inst.mel = d.imel) : (song.inst.chord = d.ichord); }, kc); if (!S.playing()) listen(true); return; }
  if (d.drum) { change(() => { song.drum = d.drum; }, kc); if (!S.playing()) listen(true); return; }
  if (d.key) return change(() => { song.key += +d.key; }, kc);
  if (d.ord) return ordSheet(+d.ord);
  const i = +$('#sheet').dataset.i;
  if (d.op || d.olv || d.obars) { change(() => { const o = song.order[i]; if (d.op) o.p = d.op; if (d.olv) o.lv = +d.olv; if (d.obars) o.bars = +d.obars; }, kc); ordSheet(i); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'name') { song.name = t.value; keep(); }
  if (t.dataset.vol) { song.vol[t.dataset.vol] = +t.value; S.setVol(song.vol); }
  if ('bpm' in t.dataset) { $('#bpm').textContent = t.value; $('.len b').textContent = T.secsOf({ ...song, bpm: +t.value }).toFixed(1) + '초'; }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.vol) keep();
  if ('bpm' in t.dataset) change(() => { song.bpm = +t.value; }, { keepCand: true });
  if (t.id === 'imp' && t.files[0]) { try { const s = JSON.parse(await t.files[0].text()); check(s); s.id = Date.now().toString(36); open(s); } catch { toast('한 소절에서 만든 작곡 파일이 아니에요.'); } t.value = ''; }
});
function check(s) { // 밖에서 온 파일: 모양이 다르면 받지 않는다
  const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, ok = s && s.v === 1 && ['reel', 'loop'].includes(s.use) && T.FLOWS[s.mode] && T.MOODS.some(m => m.id === s.mood) && ACC[s.acc] && DRUM[s.drum] && INST[s.inst.mel] && INST[s.inst.chord] && num(s.bpm, 50, 180) && num(s.size, 1, 120) && Number.isInteger(s.key) && num(s.key, -12, 12) && ['mel', 'chord', 'bass', 'drum'].every(k => num(s.vol[k], 0, 2))
    && s.order.length > 0 && s.order.length <= 32 && s.order.every(o => 'AB'.includes(o.p) && o.p && LV[o.lv] && [2, 4].includes(o.bars)) && ['A', 'B'].every(k => s.parts[k].chords.length === 4 && s.parts[k].chords.every(c => c in T.FEEL[s.mode]) && s.parts[k].mel.every(n => [n.s, n.l, n.d].every(Number.isInteger)));
  if (!ok) throw 0; s.name = String(s.name).slice(0, 30); for (const k of ['A', 'B']) s.parts[k].mel = T.clean(s.parts[k].mel);
}

// ── 그림판: 넣기·지우기·옮기기·늘이기 ──
let drag = null;
const cell = (e, r) => ({ s: Math.max(0, Math.min(31, Math.floor(((e.clientX - r.left) / r.width) * 32))), d: Math.max(T.LOW, Math.min(T.HIGH, T.HIGH - Math.floor(((e.clientY - r.top) / r.height) * ROWS))) });
document.addEventListener('pointerdown', e => {
  const roll = e.target.closest('#roll'); if (!roll || drag || e.button) return; e.preventDefault(); S.wake();
  const r = roll.getBoundingClientRect(), c = cell(e, r), el = e.target.closest('.n'), mel = P().mel;
  let i = el ? +el.dataset.n : -1, mode = 'move', fresh = false, orig = copy(mel);
  if (i < 0) { const next = mel.find(n => n.s > c.s), l = Math.min(2, (next ? next.s : 32) - c.s); orig = T.clean([...mel.map(n => ({ ...n })).filter(n => n.s !== c.s), { s: c.s, l, d: c.d }]); i = orig.findIndex(n => n.s === c.s); mode = 'size'; fresh = true; }
  else { const q = el.getBoundingClientRect(); if (q.right - e.clientX < Math.min(14, q.width * 0.35)) mode = 'size'; }
  drag = { id: e.pointerId, r, i, mode, fresh, orig, c, moved: false, note: { ...orig[i] } };
  try { roll.setPointerCapture(e.pointerId); } catch {}
  paint(); if (!S.playing()) S.tap(song, T.midiOf(song, drag.note.d)).catch(fail);
});
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return; const g = drag, c = cell(e, g.r), o = g.orig[g.i];
  if (c.s === g.c.s && c.d === g.c.d && !g.moved) return; g.moved = true; const n = { ...o };
  if (g.mode === 'move') { n.s = Math.max(0, Math.min(32 - o.l, o.s + c.s - g.c.s)); n.d = Math.max(T.LOW, Math.min(T.HIGH, o.d + c.d - g.c.d)); }
  else { n.l = Math.max(1, c.s - o.s + 1); if (g.fresh && c.s <= o.s) n.l = 1; if (g.fresh) n.d = c.d; }
  if (JSON.stringify(n) === JSON.stringify(g.note)) return;
  if (n.d !== g.note.d && !S.playing()) S.tap(song, T.midiOf(song, n.d)).catch(() => {}); g.note = n; paint();
});
// 끄는 음이 우선: 같은 자리의 다른 음은 자리를 내준다
function result(g) { const n = g.note, rest = g.orig.filter((_, i) => i !== g.i).filter(m => !(m.s >= n.s && m.s < n.s + n.l)); return T.clean([...rest, { ...n }]); }
function paint() { const g = drag, roll = $('#roll'); roll.querySelectorAll('.n').forEach(x => x.remove()); roll.insertAdjacentHTML('beforeend', result(g).map(n => `<div class="n${n.s === g.note.s ? ' hot' : ''}" style="${pos(n)}">${T.solName(song, n.d)}</div>`).join('')); }
function drop(e, cancel) {
  if (!drag || e.pointerId !== drag.id) return; const g = drag; drag = null; if (cancel) return draw();
  change(() => { P().mel = !g.fresh && !g.moved ? g.orig.filter((_, i) => i !== g.i) : result(g); });
}
document.addEventListener('pointerup', e => drop(e)); document.addEventListener('pointercancel', e => drop(e, true));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  if (!song || /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
  if (e.code === 'Space' && !e.repeat) { e.preventDefault(); listen(); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? ACT.redo() : ACT.undo(); }
});
document.addEventListener('keyup', e => { if (e.code === 'Space' && song && e.target.tagName === 'BUTTON') e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && S.playing()) { S.stop(); if (song) draw(); } });
home();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
if (new URLSearchParams(location.search).has('test')) window.__t = { T, S, get song() { return song; }, open };
