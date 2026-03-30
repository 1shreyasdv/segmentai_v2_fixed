# 🧠 SegmentAI — Customer Segmentation Platform

A full-stack ML-powered customer segmentation platform built with **FastAPI + React**.

---

## 🚀 Quick Start (Fresh Laptop Setup)

### Step 1 — Install Python (if not installed)
Download from https://python.org (3.10+), check "Add to PATH"

### Step 2 — Install Node.js (if not installed)
Download from https://nodejs.org (LTS version)

### Step 3 — Backend Setup
```bash
cd segmentai/backend
python -m venv venv

# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Step 4 — Frontend Setup
```bash
cd segmentai/frontend
npm install
npm run dev
```

### Step 5 — Open in Browser
- Frontend: http://localhost:5173
- API Docs: http://localhost:8000/docs

---

## 🔐 Default Credentials
- **Admin:** admin@segmentai.com / admin123
- **User:** user@segmentai.com / user123

---

## 📦 Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Recharts |
| Backend | FastAPI, Python 3.10+ |
| ML | scikit-learn, pandas, numpy |
| Auth | JWT (python-jose) |
| DB | SQLite (via SQLAlchemy) |
| Charts | Recharts |

---

## ✨ Features
- Upload CSV → Auto ML segmentation (K-Means)
- PCA visualization of clusters
- Admin dashboard with user management
- Real-time upload history
- Dark/Light mode
- JWT authentication
- Export results as JSON
