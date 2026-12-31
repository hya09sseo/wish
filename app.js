{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const AMBER = '#ffb028', WHITE = '#fff4dc', GREEN = '#5aff78', RED = '#ff4a34', DIM = '#a0804a';
// assets/park.jpg 안에서 전광판이 놓인 자리 (배경을 그릴 때 함께 계산한 값)
const G = { w: 2976, h: 1824, led: [[1214.7, 467.65], [1758.6, 476.33], [1785.61, 1118.78], [1187.12, 1116.49]],
  l: 1157, r: 1816, top: 339, bot: 1168,
  solid: [[[1190, 439], [1783, 449], [1816, 1168], [1157, 1166]], [[1282, 339], [1694, 346], [1697, 450], [1278, 443]], [[1040, 294], [1252, 294], [1252, 438], [1040, 438]], [[1712, 307], [1918, 307], [1918, 450], [1712, 450]]] };
const W = 144, H = 170;

// ---- 도트 글자 ----
function dots(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  return { c, x, w, h };
}
const tmp = dots(400, 30);
const BASE = { B11: [12, 11], G9: [10, 9], G14: [15, 15] };
const width = (s, f) => { tmp.x.font = `${BASE[f][0]}px ${f}`; return Math.ceil(tmp.x.measureText(s).width); };
function put(d, s, x, y, f, col, al = 'left', k = 1) {
  const n = width(s, f), h = BASE[f][0] + 4;
  tmp.x.clearRect(0, 0, 400, 30); tmp.x.fillStyle = col; tmp.x.font = `${BASE[f][0]}px ${f}`; tmp.x.textBaseline = 'alphabetic';
  tmp.x.fillText(s, 1, BASE[f][1]);
  if (f === 'G14') tmp.x.fillText(s, 2, BASE[f][1]); // 가는 글자는 한 칸 두껍게
  const im = tmp.x.getImageData(0, 0, Math.min(400, n + 3), h);
  for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 110 ? 255 : 0;
  tmp.x.putImageData(im, 0, 0);
  const left = al === 'center' ? x - (n * k >> 1) : al === 'right' ? x - n * k : x;
  d.x.imageSmoothingEnabled = false;
  d.x.drawImage(tmp.c, 0, 0, n + 3, h, Math.round(left) - k, y, (n + 3) * k, h * k);
}
function wrap(s, max, f) {
  const out = []; let cur = '';
  for (const word of s.split(' ')) {
    const t = cur ? cur + ' ' + word : word;
    if (width(t, f) <= max) { cur = t; continue; }
    if (cur) out.push(cur);
    cur = '';
    for (const ch of word) { if (width(cur + ch, f) > max) { out.push(cur); cur = ch; } else cur += ch; }
  }
  if (cur) out.push(cur);
  return out;
}
// 짧은 소원은 크게, 긴 소원은 줄을 늘려서
function drawWish(d, s, caret) {
  for (const [f, k, lh, rows] of [['B11', 2, 28, 2], ['G14', 1, 18, 3], ['B11', 1, 14, 4]]) {
    const ls = wrap(s, Math.floor((W - 6) / k), f);
    if (ls.length > rows) continue;
    let y = 102 - ls.length * lh / 2;
    ls.forEach((l, i) => {
      put(d, l, W / 2, Math.round(y) - (f === 'G14' ? 2 : 0), f, i % 2 ? WHITE : AMBER, 'center', k);
      if (caret && i === ls.length - 1) { d.x.fillStyle = WHITE; d.x.fillRect(Math.min(W - 6, W / 2 + width(l, f) * k / 2 + 2), Math.round(y) + 1, 2 * k, 11 * k); }
      y += lh;
    });
    return;
  }
}
const board = dots(W, H);
function frame({ status = '', wish = '', name = '', no = '', slam = false, caret, body }) {
  const d = board, x = d.x; x.clearRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) put(d, '' + (i + 1), 35 + i * 10, 5, 'G9', DIM, 'center');
  put(d, 'R', 134, 5, 'G9', RED, 'center');
  const row = (y, n, sc, r, c) => {
    put(d, n, 4, y, 'G9', c);
    [...sc].forEach((q, i) => q !== ' ' && put(d, q, 35 + i * 10, y, 'G9', slam && c === AMBER && i === 8 ? RED : q === '0' ? DIM : c, 'center'));
    put(d, r, 134, y, 'B11', c, 'center');
  };
  row(21, '현실', '003010000', '4', WHITE); row(37, '소원', '00010000' + (slam ? '4' : ' '), slam ? '5' : '1', AMBER);
  if (!slam) { x.fillStyle = AMBER; x.fillRect(113, 47, 5, 1); }
  x.fillStyle = '#5a4218'; for (const y of [17, 52, 133]) x.fillRect(3, y, W - 6, 1); x.fillRect(125, 4, 1, 47);
  put(d, status, W / 2, 58, 'G9', GREEN, 'center');
  if (body) body(d); else if (wish) drawWish(d, wish, caret);
  // 이름이 길면 '타석' 자리까지 써서 오른쪽 B와 겹치지 않게 한다
  if (width(name, 'G9') <= 67) { put(d, '타석', 4, 139, 'G9', DIM); put(d, name, 28, 139, 'G9', WHITE); } else put(d, name, 4, 139, 'G9', WHITE);
  put(d, '소원번호', 4, 154, 'G9', DIM); put(d, no && String(no).padStart(4, '0'), 48, 153, 'B11', AMBER);
  [['B', 3, GREEN], ['S', 2, AMBER], ['O', 2, RED]].forEach(([l, n, c], j) => {
    const y = 137 + j * 11; put(d, l, 98, y, 'G9', DIM); x.fillStyle = c;
    for (let i = 0; i < n; i++) { x.fillRect(110 + i * 11, y + 1, 5, 7); x.fillRect(109 + i * 11, y + 2, 7, 5); }
  });
}

