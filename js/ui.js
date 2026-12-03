export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
export const fmtDate = (d, lang = document.documentElement.lang) => d ? new Date(d).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const IC = {
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z', play: 'M5 4v16l14-8z', code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4', globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  gift: 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7c-2-4-6-3-5 0 .5 1.5 5 0 5 0zM12 7c2-4 6-3 5 0-.5 1.5-5 0-5 0z',
  cup: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3', spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
  user: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM17 11l2 2 4-4', off: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2zM3 3l18 18',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 100-6 3 3 0 000 6z', arrow: 'M5 12h14M13 6l6 6-6 6', search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  book: 'M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5zM4 19.5V21h16', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z', flag: 'M4 22V4M4 4h13l-2 4 2 4H4', img: 'M3 5h18v14H3zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM21 16l-5-5-8 8',
  check: 'M5 12l5 5 9-10', menu: 'M4 7h16M4 12h16M4 17h16', plus: 'M12 5v14M5 12h14', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4', mail: 'M3 5h18v14H3zM3 7l9 6 9-6'
};
export const ic = (n) => `<svg class="i" data-n="${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
export const LOGO = '<svg viewBox="80 78 126 120" aria-hidden="true"><path fill="currentColor" transform="scale(0.99808556,1.0019181)" d="m 136.05804,107.72713 33.30558,75.52006 c 2.0559,4.66004 6.57888,7.67536 11.6501,7.67536 h 18.09192 c -5.34534,-1.78178 -7.5383,-5.61946 -10.41656,-12.19834 L 147.98226,85.934588 h -2.0559 z m -14.66542,83.19542 c -1.78178,-1.3706 -3.56356,-4.24886 -4.52298,-7.94948 0,0 -2.87826,-11.78716 4.52298,-40.70682 0,0 0,0 0,0 L 99.8742,180.78011 c -2.60414,4.24886 -6.71594,8.9089 -11.6501,10.14244 z"/></svg>';
let tt;
export function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('s'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('s'), 3200); }
let io;
export function reveal(root = document) {
  if (!('IntersectionObserver' in window)) { $$('.rv', root).forEach((e) => e.classList.add('in')); return; }
  io = io || new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$('.rv:not(.in)', root).forEach((e) => io.observe(e));
}
export function checkImage(file, maxMb = 5) {
  if (!file) return 'Choose an image.';
  if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) return 'Only PNG, JPG, WEBP or GIF images.';
  if (file.size > maxMb * 1024 * 1024) return 'Image must be under ' + maxMb + ' MB.';
  return '';
}
export function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, q = ''] = raw.split('?');
  return { parts: path.split('/').filter(Boolean), q: Object.fromEntries(new URLSearchParams(q)) };
}
