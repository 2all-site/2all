import { api } from './api.js';
import { t, pick, getLang } from './i18n.js';
import { $, $$, esc, ic, toast, debounce, fmtDate, checkImage } from './ui.js';

const CATS = ['design', 'edit', 'code'];
const cname = (c) => t('cat_' + c);
const cico = (c) => (c === 'edit' ? 'play' : c === 'code' ? 'code' : 'pen');
export const isAdult = (p) => !!p && p.age_group === 'adult' && p.status === 'active';
const av = (n, c = '') => `<div class="av ${c}" aria-hidden="true">${esc((n || '?').trim().charAt(0).toUpperCase())}</div>`;
const empty = (h, p, cta = '') => `<div class="empty"><div class="ei">${ic('spark')}</div><h3>${h}</h3><p class="mu">${p}</p>${cta}</div>`;
const sk = (n) => Array.from({ length: n }, () => '<div class="sk"></div>').join('');
const errMsg = (e) => (e && e.message) || t('err_generic');
const ageOf = (iso) => { const b = new Date(iso), n = new Date(); let a = n.getFullYear() - b.getFullYear(); const m = n.getMonth() - b.getMonth(); if (m < 0 || (m === 0 && n.getDate() < b.getDate())) a--; return a; };
const redirect = (h) => ({ redirect: h });
const page = (inner) => ({ html: `<div class="page"><div class="w">${inner}</div></div>` });
function dlg(html) { const d = document.createElement('dialog'); d.innerHTML = html; document.body.appendChild(d); d.addEventListener('close', () => d.remove()); d.showModal(); return d; }
const closeBtn = () => `<button type="button" class="btn g" data-close>${t('cancel')}</button>`;
function lock(ctx) {
  if (!ctx.user) return page(`<div class="card1 cd" style="text-align:center"><h1>${t('join_cont')}</h1><p class="mu">${t('join_cont_p')}</p><a class="btn p" href="#/signup">${t('join')}</a></div>`);
  return page(`<div class="card1 cd" style="text-align:center"><h1>${t('lock_h')}</h1><p class="mu">${t('lock_p')}</p><a class="btn p" href="#/learn">${t('nav_learn')}</a></div>`);
}
function canAct(ctx) {
  if (!ctx.user) { location.hash = '#/signup'; return false; }
  if (!isAdult(ctx.profile)) { toast(t('lock_toast')); return false; }
  return true;
}
let off = null;
export function cleanup() { if (off) { off(); off = null; } }

/* ---------------- cards ---------------- */
const talentCard = (p) => `<a class="cd tc rv" href="#/talent/${p.id}"><div class="cv"></div><div class="bd">${av(p.display_name)}<div class="nm"><b>${esc(p.display_name)}</b><div class="mu sm">${esc(p.headline || '')}</div></div><div>${(p.skills || []).slice(0, 3).map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div><span class="btn full">${t('view_profile')}</span></div></a>`;
const jobRow = (j) => `<a class="cd job rv" href="#/jobs/${j.id}"><span class="ic">${ic(cico(j.category))}</span><div class="t"><b>${esc(j.title)}</b><span class="mu sm">${cname(j.category)} · ${t('remote')} · ${fmtDate(j.created_at)}</span></div><span class="btn sm">${t('view')}${ic('arrow')}</span></a>`;
const noTalent = () => empty(t('no_talent_h'), t('no_talent_p'), `<a class="btn p" href="#/signup">${t('join')}</a>`);
const noJobs = () => empty(t('no_jobs_h'), t('no_jobs_p'), `<a class="btn p" href="#/signup">${t('join')}</a>`);