// ---- 전광판 평면을 사진 속 기울기에 맞추기 ----
const hom = (([a, b, c, d]) => {
  const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1];
  const x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1], q = x1 * y2 - x2 * y1;
  const g = (sx * y2 - x2 * sy) / q, h = (x1 * sy - sx * y1) / q;
  return (u, v) => { const z = g * u + h * v + 1; return [((b[0] - a[0] + g * b[0]) * u + (d[0] - a[0] + h * d[0]) * v + a[0]) / z, ((b[1] - a[1] + g * b[1]) * u + (d[1] - a[1] + h * d[1]) * v + a[1]) / z]; };
})(G.led);
function lit(ctx, d, at, r) {
  const px = d.x.getImageData(0, 0, d.w, d.h).data, by = new Map();
  for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) {
    const i = (y * d.w + x) * 4; if (px[i + 3] < 128) continue;
    const key = px[i] << 16 | px[i + 1] << 8 | px[i + 2];
    by.has(key) || by.set(key, []); by.get(key).push(x, y);
  }
  for (const [key, a] of by) {
    ctx.fillStyle = '#' + key.toString(16).padStart(6, '0'); ctx.beginPath();
    for (let i = 0; i < a.length; i += 2) { const [X, Y] = at(a[i], a[i + 1]); ctx.moveTo(X + r, Y); ctx.arc(X, Y, r, 0, 7); }
    ctx.fill();
  }
}
const glow = document.createElement('canvas');
function bloom(ctx, c, amt = .55) { // 불빛 번짐: 작게 줄였다가 다시 키운다
  glow.width = Math.max(1, c.width / 12 | 0); glow.height = Math.max(1, c.height / 12 | 0);
  const g = glow.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, glow.width, glow.height);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = amt; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(glow, 0, 0, c.width, c.height); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// 휴대폰은 가운데만 크게 그린 또렷한 배경을 쓴다
