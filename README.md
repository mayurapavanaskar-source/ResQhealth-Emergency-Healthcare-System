# PulsePoint — Emergency Healthcare Response System

A full-stack, real-time emergency response platform connecting **Patients**, **Hospitals**, and **Volunteers**. 100% free stack: React, Node/Express, MongoDB Atlas, Socket.IO, Leaflet/OpenStreetMap, JWT.

---

## 1. Project Structure

```
emergency-healthcare-system/
├── backend/          # Express API + Socket.IO + MongoDB
├── frontend/          # React (Vite) client
├── render.yaml        # Render deployment blueprint (backend)
└── README.md
```

## 2. Prerequisites

- Node.js 18+ and npm installed
- A free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) account
- A free [GitHub](https://github.com) account
- A free [Render](https://render.com) account (backend hosting)
- A free [Vercel](https://vercel.com) account (frontend hosting)

## 3. Run Locally (Step by Step)

### Step 1 — Set up MongoDB Atlas (free tier)
1. Create an account at MongoDB Atlas → create a new **free M0 cluster**.
2. Under **Database Access**, create a database user with a username/password.
3. Under **Network Access**, add IP `0.0.0.0/0` (allow access from anywhere — fine for a college project).
4. Click **Connect → Drivers**, copy the connection string, e.g.:
   `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
5. Add a database name to it, e.g. append `/emergency_healthcare` before the `?`.

### Step 2 — Backend setup
```bash
cd backend
cp .env.example .env
```
Open `.env` and fill in:
- `MONGO_URI` — the Atlas connection string from Step 1
- `JWT_SECRET` — any long random string (e.g. generate one with `openssl rand -hex 32`)
- Leave `PORT=5000` and `CLIENT_URL=http://localhost:5173` for local dev

Install dependencies and start the server:
```bash
npm install
npm run dev
```
You should see `MongoDB connected...` and `Server running on port 5000`.

Optional — create a default admin login:
```bash
npm run seed:admin
```
This creates an admin using `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env` (defaults: `admin@ehrs.com` / `Admin@12345`).

### Step 3 — Frontend setup
Open a **new terminal**:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Visit **http://localhost:5173** — the app should load.

### Step 4 — Try it out
1. Register a **Patient** account, then a **Hospital** account, then a **Volunteer** account (open each in a separate browser/incognito tab, or log out/in between).
2. As the Patient, tap **Request Emergency**, allow location access, pick a type, and confirm.
3. Switch to the Hospital or Volunteer tab — the new request appears in real time (via Socket.IO). Click **Accept**.
4. Switch back to the Patient tab — watch the status tracker update live: *Searching → Volunteer Accepted → Hospital Notified → Help on the Way*.
5. Log in as admin (`npm run seed:admin` credentials) at `/login`, then visit `/admin` to see all users and emergency history.

---

## 4. Deploy for Free

### Step A — Push to GitHub
```bash
cd emergency-healthcare-system
git init
git add .
git commit -m "Initial commit: Emergency Healthcare Response System"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### Step B — Deploy the backend on Render
1. Go to [render.com](https://render.com) → **New → Web Service** → connect your GitHub repo.
2. Render will detect `render.yaml` automatically (or configure manually):
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free
3. Add environment variables in the Render dashboard:
   - `MONGO_URI` — your Atlas connection string
   - `JWT_SECRET` — your random secret
   - `JWT_EXPIRES_IN` — `7d`
   - `CLIENT_URL` — you'll fill this in after Step C (your Vercel URL)
4. Deploy. Note your backend URL, e.g. `https://your-app.onrender.com`.

> Free Render web services spin down after inactivity and take ~30–60s to wake on the next request — normal for the free tier.

### Step C — Deploy the frontend on Vercel
1. Go to [vercel.com](https://vercel.com) → **New Project** → import the same GitHub repo.
2. Set **Root Directory** to `frontend`.
3. Add environment variables:
   - `VITE_API_URL` = `https://your-app.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://your-app.onrender.com`
4. Deploy. Note your frontend URL, e.g. `https://your-app.vercel.app`.

### Step D — Connect them
Go back to your Render backend's environment variables and set:
```
CLIENT_URL=https://your-app.vercel.app
```
Redeploy the backend so CORS allows requests from your live frontend. Done — your app is live, fully free.

---

## 5. Tech Stack Summary

| Layer | Technology | Free Tier |
|---|---|---|
| Frontend | React (Vite), Leaflet.js + OpenStreetMap | Vercel Hobby |
| Backend | Node.js, Express.js, Socket.IO | Render Free Web Service |
| Database | MongoDB Atlas | M0 Free Cluster (512MB) |
| Auth | JSON Web Tokens (JWT) | — |
| Maps | OpenStreetMap tiles (no API key) | Free, unlimited |
| Version Control | GitHub | Free |

## 6. API Overview

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET  | `/api/auth/me` | Private |
| PUT  | `/api/users/profile` | Private |
| PUT  | `/api/users/location` | Private |
| GET  | `/api/users/responders` | Private |
| GET  | `/api/users` | Admin |
| PUT  | `/api/users/:id/status` | Admin |
| POST | `/api/emergency` | Patient |
| GET  | `/api/emergency` | Private (role-filtered) |
| GET  | `/api/emergency/:id` | Private |
| PUT  | `/api/emergency/:id/accept` | Hospital/Volunteer |
| PUT  | `/api/emergency/:id/status` | Assigned responder / patient (cancel) / admin |
| GET  | `/api/emergency/history/all` | Private |

## 7. Notes & Future Extensions
- Distance-based "nearest responder" matching can be added using MongoDB's `$near` geospatial queries (indexes are already in place on `User.location` and `Emergency.location`).
- Push/SMS notifications, hospital bed availability, and ambulance tracking are natural next features on top of this schema.
