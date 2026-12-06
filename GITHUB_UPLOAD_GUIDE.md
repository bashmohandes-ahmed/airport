# GitHub Upload Guide — Mansoura Airport

## 1. Folder structure

Create a repository named `mansoura-airport-management`. Extract the ZIP file and upload the **contents** of the extracted project folder to the repository root (do not upload the ZIP as a single file). The structure should look exactly like this:

```text
mansoura-airport-management/
├── index.html
├── package.json
├── vite.config.js
├── .gitignore
├── .env.example
├── README.md
├── GITHUB_UPLOAD_GUIDE.md
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── styles.css
│   ├── components/
│   │   ├── DataTable.jsx
│   │   ├── Sidebar.jsx
│   │   ├── StatCard.jsx
│   │   └── Topbar.jsx
│   ├── lib/
│   │   ├── data.js
│   │   └── supabase.js
│   └── pages/
│       ├── ManagementPage.jsx
│       ├── Overview.jsx
│       └── SettingsPage.jsx
└── supabase/
    └── schema.sql
```

## 2. What goes inside each folder?

- `src/`: all React application source code.
- `src/components/`: reusable interface elements (sidebar, top bar, data table and statistic cards).
- `src/lib/`: Supabase client setup and preview/demo data.
- `src/pages/`: dashboard, management pages and settings page.
- `supabase/`: SQL schema that creates all airport management tables and access policies.

The files directly in the project root are the Vite entry page, package/dependency definitions, Vite configuration, Git ignore rules and documentation.

## 3. Files that must NOT be uploaded

Do not upload `.env.local`, `.env`, `node_modules/` or `dist/`. The included `.gitignore` excludes these. Never upload a Supabase `sb_secret_...` key, service-role key or database password. The publishable key in this package is intended for public frontend use.

## 4. Add your local Supabase settings

The supplied Project URL and publishable key are already configured in `src/lib/supabase.js`. No code changes or `.env.local` file are required. If you prefer environment variables, create `.env.local` in the same folder as `package.json`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SB_PUBLISHABLE_KEY
```

The example below is prefilled with your Project URL and publishable key. Do not add a secret key.

## 5. Run the project

Install Node.js LTS, open a terminal in the project root, then run:

```bash
npm install
npm run dev
```

## 6. Upload to GitHub

1. Create an empty GitHub repository.
2. Extract the ZIP on your computer.
3. Upload all files and folders shown in the tree above to the repository root. Make sure hidden files such as `.gitignore` and `.env.example` are included.
4. Do not upload `.env.local`.

## 7. Deploy with Vercel

Import the GitHub repository into Vercel. Set the build command to `npm run build` and output directory to `dist`. The app already includes the public connection values. Optionally, in Vercel → Project Settings → Environment Variables, add these same values to override the defaults:

- `VITE_SUPABASE_URL` = your Supabase Project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable key

Redeploy after saving the environment variables.

## 8. Create the database

In your Supabase project, open SQL Editor, open `supabase/schema.sql` from this repository, copy its full contents and run it. Then create an administrator account under Authentication → Users.