let B = null;
const WIDE = { src: 'assets/park.jpg', x: 0, w: G.w }, TALL = { src: 'assets/park-phone.jpg', x: 1040, w: 892 };
let L = { s: 1, x: 0, y: 0, w: 0, h: 0, dpr: 1 };
const led = $('led'), fx = $('fx'), park = $('park'), bg = $('bg');
const box = { x: 1175, y: 455, w: 625, h: 680 };
function paint() {
  if (!L.w) return;
  const k = L.s * L.dpr, ctx = led.getContext('2d'); ctx.clearRect(0, 0, led.width, led.height);
  lit(ctx, board, (x, y) => { const p = hom((x + .5) / W, (y + .5) / H); return [(p[0] - box.x) * k, (p[1] - box.y) * k]; }, 1.85 * k);
  bloom(ctx, led);
}
function layout() {
  const w = park.clientWidth, h = park.clientHeight; if (!w) return;
  const small = w < 700, writing = !$('form').hidden, typing = /INPUT/.test(document.activeElement?.tagName);
  if (typing && w === L.w && h < L.h && writing === L.writing) return; // 키보드가 올라온 경우
  const next = small ? TALL : WIDE; if (B !== next) { B = next; bg.src = B.src; }
  const ctl = 200; let s, y;
  if (small && writing) { // 쓰는 동안: 위에는 소원이 뜨는 칸, 바로 아래에 입력칸 (키보드에 안 가리게)
    s = Math.max(w * .955 / (G.r - G.l), w / B.w);
    const row = n => hom(.5, n / H)[1] * s;
    y = 6 - row(55); $('form').style.top = row(133) + y + 6 + 'px';
  } else {
    s = Math.max(Math.min(w * .955 / (G.r - G.l), (h - ctl * .75) / (G.bot - G.top + (small ? 16 : 60))), w / B.w, h / G.h);
    y = Math.min(0, Math.max(h - G.h * s, Math.max(small ? 6 : 12, (h - ctl - (G.bot - G.top) * s) * .55) - G.top * s));
    $('form').style.top = '';
  }
  $('form').classList.toggle('up', small);
  const x = Math.min(-B.x * s, Math.max(w - (B.x + B.w) * s, w / 2 - (G.l + G.r) / 2 * s));
  L = { s, x, y, w, h, writing, dpr: Math.min(3, devicePixelRatio || 1) };
  bg.style.cssText = `left:${x + B.x * s}px;top:${y}px;width:${B.w * s}px;height:${G.h * s}px`;
  led.style.cssText = `left:${x + box.x * s}px;top:${y + box.y * s}px;width:${box.w * s}px;height:${box.h * s}px`;
  led.width = box.w * s * L.dpr; led.height = box.h * s * L.dpr;
  const fd = Math.min(2, L.dpr); fx.width = w * fd; fx.height = h * fd;
  paint();
}

// ---- 불꽃과 꽃가루 ----
let sparks = [], paper = [], flash = [], fxOn = false, last = 0;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
function burst() {
  const X = rnd(.08, .92) * L.w, Y = rnd(.04, .3) * L.h, c = pick(['255,176,60', '255,80,60', '120,255,150', '255,240,210']), v = rnd(110, 190);
  for (let i = 0; i < 54; i++) { const a = i / 54 * 6.283, q = v * rnd(.75, 1); sparks.push({ x: X, y: Y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, c }); }
}
function cheer() {
  if (calm) return;
  for (let i = 0; i < 5; i++) setTimeout(burst, i * 420);
  for (let i = 0; i < 110; i++) paper.push({ x: rnd(0, L.w), y: rnd(-L.h * .7, -10), v: rnd(120, 230), a: rnd(0, 6), w: rnd(-4, 4), s: rnd(3, 5.5), c: pick([AMBER, '#d62822', '#faf4e4', '#289664']) });
  for (let i = 0; i < 60; i++) flash.push({ x: Math.random() * L.w, y: L.y + rnd(1190, 1285) * L.s, t: -rnd(0, 3.2) });
  if (!fxOn) { fxOn = true; last = performance.now(); requestAnimationFrame(tick); }
}
function clearFx() { sparks = []; paper = []; flash = []; }
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000), c = fx.getContext('2d'), fd = fx.width / L.w; last = now;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, fx.width, fx.height); c.setTransform(fd, 0, 0, fd, 0, 0);
  c.save(); // 불꽃은 전광판 뒤에서 터진다
  for (const p of G.solid) { c.beginPath(); c.rect(0, 0, L.w, L.y + 1185 * L.s); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](L.x + x * L.s, L.y + y * L.s)); c.closePath(); c.clip('evenodd'); }
  c.lineCap = 'round'; c.lineWidth = 2.2;
  for (const s of sparks) {
    s.t += dt; const f = Math.exp(-1.7 * dt); s.vx *= f; s.vy = s.vy * f + 34 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    c.strokeStyle = `rgba(${s.c},${Math.max(0, 1 - s.t / 1.7)})`; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * .13, s.y - s.vy * .13); c.stroke();
  }
  c.restore(); sparks = sparks.filter(s => s.t < 1.7);
  for (const f of flash) { f.t += dt; if (f.t > 0) { c.fillStyle = `rgba(255,255,255,${1 - f.t / .16})`; c.beginPath(); c.arc(f.x, f.y, 3.2, 0, 7); c.fill(); } }
  flash = flash.filter(f => f.t < .16);
  for (const p of paper) { p.y += p.v * dt; p.x += Math.sin(p.y / 40 + p.a) * 26 * dt; p.a += p.w * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(1, Math.cos(p.a * 2)); c.fillStyle = p.c; c.fillRect(-p.s, -p.s * 1.6, p.s * 2, p.s * 3.2); c.restore(); }
  paper = paper.filter(p => p.y < L.h + 20);
  if (sparks.length || paper.length || flash.length) requestAnimationFrame(tick); else { fxOn = false; c.clearRect(0, 0, L.w, L.h); }
}

