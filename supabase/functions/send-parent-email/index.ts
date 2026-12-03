// Sends the approval link to the parent. Triggered by a Database Webhook on INSERT into public.parent_consents.
// Secrets to set:  supabase secrets set RESEND_API_KEY=... SITE_URL=https://your-site/ FROM_EMAIL="2ALL <no-reply@your-domain>"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

Deno.serve(async (req) => {
  const { record } = await req.json();
  if (!record?.parent_email || !record?.token) return new Response('bad request', { status: 400 });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: child } = await admin.from('profiles').select('display_name').eq('id', record.child_id).single();
  const link = `${Deno.env.get('SITE_URL')}#/parent/${record.token}`;
  const name = child?.display_name ?? '2ALL member';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('FROM_EMAIL'), to: [record.parent_email],
      subject: '2ALL: please approve your child’s account / من فضلك وافق على حساب ابنك',
      html: `<p><b>${name}</b> asked to join 2ALL and needs your approval.</p><p><a href="${link}">Review and approve</a></p><hr dir="rtl"><p dir="rtl"><b>${name}</b> يريد الانضمام إلى 2ALL ويحتاج موافقتك.</p><p dir="rtl"><a href="${link}">راجع ووافق</a></p>`
    })
  });
  return new Response(res.ok ? 'sent' : 'failed', { status: res.ok ? 200 : 502 });
});
