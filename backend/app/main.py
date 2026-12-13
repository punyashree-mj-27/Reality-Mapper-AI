from pathlib import Path
from uuid import uuid4
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import desc
from .database import Base, engine, get_db
from .models import User, Report
from .schemas import RegisterIn, LoginIn, TokenOut, UserOut, ReportOut, StatusIn
from .security import hash_password, verify_password, create_token, get_current_user, require_staff
from .ai_helpers import classify_text, calculate_priority, similar

Base.metadata.create_all(bind=engine)
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
app = FastAPI(title="Reality Mapper AI API", version="1.0.0", description="Campus/community issue reporting and tracking MVP")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

@app.get("/")
def root():
    return {"message": "Reality Mapper AI backend is running", "docs": "/docs"}

@app.post("/api/auth/register", response_model=TokenOut)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    if len(data.password) < 8:
        raise HTTPException(400, "Password must contain at least 8 characters")
    if db.query(User).filter(User.email == data.email.lower()).first():
        raise HTTPException(409, "An account with this email already exists")
    user = User(name=data.name.strip(), email=data.email.lower(), password_hash=hash_password(data.password), role="user")
    db.add(user); db.commit(); db.refresh(user)
    return {"access_token": create_token(user.id), "user": user}

@app.post("/api/auth/login", response_model=TokenOut)
def login(data: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(401, "Incorrect email or password")
    return {"access_token": create_token(user.id), "user": user}

@app.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user

@app.post("/api/reports", response_model=ReportOut)
async def create_report(
    title: str = Form(...), description: str = Form(...), location: str = Form(""),
    latitude: str = Form(""), longitude: str = Form(""), category: str = Form(""),
    image: UploadFile | None = File(None), user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    if not title.strip() or not description.strip():
        raise HTTPException(400, "Title and description are required")
    image_path = None
    if image and image.filename:
        allowed = {"image/jpeg", "image/png", "image/webp"}
        if image.content_type not in allowed:
            raise HTTPException(400, "Upload a JPG, PNG or WEBP image")
        content = await image.read()
        if len(content) > 5 * 1024 * 1024:
            raise HTTPException(400, "Image must be smaller than 5 MB")
        suffix = Path(image.filename).suffix.lower() or ".jpg"
        filename = f"{uuid4().hex}{suffix}"
        (UPLOAD_DIR / filename).write_bytes(content)
        image_path = f"/uploads/{filename}"
    full_text = f"{title} {description}"
    detected_category = category if category and category != "Auto detect" else classify_text(full_text)
    lat = float(latitude) if latitude.strip() else None
    lon = float(longitude) if longitude.strip() else None
    duplicate = None
    for old in db.query(Report).filter(Report.status != "Resolved").order_by(desc(Report.created_at)).limit(150).all():
        same_location = (location.strip() and old.location.strip() and location.strip().lower() == old.location.strip().lower())
        close_coords = (lat is not None and lon is not None and old.latitude is not None and old.longitude is not None and abs(lat-old.latitude) < 0.001 and abs(lon-old.longitude) < 0.001)
        same_category = old.category == detected_category
        if same_category and (same_location or close_coords) and similar(full_text, f"{old.title} {old.description}") >= 0.48:
            duplicate = old.id
            break
    count = 1 + (db.query(Report).filter(Report.category == detected_category, Report.location == location).count() if location else 0)
    priority, score = calculate_priority(detected_category, full_text, count)
    report = Report(title=title.strip(), description=description.strip(), category=detected_category, location=location.strip(), latitude=lat, longitude=lon, image_path=image_path, priority=priority, priority_score=score, duplicate_of=duplicate, reporter_id=user.id)
    db.add(report); db.commit(); db.refresh(report)
    return report

@app.get("/api/reports", response_model=list[ReportOut])
def list_reports(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(Report)
    if user.role == "user":
        query = query.filter(Report.reporter_id == user.id)
    return query.order_by(desc(Report.created_at)).all()

@app.get("/api/reports/{report_id}", response_model=ReportOut)
def get_report(report_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    report = db.get(Report, report_id)
    if not report or (user.role == "user" and report.reporter_id != user.id):
        raise HTTPException(404, "Report not found")
    return report

@app.patch("/api/reports/{report_id}/status", response_model=ReportOut)
def update_status(report_id: int, data: StatusIn, staff: User = Depends(require_staff), db: Session = Depends(get_db)):
    allowed = {"Submitted", "Accepted", "In Progress", "Resolved", "Rejected"}
    if data.status not in allowed:
        raise HTTPException(400, "Invalid status")
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(404, "Report not found")
    report.status = data.status
    if data.assigned_department is not None:
        report.assigned_department = data.assigned_department
    db.commit(); db.refresh(report)
    return report

@app.get("/api/admin/stats")
def stats(staff: User = Depends(require_staff), db: Session = Depends(get_db)):
    reports = db.query(Report).all()
    return {"total": len(reports), "submitted": sum(r.status == "Submitted" for r in reports), "in_progress": sum(r.status == "In Progress" for r in reports), "resolved": sum(r.status == "Resolved" for r in reports), "high_priority": sum(r.priority == "High" for r in reports)}
