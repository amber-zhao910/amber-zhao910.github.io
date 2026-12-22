const svg = document.getElementById('name'); 
const body = document.body;
const groups = [...svg.querySelectorAll('.s')]; 
const MAIN = 'path:not(.hit):not(.wc)';

const under = document.createElementNS('http://www.w3.org/2000/svg', 'g');
under.setAttribute('class', 'under');
svg.insertBefore(under, svg.querySelector('.s'));

groups.forEach((g, i) => {
  g.style.setProperty('--i', i);
  const s  = { page: g.dataset.page };
  const id = g.dataset.id || ('s' + i); 

  g.querySelectorAll('path,line,polyline,polygon,rect,circle,ellipse').forEach(el => {
    if (el.tagName === 'path') el.setAttribute('pathLength', 1);

    // hit
    const h = el.cloneNode();
    ['id', 'class', 'style', 'pathLength'].forEach(a => h.removeAttribute(a));
    h.setAttribute('class', 'hit');
    g.appendChild(h);
  });

  //water color bleed (stroke in layer behind)
  const ub = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  ub.setAttribute('class', 'ub');
  g.querySelectorAll(MAIN).forEach(el => ['wc wc1', 'wc wc2'].forEach(cls => {
    const x = el.cloneNode();
    ['id', 'class', 'style', 'pathLength'].forEach(a => x.removeAttribute(a));
    x.setAttribute('class', cls);
    if (cls.includes('wc1')) x.setAttribute('filter', 'url(#wcBlurA)');
    if (cls.includes('wc2')) x.setAttribute('filter', 'url(#wcBlurB)');
    ub.appendChild(x);
  }));
  under.appendChild(ub);
  g._ub = ub;

  g.addEventListener('mouseenter', () => hover(s, i, g));
  g.addEventListener('mouseleave', () => unhover(g));
  g.addEventListener('click', () => {
    if (s.page) { mark(id); openPage(s.page, g); }
    else toast('This stroke’s memories are coming soon.');
  });
});

groups.filter(g => g.dataset.page).forEach(g => svg.appendChild(g));

// mini map
const miniSvg = document.querySelector('#mini svg');
const miniPath = {};
groups.forEach(g => {
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', g.querySelector(MAIN).getAttribute('d'));
  if (g.dataset.page) p.setAttribute('class', 'open');
  miniSvg.appendChild(p);
  miniPath[g.dataset.id] = p;
});

// stroke click after animation
setTimeout(() => body.classList.add('ready'), 300 + groups.length * 280 + 800);

// memory
const visited = new Set();
const mark = id => visited.add(id);

// Fade out
function applyVisited() {
  visited.forEach(id => {
    const g = svg.querySelector('.s[data-id="' + id + '"]');
    if (g) { g.classList.remove('on'); g._ub.classList.remove('on'); g.classList.add('gone'); }
    if (miniPath[id]) miniPath[id].setAttribute('class', 'done');
  });
}

// hovering over strokes 
let ac; 
const pent = [0, 2, 4, 7, 9]; 

function pluck(i) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain();
    const n = pent[i % 5] + 12 * Math.floor(i / 5); 
    o.type = 'sine';
    o.frequency.value = 261.63 * Math.pow(2, n / 12); 
    g.gain.setValueAtTime(0, ac.currentTime);  
    g.gain.linearRampToValueAtTime(.12, ac.currentTime + .02);
    g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + 1.6);
    o.connect(g).connect(ac.destination);
    o.start(); o.stop(ac.currentTime + 1.7);
  } catch {}
}

['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {}
}, { once: true, passive: true }));

const cap = document.getElementById('cap');
const bleed = document.getElementById('bleed');

function capOn(g) {
  const r = g.getBoundingClientRect(), n = svg.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  bleed.style.setProperty('--x', x + 'px'); bleed.style.setProperty('--y', y + 'px');
  bleed.classList.add('on'); body.classList.add('bleeding');
  if (!g.dataset.cap) { cap.innerHTML = '<p></p>'; return; }
  const right = x > n.left + n.width / 2;
  cap.className = right ? 'r' : 'l';
  const p = cap.querySelector('p');
  p.textContent = g.dataset.cap;
  p.style.left = (right ? n.right + 24 : n.left - 24) + 'px';
  p.style.top = y + 'px';
}
function capOff() { bleed.classList.remove('on'); body.classList.remove('bleeding'); }

