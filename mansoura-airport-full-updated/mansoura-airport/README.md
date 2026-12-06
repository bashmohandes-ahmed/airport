# Mansoura Airport Management System

A React + Vite airport website and management portal backed by Supabase PostgreSQL. The public English homepage uses a custom aerial Egypt hero image. The management portal models all 15 entities in the supplied airport ERD, plus one optional restricted compliance extension.

## Features

- English public homepage with the generated Nile/Cairo/Pyramids aerial hero image.
- Live date and time displayed in the `Africa/Cairo` time zone on the public website and management dashboard.
- Public flight schedule search (only non-personal flight schedule fields are publicly readable).
- Management dashboard and CSV export.
- CRUD screens for all 15 original ERD entities: airports, terminals, gates, airlines, aircraft models, aircraft, routes, flights, passengers, bookings, tickets, baggage items, payments, employees and flight crew assignments.
- Booking form with a passenger dropdown populated from `passengers`; booking reference, date and status are prefilled.
- Ticket form with dropdowns for booking and flight, matching the ERD.
- Optional Travel Restrictions register linked to `passengers`. Only manually approved airport administrators can access this register. Demo rows are clearly synthetic (`DEMO-ID-...`) and are not real people, ID numbers, criminal records, court orders or valid restrictions.
- Admin membership table and Row Level Security (RLS).

## 1. Supabase setup

1. Open your Supabase project.
2. Open **SQL Editor**.
3. Run the full contents of `supabase/schema.sql`.
4. Open **Authentication → Users → Add user** and create your administrator account. Disable public sign-ups unless specifically required.
5. Copy the exact email used for the administrator and run this SQL in SQL Editor (replace the example email):

```sql
INSERT INTO public.airport_admins (user_id)
SELECT id FROM auth.users WHERE email = 'admin@example.com'
ON CONFLICT (user_id) DO NOTHING;
```

6. Sign in to the website with that account. The app checks membership in `public.airport_admins`.

The original ERD's 15 entities are unchanged. `travel_restrictions` is an optional 16th extension, linked to passengers. See `ERD_RELATIONSHIPS.md`.

## 2. Environment variables

The supplied `.env.example` is prefilled with the public Supabase Project URL and publishable key supplied for this project. On your computer, copy it to `.env.local` in the repository root. Do not create this file inside `src`.

```bash
# Windows Command Prompt
copy .env.example .env.local

# PowerShell
Copy-Item .env.example .env.local
```

The publishable key is intended for frontend use. Never use an `sb_secret_...` key, service-role key or database password in frontend code, GitHub or any `VITE_` variable. The app checks membership in `airport_admins`; being authenticated alone does not grant management access. `.env.local` is excluded by `.gitignore`.

For Vercel, add the same two variables under **Project → Settings → Environment Variables**, then redeploy. Vercel does not automatically treat `.env.example` as deployment variables.

## 3. Run locally

Install Node.js LTS, then run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Check the production bundle with:

```bash
npm run build
```

## 4. Deploy

Upload the contents of this directory to the root of a GitHub repository, preserving `src/`, `public/` and `supabase/`. Import the repository into Vercel. Use Vite, build command `npm run build`, output directory `dist`, and set the two environment variables in Vercel.

## Data entry order

1. Airports → Terminals → Gates.
2. Airlines → Aircraft Models → Aircraft.
3. Routes → Flights.
4. Passengers → Bookings → Tickets.
5. Baggage Items and Payments.
6. Employees → Crew Assignments.
7. Travel Restrictions only when supported by a current, verified official document and entered by an authorized administrator.

## Security and accuracy

- Operational tables are restricted to users added to `public.airport_admins`.
- The public homepage can read only the flight schedule; it cannot read passenger or reservation records.
- `travel_restrictions` uses the same admin-only database check and contains sensitive legal information. Store only the minimum necessary data, verify current official orders with the competent authority, and follow applicable law and retention policies. The application does not automatically decide or enforce whether a person may travel.
- All sample restriction entries are synthetic training examples and do not describe real people. SQL inserts no passenger identities or restriction records.
- Payment records are bookkeeping only; no card data or payment processing is implemented.
- This is an educational management-system starter project, not a certified airport operations platform or a government travel-ban system.

## Optional synthetic travel-restriction fixtures

For development/testing only, `supabase/demo_travel_restrictions.sql` inserts two clearly fictional demo passengers and placeholder review records (`DEMO-ID-0001` / `DEMO-ID-0002`). It does not describe real people, crimes, identity numbers, court orders or legally effective travel bans. Do not run the fixture in production. The records remain `Pending Verification` and must never be used to make travel decisions.
