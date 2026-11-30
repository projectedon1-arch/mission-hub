# Anointed Mission: Mission Hub

The members' portal for anointedmission.ca: sign-in, family sign-ups with guardian consent, program enrolment, volunteer screening, sessions and attendance, the instructor weekly activity log, and a staff area.

Built with Next.js 15, Supabase (database, sign-in, row level security) and Tailwind CSS 4. Runs on the free plans of Vercel and Supabase.

## What it does

| Who | What they can do |
| --- | --- |
| Parent or guardian | Add children aged 10 to 17, give and withdraw consent, request program places |
| Participant 18 to 25 | Request program places for themselves |
| Volunteer | Apply, then follow their screening: references, Vulnerable Sector Check, training, introductory period |
| Instructor | Run groups, add sessions with a second adult, take attendance, log weekly hours and topics |
| Staff | Approve enrolments, move volunteers through screening, create groups, see teaching activity |
| Admin | Everything staff can do, plus assign roles |

Rules enforced by the database itself, not only by the app:

- Nobody under 18 can hold their own account or be enrolled without a guardian's consent on file.
- People can only choose learner, parent or volunteer for themselves. Only an admin can make someone an instructor, staff or admin.
- Only staff can approve an enrolment or move a volunteer forward.
- A volunteer cannot be marked as serving until references, the Vulnerable Sector Check and training are all complete.
- Every family can only see its own records.
- Changes to roles, participants, consents, enrolments, attendance, volunteer applications and activity logs are written to an audit log.

## Set up (about 20 minutes)

### 1. Supabase

1. In your Anointed Mission Supabase account, create a new project. Region: **Canada (Central)**.
2. Open **SQL Editor > New query**, paste all of `supabase/migrations/0001_init.sql`, and click **Run**.
3. Go to **Authentication > URL Configuration**:
   - Site URL: `https://portal.anointedmission.ca`
   - Redirect URLs: add `https://portal.anointedmission.ca/**` and `http://localhost:3000/**`
4. Go to **Project Settings > API** and keep this page open. You need the **Project URL** and the **anon public** key for step 3. Never use the `service_role` key in this app.

### 2. GitHub

1. Create a new **private** repository called `mission-hub` in the Anointed Mission GitHub account.
2. Click **uploading an existing file**, drag in everything from this folder (not `node_modules` or `.next`), and commit.

### 3. Vercel

1. In the Anointed Mission Vercel account, click **Add New > Project** and import the `mission-hub` repository.
2. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`: the Project URL from Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the anon public key
   - `NEXT_PUBLIC_SITE_URL`: `https://portal.anointedmission.ca`
3. Click **Deploy**.
4. In the project, go to **Settings > Domains** and add `portal.anointedmission.ca`. Vercel shows a CNAME record. Add it where anointedmission.ca's DNS is managed (usually cPanel > Zone Editor).

### 4. Make yourself the first admin

1. Open `https://portal.anointedmission.ca`, create your account and confirm your email.
2. In Supabase **SQL Editor**, run (with your own email):

```sql
update public.profiles set role = 'admin', onboarded = true
where id = (select id from auth.users where email = 'you@anointedmission.ca');
```

From then on, assign instructor and staff roles from **Staff > People and roles**.

### 5. Link it from the website

The website's **Sign In** button points to `/mission-hub/`. Change it to `https://portal.anointedmission.ca` once the domain is live.

## Run locally

```bash
cp .env.example .env.local   # then fill in the two Supabase values
npm install
npm run dev
```

## Project layout

```
app/                 pages (one folder per screen)
  auth/              sign-in actions, email link callback, sign out
  family/            children and guardian consent
  programs/          program list and place requests
  volunteer/         application and screening progress
  log/               instructor weekly activity log
  cohorts/           groups, sessions, attendance
  staff/             approvals, screening, people and roles
components/          shared layout pieces
lib/                 Supabase clients and helpers
supabase/migrations/ the database: tables, rules and security
```

## Preview with sample data (developers only)

```bash
AM_DEMO=1 NEXT_PUBLIC_SUPABASE_URL=https://x.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=x npm run build
AM_DEMO=1 NEXT_PUBLIC_SUPABASE_URL=https://x.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=x npm start
```

Set a browser cookie `am_demo_role` to `admin`, `instructor`, `parent`, `volunteer` or `learner` to see each view. Preview mode never runs on Vercel.

## Database changes

Run each file in `supabase/migrations` once, in order, in the Supabase SQL Editor.
