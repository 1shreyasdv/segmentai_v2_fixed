import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from models import get_db, User, Upload, SegmentResult
from auth import require_admin

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats")
def get_stats(db: Session = Depends(get_db), _=Depends(require_admin)):
    total_users = db.query(func.count(User.id)).scalar()
    total_uploads = db.query(func.count(Upload.id)).scalar()
    done_uploads = db.query(func.count(Upload.id)).filter(Upload.status == "done").scalar()
    failed_uploads = db.query(func.count(Upload.id)).filter(Upload.status == "failed").scalar()
    avg_sil = db.query(func.avg(SegmentResult.silhouette_score)).scalar()
    total_customers = db.query(func.sum(SegmentResult.total_customers)).scalar()

    # Uploads per day (last 7 days)
    from datetime import datetime, timedelta
    trend = []
    for i in range(6, -1, -1):
        day = datetime.utcnow() - timedelta(days=i)
        count = db.query(func.count(Upload.id)).filter(
            func.date(Upload.created_at) == day.date()
        ).scalar()
        trend.append({"date": day.strftime("%b %d"), "count": count or 0})

    return {
        "total_users": total_users,
        "total_uploads": total_uploads,
        "done_uploads": done_uploads,
        "failed_uploads": failed_uploads,
        "avg_silhouette": round(avg_sil or 0, 4),
        "total_customers_analyzed": total_customers or 0,
        "upload_trend": trend,
    }


@router.get("/users")
def get_all_users(db: Session = Depends(get_db), _=Depends(require_admin)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "is_active": u.is_active,
            "is_banned": u.is_banned,
            "upload_count": len(u.uploads),
            "created_at": u.created_at.isoformat(),
            "last_active": u.last_active.isoformat() if u.last_active else None,
        }
        for u in users
    ]


@router.patch("/users/{user_id}/ban")
def ban_user(user_id: int, db: Session = Depends(get_db), current_admin=Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == current_admin.id:
        raise HTTPException(status_code=400, detail="Cannot ban yourself")
    user.is_banned = not user.is_banned
    db.commit()
    return {"message": f"User {'banned' if user.is_banned else 'unbanned'}", "is_banned": user.is_banned}


@router.patch("/users/{user_id}/role")
def change_role(user_id: int, db: Session = Depends(get_db), current_admin=Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = "admin" if user.role == "user" else "user"
    db.commit()
    return {"message": f"Role changed to {user.role}", "role": user.role}


@router.get("/uploads")
def get_all_uploads(db: Session = Depends(get_db), _=Depends(require_admin)):
    uploads = db.query(Upload).order_by(Upload.created_at.desc()).limit(100).all()
    return [
        {
            "id": u.id,
            "user_id": u.user_id,
            "user_name": u.user.name if u.user else "Unknown",
            "filename": u.original_filename,
            "file_size": u.file_size,
            "status": u.status,
            "row_count": u.row_count,
            "optimal_k": u.result.optimal_k if u.result else None,
            "silhouette": u.result.silhouette_score if u.result else None,
            "created_at": u.created_at.isoformat(),
        }
        for u in uploads
    ]


@router.delete("/uploads/{upload_id}")
def delete_upload(upload_id: int, db: Session = Depends(get_db), _=Depends(require_admin)):
    upload = db.query(Upload).filter(Upload.id == upload_id).first()
    if not upload:
        raise HTTPException(status_code=404, detail="Not found")
    if upload.result:
        db.delete(upload.result)
    db.delete(upload)
    db.commit()
    return {"message": "Deleted"}
