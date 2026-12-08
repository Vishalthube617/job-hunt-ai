# JobPilot – AI Job Application Assistant

A full-stack MERN job application tracker with a Retrieval-Augmented Generation (RAG) pipeline powered by the Google Gemini API. Users track job applications across stages, upload a PDF resume, and generate tailored cover letters and interview questions grounded strictly in their own resume excerpts.

## Tech Stack (Free Tier)
- **Frontend**: React (Vite), React Router, Axios, Tailwind CSS
- **Backend**: Node.js, Express, Mongoose, Zod, Multer, `pdf-parse`
- **Database**: MongoDB Atlas M0 (free tier)
- **Auth**: JWT (7-day expiry) + `bcryptjs`
- **AI**: Google Gemini API (`@google/genai`) for both text generation (`gemini-4-hydrogen`) and embeddings (`gemini-embedding-2`)
- **Security**: `helmet`, `cors`, `express-rate-limit`, `zod`

## Environment Setup
1. Copy `server/.env.example` to `server/.env` and fill in your credentials:
   - `MONGODB_URI`: MongoDB Atlas connection string
   - `JWT_SECRET`: Strong random string for signing 7-day JWTs
   - `CLIENT_ORIGIN`: Allowed frontend origin (e.g. `http://localhost:3000`)
   - `GEMINI_API_KEY`: Google AI Studio API key
   - `GEMINI_TEXT_MODEL`: `gemini-4-hydrogen`
   - `GEMINI_EMBEDDING_MODEL`: `gemini-embedding-2`

## Running Locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the unified dev server (React client + `/api/*` Express routes on port `3000`):
   ```bash
   npm run dev
   ```
3. Or run the Express API server standalone (port `5000` by default):
   ```bash
   npm run dev:server
   ```

## API Endpoints
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Applications** (JWT required):
  - `GET /api/applications?status=Applied&search=google&sort=-createdAt`
  - `POST /api/applications`
  - `GET /api/applications/:id`
  - `PUT /api/applications/:id`
  - `PATCH /api/applications/:id/status`
  - `DELETE /api/applications/:id`
- **Resume** (JWT required):
  - `POST /api/resume/upload` (multipart field `resume`, PDF only, 5 MB max)
  - `GET /api/resume` (metadata only)
  - `DELETE /api/resume`
- **AI Generation** (JWT required, 10 requests/hour per user):
  - `POST /api/applications/:id/cover-letter`
  - `POST /api/applications/:id/interview-questions`

## Deployment (Free Tiers: MongoDB Atlas, Render, Vercel)

### 1. MongoDB Atlas (M0 Free Tier)
1. Create a free M0 cluster in MongoDB Atlas and create a database user with read/write access.
2. Under **Security → Network Access**, click **Add IP Address → Allow Access from Anywhere** (`0.0.0.0/0`) so Render's dynamic IPs can connect.
3. Copy your `mongodb+srv://...` connection string.

### 2. Backend API on Render (Free Web Service)
1. Push this repository to GitHub and create a new **Web Service** on Render pointing to the repo.
2. Configure the service:
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start` (runs `node server/server.js`)
   - **Health Check Path**: `/api/health`
3. Add the following **Environment Variables** in Render:
   - `MONGODB_URI` = your Atlas M0 connection string
   - `JWT_SECRET` = a long random secret string
   - `GEMINI_API_KEY` = your Google AI Studio API key
   - `GEMINI_TEXT_MODEL` = `gemini-4-hydrogen`
   - `GEMINI_EMBEDDING_MODEL` = `gemini-embedding-2`
   - `CLIENT_ORIGIN` = your Vercel URL (e.g. `https://jobpilot-app.vercel.app`) — add this after deploying the frontend on Vercel
4. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `{"ok":true,"status":"healthy"}`.

### 3. Frontend Client on Vercel (Free Hobby Tier)
1. Import the same GitHub repository into Vercel.
2. Configure the build settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add the **Environment Variable** in Vercel:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
4. Deploy (`vercel.json` automatically rewrites client-side React Router routes to `index.html`).
5. Copy your final Vercel URL back into Render's `CLIENT_ORIGIN` environment variable (no trailing slash) and trigger a Render redeploy if needed.

### 4. Post-Deploy Smoke Test
- Open your Vercel URL, register a user, and create an application.
- Upload a PDF resume on the **Resume** page and verify the chunk count appears.
- Generate a cover letter and interview questions on an application detail page (note: Render free-tier instances sleep after 15 minutes of inactivity, so the first request after idle may take ~30–50 seconds to wake up).

