# GradeBook

Student marks portal for the **5th Semester Internship Batch · NST-ADYPU**.
React (Vite) frontend, Node.js (Express) backend, Google Sheets as the only database.

## What it does

- **Login**: email + password, checked against the `users` tab. Sets a 2-hour httpOnly JWT cookie.
- **Dashboard**: the student's name, URN and one card per enrolled subject (marks / max + remarks).
- **AISD form details**: on the AISD card, open *Bi-weekly logs*, *Monthly reports* or *Manager feedback*
  to see every form: when it was released, when it was filled, and whether it was on time or delayed
  (manager feedback also shows the five ratings). Data comes from the AISD workbook (see below).
- **Grievance**: pick one of your subjects, describe the issue (max 1000 chars), get back an ID like `GRV-1763290000000K7QX`.
- **My grievances**: every grievance the student raised, its **status** (Pending / Resolved, which the
  student can change both ways) and the **instructor comment**.
- **Logout**.

## Setup

### 1. Google service account

1. In Google Cloud Console, enable the **Google Sheets API** for the project that owns the service account.
2. Create (or reuse) a service account and download its **JSON key**.
3. Open the spreadsheet and **Share** it with the service account's email as **Editor**
   (Editor is needed to append rows to the `Grievance` tab).
4. Share the **AISD workbook** spreadsheet with the same email as **Viewer** (only needed for AISD form details).
5. Save the key as `server/secrets/service-account.json`. The `secrets/` folder is gitignored, so never commit it.

### 2. Server

```bash
cd server
cp .env.example .env      # then set JWT_SECRET and SPREADSHEET_ID
npm install
npm run dev               # http://localhost:4000
```

`.env` keys:

| Key | Meaning |
|---|---|
| `PORT` | API port (default 4000, local only) |
| `JWT_SECRET` | Secret used to sign login tokens |
| `SPREADSHEET_ID` | ID of the Google Sheet (the part between `/d/` and `/edit` in its URL) |
| `GOOGLE_KEY_FILE` | Path to the service-account JSON (relative to `/server`). Used locally |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | The key file's contents, base64-encoded or raw JSON. Used on Vercel; wins over `GOOGLE_KEY_FILE` if both are set |
| `NODE_ENV` | `production` makes the cookie `Secure` (needs HTTPS). Automatic on Vercel |
| `WORKBOOK_SPREADSHEET_ID` | Optional. ID of the AISD workbook. Unset = AISD form details are hidden |

One-time sheet setup for the grievance columns (safe to re-run; it only fills blank statuses and submission times):

```bash
npm run setup:grievances   # adds G "Status" (Pending/Resolved dropdown), H "Instructor Comment" and I "Submitted At" (IST)
```

### 3. Client

```bash
cd client
npm install
npm run dev               # http://localhost:5173 (proxies /api to :4000)
```

App name, batch label and institute live in `client/src/config/app.js`.

### 4. Tests

```bash
cd server
npm test
```

Unit tests cover `AuthService`, `MarksService`, `GrievanceService` and `ComponentsService`. `SheetsClient` is replaced by
an in-memory `FakeSheetsClient`, so tests never touch the real sheet.

## Deploy to Vercel

The frontend and API deploy as **one Vercel project**, so they share a domain and the login cookie
works without CORS. [`vercel.json`](vercel.json) builds `client/` as static files and sends `/api/*`
to [`api/index.js`](api/index.js), which runs the same Express app as a serverless function.

1. **Use a fresh service-account key for production.** Google Cloud → IAM → Service Accounts →
   your account → Keys → Add key → JSON. Delete any key that has been shared or pasted anywhere.
2. **Import the repo:** vercel.com → Add New → Project → pick this repository. Leave
   Root Directory as the repo root; `vercel.json` sets the install, build and output settings.
3. **Add environment variables** (Settings → Environment Variables, for Production and Preview):

   | Name | Value |
   |---|---|
   | `JWT_SECRET` | A new random string. Don't reuse your local one |
   | `SPREADSHEET_ID` | The Google Sheet ID |
   | `GOOGLE_SERVICE_ACCOUNT_JSON` | `base64 -i path/to/new-key.json \| pbcopy`, then paste |
   | `WORKBOOK_SPREADSHEET_ID` | The AISD workbook ID (optional, enables AISD form details) |

   Don't set `PORT`, `GOOGLE_KEY_FILE` or `NODE_ENV`.
4. **Deploy**, then sign in with a real student account and check the dashboard and grievance pages.
   Environment variable changes need a redeploy (Deployments → ⋯ → Redeploy).

**Limits on serverless:** the login rate limit and the 60s cache live in each function instance's
memory. Vercel may run several instances and restart them, so the 5-tries limit is best-effort. For a
strict limit, back `express-rate-limit` with a shared store such as Upstash Redis.

## Spreadsheet contract (do not change)

| Tab | Columns |
|---|---|
| `users` | A Email (lowercase), B Password (5-char hex, compared as string) |
| `AISD`, `PEIE`, `Economics`, `Entrepreneurship`, `Combinatorics`, `SPM` | A URN, B Name, C Email, D Marks (header contains `(out of N)`), E Remarks |
| `Grievance` | A ID, B Category, C Text, D Student's email, E Student's Name, F Student's URN, **G Status** (Pending / Resolved dropdown), **H Instructor Comment**, **I Submitted At** (IST text, `YYYY-MM-DD HH:mm`) |

