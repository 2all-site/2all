import { CONFIG } from './config.js';

export const ready = Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
export let sb = null;
// The Supabase library is loaded only when the site is configured, so a CDN problem can never blank the whole page.
export async function initBackend() {
  if (!ready || sb) return;
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
  sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
}
const ok = ({ data, error }) => { if (error) throw error; return data; };
const uid = async () => (await sb.auth.getSession()).data.session?.user.id;
const ext = (f) => (f.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';

async function upload(bucket, prefix, file) {
  const path = `${prefix}/${crypto.randomUUID()}.${ext(file)}`;
  const { error } = await sb.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

export const api = {
  /* ---------- auth ---------- */
  session: async () => (await sb.auth.getSession()).data.session,
  onAuth: (cb) => sb.auth.onAuthStateChange((_e, s) => cb(s)),
  signUp: async (email, password) => ok(await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })),
  signIn: async (email, password) => ok(await sb.auth.signInWithPassword({ email, password })),
  signOut: () => sb.auth.signOut(),
  resetPassword: async (email) => ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })),
  me: async () => { const id = await uid(); if (!id) return null; return ok(await sb.from('profiles').select('*').eq('id', id).maybeSingle()); },
  createProfile: async (p) => ok(await sb.rpc('create_profile', { p_name: p.name, p_birthdate: p.birthdate, p_role: p.role, p_parent_email: p.parentEmail || null })),
  updateProfile: async (patch) => ok(await sb.from('profiles').update(patch).eq('id', await uid())),
  consentStatus: async () => ok(await sb.rpc('my_consent_status')),
  parentView: async (token) => ok(await sb.rpc('parent_view', { p_token: token })),
  parentDecide: async (token, approve) => ok(await sb.rpc('parent_decide', { p_token: token, p_approve: approve })),

  /* ---------- talent ---------- */
  talent: async ({ cat, q, limit = 24 } = {}) => {
    let r = sb.from('public_freelancers').select('*').limit(limit);
    if (cat) r = r.eq('category', cat);
    if (q) r = r.or(`display_name.ilike.%${q.replace(/[%,()]/g, ' ')}%,headline.ilike.%${q.replace(/[%,()]/g, ' ')}%`);
    return ok(await r);
  },
  talentOne: async (id) => ok(await sb.from('public_freelancers').select('*').eq('id', id).maybeSingle()),
  portfolio: async (id) => ok(await sb.from('portfolio_items').select('*').eq('owner_id', id).order('created_at', { ascending: false })),
  publicUrl: (path) => sb.storage.from('portfolio').getPublicUrl(path).data.publicUrl,
  addPortfolio: async (title, file) => { const id = await uid(); const path = await upload('portfolio', id, file); return ok(await sb.from('portfolio_items').insert({ owner_id: id, title, image_path: path })); },
  deletePortfolio: async (id) => ok(await sb.from('portfolio_items').delete().eq('id', id)),
  reviews: async (id) => ok(await sb.from('reviews').select('*').eq('freelancer_id', id).order('created_at', { ascending: false }).limit(20)),
  addReview: async (freelancer_id, rating, comment) => ok(await sb.from('reviews').insert({ freelancer_id, reviewer_id: await uid(), rating, comment })),

  /* ---------- jobs ---------- */
  jobs: async ({ cat, q, limit = 30 } = {}) => {
    let r = sb.from('jobs').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(limit);
    if (cat) r = r.eq('category', cat);
    if (q) r = r.ilike('title', `%${q.replace(/[%,()]/g, ' ')}%`);
    return ok(await r);
  },
  job: async (id) => ok(await sb.from('jobs').select('*').eq('id', id).maybeSingle()),
  createJob: async (j) => ok(await sb.from('jobs').insert({ ...j, client_id: await uid() }).select().single()),
  myApplication: async (job_id) => ok(await sb.from('applications').select('id').eq('job_id', job_id).eq('applicant_id', await uid()).maybeSingle()),
  apply: async ({ job_id, cover, link, files = [] }) => {
    const id = await uid(); const paths = [];
    for (const f of files) paths.push(await upload('portfolio', id, f));
    return ok(await sb.from('applications').insert({ job_id, applicant_id: id, cover, link: link || null, image_paths: paths }));
  },

  /* ---------- messages ---------- */
  openThread: async (other, job_id = null) => ok(await sb.rpc('open_thread', { p_other: other, p_job: job_id })),
  threads: async () => ok(await sb.rpc('my_threads')),
  messages: async (thread_id) => ok(await sb.from('messages').select('*').eq('thread_id', thread_id).order('created_at').limit(200)),
  send: async (thread_id, { body, file }) => {
    let image_path = null;
    if (file) image_path = await upload('chat', String(thread_id), file);
    return ok(await sb.from('messages').insert({ thread_id, sender_id: await uid(), body: body || null, image_path }).select().single());
  },
  signedUrl: async (path) => (await sb.storage.from('chat').createSignedUrl(path, 3600)).data?.signedUrl,
  report: async (thread_id, reason) => ok(await sb.from('reports').insert({ reporter_id: await uid(), thread_id, reason })),
  listen: (thread_id, cb) => {
    const ch = sb.channel('thread-' + thread_id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `thread_id=eq.${thread_id}` }, (p) => cb(p.new)).subscribe();
    return () => sb.removeChannel(ch);
  },

  /* ---------- learning and contests ---------- */
  courses: async (field) => ok(await sb.from('courses').select('*').eq('field', field).eq('active', true)),
  myPlan: async () => ok(await sb.from('learning_plans').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle()),
  makePlan: async (field) => { const { data, error } = await sb.functions.invoke('ai-plan', { body: { field } }); if (error) throw error; return data; },
  mySubs: async () => ok(await sb.from('submissions').select('*').order('created_at', { ascending: false }).limit(100)),
  submit: async ({ kind, ref, note, files }) => {
    const id = await uid(); const paths = [];
    for (const f of files) paths.push(await upload('proofs', id, f));
    const row = ok(await sb.from('submissions').insert({ user_id: id, kind, ref: String(ref), note: note || null, image_paths: paths }).select().single());
    sb.functions.invoke('review-submission', { body: { id: row.id } }).catch(() => {});
    return row;
  },
  contests: async () => ok(await sb.from('contests').select('*').gte('ends_at', new Date().toISOString()).order('ends_at')),
  leaderboard: async () => ok(await sb.from('monthly_leaderboard').select('*').limit(20))
};
