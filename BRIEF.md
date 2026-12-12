# Brief

## 1. Purpose
A small web app where Gavin (student) records day-to-day progress on his final-year research project, and his supervisor, Ms. Maheshika Dayananda, can open it from anywhere to see the current status. Project: "An Edge-Optimized Deep Learning Framework for Automated Triage, Severity Grading, and Knowledge-Driven Clinical Decision Support for Diabetic Retinopathy". It must be simple, fast and free to host.

## 2. Key decisions (already made)
- **Login:** "local login" must not be browser-only, because then the supervisor could never see Gavin's updates and anyone could bypass it. Use **two fixed accounts checked on the server**:
  - `student`: full edit.
  - `supervisor`: read everything, may add comments only.
  - Usernames and passwords come from environment variables (store only password hashes, bcrypt). No sign-up page, no third-party accounts. Session = signed, httpOnly cookie, 7-day expiry. Rate-limit login attempts.
- **Shared data:** stored in a free hosted store so both users see the same data. Use **Upstash Redis through the Vercel Marketplace** (or Vercel KV if offered). Keep a small data-access layer so the store can be swapped.
- **Stack:** Next.js (App Router) + TypeScript + Tailwind, deployed on Vercel. Keep it light: no heavy UI libraries.
- **No sensitive data:** this app must never hold patient images, dataset files or personal health data. Only task titles, notes, dates and hours.

## 3. Features
1. **Login page** (two roles as above) and logout.
2. **Board view:** columns **To do, In progress, Hold, Done**. Student can drag cards between columns or use a status dropdown (dropdown required for mobile). Supervisor sees it read-only.
3. **Task fields:** title, objective tag (Setup, Obj 1 Grading, Obj 2 Quality check, Obj 3 Edge, Obj 4 Explainability, Obj 5 Knowledge graph, Writing, Ethics, Presentation), status, due date, estimated hours, hours spent, notes, `updatedAt`. Student can add, edit and delete tasks.
4. **Daily log:** student adds one short entry per day (date, text, hours worked, optional linked task). Shown as a timeline, newest first.
5. **Progress dashboard** (home page):
   - Overall % done (tasks done / total, weighted by estimated hours).
   - % done per objective (bar chart).
   - A line showing **the 60% target for the interim presentation (before 10 March 2027)** versus actual progress. Interim date and target % are editable settings.
   - Hours logged per week.
   - "Overdue" and "On hold" counts.
6. **Supervisor comments:** the supervisor can add a short comment on any task or on a log entry. Student sees them with an "unread" marker.
7. **Export:** download all data as JSON and the task list as CSV (student and supervisor).
8. **Responsive and accessible:** works on a phone, keyboard friendly, sensible colours, dark mode optional.

## 4. Seed data (load on first run, student can edit)
Project start 2026-12-12. Interim presentation 2027-03-09. Hours are estimates (about 150 h total).

| Objective | Task | Due | Est. h |
|---|---|---|---|
| Setup | Create Kaggle (phone-verified) and Colab accounts, test GPU | 2026-12-14 | 2 |
| Setup | Create GitHub repo and folder structure | 2026-12-14 | 1 |
| Setup | Download APTOS 2019, register for IDRiD, request FGADR | 2026-12-18 | 3 |
| Setup | EDA notebook: class counts, image samples, fixed stratified split | 2026-12-22 | 6 |
| Ethics | Send plan to supervisor and confirm ethics form status | 2026-12-14 | 1 |
| Obj 1 Grading | Preprocessing pipeline (resize, CLAHE, augmentation) | 2026-12-28 | 6 |
| Obj 1 Grading | EfficientNet-B0 baseline training and tuning | 2027-01-08 | 12 |
| Obj 1 Grading | ResNet50 and MobileNetV2 baselines | 2027-01-15 | 8 |
| Obj 1 Grading | 5-fold CV, QWK, per-class results | 2027-01-20 | 6 |
| Obj 1 Grading | External test on IDRiD, report the drop | 2027-01-22 | 4 |
| Obj 2 Quality check | Pretrained MobileNetV2 quality check, flag unusable images | 2027-01-22 | 10 |
| Obj 4 Explainability | Prepare IDRiD/FGADR lesion masks and patch dataset | 2027-01-29 | 8 |
| Obj 4 Explainability | Train lightweight lesion U-Net (Dice loss) | 2027-02-05 | 14 |
| Obj 4 Explainability | Grad-CAM and Grad-CAM++ baselines | 2027-02-05 | 5 |
| Obj 4 Explainability | First comparison: deletion/insertion, Dice/IoU | 2027-02-26 | 8 |
| Obj 3 Edge | Design student network, distil from EfficientNet-B0 | 2027-02-12 | 12 |
| Obj 3 Edge | Export ONNX, first run on Android phone | 2027-02-19 | 8 |
| Obj 5 Knowledge graph | Write grade/lesion/advice rules from ICDR and ADA | 2027-02-12 | 6 |
| Obj 5 Knowledge graph | Small Neo4j graph with grade-to-lesion cross-check | 2027-02-19 | 8 |
| Writing | Draft thesis chapters 1 and 2 from the proposal | 2027-02-26 | 8 |
| Presentation | Slides, short demo, rehearse with supervisor | 2027-03-08 | 10 |

All seed tasks start in **To do**.

## 5. Engineering requirements
- Strict TypeScript, ESLint, a handful of unit tests (progress maths, auth, role permissions) and one end-to-end smoke test.
- Server-side permission check on every write route (supervisor may only create comments).
- Validate all input on the server (zod). No secrets in the repo. Provide `.env.example`.
- README with: run locally, env variables, how to generate password hashes, how to deploy, how to back up data.
- Git: `main` branch, small clear commits, `.gitignore` for node and env files.

## 6. Environment variables
`STUDENT_USERNAME`, `STUDENT_PASSWORD_HASH`, `SUPERVISOR_USERNAME`, `SUPERVISOR_PASSWORD_HASH`, `SESSION_SECRET`, plus the Redis URL/token the Vercel integration adds.

## 7. Steps only Gavin can do (Claude Code should stop and ask for these)
1. Create an empty **private** GitHub repo and give Claude Code the remote URL.
2. In Vercel: **Add New, Project, import the repo**. Add the Upstash Redis integration and paste the env variables.
3. Choose the supervisor's password and send it to her privately (not by chat or email together with the username).
4. Open the deployed URL, log in as both roles and check that the permissions work.

## 8. Definition of done
- Both roles can log in on the Vercel URL; the supervisor cannot edit tasks.
- Student edits show up for the supervisor after a refresh.
- Dashboard shows overall, per-objective and 60%-target progress from the seed data.
- Tests pass, README is complete, repo is pushed.
