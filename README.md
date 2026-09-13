# AssignTrack

AssignTrack is a full-stack assignment management platform for students, faculty, and administrators. The existing login UI is preserved and now authenticates against an Express API with JWT sessions, bcrypt password hashing, role checks, persistent development data, real multipart uploads, grading, and notifications.

## Stack

- React 19 and Vite
- Node.js and Express
- JSON persistence for local development (replaceable with MongoDB)
- JWT and bcryptjs authentication
- Multer file uploads

## Run locally

Install dependencies, then run both services:

```bash
npm install
npm run dev:full
```

The frontend is available at `http://localhost:5173` and the API at `http://localhost:5000`. `npm run server` starts only the API; `npm run dev` starts only Vite.

The API creates `server/data/assigntrack.json` and stores uploaded files in `server/uploads/` on first start. Both are ignored by Git.

## Development accounts

These seeded accounts are for local development only:

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `Admin@123` |
| Faculty | `faculty` | `Faculty@123` |
| Student | `student` | `Student@123` |

## Main API areas

- `/api/auth`: login, registration, session lookup, logout
- `/api/students`: dashboard, assignments, submissions, grades, profile
- `/api/faculty`: assignments, submissions, evaluation, resubmission requests
- `/api/admin`: dashboard, users, subjects, assignments
- `/api/files/:filename`: authenticated submission downloads

Set `JWT_SECRET` and `PORT` in the environment for non-development use. Copy `.env.example` to `.env` to configure local values.

### Google login setup

Google login is implemented with Google's OAuth 2.0 authorization-code flow. It is intentionally disabled until credentials are supplied; the button will return a configuration error rather than pretending a login succeeded.

1. Create an OAuth 2.0 Web application credential in Google Cloud Console.
2. Add `http://localhost:5000/api/auth/google/callback` as an authorized redirect URI.
3. Copy `.env.example` to `.env` and fill `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, and `FRONTEND_URL`.
4. Restart `npm run server` or `npm run dev:full`.

Existing Google accounts are linked by email. New Google accounts receive the safe default `student` role; an admin can later manage the account.

The local JSON store is intentionally simple for a BSc project demo; a MongoDB adapter can replace `server/data/assigntrack.json` without changing the frontend API contract.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
