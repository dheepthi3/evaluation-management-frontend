# evaluation-management-frontend (React + Vite)

Pages: login/register, evaluator dashboard (submit a final score), admin dashboard (evaluations, assignments, submissions).
Role-based views: the role returned by the backend at login decides which dashboard is shown; the API enforces it again.

## Run locally
```bash
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:8080
npm run dev              # http://localhost:5173
```

## Deploy (Vercel / Netlify)
Build command `npm run build`, output directory `dist`, environment variable `VITE_API_URL` = your live backend URL (no trailing slash).
Then set `CORS_ORIGINS` on the backend to the frontend's URL.
