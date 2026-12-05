const root = document.documentElement;
root.classList.add('js');

// 언어 전환
function setLang(l) {
  root.dataset.lang = l; root.lang = l;
  const title = document.querySelector('title');
  document.title = title.dataset[l];
  document.querySelectorAll('img[data-en]').forEach(i => {
    if (!i.dataset.ko) i.dataset.ko = i.alt;
    i.alt = l === 'en' ? i.dataset.en : i.dataset.ko;
  });
  try { localStorage.setItem('lang', l); } catch (e) {}
  // 파일로 직접 열어도 언어가 유지되도록 내부 링크에 표시
  document.querySelectorAll('a[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (!/^[a-z0-9-]+\.html/.test(h)) return;
    const [path, hash] = h.split('#'), base = path.split('?')[0];
    a.setAttribute('href', base + (l === 'en' ? '?lang=en' : '') + (hash ? '#' + hash : ''));
  });
}
setLang(root.dataset.lang);
document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => {
  setLang(b.dataset.set);
  if (new URLSearchParams(location.search).has('lang')) history.replaceState(null, '', location.pathname + location.hash);
}));

const btn = document.getElementById('menuBtn'), menu = document.getElementById('menu'), nav = document.getElementById('nav');
const setMenu = open => { menu.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); };
btn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
const onScroll = () => nav.classList.toggle('on', scrollY > 30);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// 개강·종강 날짜에 따라 모집 상태 문구를 바꾼다
const status = document.getElementById('status');
if (status) {
  const now = new Date();
  const label = (ko, en) => { status.querySelector('.l-ko').textContent = ko; status.querySelector('.l-en').textContent = en; };
  if (now >= new Date('2027-02-18T00:00:00+09:00')) label('종료 · 2026 겨울학기', 'Ended · Winter 2026');
  else if (now >= new Date('2026-12-23T00:00:00+09:00')) label('진행 중 · 2026 겨울학기', 'In session · Winter 2026');
}

const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -4% 0px' });
  reveals.forEach(el => io.observe(el));
} else reveals.forEach(el => el.classList.add('in'));

document.querySelectorAll('.show-all').forEach(b => b.addEventListener('click', () => {
  b.closest('.gwrap').classList.add('all'); b.parentElement.remove();
}));

// 가로 스크롤 영역: 마우스로 끌기
let drag = null, moved = false;
document.querySelectorAll('.rail,.strip').forEach(r => r.addEventListener('pointerdown', e => {
  moved = false;
  if (e.pointerType === 'mouse') drag = { r, x: e.clientX, left: r.scrollLeft };
}));
addEventListener('pointermove', e => {
  if (!drag) return;
  if (Math.abs(e.clientX - drag.x) > 5) { moved = true; drag.r.classList.add('drag'); }
  drag.r.scrollLeft = drag.left - (e.clientX - drag.x);
});
addEventListener('pointerup', () => { if (drag) drag.r.classList.remove('drag'); drag = null; });
document.addEventListener('dragstart', e => { if (e.target.closest('.rail,.strip')) e.preventDefault(); });

// 라이트박스: 같은 묶음 안에서 넘긴다
const lb = document.getElementById('lightbox'), big = lb.querySelector('img'), count = lb.querySelector('.lb-count');
let set = [], idx = 0, opener = null;
function show(i) {
  idx = (i + set.length) % set.length;
  big.src = set[idx].dataset.full || set[idx].src; big.alt = set[idx].alt;
  count.textContent = (idx + 1) + ' / ' + set.length;
}
function close() { lb.hidden = true; document.body.style.overflow = ''; opener && opener.focus({ preventScroll: true }); }
function open(im) {
  const scope = im.closest('.gwrap,.project,section') || document;
  set = [...scope.querySelectorAll('img[data-zoom]')]; opener = im;
  show(set.indexOf(im)); lb.hidden = false; document.body.style.overflow = 'hidden'; lb.querySelector('.lb-close').focus();
}
document.querySelectorAll('img[data-zoom]').forEach(im => {
  im.tabIndex = 0;
  im.addEventListener('click', () => { if (!(moved && im.closest('.rail,.strip'))) open(im); });
  im.addEventListener('keydown', e => { if (e.key === 'Enter') open(im); });
});
lb.querySelector('.lb-close').addEventListener('click', close);
lb.querySelector('.lb-prev').addEventListener('click', () => show(idx - 1));
lb.querySelector('.lb-next').addEventListener('click', () => show(idx + 1));
lb.addEventListener('click', e => { if (e.target === lb) close(); });
addEventListener('keydown', e => {
  if (lb.hidden) return;
  if (e.key === 'Escape') close();
  if (e.key === 'ArrowLeft') show(idx - 1);
  if (e.key === 'ArrowRight') show(idx + 1);
});
let tx = null;
lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
lb.addEventListener('touchend', e => { if (tx === null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) show(idx + (d < 0 ? 1 : -1)); tx = null; });

// 포트폴리오: 주제별 / 연도별 전환
const views = document.querySelectorAll('[data-view]');
if (views.length) {
  const pick = v => {
    views.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
    document.querySelectorAll('.pf-view').forEach(s => { s.hidden = s.id !== 'view-' + v; });
  };
  views.forEach(b => b.addEventListener('click', () => { pick(b.dataset.view); history.replaceState(null, '', location.search + (b.dataset.view === 'year' ? '#year' : '#theme')); }));
  const h = location.hash.slice(1);
  pick(h === 'year' || /^y\d{4}$/.test(h) ? 'year' : 'theme');
  if (/^[ty]/.test(h)) { const el = document.getElementById(h); if (el) el.scrollIntoView(); }
}
// 작업물은 보기 전용: 이미지 우클릭 저장과 끌어가기를 막는다
['contextmenu', 'dragstart'].forEach(ev => document.addEventListener(ev, e => { if (e.target.closest('img,.lightbox')) e.preventDefault(); }));

document.querySelectorAll('.print-cv').forEach(b => b.addEventListener('click', () => print()));

// 맨 위로
const top_ = document.querySelector('.to-top');
if (top_) {
  addEventListener('scroll', () => { top_.hidden = scrollY < innerHeight * 1.5; }, { passive: true });
  top_.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
}