/* ---------------- home ---------------- */
export async function home() {
  const trust = [['gift', 'tr1'], ['shield', 'tr2'], ['globe', 'tr3'], ['cup', 'tr4']].map(([i, k]) => `<div class="ti"><span class="ic">${ic(i)}</span><div><b>${t(k)}</b><span class="d">${t(k + 'd')}</span></div></div>`).join('');
  const cats = CATS.map((c, n) => `<a class="cd cat rv" style="--d:${n * 0.1}s" href="#/talent?cat=${c}"><div class="ic">${ic(cico(c))}</div><h3>${cname(c)}</h3><p class="mu" style="margin:0">${t('cat_' + c + '_d')}</p></a>`).join('');
  const steps = [['user', 1], ['search', 2], ['star', 3]].map(([i, n]) => `<div class="cd rv" style="--d:${n * 0.1}s"><div class="num"><span>${ic(i)}</span><b>0${n}</b></div><h3>${t('how' + n)}</h3><p class="mu" style="margin:0">${t('how' + n + 'd')}</p></div>`).join('');
  const feat = [['spark', 1], ['eye', 2], ['cup', 3]].map(([i, n]) => `<li><span class="ic">${ic(i)}</span><div><b>${t('lf' + n)}</b><span>${t('lf' + n + 'd')}</span></div></li>`).join('');
  const tiers = [['11–15', 'tier1', 'book'], ['16–17', 'tier2', 'cup'], ['18+', 'tier3', 'star']].map(([a, k, i], n) => `<div class="cd tier rv" style="--d:${n * 0.12}s"><span class="ic">${ic(i)}</span><div class="ag">${a}</div><h3>${t(k)}</h3><p class="mu" style="margin:0">${t(k + 'd')}</p></div>`).join('');
  const safe = [['user', 'sf1'], ['off', 'sf2'], ['shield', 'sf3'], ['eye', 'sf4']].map(([i, k]) => `<div>${ic(i)}${t(k)}</div>`).join('');
  const faq = [1, 2, 3, 4].map((n) => `<details><summary>${t('q' + n)}</summary><p>${t('a' + n)}</p></details>`).join('');
  const tools = ['Figma', 'React', 'Premiere', 'Python', 'After Effects', 'Illustrator', 'Node.js', 'Flutter', 'Blender', 'Photoshop'];
  const html = `
<section class="hero" aria-labelledby="h1"><div class="bl a"></div><div class="bl b"></div><div class="w hg"><div>
<h1 id="h1">${t('hero_html')}</h1><p class="hp">${t('hero_p')}</p>
<form class="sb" id="hs" role="search"><select id="hc" aria-label="${t('category')}"><option value="">${t('all')}</option>${CATS.map((c) => `<option value="${c}">${cname(c)}</option>`).join('')}</select><input id="hq" type="search" placeholder="${t('search_ph')}" aria-label="${t('search_ph')}"><button class="btn p">${t('search')}</button></form></div>
<div class="mk" aria-hidden="true"><div class="win"><div class="bar"><i></i><i></i><i></i></div><div class="bd"><div class="row">${av('2')}<div><b>${t('mk1')}</b><small>${t('mk1d')}</small></div></div><div class="row"><span class="ic">${ic('pen')}</span><div><b>${t('mk2')}</b><small>${t('mk2d')}</small></div></div><div class="row" style="display:block"><b>${t('mk3')}</b><small>${t('mk3d')}</small><div class="pr"><i></i></div></div></div></div></div></div></section>
<div class="trust"><div class="w">${trust}</div></div>
<div class="mq" dir="ltr" aria-hidden="true"><i>${tools.concat(tools).map((s) => `<span>${s}</span>`).join('')}</i></div>
<section class="sec"><div class="w"><div class="eb rv">${t('e_fields')}</div><h2 class="t rv">${t('cat_h')}</h2><p class="sub rv">${t('cat_p')}</p><div class="gr">${cats}</div></div></section>
<section class="sec alt"><div class="w"><div class="eb rv">${t('e_talent')}</div><h2 class="t rv">${t('talent_h')}</h2><p class="sub rv">${t('talent_p')}</p><div class="gr" id="hT">${sk(3)}</div><p style="margin-top:26px"><a class="btn" href="#/talent">${t('see_all')}${ic('arrow')}</a></p></div></section>
<section class="sec"><div class="w"><div class="eb rv">${t('e_jobs')}</div><h2 class="t rv">${t('jobs_h')}</h2><p class="sub rv">${t('jobs_p')}</p><div id="hJ">${sk(2)}</div><p style="margin-top:20px"><a class="btn" href="#/jobs">${t('see_all')}${ic('arrow')}</a></p></div></section>
<section class="sec alt"><div class="w"><div class="eb rv">${t('e_how')}</div><h2 class="t rv">${t('how_h')}</h2><p class="sub rv">${t('how_p')}</p><div class="st3">${steps}</div></div></section>
<section class="sec"><div class="w two"><div class="rv"><div class="eb">${t('e_learn')}</div><h2 class="t">${t('learn_h')}</h2><p class="sub" style="margin-bottom:0">${t('learn_p')}</p><ul class="fl">${feat}</ul></div><div class="cd rv"><h2>${t('learn_card_h')}</h2><p class="mu">${t('learn_card_p')}</p><a class="btn p" href="#/signup">${t('join')}</a></div></div></section>
<section class="sec alt" id="spaces"><div class="w"><div class="eb rv">${t('e_all')}</div><h2 class="t rv">${t('spaces_h')}</h2><p class="sub rv">${t('spaces_p')}</p><div class="gr">${tiers}</div><div class="pg4 rv">${safe}</div></div></section>
<section class="sec"><div class="w" style="max-width:800px"><div class="eb rv">${t('e_faq')}</div><h2 class="t rv" style="margin-bottom:30px">${t('faq_h')}</h2><div class="rv">${faq}</div></div></section>
<section style="padding-bottom:88px"><div class="w"><div class="cta rv"><h2>${t('cta_h')}</h2><p>${t('cta_p')}</p><a class="btn" href="#/signup">${t('join')}</a></div></div></section>`;
  return {
    html,
    mount: async (root) => {
      $('#hs', root).onsubmit = (e) => { e.preventDefault(); location.hash = `#/talent?cat=${$('#hc').value}&q=${encodeURIComponent($('#hq').value.trim())}`; };
      try { const [tl, jb] = await Promise.all([api.talent({ limit: 3 }), api.jobs({ limit: 3 })]); $('#hT').innerHTML = tl.length ? tl.map(talentCard).join('') : `<div style="grid-column:1/-1">${noTalent()}</div>`; $('#hJ').innerHTML = jb.length ? jb.map(jobRow).join('') : noJobs(); }
      catch (e) { $('#hT').innerHTML = $('#hJ').innerHTML = `<p class="err">${esc(errMsg(e))}</p>`; }
      $$('.rv', root).forEach((el) => el.classList.add('in'));
    }
  };
}

/* ---------------- talent ---------------- */
export async function talentList(parts, q) {
  let cat = q.cat || '', term = q.q || '';
  const html = `<h1>${t('talent_h')}</h1><p class="mu" style="margin:0 0 24px">${t('talent_p')}</p>
<div class="chips" id="ch"></div><input id="sq" type="search" value="${esc(term)}" placeholder="${t('search_ph')}" aria-label="${t('search_ph')}" style="max-width:420px;margin-bottom:24px"><div class="gr" id="tl"></div>`;
  return {
    ...page(html),
    mount: (root) => {
      const chips = () => { $('#ch', root).innerHTML = ['', ...CATS].map((c) => `<button class="chip" data-c="${c}" aria-pressed="${c === cat}">${c ? cname(c) : t('all')}</button>`).join(''); $$('.chip', root).forEach((b) => (b.onclick = () => { cat = b.dataset.c; chips(); load(); })); };
      const load = async () => { $('#tl', root).innerHTML = sk(3); try { const r = await api.talent({ cat, q: term }); $('#tl', root).innerHTML = r.length ? r.map(talentCard).join('') : `<div style="grid-column:1/-1">${noTalent()}</div>`; $$('.rv', root).forEach((e) => e.classList.add('in')); } catch (e) { $('#tl', root).innerHTML = `<p class="err">${esc(errMsg(e))}</p>`; } };
      $('#sq', root).oninput = debounce((e) => { term = e.target.value.trim(); load(); });
      chips(); load();
    }
  };
}

