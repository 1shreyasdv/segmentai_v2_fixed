from sqlalchemy import create_engine, Column, Integer, String, Boolean, DateTime, Float, Text, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
from config import settings

engine = create_engine(settings.DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="user")  # "user" or "admin"
    is_active = Column(Boolean, default=True)
    is_banned = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_active = Column(DateTime, default=datetime.utcnow)
    uploads = relationship("Upload", back_populates="user")


class Upload(Base):
    __tablename__ = "uploads"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    filename = Column(String)
    original_filename = Column(String)
    file_size = Column(Integer)
    row_count = Column(Integer, default=0)
    status = Column(String, default="pending")  # pending, processing, done, failed
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    user = relationship("User", back_populates="uploads")
    result = relationship("SegmentResult", back_populates="upload", uselist=False)


class SegmentResult(Base):
    __tablename__ = "segment_results"
    id = Column(Integer, primary_key=True, index=True)
    upload_id = Column(Integer, ForeignKey("uploads.id"))
    total_customers = Column(Integer)
    optimal_k = Column(Integer)
    silhouette_score = Column(Float)
    inertia = Column(Float)
    processing_time_ms = Column(Integer)
    segments_json = Column(Text)   # JSON string
    pca_points_json = Column(Text) # JSON string
    elbow_data_json = Column(Text) # JSON string
    feature_importance_json = Column(Text) # JSON string
    created_at = Column(DateTime, default=datetime.utcnow)
    upload = relationship("Upload", back_populates="result")


def create_tables():
    Base.metadata.create_all(bind=engine)
