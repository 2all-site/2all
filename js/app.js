import { ready, api, initBackend } from './api.js';
import { t, setLang, getLang } from './i18n.js';
import * as V from './views.js';
import { $, $$, ic, LOGO, esc, toast, reveal, parseHash } from './ui.js';

const ctx = { user: null, profile: null, refresh: () => route(), reload: null };
const R = {
  '': V.home,
  talent: (p, q, c) => (p[1] ? V.talentDetail(p, q, c) : V.talentList(p, q, c)),
  jobs: (p, q, c) => (p[1] ? V.jobDetail(p, q, c) : V.jobsList(p, q, c)),
  post: V.postJob, messages: V.messages, learn: V.learn, signup: V.signup, login: V.login,
  parent: V.parent, account: V.account, terms: V.legal, privacy: V.legal
};
const ADULT_ONLY = ['talent', 'jobs', 'post', 'messages'];

async function reload() {
  if (!ready) return;
  const s = await api.session();
  ctx.user = s ? s.user : null; ctx.profile = null;
  if (ctx.user) {
    try {
      ctx.profile = await api.me();
      const raw = localStorage.getItem('pending_profile');
      if (!ctx.profile && raw) { try { await api.createProfile(JSON.parse(raw)); localStorage.removeItem('pending_profile'); ctx.profile = await api.me(); } catch (e) { toast(e.message); } }
    } catch (e) { /* profile unavailable */ }
  }
  chrome();
}
ctx.reload = reload;

const isDark = () => { const r = document.documentElement; return r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };

function chrome() {
  const p = ctx.profile, adult = V.isAdult(p), minor = !!p && p.age_group !== 'adult';
  const links = minor ? [['learn', 'nav_learn']] : [['talent', 'nav_talent'], ['jobs', 'nav_jobs']];
  if (adult) links.push(['messages', 'nav_messages']);
  if (adult && p.role === 'client') links.push(['post', 'nav_post']);
  const l = getLang();
  $('#nav').innerHTML = `<div class="w"><a class="lg" href="#/" aria-label="2ALL">${LOGO}2ALL</a>
<nav class="nl" id="nl" aria-label="Main">${links.map(([h, k]) => `<a href="#/${h}">${t(k)}</a>`).join('')}</nav><span class="sp"></span>
<button class="btn sm" id="lt">${l === 'ar' ? 'English' : 'العربية'}</button><button class="btn sm" id="tt" aria-label="Theme">${isDark() ? t('light') : t('dark')}</button>
${ctx.user ? `<a class="btn sm p" href="#/${p ? 'account' : 'signup'}">${esc(p ? p.display_name : t('join'))}</a>` : `<a class="btn sm" href="#/login">${t('login')}</a><a class="btn sm p" href="#/signup">${t('join')}</a>`}
<button class="btn sm mb" id="mn" aria-label="${t('menu')}" aria-expanded="false">${ic('menu')}</button></div>`;
  $('#lt').onclick = () => { setLang(l === 'ar' ? 'en' : 'ar'); chrome(); route(); };
  $('#tt').onclick = () => { const v = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = v; try { localStorage.setItem('t', v); } catch (e) { /* ignore */ } chrome(); };
  $('#mn').onclick = () => { const o = $('#nl').classList.toggle('open'); $('#mn').setAttribute('aria-expanded', o); };
  $$('#nl a').forEach((a) => a.addEventListener('click', () => $('#nl').classList.remove('open')));
  $('#foot').innerHTML = `<div class="w"><div class="fg"><div><span class="lg" style="font-size:22px">${LOGO}2ALL</span><p class="mu" style="max-width:34ch;margin:12px 0 0">${t('ft')}</p></div>
<div><h4>${t('f_explore')}</h4><a href="#/talent">${t('nav_talent')}</a><a href="#/jobs">${t('nav_jobs')}</a><a href="#/">${t('nav_home')}</a></div>
<div><h4>${t('f_legal')}</h4><a href="#/terms">${t('terms')}</a><a href="#/privacy">${t('privacy')}</a></div></div><div class="fb"><span>© ${new Date().getFullYear()} 2ALL</span><span>${t('ft2')}</span></div></div>`;
  $$('#nl a').forEach((a) => { if (a.getAttribute('href') === location.hash.split('?')[0]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}

let tok = 0, last = '';
async function route() {
  const my = ++tok; V.cleanup();
  const main = $('#main'); const { parts, q } = parseHash(); const name = parts[0] || '';
  if (!ready) { main.innerHTML = V.setup().html; return; }
  if (ctx.profile && ctx.profile.age_group !== 'adult' && ADULT_ONLY.includes(name)) { location.hash = '#/learn'; return; }
  let res;
  try { main.setAttribute('aria-busy', 'true'); res = await (R[name] || V.notFound)(parts, q, ctx); }
  catch (e) { res = { html: `<div class="page"><div class="w"><div class="empty"><h3>${t('err_generic')}</h3><p class="mu">${esc(e.message || '')}</p><button class="btn p" onclick="location.reload()">${t('retry')}</button></div></div></div>` }; }
  if (my !== tok) return;
  main.removeAttribute('aria-busy');
  if (res.redirect) { location.hash = res.redirect; return; }
  main.innerHTML = res.html;
  const key = location.hash.split('?')[0];
  if (key !== last) { scrollTo(0, 0); last = key; }
  try { if (res.mount) await res.mount(main); } catch (e) { console.error(e); }
  reveal(main); chrome();
}

addEventListener('scroll', () => { const h = document.documentElement; $('#pg').style.transform = `scaleX(${h.scrollTop / (h.scrollHeight - h.clientHeight || 1)})`; }, { passive: true });
addEventListener('hashchange', route);
(async () => {
  window.__ok = true; clearTimeout(window.__boot);
  chrome();
  if (ready) {
    try { await initBackend(); } catch (e) { $('#main').innerHTML = `<div class="page"><div class="w"><div class="empty"><h3>${t('err_generic')}</h3><p class="mu">${t('lib_err')}</p><button class="btn p" onclick="location.reload()">${t('retry')}</button></div></div></div>`; return; }
    await reload(); api.onAuth(() => { reload(); });
  }
  route();
})();