// ---- 화면 흐름 ----
let mode = 'home', timer = 0, run = 0, list = [], at = 0, mine = null;
const show = m => { mode = m; for (const id of ['home', 'form', 'done']) $(id).hidden = id !== m; $('skip').hidden = m !== 'play'; };
const card = (w, status, slam) => { frame({ status, wish: w.text, name: w.name, no: w.no, slam }); paint(); $('say').textContent = `${status}. ${w.name}: ${w.text}`; };
const load = async fresh => (await Store.all(fresh)).filter(w => !isBad(w.text) && !isBad(w.name));
async function home(first) {
  run++; clearTimeout(timer); clearFx(); show('home'); layout(); const me = run; frame({ status: '소원 전광판' }); paint();
  try { list = await load(); } catch { list = []; if (me === run) { frame({ status: '연결이 끊겼어요', wish: '잠시 뒤에 다시' }); paint(); timer = setTimeout(home, 8000); } return; }
  if (me !== run) return;
  at = first ? Math.max(0, list.findIndex(w => w.id === first)) : 0; next();
}
function next() {
  if (mode !== 'home') return;
  if (!document.hidden && !$('park').hidden) {
    if (list.length) card(list[at++ % list.length], '지금 뜬 소원', false);
    else { frame({ status: '첫 소원을 기다려요', wish: '소원을 써 주세요', no: 1 }); paint(); }
    if (Store.shared && at && at % 8 === 0) load().then(l => { if (mode === 'home') list = l; }).catch(() => {}); // 새 소원 받아 오기
  }
  clearTimeout(timer); timer = setTimeout(next, 4500);
}
const clean = s => s.normalize('NFC').replace(/❤️?/g, '♥').replace(/(?![♥★☆♡♪♬])\p{Extended_Pictographic}|[\u200d\ufe0f\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}]/gu, '').replace(/\s+/g, ' ');
try { localStorage.removeItem('wishboard.draft'); } catch {} // 새로 열 때마다 빈칸에서 시작한다
const NO = '상처 주는 말은 띄울 수 없어요. 응원하는 말로 바꿔 주세요.';
function preview() {
  $('msg').textContent = '';
  const text = clean($('wish').value).trim();
  const name = clean($('name').value).trim(), stop = isBad(text) || isBad(name) || isBad(name + ' ' + text);
  if (stop) $('msg').textContent = NO;
  frame({ status: '미리 보기', wish: stop ? '응원하는 말로!' : text || '소원은?', name: isBad(name) ? '' : name || '이름 없는 팬', no: Store.next(), caret: !!text && !stop }); paint();
}
function write() { leaveWall(); run++; clearTimeout(timer); clearFx(); $('msg').textContent = ''; $('wish').value = ''; show('form'); layout(); preview(); $('wish').focus({ preventScroll: true }); }

