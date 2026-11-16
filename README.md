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
cp .env.example .env      # then set JWT_SECRET to a long random string
npm install
npm run dev               # http://localhost:4000
```

`.env` keys:

| Key | Meaning |
|---|---|
| `PORT` | API port (default 4000) |
| `JWT_SECRET` | Secret used to sign login tokens |
| `SPREADSHEET_ID` | ID of the Google Sheet |
| `GOOGLE_KEY_FILE` | Path to the service-account JSON (relative to `/server`) |
| `CLIENT_ORIGIN` | URL of the React app |
| `NODE_ENV` | `production` makes the cookie `Secure` (needs HTTPS) |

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
