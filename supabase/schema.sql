-- 2ALL database schema. Run this whole file once in Supabase: SQL Editor > New query > Run.
-- Safety rules live HERE (Row Level Security), not in the browser, so they cannot be bypassed from the front-end.

create extension if not exists pgcrypto;

-- ============ tables ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  birthdate date not null,
  age_group text not null check (age_group in ('learn','teen','adult')),   -- learn = 11-15, teen = 16-17
  status text not null default 'pending_parent' check (status in ('pending_parent','active','suspended')),
  role text not null default 'member' check (role in ('member','client','freelancer')),
  headline text check (char_length(headline) <= 80),
  bio text check (char_length(bio) <= 1200),
  category text check (category in ('design','edit','code')),
  skills text[] not null default '{}',
  services jsonb not null default '[]',
  points int not null default 0,
  created_at timestamptz not null default now()
);

create table public.parent_consents (
  token uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.profiles(id) on delete cascade,
  parent_email text not null,
  status text not null default 'pending' check (status in ('pending','approved','revoked')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table public.portfolio_items (
  id bigint generated always as identity primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text check (char_length(title) <= 80),
  image_path text not null,
  created_at timestamptz not null default now()
);

create table public.reviews (
  id bigint generated always as identity primary key,
  freelancer_id uuid not null references public.profiles(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 600),
  created_at timestamptz not null default now(),
  unique (freelancer_id, reviewer_id),
  check (freelancer_id <> reviewer_id)
);

create table public.jobs (
  id bigint generated always as identity primary key,
  client_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  category text not null check (category in ('design','edit','code')),
  description text not null check (char_length(description) <= 3000),
  requirements text[] not null default '{}',
  deadline date,
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);

create table public.applications (
  id bigint generated always as identity primary key,
  job_id bigint not null references public.jobs(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  cover text not null check (char_length(cover) <= 2000),
  link text check (char_length(link) <= 300),
  image_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (job_id, applicant_id)
);

create table public.threads (
  id bigint generated always as identity primary key,
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  job_id bigint references public.jobs(id) on delete set null,
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);

create table public.messages (
  id bigint generated always as identity primary key,
  thread_id bigint not null references public.threads(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text check (char_length(body) <= 2000),
  image_path text,
  flagged boolean not null default false,
  created_at timestamptz not null default now(),
  check (body is not null or image_path is not null)
);

create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  thread_id bigint references public.threads(id) on delete set null,
  reason text not null check (char_length(reason) <= 600),
  created_at timestamptz not null default now()
);

create table public.courses (
  id bigint generated always as identity primary key,
  field text not null check (field in ('design','edit','code')),
  title_en text not null, title_ar text,
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{6,20}$'),
  level text default 'beginner',
  active boolean not null default true
);

create table public.learning_plans (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  field text not null check (field in ('design','edit','code')),
  plan jsonb not null,            -- {"weeks":[{"title_en","title_ar","course_ids":[],"tasks":[{"id","title_en","title_ar"}]}]}
  created_at timestamptz not null default now()
);

create table public.contests (
  id bigint generated always as identity primary key,
  title_en text not null, title_ar text,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null
);

create table public.submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('task','contest')),
  ref text not null,
  note text check (char_length(note) <= 500),
  image_paths text[] not null check (array_length(image_paths,1) between 1 and 4),
  status text not null default 'pending' check (status in ('pending','approved','rejected','review')),
  ai_note text,
  points int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);

create table public.points_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  points int not null,
  reason text,
  created_at timestamptz not null default now()
);

-- ============ helper functions ============
create or replace function public.is_adult_active(uid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = uid and age_group = 'adult' and status = 'active') $$;

create or replace function public.is_active_member(uid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = uid and age_group in ('learn','teen') and status = 'active') $$;

create or replace function public.is_active_learner(uid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = uid and age_group = 'learn' and status = 'active') $$;

create or replace function public.has_role(uid uuid, r text) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = uid and role = r and age_group = 'adult' and status = 'active') $$;