const wait = ms => new Promise(r => { timer = setTimeout(r, ms); });
async function play(w) {
  const me = ++run, base = { name: w.name, no: w.no }; show('play'); $('say').textContent = '9회말 2아웃 만루';
  const alive = () => me === run;
  const big = (a, c, b, e) => d => { put(d, a, W / 2, b ? 74 : 88, 'B11', c, 'center', 2); b && put(d, b, W / 2, 102, 'B11', e, 'center', 2); };
  const step = async (o, ms) => { if (!alive()) return; frame({ ...base, ...o }); paint(); await wait(ms); };
  const ball = (d, x, y, r) => { d.x.fillStyle = WHITE; for (let j = -r; j <= r; j++) { const q = Math.round(Math.sqrt(r * r + r - j * j)); d.x.fillRect(Math.round(x) - q, Math.round(y) + j, q * 2 + 1, 1); } if (r > 3) { d.x.fillStyle = RED; for (let j = -r + 1; j < r; j++) { const q = Math.round(r * .5 + Math.abs(j) * .25); d.x.fillRect(Math.round(x) - q, Math.round(y) + j, 1, 1); d.x.fillRect(Math.round(x) + q, Math.round(y) + j, 1, 1); } } };
  await step({ status: '9회말 2아웃 만루', body: big('투수', WHITE, '던집니다', AMBER) }, 1100);
  if (!calm) for (let i = 0; i <= 10 && alive(); i++) await step({ status: '9회말 2아웃 만루', body: d => ball(d, 72, 84 + i * 1.6, 1 + Math.round((i / 10) ** 2 * 15)) }, 45);
  await step({ status: '쳤습니다!', body: big('딱!', RED) }, 650);
  if (!calm) for (let i = 0; i <= 26 && alive(); i++) await step({ status: '넘어갑니다! 넘어갑니다!', body: d => {
    for (let j = Math.max(0, i - 7); j < i; j++) { d.x.fillStyle = DIM; d.x.fillRect(Math.round(6 + j * 5), Math.round(126 - Math.sin(j / 26 * 2.3) * 50), 2, 2); }
    ball(d, 6 + i * 5, 126 - Math.sin(i / 26 * 2.3) * 50, 3); d.x.fillStyle = GREEN; d.x.fillRect(122, 100, 3, 32); } }, 55);
  if (alive()) cheer();
  for (let i = 0; i < 6; i++) await step({ status: '끝내기!', slam: true, body: big('만루', i % 2 ? AMBER : RED, '홈런!!', i % 2 ? RED : AMBER) }, 330);
  if (alive()) finish(w);
}
function finish(w) { run++; clearTimeout(timer); card(w, '내 소원이 떴어요', true); show('done'); }

$('write').onclick = $('write2').onclick = write;
$('cancel').onclick = () => { document.activeElement?.blur(); home(); };
$('name').oninput = $('wish').oninput = preview;
$('wish').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && !$('name').value) { e.preventDefault(); $('name').focus({ preventScroll: true }); } };
$('form').onsubmit = async e => {
  e.preventDefault(); if (mode !== 'form') return;
  const text = clean($('wish').value).trim(), name = clean($('name').value).trim() || '이름 없는 팬';
  if (!text) { $('msg').textContent = '소원을 먼저 써 주세요.'; $('wish').focus(); return; }
  if (isBad(text) || isBad(name) || isBad(name + ' ' + text)) { $('msg').textContent = NO; return; }
  document.activeElement?.blur(); mode = 'busy';
  try { mine = await Store.add(text, name); }
  catch { mode = 'form'; $('msg').textContent = '지금은 띄울 수 없어요. 잠시 뒤 다시 눌러 주세요.'; return; }
  viewing(mine);
 
  scrollTo(0, 0); $('form').hidden = true; layout(); play(mine);
};
$('skip').onclick = () => mine && finish(mine);
$('ok').onclick = () => home(mine?.id);