To add a subject, add a tab with the same columns and list its name in `server/src/config/subjects.js`.

### For instructors: answering a grievance

- Type your reply in column **H (Instructor Comment)** of that grievance's row. Students see it on
  *My grievances* within about a minute.
- Change column **G (Status)** with its dropdown. Students can also change it from their side.
- Column **I (Submitted At)** is filled in automatically when a student submits.
- Don't insert columns before I or reorder A–I; adding rows, sorting and filtering are fine.

### AISD workbook (separate spreadsheet, read-only)

GradeBook reads these tabs, matching columns **by header name** (see `server/src/config/workbook.js`):

| Tab | Used for |
|---|---|
| `AISD Raw - Students` | Maps a login (Email, else Enrollment number) to the Student ID; "Google Form logs submitted" count |
| `AISD Raw - Bi-Weekly Logs` | Rolled out on, Submitted on, Submitted?, Days taken, On time? |
| `AISD Raw - Monthly Reports` | Report no., Milestone, Status, Rolled out on, Submitted on, On time?, Manager reviewed?, Note |
| `AISD Raw - Manager Feedback` | Milestone, Rolled out on, Submitted on, accuracy answer, five 1–5 ratings |
| `Admin` | Bi-weekly cutoff (7 days), Monthly report cutoff (10 days), highest rating (5) |

On time / delayed is taken from the workbook's own "On time?" column, which already applies the Admin
cutoffs. Logs filled on the old Google Form only have a count in the workbook (no dates), so they
appear first as plain "Log 1", "Log 2"… rows marked **On time** (set in code, matching the Admin
setting "Old Google Form entries count as on time"); portal logs are numbered after them. If a fill
date is earlier than its release date (a data-entry issue), the fill date is hidden rather than shown
as a contradiction.

The `Grievance` tab's B (Category), D (Email) and F (URN) are kept as plain text; re-running
`npm run setup:grievances` removes any dropdowns or smart chips that appear there.

## API

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/api/login` | — | `{ email, password }`. Rate-limited to 5 failed tries / 15 min per email |
| POST | `/api/logout` | — | Clears the cookie |
| GET | `/api/me/marks` | cookie | Only the logged-in student's rows |
| POST | `/api/grievances` | cookie | `{ category, text }` → `{ id }` |
| GET | `/api/me/grievances` | cookie | The student's own grievances with status and instructor comment |
| PATCH | `/api/grievances/:id/status` | cookie | `{ status: "Pending" \| "Resolved" }`. 404 unless it's the student's own grievance |
| GET | `/api/me/components/aisd` | cookie | Every AISD bi-weekly log, monthly report and manager feedback form for the student |

The student's email always comes from the token, never from the request body, so nobody can read or
file for another student. The `users` tab is never returned by any endpoint.

## Architecture

```
api/index.js        Vercel function entry: exports the Express app
vercel.json         build settings + /api and SPA rewrites
server/src
├── infra/          SheetsClient (googleapis wrapper), CacheService (60s TTL), toRecords
├── repositories/   UserRepository, MarksRepository, GrievanceRepository, WorkbookRepository
├── services/       AuthService, MarksService, GrievanceService, ComponentsService
├── controllers/    thin HTTP adapters
├── middleware/     requireAuth, loginRateLimit, errorHandler
└── container.js    composition root: wires everything via constructors
```

### Where SOLID and design patterns are used

| Where | Principle / pattern | Why |
|---|---|---|
| One class per job (Sheets I/O, cache, each data area, each flow, HTTP) | **Single Responsibility** | Small files, so a bug points to one place |
| `config/subjects.js` + max mark parsed from the header | **Open/Closed** | New subject = config entry, no code change |
| `FakeSheetsClient` has the same shape as `SheetsClient` | **Liskov Substitution** | Tests swap it in without services noticing |
| Repositories expose only `findByEmail` / `append` | **Interface Segregation** | Services get exactly what they need |
| Constructors receive dependencies; `container.js` builds them | **Dependency Inversion + DI** | Services never create their own infrastructure, so they're easy to test |
| `*Repository` classes | **Repository pattern** | Column letters live in one place |
| `container.js` | **Composition Root** | Every `new` is in one file |
| `CacheService.getOrLoad` + `invalidate` after grievance writes | **Cache-aside** | Stays within the Sheets API quota; students see their own changes at once |
| Two `SheetsClient` instances (marks sheet + AISD workbook) built in `container.js` | **Dependency Injection** | One class serves both spreadsheets; tests pass two fakes |
| `config/workbook.js` + `toRecords`/`pick` (match by header text) | **Open/Closed** | Workbook columns can move or be renamed with a one-line config change |
| `SubjectCard` takes `children`; `AisdDetails` loads data, `ComponentSection` only renders | **Composition / presentational split** | The card stays reusable on the grievance page |
| `ApiClient` (client) | **Facade** | Components never touch `fetch` |
| `ProtectedRoute` loads data once, pages read it via outlet context | **Container / presentational split** | Pages stay mostly presentational |