function hover(s, i, g) {
  if (body.classList.contains('about')) return;
  g.classList.add('on'); g._ub.classList.add('on');
  capOn(g);
  pluck(i);
}
function unhover(g) {
  g.classList.remove('on'); g._ub.classList.remove('on');
  capOff();
}

const pageVideo = document.getElementById('pageVideo');     
let audioOK = false;                                         

['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => {
  audioOK = true;            
  if (pageVideo) pageVideo.muted = false;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {}
}, { once: true, passive: true }));

/* intro text */
const label = document.getElementById('label');

function toggleAbout(on) {
  body.classList.toggle('about', on);
  label.setAttribute('aria-expanded', on); 
  pluck(0);
}
label.onclick = () => toggleAbout(!body.classList.contains('about'));
document.getElementById('remember').onclick = () => toggleAbout(false); 


const hint  = document.getElementById('hint');
function go(p) { location.hash = p; }                       
function makeScene(cfg) {
  const el    = document.getElementById(cfg.section);       
  const track = document.getElementById(cfg.track);        
  const trail = document.getElementById(cfg.trail);         
  const tip   = document.getElementById(cfg.tip);         
  const grad  = document.getElementById(cfg.grad);         
  const horiz = cfg.axis === 'x';                           
  const A = horiz ? 'x' : 'y';                             
  const L = trail.getTotalLength();

  function lenAt(v) {
    let lo = 0, hi = L;
    for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; trail.getPointAtLength(m)[A] > v ? lo = m : hi = m; }
    return lo;
  }
  const F1 = lenAt(cfg.firstEnd) / L;
  const A0 = F1 * .45;
  const START_C = trail.getPointAtLength(F1 * L)[A];
  const END_C = trail.getPointAtLength(L)[A];
  let retracting = false;

  const maxScroll = () => Math.max(1, horiz ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight);
  const pos = () => horiz ? el.scrollLeft : el.scrollTop;
  const toStart = () => { if (horiz) el.scrollLeft = el.scrollWidth; else el.scrollTop = el.scrollHeight; };

  function draw(f, a = 0, glow = false) {
    trail.style.strokeDasharray = `${f - a} 2`;
    trail.style.strokeDashoffset = -a;
    const pa = trail.getPointAtLength(a * L), pf = trail.getPointAtLength(f * L);
    if (horiz) { grad.setAttribute('x1', pa.x); grad.setAttribute('x2', pa.x - cfg.fade); }
    else       { grad.setAttribute('y1', pa.y); grad.setAttribute('y2', pa.y - cfg.fade); }
    tip.setAttribute('transform', `translate(${pf.x} ${pf.y})`);
    tip.style.opacity = glow ? 1 : 0;
  }

  function update() {
    const max = maxScroll();
    const started = pos() < max - 4;
    const s = pos() / max;
    const f = started ? Math.max(F1, lenAt(END_C + (START_C - END_C) * s) / L) : F1;
    if (!retracting) draw(f, A0, !started);

    hint.classList.toggle('gone', pos() < max - 120);

    const vw = el.clientWidth, vh = el.clientHeight;
    track.querySelectorAll('.ph,.note').forEach(n => {
      const r = n.getBoundingClientRect();
      const visible = horiz ? (r.left < vw * .95 && r.right > vw * .05) : (r.top < vh * .85 && r.bottom > vh * .05);
      if (visible) n.classList.add('in');
    });
  }
  el.addEventListener('scroll', update, { passive: true });

  if (horiz) el.addEventListener('wheel', e => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { el.scrollLeft -= e.deltaY; e.preventDefault(); }
  }, { passive: false });

  function enter() {
    requestAnimationFrame(() => { toStart(); update(); });
  }

  function openFrom(g, done) {
    toStart();
    const tr = track.getBoundingClientRect();
    const T = { x: tr.left + tr.width * cfg.start.x / cfg.W, y: tr.top + tr.height * cfg.start.y / cfg.H };

    const path = g.querySelector(MAIN);
    const anchor = path.getPointAtLength(cfg.from === 'start' ? 0 : path.getTotalLength());
    const P = new DOMPoint(anchor.x, anchor.y).matrixTransform(svg.getScreenCTM());
    const r = svg.getBoundingClientRect();
    const SCALE = cfg.K * (tr.width / cfg.W) / (r.height / 200);
    const tw = parseFloat(getComputedStyle(trail).strokeWidth);

    svg.style.transformOrigin = `${P.x - r.left}px ${P.y - r.top}px`;
    capOff();
    g.classList.add('keep');
    body.classList.add('leaving');
    requestAnimationFrame(() => {
      g.style.strokeWidth = (tw / cfg.K).toFixed(3);
      svg.style.transform = `translate(${T.x - P.x}px, ${T.y - P.y}px) rotate(-${cfg.ANGLE}deg) scale(${SCALE})`;
    });

    setTimeout(() => {
      el.style.transition = 'opacity .3s, visibility .3s';
      trail.style.transition = 'none';
      retracting = true;
      draw(F1, 0, false);
      go(cfg.hash);
    }, 750);

    setTimeout(() => body.classList.add('handoff'), 800);

    setTimeout(() => {
      const t0 = performance.now(), dur = 900;
      (function step(now) {
        const k = Math.min(1, (now - t0) / dur);
        const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        draw(F1, A0 * e, true);
        if (k < 1) requestAnimationFrame(step); else retracting = false;
      })(t0);
    }, 950);

    setTimeout(() => {
      svg.style.transition = 'none'; g.style.transition = 'none';
      svg.style.transform = ''; g.style.strokeWidth = '';
      body.classList.remove('leaving', 'handoff'); g.classList.remove('keep');
      el.style.transition = '';
      svg.getBoundingClientRect();
      svg.style.transition = ''; g.style.transition = '';
      done();
    }, 2000);
  }

  return { update, enter, openFrom, hint: cfg.hint };
}