// ---- 모두의 소원 ----
let sort = 'new', roll = 0; const strips = [];
function strip(s) {
  const { w, d, cv, over } = s, x = d.x; x.clearRect(0, 0, W, 28);
  const col = [AMBER, WHITE, GREEN][w.no % 3], n = width(w.text, 'B11');
  if (!over) put(d, w.text, W / 2, 2, 'B11', col, 'center');
  else { const p = calm ? 0 : Math.max(0, s.t - 14) % (n + 40); put(d, w.text, 3 - p, 2, 'B11', col); if (!calm) put(d, w.text, 3 - p + n + 40, 2, 'B11', col); }
  put(d, w.name, 6, 16, 'G9', DIM);
  const t = String(w.likes), tw = width(t, 'G9'), c = w.liked ? RED : '#8c3a2c'; put(d, t, W - 5 - tw, 16, 'G9', w.liked ? RED : '#c05a45');
  x.fillStyle = c; ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((l, r) => [...l].forEach((b, q) => b === '1' && x.fillRect(W - 15 - tw + q, 18 + r, 1, 1)));
  const k = cv.width / W, ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
  lit(ctx, d, (X, Y) => [(X + .5) * k, (Y + .5) * k], k * .48); bloom(ctx, cv, .4);
}
const seen = new IntersectionObserver(es => es.forEach(e => { const s = e.target._s; s.on = e.isIntersecting; if (s.on && !s.drawn) { s.drawn = true; strip(s); } }), { rootMargin: '200px' });
async function wall() {
  let ws = []; $('empty').textContent = '';
  try { ws = await load(true); if (!ws.length) $('empty').textContent = '아직 소원이 없어요. 첫 소원을 써 주세요!'; } catch { $('empty').textContent = '소원을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.'; }
  if (sort === 'like') ws.sort((a, b) => b.likes - a.likes);
  seen.disconnect(); strips.length = 0; $('list').textContent = '';
  ws.forEach((w, i) => {
    const li = document.createElement('li'), cv = document.createElement('canvas'), see = document.createElement('button'), like = document.createElement('button');
    li.style.backgroundImage = `url(assets/tier${i % 3}.jpg)`; cv.width = W * 7; cv.height = 28 * 7;
    const s = li._s = { w, cv, d: dots(W, 28), t: 0, over: width(w.text, 'B11') > W - 4 }; strips.push(s);
    see.className = 'see'; see.setAttribute('aria-label', `${w.name}의 소원: ${w.text}. 전광판에서 보기`);
    see.onclick = () => look(w);
    const mark = () => { like.setAttribute('aria-label', `좋아요 ${w.likes}개`); like.setAttribute('aria-pressed', w.liked); };
    like.className = 'like'; mark();
    like.onclick = async () => { if (like.disabled) return; like.disabled = true; try { Object.assign(w, await Store.like(w)); mark(); strip(s); } catch {} like.disabled = false; };
    li.append(cv, see, like); $('list').append(li); seen.observe(li);
  });
}
setInterval(() => { if (calm || $('wall').hidden || document.hidden) return; for (const s of strips) if (s.on && s.over) { s.t++; strip(s); } }, 90);
const leaveWall = () => { $('wall').hidden = true; park.hidden = false; scrollTo(0, 0); };
function look(w) { leaveWall(); layout(); run++; clearTimeout(timer); mine = w; card(w, w.mine ? '내 소원' : '모두의 소원', true); show('done'); viewing(w); }
const drop = document.createElement('button'); drop.className = 'sub'; drop.type = 'button'; drop.hidden = true; $('done').append(drop);
let act = 'drop';
function viewing(w) { act = w.mine ? 'drop' : Store.admin() ? 'erase' : 'report'; drop.textContent = { drop: '내 소원 내리기', erase: '소원 지우기', report: '신고하기' }[act]; drop.hidden = false; }
drop.onclick = () => {
  $('askT').textContent = act === 'report' ? '이 소원을 신고할까요? 내 화면에서 바로 사라지고, 신고가 모이면 모두에게 안 보여요.' : `"${mine.text}" 소원을 전광판에서 내릴까요?`;
  $('yes').textContent = act === 'report' ? '신고하기' : '내리기'; $('ask').showModal();
};
$('yes').onclick = async () => {
  try { await (act === 'report' ? Store.report(mine.id) : Store.remove(mine.id)); $('ask').close(); drop.hidden = true; home(); }
  catch { $('askT').textContent = act === 'erase' ? '지우지 못했어요. 관리 암호를 확인해 주세요.' : '지금은 할 수 없어요. 잠시 뒤 다시 눌러 주세요.'; }
};
$('no').onclick = () => $('ask').close();
document.querySelectorAll('[data-wall]').forEach(b => b.onclick = async () => { run++; clearTimeout(timer); clearFx(); mode = 'wall'; drop.hidden = true; await wall(); park.hidden = true; $('wall').hidden = false; scrollTo(0, 0); });
$('back').onclick = () => { leaveWall(); layout(); home(); };
document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { sort = b.dataset.s; document.querySelectorAll('[data-s]').forEach(q => q.setAttribute('aria-pressed', q === b)); wall(); });

