<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:05060a,50:ff3b30,100:ff7a00&height=180&section=header&text=AUTOINTEL%20GARAGE&fontSize=44&fontColor=ffffff&fontAlignY=38&desc=F1-Inspired%20AI%20Automotive%20Intelligence%20Platform&descAlignY=62&descSize=16" width="100%" />

<p>
  <img src="https://readme-typing-svg.herokuapp.com?font=Orbitron&weight=700&size=24&duration=2800&pause=1000&color=FF7A00&center=true&vCenter=true&width=860&lines=360%C2%B0+Interactive+Showcase+%E2%80%A2+30+Flagship+Machines;AI+Garage+Assistant+Powered+by+Gemini+2.5+Flash;Used+Car+Scoring+%26+Buying+Advisor;Head-to-Head+Compare+Arena+%26+Live+Telemetry" />
</p>

<p>
  <a href="https://moto-e.vercel.app"><img src="https://img.shields.io/badge/Frontend-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" /></a>
  <a href="https://motoe.onrender.com"><img src="https://img.shields.io/badge/Backend-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black" /></a>
  <img src="https://img.shields.io/badge/React-19%20%2B%20Vite%208-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Django-6%20%2B%20DRF-092E20?style=for-the-badge&logo=django&logoColor=white" />
  <img src="https://img.shields.io/badge/AI-Gemini%202.5%20Flash-FF3B30?style=for-the-badge&logo=googlegemini&logoColor=white" />
</p>

</div>

---

## 🚀 Live Deployment

| Service | Platform | URL |
| :--- | :--- | :--- |
| **Web Cockpit (SPA)** | Vercel | 👉 https://moto-e.vercel.app |
| **REST & AI API** | Render | 👉 https://motoe.onrender.com |

---

## 🧠 Overview

**AutoIntel Garage (MotoE Garage)** is a full-stack, AI-powered automotive intelligence platform designed like a digital racing telemetry cockpit.

Instead of a static vehicle directory, it combines a **240-frame interactive 360° hero viewer**, **real-time catalog filtering & performance leaderboards**, **head-to-head vehicle comparison with AI verdicts**, **Wikipedia-enriched machine dossiers**, and a **deterministic + LLM-backed Used Car Buying Advisor**.

---

## ✨ Core Features

### 🏎️ Car Exploration & 360° Showroom
* **Interactive 360° Hero Viewer** — Drag-to-rotate 240-frame showroom sequence with smooth inertia and auto-rotation.
* **Smart Catalog Controls** — Instant search across brand, model, engine, and fuel type with sorting by horsepower, top speed, 0–100 km/h sprint, and INR price.
* **Performance Telemetry Leaderboard** — Live top-3 rankings across peak horsepower, terminal velocity, and acceleration.
* **Enriched Machine Dossiers** — Slug-based detail pages combining curated specs, stories, design notes, Swiper galleries, lightbox zoom, and 7-day cached Wikipedia history/overview data.

### ⚖️ Head-to-Head Compare Arena
* Compare **2 or 3 cars side-by-side** from any card, detail page, or preset matchup.
* Normalized telemetry bars and automatic **Best-in-Class** badges across Power, Top Speed, 0–100 km/h, Torque, and Value.
* **AI Head-to-Head Verdict** tailored to your priority (*Balanced*, *Track Performance*, *Daily Practicality*, or *Value for Money*), with database-saved comparisons.

### 🤖 AI Garage Assistant
* Context-aware multi-turn automotive assistant powered by **Google Gemini (`gemini-2.5-flash`)**.
* Uses keyword-weighted RAG over the 30-car catalog (`carsFullDataset.json`) plus conversation history, accessible both globally on `/ai-garage` and directly inside any car's detail modal.
* Includes resilient dataset-grounded fallback responses if live LLM generation is unavailable.

### 🚗 Used Car Buying Advisor
* **Multi-Factor Scoring Engine (`0–10`)** evaluating vehicle age, mileage-to-age ratio, ownership count, service records, accident exposure, tyre condition, insurance validity, and price value.
* Outputs a clear verdict (`BUY`, `CAUTIOUS-BUY`, `NEGOTIATE-HARD`, or `AVOID`), INR fair price range, walk-away cap, tailored inspection checklist (including EV/Hybrid/CNG/Diesel checks), red-flag detection, and an AI narrative report.

### ❤️ Personal Garage & Live Dashboard
* Session + CSRF authenticated accounts (login via username or email).
* Database-backed **Favourites**, **Saved Comparisons**, and timestamped **Activity Feed** synced directly to the user Dashboard.
* All core tools remain discoverable in the navigation bar and prompt guests to sign in cleanly before redirecting back to their destination.

---

## 🧠 Architecture & AI Pipeline

```text
  React 19 + Vite SPA (autointel-frontend/)
        │
        │  Axios (withCredentials + X-CSRFToken)
        ▼
  Django 6 + DRF API (autoIntel/)
        ├── /api/cars/         ──► Cached JSON Loader + Wikipedia Service
        ├── /api/cars/auth/    ──► Session Auth, Favorites, Comparisons, Activity
        └── /api/ai/           ──► Keyword RAG + Deterministic Scoring + Gemini 2.5 Flash
                                        └── Graceful Rule-Based Fallback
```