-- Create the profile. Age group and status are decided HERE from the birth date, never by the browser.
create or replace function public.create_profile(p_name text, p_birthdate date, p_role text, p_parent_email text default null)
returns json language plpgsql security definer set search_path = public as $$
declare a int; g text; me uuid := auth.uid(); my_email text;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if exists (select 1 from profiles where id = me) then raise exception 'Profile already exists'; end if;
  if p_birthdate is null or p_birthdate > current_date then raise exception 'Invalid birth date'; end if;
  a := date_part('year', age(p_birthdate));
  if a < 11 then raise exception '2ALL is for ages 11 and up'; end if;
  if a > 100 then raise exception 'Invalid birth date'; end if;
  g := case when a < 16 then 'learn' when a < 18 then 'teen' else 'adult' end;
  if g <> 'adult' then
    select email into my_email from auth.users where id = me;
    if p_parent_email is null or position('@' in p_parent_email) = 0 then raise exception 'Parent email required'; end if;
    if lower(trim(p_parent_email)) = lower(my_email) then raise exception 'Parent email must differ from your own'; end if;
  end if;
  insert into profiles (id, display_name, birthdate, age_group, status, role)
  values (me, left(trim(p_name), 40), p_birthdate, g,
          case when g = 'adult' then 'active' else 'pending_parent' end,
          case when g = 'adult' then (case when p_role in ('client','freelancer') then p_role else 'client' end) else 'member' end);
  if g <> 'adult' then
    insert into parent_consents (child_id, parent_email) values (me, lower(trim(p_parent_email)));  -- the token is emailed to the parent by an Edge Function; the child never sees it
  end if;
  return json_build_object('age_group', g);
end $$;

create or replace function public.my_consent_status() returns text
language sql stable security definer set search_path = public as
$$ select status from parent_consents where child_id = auth.uid() order by created_at desc limit 1 $$;

create or replace function public.parent_view(p_token uuid) returns json
language sql stable security definer set search_path = public as
$$ select json_build_object('name', p.display_name, 'age_group', p.age_group, 'status', c.status)
   from parent_consents c join profiles p on p.id = c.child_id where c.token = p_token $$;

create or replace function public.parent_decide(p_token uuid, p_approve boolean) returns void
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  update parent_consents set status = case when p_approve then 'approved' else 'revoked' end, decided_at = now()
  where token = p_token and status = 'pending' returning child_id into cid;
  if cid is null then raise exception 'Link not valid'; end if;
  update profiles set status = case when p_approve then 'active' else 'suspended' end where id = cid;
end $$;

create or replace function public.open_thread(p_other uuid, p_job bigint default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); a uuid; b uuid; tid bigint;
begin
  if me is null or me = p_other then raise exception 'Not allowed'; end if;
  if not public.is_adult_active(me) or not public.is_adult_active(p_other) then raise exception 'Private chat is for adults only'; end if;
  a := least(me, p_other); b := greatest(me, p_other);
  select id into tid from threads where user_a = a and user_b = b;
  if tid is null then insert into threads (user_a, user_b, job_id) values (a, b, p_job) returning id into tid; end if;
  return tid;
end $$;

