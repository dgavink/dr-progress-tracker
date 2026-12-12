# DR Research Progress Tracker

A small web app for tracking day-to-day progress on the final-year project *"An Edge-Optimized Deep Learning Framework for Automated Triage, Severity Grading, and Knowledge-Driven Clinical Decision Support for Diabetic Retinopathy"*.

- **Student** (Gavin): full edit. Board (To do / In progress / Hold / Done), daily log, hours, plan settings, export.
- **Supervisor** (Ms. Maheshika Dayananda): read-only view of everything, plus comments on tasks and log entries.
- **Dashboard:** overall progress, progress per objective, a chart of actual progress against the 60% target for the interim presentation, hours per week, overdue and on-hold counts.

Stack: React + TypeScript (Vite), Vercel serverless functions in `api/`, Upstash Redis for storage. No sign-up page; the two accounts are set by environment variables and checked on the server (signed httpOnly cookie, login rate limit; optional scrypt hashes).

> **Never put patient images, dataset files or personal health data in this app.** It holds only task titles, notes, dates and hours.

## Run it on your computer

```bash
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
# open .env and fill in STUDENT_PASSWORD, SUPERVISOR_PASSWORD and SESSION_SECRET (any long random text)
npm run dev              # open http://localhost:5173
```

Locally, data is saved in `.data/dev-store.json` (ignored by git). Other commands: `npm test`, `npm run typecheck`, `npm run build`.

## Put it on GitHub

```bash
git remote add origin https://github.com/<your-username>/dr-progress-tracker.git   # create an empty PRIVATE repo first
git branch -M main
git push -u origin main
```

## Deploy on Vercel (free Hobby plan)

1. Vercel dashboard, **Add New, Project**, import the GitHub repo. The Vite settings are detected automatically.
2. Open the project's **Storage** tab (or the Marketplace), add **Upstash Redis**, and connect it to this project. It adds the Redis variables for you.
3. **Settings, Environment Variables**, add: `STUDENT_USERNAME`, `STUDENT_PASSWORD`, `SUPERVISOR_USERNAME`, `SUPERVISOR_PASSWORD`, `SESSION_SECRET` (any long random text). Use passwords you do not use anywhere else.
4. **Deployments, Redeploy** so the variables take effect.
5. Open the site and sign in as each role to check it. The supervisor must not be able to edit tasks.
6. Send the supervisor her username and password **privately, in separate messages**. She does not need a Vercel or GitHub account.

To change a password later: edit the value in Vercel and redeploy. Changing `SESSION_SECRET` signs everyone out. (Optional: `STUDENT_PASSWORD_HASH` / `SUPERVISOR_PASSWORD_HASH`, made with `npm run hash -- "password"`, are also supported and used when set.)

## Backup

Use **Settings & export, Download everything (JSON)** now and then. Restoring is manual (the file has the tasks, logs, comments and settings).

## Notes

- The board is seeded on first load with the 21 tasks from the work plan (about 150 hours). Edit them freely.
- Progress % is weighted by estimated hours. The plan line rises evenly from 0% on the start date to the target % on the interim date.
- The page refreshes every minute so the supervisor sees new updates without reloading.
- Comments are stored separately from tasks, so the supervisor can never overwrite the student's data.