---

## ⚙️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router v7, Axios, Framer Motion, Swiper, Lucide Icons, React Markdown |
| **Backend** | Django 6, Django REST Framework, Gunicorn, WhiteNoise, `django-cors-headers` |
| **AI & Data** | `google-genai` (`gemini-2.5-flash`), custom RAG & scoring engine, JSON catalog + SQLite / PostgreSQL (`psycopg`) |
| **Hosting** | Vercel (Frontend SPA) + Render (Backend API & Media) |

---

## 📂 Project Structure

```text
EnthuCarz/
├── autoIntel/                        # Django REST & AI Backend
│   ├── autoIntel/                    # Project settings, WSGI, root URLs
│   ├── cars/                         # Catalog loader, Wikipedia cache, Auth, Favorites, Comparisons
│   ├── ai/                           # RAG retrieval, Used Car scoring engine, Gemini client
│   ├── data/                         # carsFullDataset.json (30 cars), 121 images, 240 360° frames
│   ├── build.sh & Procfile           # Render build & Gunicorn start
│   └── requirements.txt
│
└── autointel-frontend/               # React + Vite Frontend
    ├── src/
    │   ├── config/env.js             # Unified backend & API base resolution
    │   ├── context/                  # Auth, Favorites, & Compare Tray provider
    │   ├── components/               # Navbar, Hero360Viewer, CarCard, ComparePanel, Galleries
    │   ├── pages/                    # Home, CarDetails, Compare, AIGarage, UsedCarAdvisor, Favourites, Dashboard
    │   └── services/                 # Axios API modules (cars, auth, favorites, ai)
    ├── .env.example
    └── vercel.json
```

---

## ⚡ API Reference

### Catalog, Auth & Garage (`/api/cars/`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/cars/` | Public | List cars (`?search=`, `?company=`, `?fuel_type=`, `?sort=`) |
| `GET` | `/api/cars/<slug>/` | Public | Full car specs + cached Wikipedia summary |
| `GET` | `/api/cars/auth/csrf/` | Public | Issue CSRF cookie & token |
| `POST` | `/api/cars/auth/register/` | Public | Create account & start session |
| `POST` | `/api/cars/auth/login/` | Public | Login with username or email |
| `POST` | `/api/cars/auth/logout/` | Required | End session |
| `GET` | `/api/cars/auth/session/` | Public | Check active authentication state |
| `GET` | `/api/cars/auth/dashboard/` | Required | User profile, live stats, favorites, comparisons & activity feed |
| `GET/POST` | `/api/cars/favorites/` | Required | List or add favorite car |
| `DELETE` | `/api/cars/favorites/<car_slug>/` | Required | Remove favorite car |
| `GET/POST` | `/api/cars/comparisons/` | Required | List or save 2–3 car comparisons |
| `DELETE` | `/api/cars/comparisons/<id>/` | Required | Delete saved comparison |

### AI Intelligence (`/api/ai/`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/garage/` | Required | Multi-turn AI Garage Assistant (supports `context_car_slug` & `history`) |
| `POST` | `/api/ai/used-car-advisor/` | Required | Deterministic scoring + Gemini pre-owned evaluation |
| `POST` | `/api/ai/compare/` | Required | AI head-to-head comparison verdict for 2–3 cars |

---

## 🛠️ Local Development Setup

### 1. Clone the repository

```bash
git clone https://github.com/DIVYANSH1610/MotoE.git
cd MotoE
```

### 2. Backend setup (`autoIntel/`)

```bash
cd autoIntel
python -m venv venv
venv\Scripts\activate          # On macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
```

Create `autoIntel/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
DEBUG=True
```

Run the backend:

```bash
python manage.py runserver 127.0.0.1:8000
```

### 3. Frontend setup (`autointel-frontend/`)

```bash
cd autointel-frontend
npm install
```

Copy `.env.example` to `.env.local` for local API & media serving:

```env
VITE_BACKEND_URL=http://127.0.0.1:8000
VITE_API_BASE_URL=http://127.0.0.1:8000/api/cars
VITE_BACKEND_ROOT=http://127.0.0.1:8000
VITE_USE_LOCAL_MEDIA=true
```

Start the dev server:

```bash
npm run dev
```

### 4. Verification Commands

```bash
# Backend unit & API tests
cd autoIntel
python manage.py test

# Frontend lint & production build
cd autointel-frontend
npm run lint
npm run build
```

---

## 👨‍💻 Developer

**Divyansh Dwivedi** — Full Stack Developer | AI Builder

[![Portfolio](https://img.shields.io/badge/Portfolio-divyansh1610.github.io-ff7a00?style=for-the-badge&logo=githubpages&logoColor=white)](https://divyansh1610.github.io/)
[![GitHub](https://img.shields.io/badge/GitHub-DIVYANSH1610-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/DIVYANSH1610)

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:ff7a00,50:ff3b30,100:05060a&height=130&section=footer" width="100%" />
</div>
