import os
import json
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from sqlalchemy.orm import Session
from datetime import datetime
from models import get_db, User, Upload, SegmentResult
from auth import get_current_user
from services.ml_service import run_segmentation
from config import settings

router = APIRouter(tags=["uploads"])
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


def process_upload(upload_id: int, file_bytes: bytes, filename: str):
    """Background task to run ML pipeline."""
    db = next(get_db())
    upload = db.query(Upload).filter(Upload.id == upload_id).first()
    if not upload:
        return
    try:
        upload.status = "processing"
        db.commit()

        result_data = run_segmentation(file_bytes, filename)

        result = SegmentResult(
            upload_id=upload_id,
            total_customers=result_data["total_customers"],
            optimal_k=result_data["optimal_k"],
            silhouette_score=result_data["silhouette"],
            inertia=result_data["inertia"],
            processing_time_ms=result_data["processing_time"],
            segments_json=json.dumps(result_data["segments"]),
            pca_points_json=json.dumps(result_data["pca_points"]),
            elbow_data_json=json.dumps(result_data["elbow_data"]),
            feature_importance_json=json.dumps(result_data["feature_importance"]),
        )
        db.add(result)
        upload.status = "done"
        upload.completed_at = datetime.utcnow()
        upload.row_count = result_data["total_customers"]
        db.commit()
    except Exception as e:
        upload.status = "failed"
        upload.error_message = str(e)
        db.commit()
    finally:
        db.close()


@router.post("/upload")
async def upload_csv(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted")

    file_bytes = await file.read()
    if len(file_bytes) > settings.MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")

    # Save file
    safe_name = f"{current_user.id}_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{file.filename}"
    save_path = os.path.join(settings.UPLOAD_DIR, safe_name)
    with open(save_path, "wb") as f:
        f.write(file_bytes)

    upload = Upload(
        user_id=current_user.id,
        filename=safe_name,
        original_filename=file.filename,
        file_size=len(file_bytes),
        status="pending",
    )
    db.add(upload)
    db.commit()
    db.refresh(upload)

    background_tasks.add_task(process_upload, upload.id, file_bytes, file.filename)

    return {"upload_id": upload.id, "status": "processing", "message": "File uploaded, ML pipeline running..."}


@router.get("/uploads/status/{upload_id}")
def get_upload_status(upload_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    upload = db.query(Upload).filter(Upload.id == upload_id, Upload.user_id == current_user.id).first()
    if not upload:
        raise HTTPException(status_code=404, detail="Upload not found")
    return {
        "id": upload.id,
        "status": upload.status,
        "filename": upload.original_filename,
        "error": upload.error_message,
    }


@router.get("/results/latest")
def get_latest_result(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    upload = (
        db.query(Upload)
        .filter(Upload.user_id == current_user.id, Upload.status == "done")
        .order_by(Upload.created_at.desc())
        .first()
    )
    if not upload or not upload.result:
        return None

    r = upload.result
    return {
        "upload_id": upload.id,
        "total_customers": r.total_customers,
        "optimal_k": r.optimal_k,
        "silhouette": r.silhouette_score,
        "inertia": r.inertia,
        "processing_time": r.processing_time_ms,
        "filename": upload.original_filename,
        "analyzed_on": upload.completed_at.strftime("%B %d, %Y") if upload.completed_at else "",
        "segments": json.loads(r.segments_json),
        "pca_points": json.loads(r.pca_points_json),
        "elbow_data": json.loads(r.elbow_data_json),
        "feature_importance": json.loads(r.feature_importance_json),
    }


@router.get("/results/history")
def get_history(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    uploads = (
        db.query(Upload)
        .filter(Upload.user_id == current_user.id)
        .order_by(Upload.created_at.desc())
        .limit(20)
        .all()
    )
    return [
        {
            "id": u.id,
            "filename": u.original_filename,
            "status": u.status,
            "file_size": u.file_size,
            "row_count": u.row_count,
            "created_at": u.created_at.isoformat(),
            "silhouette": u.result.silhouette_score if u.result else None,
            "optimal_k": u.result.optimal_k if u.result else None,
        }
        for u in uploads
    ]


@router.get("/results/{upload_id}")
def get_result_by_id(upload_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    upload = db.query(Upload).filter(Upload.id == upload_id, Upload.user_id == current_user.id).first()
    if not upload:
        raise HTTPException(status_code=404, detail="Not found")
    if not upload.result:
        raise HTTPException(status_code=404, detail="No result yet")
    r = upload.result
    return {
        "upload_id": upload.id,
        "total_customers": r.total_customers,
        "optimal_k": r.optimal_k,
        "silhouette": r.silhouette_score,
        "processing_time": r.processing_time_ms,
        "filename": upload.original_filename,
        "analyzed_on": upload.completed_at.strftime("%B %d, %Y") if upload.completed_at else "",
        "segments": json.loads(r.segments_json),
        "pca_points": json.loads(r.pca_points_json),
        "elbow_data": json.loads(r.elbow_data_json),
        "feature_importance": json.loads(r.feature_importance_json),
    }
