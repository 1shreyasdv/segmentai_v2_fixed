import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from models import create_tables, SessionLocal, User
from auth import hash_password
from routers import auth_router, upload_router, admin_router
from config import settings

app = FastAPI(title="SegmentAI API", version="1.0.0", docs_url="/docs")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth_router.router)
app.include_router(upload_router.router)
app.include_router(admin_router.router)

# Serve uploads as static (optional)
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


def seed_default_users():
    """Create default admin and user on first run."""
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.email == "admin@segmentai.com").first():
            db.add(User(
                name="Admin User",
                email="admin@segmentai.com",
                hashed_password=hash_password("admin123"),
                role="admin",
            ))
        if not db.query(User).filter(User.email == "user@segmentai.com").first():
            db.add(User(
                name="Demo User",
                email="user@segmentai.com",
                hashed_password=hash_password("user123"),
                role="user",
            ))
        db.commit()
    finally:
        db.close()


@app.on_event("startup")
def startup():
    create_tables()
    seed_default_users()


@app.get("/")
def root():
    return {"message": "SegmentAI API running", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok"}