// ---- 이미지로 보내기 ----
let blob = null;
$('share').onclick = async () => {
  card(mine, mine.mine ? '내 소원' : '모두의 소원', true);
  const c = document.createElement('canvas'), k = 1080 / 700, X = 1137, Y = 300, w = 700, h = 1000; c.width = w * k; c.height = h * k;
  const x = c.getContext('2d'); const q = bg.naturalHeight / G.h; x.drawImage(bg, (X - B.x) * q, Y * q, w * q, h * q, 0, 0, c.width, c.height);
  const g = document.createElement('canvas'); g.width = c.width; g.height = c.height; const gx = g.getContext('2d');
  lit(gx, board, (a, b) => { const p = hom((a + .5) / W, (b + .5) / H); return [(p[0] - X) * k, (p[1] - Y) * k]; }, 1.85 * k); bloom(gx, g);
  x.drawImage(g, 0, 0); $('shot').src = c.toDataURL('image/jpeg', .92);
  $('card').showModal(); blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92));
};
$('save').onclick = async () => {
  const p = $('card').querySelector('p'), file = new File([blob], 'wish.jpg', { type: 'image/jpeg' });
  try {
    if (dl) { await dl.save({ filename: 'wish.jpg', data: blob }); return; }
    if (navigator.canShare?.({ files: [file] })) { await navigator.share(Store.shared ? { files: [file], text: '소원 전광판 ' + location.origin + location.pathname } : { files: [file] }); return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  p.textContent = '위 이미지를 길게 눌러 저장해 주세요.';
};
$('close').onclick = () => $('card').close();
let dl = null; window.claude?.use?.('downloads').then(d => { dl = d; }).catch(() => {});

$('note').hidden = Store.shared;
// 주소 끝에 #manage를 붙이면 관리 암호를 넣는 창이 열린다
const manage = () => { if (location.hash === '#manage' && Store.shared) { $('pw').value = ''; $('pwMsg').textContent = ''; $('admin').showModal(); } };
$('pwForm').onsubmit = async e => {
  e.preventDefault(); const go = $('pwForm').querySelector('.go'); if (go.disabled) return;
  go.disabled = true; $('pwMsg').textContent = '';
  try {
    if (await Store.setAdmin($('pw').value.trim())) { $('admin').close(); history.replaceState(null, '', location.pathname); home(); }
    else { $('pwMsg').textContent = '암호를 다시 확인해 주세요.'; $('pw').select(); }
  } catch { $('pwMsg').textContent = '지금은 할 수 없어요. 잠시 뒤 다시 눌러 주세요.'; }
  go.disabled = false;
};
$('pwNo').onclick = () => $('admin').close();
addEventListener('hashchange', manage); manage();
addEventListener('resize', layout);
document.addEventListener('focusout', () => setTimeout(layout, 300));
Promise.all(['12px B11', '10px G9', '15px G14'].map(f => document.fonts.load(f, '소원0A'))).catch(() => {}).then(() => { layout(); home(); });
}