create or replace function public.my_threads() returns table (thread_id bigint, other_id uuid, other_name text, last_body text, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  select t.id, o.id, o.display_name,
         (select coalesce(m.body, '[image]') from messages m where m.thread_id = t.id order by m.created_at desc limit 1),
         coalesce((select max(m.created_at) from messages m where m.thread_id = t.id), t.created_at)
  from threads t join profiles o on o.id = case when t.user_a = auth.uid() then t.user_b else t.user_a end
  where auth.uid() in (t.user_a, t.user_b) and public.is_adult_active(auth.uid())
  order by 5 desc $$;

-- ============ triggers ============
create or replace function public.messages_guard() returns trigger language plpgsql as $$
begin
  new.flagged := coalesce(new.body ~ '(\+?\d[\s.-]?){8,}', false) or coalesce(new.body ~* '(whatsapp|telegram|واتس|تليجرام)', false);
  return new;
end $$;
create trigger trg_messages_guard before insert on public.messages for each row execute function public.messages_guard();

-- ============ public views (only what is safe to show) ============
-- Only active ADULT freelancers are public. Minors never appear. Birth date and email are never exposed.
create view public.public_freelancers as
  select id, display_name, headline, bio, category, skills, services, created_at
  from public.profiles where age_group = 'adult' and role = 'freelancer' and status = 'active';

create view public.monthly_leaderboard as
  select p.id as user_id, p.display_name, sum(e.points)::int as points
  from public.points_events e join public.profiles p on p.id = e.user_id
  where p.age_group in ('learn','teen') and p.status = 'active' and e.created_at >= date_trunc('month', now())
  group by p.id, p.display_name order by 3 desc;

-- ============ Row Level Security ============
alter table public.profiles enable row level security;
alter table public.parent_consents enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.reviews enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.threads enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.courses enable row level security;
alter table public.learning_plans enable row level security;
alter table public.contests enable row level security;
alter table public.submissions enable row level security;
alter table public.points_events enable row level security;

-- profiles: you can read only your own row; status, age and points cannot be edited from the browser
create policy profiles_select_own on public.profiles for select to authenticated using (id = auth.uid());
create policy profiles_update_own on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (display_name, headline, bio, category, skills, services) on public.profiles to authenticated;

-- parent_consents: no direct access at all (only the functions above)
-- portfolio
create policy portfolio_read on public.portfolio_items for select using (exists (select 1 from public.public_freelancers f where f.id = owner_id) or owner_id = auth.uid());
create policy portfolio_write on public.portfolio_items for insert to authenticated with check (owner_id = auth.uid() and public.has_role(auth.uid(), 'freelancer'));
create policy portfolio_delete on public.portfolio_items for delete to authenticated using (owner_id = auth.uid());
-- reviews: only adults who actually talked with the freelancer
create policy reviews_read on public.reviews for select using (true);
create policy reviews_write on public.reviews for insert to authenticated with check (
  reviewer_id = auth.uid() and public.is_adult_active(auth.uid()) and exists (select 1 from public.threads t where t.user_a = least(reviewer_id, freelancer_id) and t.user_b = greatest(reviewer_id, freelancer_id)));
-- jobs
create policy jobs_read on public.jobs for select using (status = 'open' or client_id = auth.uid());
create policy jobs_write on public.jobs for insert to authenticated with check (client_id = auth.uid() and public.has_role(auth.uid(), 'client'));
create policy jobs_update on public.jobs for update to authenticated using (client_id = auth.uid()) with check (client_id = auth.uid());
create policy jobs_delete on public.jobs for delete to authenticated using (client_id = auth.uid());
-- applications
create policy apps_read on public.applications for select to authenticated using (applicant_id = auth.uid() or exists (select 1 from public.jobs j where j.id = job_id and j.client_id = auth.uid()));
create policy apps_write on public.applications for insert to authenticated with check (applicant_id = auth.uid() and public.has_role(auth.uid(), 'freelancer'));
-- threads and messages: participants only, adults only
create policy threads_read on public.threads for select to authenticated using (auth.uid() in (user_a, user_b));
create policy messages_read on public.messages for select to authenticated using (exists (select 1 from public.threads t where t.id = thread_id and auth.uid() in (t.user_a, t.user_b)));
create policy messages_write on public.messages for insert to authenticated with check (sender_id = auth.uid() and public.is_adult_active(auth.uid()) and exists (select 1 from public.threads t where t.id = thread_id and auth.uid() in (t.user_a, t.user_b)));
create policy reports_write on public.reports for insert to authenticated with check (reporter_id = auth.uid());
-- learning
create policy courses_read on public.courses for select using (active);
create policy plans_read on public.learning_plans for select to authenticated using (user_id = auth.uid());   -- plans are created by the ai-plan Edge Function (service role)
create policy contests_read on public.contests for select using (true);
create policy subs_read on public.submissions for select to authenticated using (user_id = auth.uid());
create policy subs_write on public.submissions for insert to authenticated with check (
  user_id = auth.uid() and status = 'pending' and points = 0 and ai_note is null
  and ((kind = 'task' and public.is_active_learner(auth.uid())) or (kind = 'contest' and public.is_active_member(auth.uid()))));
-- points_events: read-only for users; written only by the review Edge Function with the service role
create policy points_read on public.points_events for select to authenticated using (user_id = auth.uid());

grant select on public.public_freelancers, public.monthly_leaderboard to anon, authenticated;

-- ============ storage buckets ============
insert into storage.buckets (id, name, public) values ('portfolio','portfolio',true), ('proofs','proofs',false), ('chat','chat',false) on conflict (id) do nothing;

create policy portfolio_obj_read on storage.objects for select using (bucket_id = 'portfolio');
create policy portfolio_obj_write on storage.objects for insert to authenticated with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text and public.has_role(auth.uid(), 'freelancer'));
create policy proofs_obj_all on storage.objects for all to authenticated
  using (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text and public.is_active_member(auth.uid()));
create policy chat_obj_read on storage.objects for select to authenticated using (bucket_id = 'chat' and exists (select 1 from public.threads t where t.id::text = (storage.foldername(name))[1] and auth.uid() in (t.user_a, t.user_b)));
create policy chat_obj_write on storage.objects for insert to authenticated with check (bucket_id = 'chat' and public.is_adult_active(auth.uid()) and exists (select 1 from public.threads t where t.id::text = (storage.foldername(name))[1] and auth.uid() in (t.user_a, t.user_b)));

-- ============ realtime for chat ============
alter publication supabase_realtime add table public.messages;
