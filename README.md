# 2ALL — website

Static front-end (no build step) + Supabase backend. Free tiers are enough to start.

## 0. Run it on your computer (do this first)
Do NOT double-click `index.html`: browsers block it and the page stays blank. Use a local server instead:
- In the project folder run `python3 -m http.server 8000`, then open **http://localhost:8000**, or
- In VS Code install the **Live Server** extension, right-click `index.html` → Open with Live Server.

Until the backend is connected you will see a "Connect your backend" page. That is expected.

## 1. Backend (about 15 minutes)
1. Create a free project at supabase.com.
2. **SQL Editor** → paste `supabase/schema.sql` → Run. This creates the tables, the safety rules (RLS) and the storage buckets.
3. **Authentication → Providers → Email**: keep "Confirm email" ON.
4. **Authentication → URL Configuration**: add `http://localhost:8000` and your final site URL.
5. **Project Settings → API**: copy the Project URL and the `anon` key into `js/config.js`. Never put the `service_role` key in the site.
6. Add a few free YouTube courses (video id only) in **Table editor → courses** for each field. The learning plan will pick only from this list.
7. Add a contest in **contests** (title and end date).

## 2. Parent approval emails
1. Create a free account at resend.com and verify a sender address.
2. Install the Supabase CLI, then: `supabase functions deploy send-parent-email` and set the secrets listed at the top of `supabase/functions/send-parent-email/index.ts`.
3. **Database → Webhooks**: new webhook on table `parent_consents`, event INSERT, type Supabase Edge Function → `send-parent-email`.
Until this is set up you can test approval by copying a `token` from the `parent_consents` table and opening `#/parent/TOKEN`.

## 3. Publish
Upload this folder to a GitHub repository and turn on **Settings → Pages** (branch `main`, root). Open the site URL.

## Still to build
- `ai-plan` Edge Function: builds the learning plan from the `courses` table (the AI may only choose from that list) and saves it to `learning_plans`.
- `review-submission` Edge Function: reviews proof images with a vision model, sets `status`, `ai_note`, writes `points_events`, and sends doubtful cases to human review. Contest winners always get a human check.
- Until these two exist, "Make my plan" shows a friendly "not available yet" message and submissions stay "Pending".

## Before going live
- Have a lawyer review the age rules (minimum age 11), parent consent, contests and the Terms/Privacy pages in `js/views.js`.
- Age checking can never be perfect. The safety does not rely on age alone: minors have no private chat, no public profile and no contact with adults, and all of that is enforced in the database.
- Make sure an administrator reviews `reports` and flagged messages (`messages.flagged = true`) regularly.
