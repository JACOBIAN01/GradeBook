# GradeBook

Student marks portal for the **5th Semester Internship Batch · NST-ADYPU**.
React (Vite) frontend, Node.js (Express) backend, Google Sheets as the only database.

## What it does

- **Login**: email + password, checked against the `users` tab. Sets a 2-hour httpOnly JWT cookie.
- **Dashboard**: the student's name, URN and one card per enrolled subject (marks / max + remarks).
- **Grievance**: pick one of your subjects, describe the issue (max 1000 chars), get back an ID like `GRV-1763290000000K7QX`.
- **Logout**.

## Setup

### 1. Google service account

1. In Google Cloud Console, enable the **Google Sheets API** for the project that owns the service account.
2. Create (or reuse) a service account and download its **JSON key**.
3. Open the spreadsheet and **Share** it with the service account's email as **Editor**
   (Editor is needed to append rows to the `Grievance` tab).
4. Save the key as `server/secrets/service-account.json`. The `secrets/` folder is gitignored, so never commit it.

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

Unit tests cover `AuthService`, `MarksService` and `GrievanceService`. `SheetsClient` is replaced by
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
| `Grievance` (append-only) | A ID, B Category, C Text, D Student's email, E Student's Name, F Student's URN |

To add a subject, add a tab with the same columns and list its name in `server/src/config/subjects.js`.

## API

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/api/login` | — | `{ email, password }`. Rate-limited to 5 failed tries / 15 min per email |
| POST | `/api/logout` | — | Clears the cookie |
| GET | `/api/me/marks` | cookie | Only the logged-in student's rows |
| POST | `/api/grievances` | cookie | `{ category, text }` → `{ id }` |

The student's email always comes from the token, never from the request body, so nobody can read or
file for another student. The `users` tab is never returned by any endpoint.

## Architecture

```
api/index.js        Vercel function entry: exports the Express app
vercel.json         build settings + /api and SPA rewrites
server/src
├── infra/          SheetsClient (googleapis wrapper), CacheService (60s TTL)
├── repositories/   UserRepository, MarksRepository, GrievanceRepository
├── services/       AuthService, MarksService, GrievanceService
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
| `CacheService.getOrLoad` | **Cache-aside** | Stays within the Sheets API quota |
| `ApiClient` (client) | **Facade** | Components never touch `fetch` |
| `ProtectedRoute` loads data once, pages read it via outlet context | **Container / presentational split** | Pages stay mostly presentational |