// transition
const SCENES = {
  walk: makeScene({
    hash: 'walk', section: 'walk', track: 'track', trail: 'trail', tip: 'tip', grad: 'tailFade',
    axis: 'y', W: 1000, H: 1810, start: { x: 80, y: 1770 }, firstEnd: 1446.5,
    ANGLE: 25, K: 5, fade: 120, hint: 'SCROLL UP ↑'
  }),
  birthday: makeScene({
    hash: 'birthday', section: 'birthday', track: 'htrack', trail: 'trailB', tip: 'tipB', grad: 'tailFadeB',
    axis: 'x', W: 2700, H: 1000, start: { x: 2560, y: 380 }, firstEnd: 2280, from: 'start',
    ANGLE: 0, K: 5, fade: 150, hint: 'SCROLL ←'
  })
};

let busy = false;
function openPage(page, g) {
  const scene = SCENES[page];
  if (!scene) { go(page); return; }
  if (busy) return;
  busy = true;
  scene.openFrom(g, () => { busy = false; });
}

if (pageVideo) {
  const tile = pageVideo.closest('.ph');
  pageVideo.volume = .9;
  const playIt = () => {
    pageVideo.muted = !audioOK;
    const p = pageVideo.play();
    if (p) p.catch(() => { pageVideo.muted = true; pageVideo.play().catch(() => {}); });
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && body.classList.contains('birthday')) playIt(); else pageVideo.pause();
  }, { root: document.getElementById('birthday'), threshold: .6 }).observe(tile);
  tile.addEventListener('click', () => { if (pageVideo.paused) playIt(); else pageVideo.pause(); });
  pageVideo.addEventListener('play',  () => tile.classList.remove('paused'));
  pageVideo.addEventListener('pause', () => tile.classList.add('paused'));
}

function route() {
  const page = location.hash.slice(1);
  const scene = SCENES[page];
  if (!scene) setTimeout(applyVisited, 900);
  for (const name in SCENES) body.classList.toggle(name, name === page);
  hint.style.display = scene ? '' : 'none';
  if (pageVideo && page !== 'birthday') pageVideo.pause();
  if (scene) { hint.textContent = scene.hint; scene.enter(); }
  }
addEventListener('hashchange', route);  

// Three ways back to the main page
document.getElementById('back').onclick  = () => { location.hash = ''; };   // corner icon
document.getElementById('fback').onclick = () => { location.hash = ''; };   // floating arrow

addEventListener('resize', () => { const s = SCENES[location.hash.slice(1)]; if (s) s.update(); });

let tt;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('show'), 2200);
}

route();   