export async function talentDetail(parts, q, ctx) {
  const id = parts[1];
  const [p, port, rvs] = await Promise.all([api.talentOne(id), api.portfolio(id), api.reviews(id)]);
  if (!p) return page(empty(t('nf_h'), t('nf_p'), `<a class="btn p" href="#/talent">${t('nav_talent')}</a>`));
  const own = ctx.user && ctx.user.id === p.id;
  const svcs = Array.isArray(p.services) ? p.services : [];
  const avg = rvs.length ? (rvs.reduce((a, r) => a + r.rating, 0) / rvs.length).toFixed(1) : null;
  const html = `<div class="g2"><div class="col"><div class="cd ph"><div class="cv"></div>${av(p.display_name, 'l')}
<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px"><div><h1 style="font-size:28px;margin:0">${esc(p.display_name)}</h1><div class="mu">${esc(p.headline || '')}</div></div>${p.category ? `<span class="chip2">${cname(p.category)}</span>` : ''}</div>
${own ? `<div style="margin-top:16px"><a class="btn" href="#/account">${t('edit_profile')}</a></div>` : `<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><button class="btn p" data-act="msg">${t('message')}</button><button class="btn" data-act="req">${t('request_service')}</button></div>`}</div>
<div class="cd"><h2>${t('about')}</h2><p style="margin:0 0 12px;white-space:pre-wrap">${esc(p.bio || t('no_bio'))}</p>${(p.skills || []).map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</div>
<div class="cd"><h2>${t('portfolio')}</h2>${port.length ? `<div class="pt">${port.map((i) => `<img loading="lazy" src="${esc(api.publicUrl(i.image_path))}" alt="${esc(i.title || '')}">`).join('')}</div>` : `<p class="mu" style="margin:0">${t('no_portfolio')}</p>`}</div></div>
<div class="col"><div class="cd"><h2>${t('services')}</h2>${svcs.length ? svcs.map((s) => `<div class="sv"><div><b>${esc(s.title)}</b>${s.days ? `<div class="mu sm">${t('delivery')}: ${esc(s.days)} ${t('days')}</div>` : ''}</div></div>`).join('') : `<p class="mu" style="margin:0">${t('no_services')}</p>`}</div>
<div class="cd"><h2>${t('reviews')}${avg ? ` <span class="stars">★</span> ${avg}` : ''}</h2>${rvs.length ? rvs.map((r) => `<div class="rvw"><span class="stars">${'★'.repeat(r.rating)}</span><div>${esc(r.comment || '')}</div></div>`).join('') : `<p class="mu" style="margin:0">${t('no_reviews')}</p>`}${!own && isAdult(ctx.profile) ? `<button class="btn sm" data-act="rev" style="margin-top:14px">${t('leave_review')}</button>` : ''}</div></div></div>`;
  return {
    ...page(html),
    mount: (root) => {
      $$('[data-act]', root).forEach((b) => (b.onclick = async () => {
        if (!canAct(ctx)) return;
        const act = b.dataset.act;
        if (act === 'msg') { try { const th = await api.openThread(p.id); location.hash = '#/messages/' + th; } catch (e) { toast(errMsg(e)); } return; }
        if (act === 'rev') {
          const d = dlg(`<h2>${t('leave_review')}</h2><form class="fr"><div><label for="rr">${t('rating')}</label><select id="rr">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${'★'.repeat(n)}</option>`).join('')}</select></div><div><label for="rc">${t('comment')}</label><textarea id="rc" maxlength="600"></textarea></div><p class="err" id="re"></p><div style="display:flex;gap:10px"><button class="btn p">${t('send')}</button>${closeBtn()}</div></form>`);
          $('[data-close]', d).onclick = () => d.close();
          $('form', d).onsubmit = async (e) => { e.preventDefault(); try { await api.addReview(p.id, +$('#rr', d).value, $('#rc', d).value.trim()); d.close(); toast(t('review_ok')); ctx.refresh(); } catch (x) { $('#re', d).textContent = t('review_err'); } };
          return;
        }
        const d = dlg(`<h2>${t('request_service')}</h2><form class="fr"><div><label for="rs">${t('service')}</label><select id="rs">${svcs.map((s) => `<option>${esc(s.title)}</option>`).join('')}<option value="">${t('other')}</option></select></div><div><label for="rb">${t('brief')}</label><textarea id="rb" maxlength="1500" required></textarea></div><div><label for="rd">${t('deadline')}</label><input id="rd" type="date"></div><p class="err" id="re"></p><div style="display:flex;gap:10px"><button class="btn p">${t('send')}</button>${closeBtn()}</div></form>`);
        $('[data-close]', d).onclick = () => d.close();
        $('form', d).onsubmit = async (e) => {
          e.preventDefault();
          const body = `${t('req_prefix')}: ${$('#rs', d).value || t('other')}\n${$('#rb', d).value.trim()}${$('#rd', d).value ? `\n${t('deadline')}: ${$('#rd', d).value}` : ''}`;
          try { const th = await api.openThread(p.id); await api.send(th, { body }); d.close(); location.hash = '#/messages/' + th; } catch (x) { $('#re', d).textContent = errMsg(x); }
        };
      }));
    }
  };
}

/* ---------------- jobs ---------------- */
export async function jobsList(parts, q) {
  let cat = q.cat || '', term = q.q || '';
  const html = `<h1>${t('jobs_h')}</h1><p class="mu" style="margin:0 0 24px">${t('jobs_p')}</p><div class="chips" id="ch"></div><input id="sq" type="search" value="${esc(term)}" placeholder="${t('search_job')}" aria-label="${t('search_job')}" style="max-width:420px;margin-bottom:24px"><div id="jl"></div>`;
  return {
    ...page(html),
    mount: (root) => {
      const chips = () => { $('#ch', root).innerHTML = ['', ...CATS].map((c) => `<button class="chip" data-c="${c}" aria-pressed="${c === cat}">${c ? cname(c) : t('all')}</button>`).join(''); $$('.chip', root).forEach((b) => (b.onclick = () => { cat = b.dataset.c; chips(); load(); })); };
      const load = async () => { $('#jl', root).innerHTML = sk(2); try { const r = await api.jobs({ cat, q: term }); $('#jl', root).innerHTML = r.length ? r.map(jobRow).join('') : noJobs(); $$('.rv', root).forEach((e) => e.classList.add('in')); } catch (e) { $('#jl', root).innerHTML = `<p class="err">${esc(errMsg(e))}</p>`; } };
      $('#sq', root).oninput = debounce((e) => { term = e.target.value.trim(); load(); });
      chips(); load();
    }
  };
}

export async function jobDetail(parts, q, ctx) {
  const j = await api.job(parts[1]);
  if (!j) return page(empty(t('nf_h'), t('nf_p'), `<a class="btn p" href="#/jobs">${t('nav_jobs')}</a>`));
  const own = ctx.user && ctx.user.id === j.client_id;
  const reqs = Array.isArray(j.requirements) ? j.requirements : [];
  const applied = ctx.user && isAdult(ctx.profile) && !own ? await api.myApplication(j.id).catch(() => null) : null;
  let side;
  if (own) side = `<p class="mu" style="margin:0">${t('your_job')}</p>`;
  else if (!ctx.user) side = `<p class="mu">${t('join_cont_p')}</p><a class="btn p" href="#/signup">${t('join')}</a>`;
  else if (!isAdult(ctx.profile)) side = `<p class="mu" style="margin:0">${t('lock_p')}</p>`;
  else if (ctx.profile.role !== 'freelancer') side = `<p class="mu" style="margin:0">${t('freelancers_only')}</p>`;
  else if (applied) side = `<div class="n">${ic('check')}${t('applied_ok')}</div>`;
  else side = `<form class="fr" id="af"><div><label for="ac">${t('cover')}</label><textarea id="ac" maxlength="2000" required></textarea></div><div><label for="al">${t('link')}</label><input id="al" type="url" placeholder="https://"></div><div><label for="afi">${t('attach')}</label><input id="afi" type="file" accept="image/*" multiple></div><p class="err" id="ae"></p><button class="btn p">${t('submit_app')}</button></form>`;
  const html = `<a class="btn sm g" href="#/jobs" style="margin-bottom:14px">${t('back')}</a><div class="g2"><div class="col"><div class="cd"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><span class="chip2">${cname(j.category)}</span><span class="chip2">${t('remote')}</span><span class="chip2">${fmtDate(j.created_at)}</span></div><h1 style="font-size:30px">${esc(j.title)}</h1><p style="white-space:pre-wrap" class="mu">${esc(j.description)}</p>${reqs.length ? `<h2 style="margin-top:18px">${t('requirements')}</h2><ul style="margin:0;padding-inline-start:20px">${reqs.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}${j.deadline ? `<p class="mu sm" style="margin-top:16px">${t('deadline')}: ${fmtDate(j.deadline)}</p>` : ''}</div></div><div class="col"><div class="cd"><h2>${t('apply')}</h2>${side}</div>${isAdult(ctx.profile) && !own ? `<button class="btn" id="mc">${t('message_client')}</button>` : ''}</div></div>`;
  return {
    ...page(html),
    mount: (root) => {
      const mc = $('#mc', root); if (mc) mc.onclick = async () => { try { const th = await api.openThread(j.client_id, j.id); location.hash = '#/messages/' + th; } catch (e) { toast(errMsg(e)); } };
      const f = $('#af', root); if (f) f.onsubmit = async (e) => {
        e.preventDefault(); const files = [...$('#afi').files].slice(0, 4); const bad = files.map((x) => checkImage(x)).find(Boolean);
        if (bad) { $('#ae').textContent = bad; return; }
        const b = $('button', f); b.disabled = true;
        try { await api.apply({ job_id: j.id, cover: $('#ac').value.trim(), link: $('#al').value.trim(), files }); toast(t('applied_ok')); ctx.refresh(); } catch (x) { $('#ae').textContent = errMsg(x); b.disabled = false; }
      };
    }
  };
}

export async function postJob(parts, q, ctx) {
  if (!ctx.user) return redirect('#/login');
  if (!isAdult(ctx.profile)) return lock(ctx);
  if (ctx.profile.role !== 'client') return page(`<div class="card1 cd" style="text-align:center"><h1>${t('clients_only')}</h1><p class="mu">${t('clients_only_p')}</p></div>`);
  const html = `<div class="card1 cd"><h1 style="font-size:28px">${t('nav_post')}</h1><form class="fr" id="pf" style="margin-top:18px"><div><label for="pt">${t('title')}</label><input id="pt" type="text" maxlength="120" required></div><div><label for="pc">${t('category')}</label><select id="pc">${CATS.map((c) => `<option value="${c}">${cname(c)}</option>`).join('')}</select></div><div><label for="pd">${t('description')}</label><textarea id="pd" maxlength="3000" required></textarea></div><div><label for="pr">${t('requirements')}</label><textarea id="pr" style="min-height:70px" maxlength="600"></textarea><div class="hint">${t('one_per_line')}</div></div><div><label for="pdl">${t('deadline')}</label><input id="pdl" type="date"></div><p class="err" id="pe"></p><button class="btn p">${t('publish')}</button></form></div>`;
  return {
    ...page(html),
    mount: () => {
      $('#pf').onsubmit = async (e) => {
        e.preventDefault(); const b = $('#pf button'); b.disabled = true;
        try { const j = await api.createJob({ title: $('#pt').value.trim(), category: $('#pc').value, description: $('#pd').value.trim(), requirements: $('#pr').value.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 10), deadline: $('#pdl').value || null }); toast(t('published')); location.hash = '#/jobs/' + j.id; } catch (x) { $('#pe').textContent = errMsg(x); b.disabled = false; }
      };
    }
  };
}

/* ---------------- messages ---------------- */
export async function messages(parts, q, ctx) {
  if (!ctx.user) return redirect('#/login');
  if (!isAdult(ctx.profile)) return lock(ctx);
  const ths = await api.threads(); const id = parts[1] ? +parts[1] : null; const cur = ths.find((x) => x.thread_id === id);
  const list = ths.length ? ths.map((x) => `<a class="ci" href="#/messages/${x.thread_id}" aria-current="${x.thread_id === id}">${av(x.other_name, 's')}<div><b>${esc(x.other_name)}</b><small>${esc(x.last_body || '')}</small></div></a>`).join('') : `<div class="empty" style="border:0">${t('no_threads')}</div>`;
  const panel = cur ? `<div class="hd">${av(cur.other_name, 's')}<b style="flex:1">${esc(cur.other_name)}</b><button class="btn sm" id="rp">${ic('flag')}${t('report')}</button></div><div class="ms" id="ms" aria-live="polite"></div><form class="cf" id="cf"><button type="button" class="btn" id="im" aria-label="${t('attach')}">${ic('img')}</button><input type="file" id="fi" accept="image/*" hidden><input type="text" id="mi" maxlength="2000" placeholder="${t('type_msg')}" aria-label="${t('type_msg')}" autocomplete="off"><button class="btn p" aria-label="${t('send')}">${ic('send')}</button></form>` : `<div class="empty" style="border:0;margin:auto">${t('pick_thread')}</div>`;
  const html = `<h1>${t('nav_messages')}</h1><div class="n" style="margin:14px 0 18px">${ic('shield')}<span>${t('chat_safe')}</span></div><div class="chat"><div class="cl">${list}</div><div class="th">${panel}</div></div>`;
  return {
    ...page(html),
    mount: async (root) => {
      if (!cur) return;
      const ms = $('#ms', root), seen = new Set();
      const add = async (m) => {
        if (seen.has(m.id)) return; seen.add(m.id);
        const d = document.createElement('div'); d.className = 'bb ' + (m.sender_id === ctx.user.id ? 'me' : 'ot');
        if (m.body) d.textContent = m.body;
        if (m.image_path) { const img = document.createElement('img'); img.alt = ''; d.appendChild(img); api.signedUrl(m.image_path).then((u) => { img.src = u || ''; }); }
        ms.appendChild(d); ms.scrollTop = ms.scrollHeight;
      };
      try { (await api.messages(id)).forEach(add); } catch (e) { ms.textContent = errMsg(e); }
      off = api.listen(id, add);
      $('#im', root).onclick = () => $('#fi', root).click();
      $('#fi', root).onchange = async (e) => { const f = e.target.files[0]; const bad = checkImage(f); if (bad) { toast(bad); return; } try { add(await api.send(id, { file: f })); } catch (x) { toast(errMsg(x)); } e.target.value = ''; };
      $('#cf', root).onsubmit = async (e) => { e.preventDefault(); const v = $('#mi').value.trim(); if (!v) return; $('#mi').value = ''; try { add(await api.send(id, { body: v })); } catch (x) { toast(errMsg(x)); $('#mi').value = v; } };
      $('#rp', root).onclick = () => { const d = dlg(`<h2>${t('report')}</h2><form class="fr"><div><label for="rr">${t('report_reason')}</label><textarea id="rr" maxlength="600" required></textarea></div><div style="display:flex;gap:10px"><button class="btn p">${t('send')}</button>${closeBtn()}</div></form>`); $('[data-close]', d).onclick = () => d.close(); $('form', d).onsubmit = async (e) => { e.preventDefault(); try { await api.report(id, $('#rr', d).value.trim()); toast(t('report_ok')); d.close(); } catch (x) { toast(errMsg(x)); } }; };
    }
  };
}

/* ---------------- learning and contests ---------------- */
function proofDialog(ctx, kind, ref, title) {
  const d = dlg(`<h2>${t('submit_proof')}</h2><p class="mu" style="margin-top:-8px">${esc(title)}</p><form class="fr"><div><label for="pn">${t('note')}</label><textarea id="pn" maxlength="500"></textarea></div><div><label for="pf">${t('proof_imgs')}</label><input id="pf" type="file" accept="image/*" multiple required><div class="hint">${t('proof_hint')}</div></div><p class="err" id="pe"></p><div style="display:flex;gap:10px"><button class="btn p">${t('send')}</button>${closeBtn()}</div></form>`);
  $('[data-close]', d).onclick = () => d.close();
  $('form', d).onsubmit = async (e) => {
    e.preventDefault(); const files = [...$('#pf', d).files].slice(0, 4); const bad = files.map((f) => checkImage(f)).find(Boolean);
    if (bad || !files.length) { $('#pe', d).textContent = bad || t('proof_need'); return; }
    const b = $('button.p', d); b.disabled = true;
    try { await api.submit({ kind, ref, note: $('#pn', d).value.trim(), files }); d.close(); toast(t('proof_sent')); ctx.refresh(); } catch (x) { $('#pe', d).textContent = errMsg(x); b.disabled = false; }
  };
}
export async function learn(parts, q, ctx) {
  const p = ctx.profile;
  if (!ctx.user) return redirect('#/login');
  if (!p) return redirect('#/signup');
  if (p.age_group === 'adult') return redirect('#/');
  if (p.status !== 'active') {
    let st = null; try { st = await api.consentStatus(); } catch (e) { /* ignore */ }
    return page(`<div class="card1 cd" style="text-align:center"><div class="ic" style="margin:0 auto 14px">${ic('mail')}</div><h1 style="font-size:28px">${t(st === 'revoked' ? 'consent_no_h' : 'consent_wait_h')}</h1><p class="mu">${t(st === 'revoked' ? 'consent_no_p' : 'consent_wait_p')}</p></div>`);
  }
  const learner = p.age_group === 'learn';
  const [subs, board, contests, plan] = await Promise.all([api.mySubs(), api.leaderboard(), api.contests(), learner ? api.myPlan() : null]);
  const courses = learner && plan ? await api.courses(plan.field).catch(() => []) : [];
  const lv = Math.floor(p.points / 100) + 1, pr = p.points % 100, C = 327;
  const subOf = (ref) => subs.find((s) => s.ref === String(ref));
  const chip = (s) => `<span class="chip2 s-${s.status}">${t('st_' + s.status)}</span>`;
  const weeks = plan && plan.plan && Array.isArray(plan.plan.weeks) ? plan.plan.weeks : [];
  const planHtml = !learner ? '' : plan ? `<div class="cd"><h2>${t('your_plan')} · ${cname(plan.field)}</h2>${weeks.map((w, n) => `<div class="wk"><b>${n + 1}</b><div style="flex:1"><strong style="display:block">${esc(pick(w, 'title'))}</strong>${(w.tasks || []).map((tk) => { const s = subOf(tk.id); return `<div class="sv" style="border:0;padding:8px 0"><span>${esc(pick(tk, 'title'))}</span>${s ? chip(s) : `<button class="btn sm" data-task="${esc(tk.id)}" data-title="${esc(pick(tk, 'title'))}">${t('submit_proof')}</button>`}</div>`; }).join('')}</div></div>`).join('')}</div>` : `<div class="cd"><h2>${t('your_plan')}</h2><p class="mu">${t('plan_p')}</p><div class="chips">${CATS.map((c) => `<button class="chip" data-f="${c}" aria-pressed="${c === 'design'}">${cname(c)}</button>`).join('')}</div><button class="btn p" id="mk">${t('make_plan')}</button><p class="err" id="pe"></p></div>`;
  const courseHtml = courses.length ? `<div class="cd"><h2>${t('free_courses')}</h2>${courses.map((c) => `<div class="sv"><div><b>${esc(pick(c, 'title'))}</b><div class="mu sm">YouTube</div></div><button class="btn sm" data-yt="${esc(c.youtube_id)}" data-title="${esc(pick(c, 'title'))}">${t('watch')}</button></div>`).join('')}</div>` : '';
  const conHtml = `<div class="cd"><h2>${t('contests')}</h2>${contests.length ? contests.map((c) => { const s = subOf('c' + c.id); return `<div class="sv"><div><b>${esc(pick(c, 'title'))}</b><div class="mu sm">${t('ends')}: ${fmtDate(c.ends_at)}</div></div>${s ? chip(s) : `<button class="btn sm" data-contest="${c.id}" data-title="${esc(pick(c, 'title'))}">${t('enter')}</button>`}</div>`; }).join('') : `<p class="mu" style="margin:0">${t('no_contests')}</p>`}</div>`;
  const histHtml = subs.length ? `<div class="cd"><h2>${t('my_subs')}</h2>${subs.slice(0, 10).map((s) => `<div class="rvw"><div style="display:flex;justify-content:space-between;gap:8px">${chip(s)}<span class="mu sm">${fmtDate(s.created_at)}${s.points ? ` · +${s.points}` : ''}</span></div>${s.ai_note ? `<div class="sm mu" style="margin-top:6px">${esc(s.ai_note)}</div>` : ''}</div>`).join('')}</div>` : '';
  const html = `<h1>${t('nav_learn')}</h1><div class="n" style="margin:12px 0 20px">${ic('shield')}<span>${t('safe_mode')}</span></div><div class="g2"><div class="col">${planHtml}${courseHtml}${conHtml}${histHtml}</div><div class="col"><div class="cd" style="text-align:center"><h2>${t('points')}</h2><div class="ring" style="margin:0 auto 10px"><svg width="140" height="140" viewBox="0 0 120 120" aria-hidden="true"><circle class="t" cx="60" cy="60" r="52"/><circle class="f" cx="60" cy="60" r="52" stroke-dasharray="${C}" stroke-dashoffset="${C - (C * pr) / 100}"/></svg><div>${p.points}<small>${t('level')} ${lv}</small></div></div></div><div class="cd"><h2>${t('top_month')}</h2>${board.length ? board.map((r, n) => `<div class="lb${r.user_id === p.id ? ' me' : ''}"><span>${n + 1}. ${esc(r.display_name)}</span><span>${r.points}</span></div>`).join('') : `<p class="mu" style="margin:0">${t('no_board')}</p>`}</div></div></div>`;
  return {
    ...page(html),
    mount: (root) => {
      let field = 'design';
      $$('[data-f]', root).forEach((b) => (b.onclick = () => { field = b.dataset.f; $$('[data-f]', root).forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
      const mk = $('#mk', root); if (mk) mk.onclick = async () => { mk.disabled = true; mk.textContent = t('thinking'); try { await api.makePlan(field); ctx.refresh(); } catch (e) { $('#pe', root).textContent = t('ai_unavailable'); mk.disabled = false; mk.textContent = t('make_plan'); } };
      $$('[data-task]', root).forEach((b) => (b.onclick = () => proofDialog(ctx, 'task', b.dataset.task, b.dataset.title)));
      $$('[data-contest]', root).forEach((b) => (b.onclick = () => proofDialog(ctx, 'contest', 'c' + b.dataset.contest, b.dataset.title)));
      $$('[data-yt]', root).forEach((b) => (b.onclick = () => { const d = dlg(`<h2>${esc(b.dataset.title)}</h2><div style="aspect-ratio:16/9"><iframe width="100%" height="100%" style="border:0;border-radius:12px" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.yt)}?rel=0" title="${esc(b.dataset.title)}" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div><div style="margin-top:14px">${closeBtn()}</div>`); $('[data-close]', d).onclick = () => d.close(); }));
    }
  };
}

/* ---------------- auth ---------------- */
export async function signup(parts, q, ctx) {
  if (ctx.user && ctx.profile) return redirect('#/');
  const st = { birthdate: '', age: 0 };
  const today = new Date().toISOString().slice(0, 10);
  return {
    ...page('<div class="card1 cd" id="sc"></div>'),
    mount: (root) => {
      const box = $('#sc', root);
      const bar = (n) => `<div class="steps" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
      const s1 = () => {
        box.innerHTML = `${bar(1)}<h1 style="font-size:28px">${t('su_h')}</h1><p class="mu">${t('su_p')}</p><form class="fr" id="f1" style="margin-top:14px"><div><label for="bd">${t('birthdate')}</label><input id="bd" type="date" max="${today}" min="1920-01-01" required value="${esc(st.birthdate)}"></div><div class="n">${ic('lock')}<span>${t('age_note')}</span></div><p class="err" id="e1"></p><button class="btn p">${t('continue')}</button><p class="mu sm" style="margin:0">${t('have_acc')} <a href="#/login">${t('login')}</a></p></form>`;
        $('#f1', box).onsubmit = (e) => { e.preventDefault(); st.birthdate = $('#bd').value; st.age = ageOf(st.birthdate); if (st.age < 11) { $('#e1').textContent = t('too_young'); return; } if (st.age > 100) { $('#e1').textContent = t('err_generic'); return; } s2(); };
      };
      const s2 = () => {
        const minor = st.age < 18;
        box.innerHTML = `${bar(2)}<h1 style="font-size:28px">${t('su2_h')}</h1><form class="fr" id="f2" style="margin-top:14px"><div><label for="nm">${t(minor ? 'nickname' : 'full_name')}</label><input id="nm" type="text" maxlength="40" required autocomplete="nickname">${minor ? `<div class="hint">${t('nickname_hint')}</div>` : ''}</div><div><label for="em">${t('email')}</label><input id="em" type="email" required autocomplete="email"></div><div><label for="pw">${t('password')}</label><input id="pw" type="password" minlength="8" required autocomplete="new-password"><div class="hint">${t('pw_hint')}</div></div>
${minor ? `<div><label for="pe">${t('parent_email')}</label><input id="pe" type="email" required><div class="hint">${t('parent_hint')}</div></div>` : `<div><label for="rl">${t('i_am')}</label><select id="rl"><option value="client">${t('role_client')}</option><option value="freelancer">${t('role_free')}</option></select></div>`}
<label style="display:flex;gap:10px;align-items:flex-start;font-weight:400"><input id="tc" type="checkbox" required style="width:20px;height:20px;margin-top:3px"><span>${t('agree')} <a href="#/terms" target="_blank">${t('terms')}</a> · <a href="#/privacy" target="_blank">${t('privacy')}</a></span></label><p class="err" id="e2" role="alert"></p><button class="btn p">${t('create_acc')}</button><button type="button" class="btn g" id="bk">${t('back')}</button></form>`;
        $('#bk', box).onclick = s1;
        $('#f2', box).onsubmit = async (e) => {
          e.preventDefault(); const b = $('button.p', box); b.disabled = true; $('#e2').textContent = '';
          const em = $('#em').value.trim().toLowerCase(), pe = minor ? $('#pe').value.trim().toLowerCase() : '';
          if (minor && pe === em) { $('#e2').textContent = t('parent_same'); b.disabled = false; return; }
          const prof = { name: $('#nm').value.trim(), birthdate: st.birthdate, role: minor ? 'member' : $('#rl').value, parentEmail: pe };
          try {
            const r = await api.signUp(em, $('#pw').value);
            if (r.user && r.user.identities && r.user.identities.length === 0) throw new Error(t('email_taken'));
            if (r.session) { await api.createProfile(prof); await ctx.reload(); location.hash = minor ? '#/learn' : '#/'; return; }
            localStorage.setItem('pending_profile', JSON.stringify(prof)); s3(em);
          } catch (x) { $('#e2').textContent = errMsg(x); b.disabled = false; }
        };
      };
      const s3 = (em) => { box.innerHTML = `${bar(3)}<div style="text-align:center"><div class="ic" style="margin:0 auto 14px">${ic('mail')}</div><h1 style="font-size:28px">${t('check_h')}</h1><p class="mu">${t('check_p')} <b>${esc(em)}</b></p></div>`; };
      s1();
    }
  };
}
export async function login(parts, q, ctx) {
  if (ctx.user) return redirect('#/');
  return {
    ...page(`<div class="card1 cd"><h1 style="font-size:28px">${t('login_h')}</h1><form class="fr" id="lf" style="margin-top:14px"><div><label for="em">${t('email')}</label><input id="em" type="email" required autocomplete="email"></div><div><label for="pw">${t('password')}</label><input id="pw" type="password" required autocomplete="current-password"></div><p class="err" id="le" role="alert"></p><button class="btn p">${t('login')}</button><button type="button" class="btn g" id="fp">${t('forgot')}</button><p class="mu sm" style="margin:0">${t('no_acc')} <a href="#/signup">${t('join')}</a></p></form></div>`),
    mount: () => {
      $('#lf').onsubmit = async (e) => { e.preventDefault(); const b = $('#lf .p'); b.disabled = true; try { await api.signIn($('#em').value.trim(), $('#pw').value); await ctx.reload(); location.hash = ctx.profile && ctx.profile.age_group !== 'adult' ? '#/learn' : '#/'; } catch (x) { $('#le').textContent = t('login_err'); b.disabled = false; } };
      $('#fp').onclick = async () => { const em = $('#em').value.trim(); if (!em) { $('#le').textContent = t('enter_email'); return; } try { await api.resetPassword(em); toast(t('reset_sent')); } catch (x) { toast(errMsg(x)); } };
    }
  };
}
export async function parent(parts) {
  let v = null; try { v = await api.parentView(parts[1]); } catch (e) { /* invalid */ }
  if (!v || !v.name) return page(empty(t('par_bad_h'), t('par_bad_p')));
  if (v.status !== 'pending') return page(`<div class="card1 cd" style="text-align:center"><h1 style="font-size:28px">${t(v.status === 'approved' ? 'par_done_ok' : 'par_done_no')}</h1></div>`);
  const learn = v.age_group === 'learn';
  return {
    ...page(`<div class="card1 cd"><div class="ic" style="margin-bottom:14px">${ic('shield')}</div><h1 style="font-size:28px">${t('par_h')}</h1><p class="mu">${t('par_p').replace('{name}', esc(v.name))}</p><ul style="padding-inline-start:20px;margin:0 0 18px"><li>${t(learn ? 'par_l1' : 'par_t1')}</li><li>${t('par_2')}</li><li>${t('par_3')}</li><li>${t('par_4')}</li></ul><p class="err" id="pe" role="alert"></p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn p" id="ok">${t('approve')}</button><button class="btn" id="no">${t('decline')}</button></div></div>`),
    mount: (root) => { const go = async (a) => { try { await api.parentDecide(parts[1], a); $('.card1', root).innerHTML = `<h1 style="font-size:28px;text-align:center">${t(a ? 'par_done_ok' : 'par_done_no')}</h1>`; } catch (e) { $('#pe', root).textContent = errMsg(e); } }; $('#ok', root).onclick = () => go(true); $('#no', root).onclick = () => go(false); }
  };
}

/* ---------------- account ---------------- */
export async function account(parts, q, ctx) {
  if (!ctx.user) return redirect('#/login');
  const p = ctx.profile;
  if (!p) return redirect('#/signup');
  const fr = isAdult(p) && p.role === 'freelancer';
  const port = fr ? await api.portfolio(p.id) : [];
  const svc = (Array.isArray(p.services) ? p.services : []).map((s) => `${s.title}${s.days ? ' | ' + s.days : ''}`).join('\n');
  const html = `<div class="card1 cd"><h1 style="font-size:28px">${t('nav_account')}</h1><form class="fr" id="af" style="margin-top:16px"><div><label for="nm">${t(p.age_group === 'adult' ? 'full_name' : 'nickname')}</label><input id="nm" type="text" maxlength="40" required value="${esc(p.display_name)}"></div>
${fr ? `<div><label for="hl">${t('headline')}</label><input id="hl" type="text" maxlength="80" value="${esc(p.headline || '')}"></div><div><label for="ct">${t('category')}</label><select id="ct">${CATS.map((c) => `<option value="${c}"${p.category === c ? ' selected' : ''}>${cname(c)}</option>`).join('')}</select></div><div><label for="bi">${t('about')}</label><textarea id="bi" maxlength="1200">${esc(p.bio || '')}</textarea></div><div><label for="sk">${t('skills')}</label><input id="sk" type="text" value="${esc((p.skills || []).join(', '))}"><div class="hint">${t('comma_sep')}</div></div><div><label for="sv">${t('services')}</label><textarea id="sv" style="min-height:90px">${esc(svc)}</textarea><div class="hint">${t('svc_hint')}</div></div>` : ''}
<p class="err" id="ae"></p><button class="btn p">${t('save')}</button></form></div>
${fr ? `<div class="card1 cd" style="margin-top:20px"><h2>${t('portfolio')}</h2><div class="pt">${port.map((i) => `<div><img src="${esc(api.publicUrl(i.image_path))}" alt="${esc(i.title || '')}"><button class="btn sm full" data-del="${i.id}" style="margin-top:6px">${t('delete')}</button></div>`).join('')}</div><form class="fr" id="pu" style="margin-top:16px"><div><label for="pti">${t('title')}</label><input id="pti" type="text" maxlength="80"></div><div><label for="pfi">${t('add_work')}</label><input id="pfi" type="file" accept="image/*" required></div><p class="err" id="ue"></p><button class="btn">${t('upload')}</button></form></div>` : ''}
<div class="card1" style="margin-top:20px;text-align:center"><button class="btn" id="so">${t('logout')}</button></div>`;
  return {
    ...page(html),
    mount: (root) => {
      $('#af', root).onsubmit = async (e) => {
        e.preventDefault(); const patch = { display_name: $('#nm').value.trim() };
        if (fr) { patch.headline = $('#hl').value.trim(); patch.category = $('#ct').value; patch.bio = $('#bi').value.trim(); patch.skills = $('#sk').value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12); patch.services = $('#sv').value.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 8).map((l) => { const [a, b] = l.split('|'); return { title: a.trim(), days: (b || '').trim() }; }); }
        try { await api.updateProfile(patch); toast(t('saved')); ctx.reload(); } catch (x) { $('#ae').textContent = errMsg(x); }
      };
      const pu = $('#pu', root); if (pu) pu.onsubmit = async (e) => { e.preventDefault(); const f = $('#pfi').files[0], bad = checkImage(f); if (bad) { $('#ue').textContent = bad; return; } try { await api.addPortfolio($('#pti').value.trim(), f); ctx.refresh(); } catch (x) { $('#ue').textContent = errMsg(x); } };
      $$('[data-del]', root).forEach((b) => (b.onclick = async () => { try { await api.deletePortfolio(b.dataset.del); ctx.refresh(); } catch (x) { toast(errMsg(x)); } }));
      $('#so', root).onclick = async () => { await api.signOut(); await ctx.reload(); location.hash = '#/'; };
    }
  };
}

/* ---------------- static ---------------- */
const LEGAL = {
  terms: { en: ['Terms of use', ['2ALL is free to join. You must be 11 or older.', 'Members under 18 need a parent or guardian to approve their account.', 'Be honest about your age and your work. Fake ages or copied work lead to removal.', 'Do not share phone numbers, passwords or private details in messages.', 'We may remove content or accounts that break these rules or harm others.', 'Agreements and payments between adults happen outside 2ALL for now, at their own responsibility.']], ar: ['شروط الاستخدام', ['الانضمام إلى 2ALL مجاني. يجب ألا يقل عمرك عن 11 سنة.', 'الأعضاء دون 18 سنة يحتاجون إلى موافقة أحد الوالدين أو ولي الأمر.', 'كن صادقًا بشأن عمرك وأعمالك. الأعمار المزيفة أو الأعمال المنسوخة تؤدي إلى الحذف.', 'لا تشارك أرقام الهاتف أو كلمات المرور أو التفاصيل الخاصة في الرسائل.', 'قد نزيل محتوى أو حسابات تخالف هذه القواعد أو تؤذي الآخرين.', 'الاتفاقات والمدفوعات بين البالغين تتم خارج 2ALL حاليًا وعلى مسؤوليتهم.']] },
  privacy: { en: ['Privacy', ['We store your email, nickname or name, date of birth, and the content you add.', 'Your date of birth and email are never shown publicly.', 'Profiles of members under 18 are never public and never appear in search.', 'Parent emails are used only to ask for approval and to contact the family about the account.', 'Images you upload for learning proofs are private and used to review your work.', 'You can ask us to delete your account and data at any time.']], ar: ['الخصوصية', ['نخزّن بريدك الإلكتروني واسمك أو لقبك وتاريخ ميلادك والمحتوى الذي تضيفه.', 'لا يظهر تاريخ ميلادك أو بريدك للعامة أبدًا.', 'ملفات الأعضاء دون 18 سنة ليست عامة ولا تظهر في البحث أبدًا.', 'تُستخدم بريدات أولياء الأمور فقط لطلب الموافقة والتواصل مع الأسرة بشأن الحساب.', 'الصور التي ترفعها كإثبات للتعلّم خاصة وتُستخدم لمراجعة عملك.', 'يمكنك طلب حذف حسابك وبياناتك في أي وقت.']] }
};
export function legal(parts) {
  const k = parts[0] === 'privacy' ? 'privacy' : 'terms'; const d = LEGAL[k][getLang()];
  return page(`<div style="max-width:720px"><h1>${d[0]}</h1><ul style="padding-inline-start:20px;line-height:2">${d[1].map((x) => `<li>${x}</li>`).join('')}</ul></div>`);
}
export function notFound() { return page(empty(t('nf_h'), t('nf_p'), `<a class="btn p" href="#/">${t('nav_home')}</a>`)); }
export function setup() {
  return page(`<div class="card1 cd"><h1 style="font-size:28px">${t('setup_h')}</h1><p class="mu">${t('setup_p')}</p><ol style="padding-inline-start:20px;line-height:2"><li>${t('setup1')}</li><li>${t('setup2')}</li><li>${t('setup3')}</li></ol></div>`);
}
