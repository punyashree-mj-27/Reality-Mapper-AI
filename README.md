# Reality Mapper AI — Runnable MVP

This starter project provides user registration/login, issue reporting with image uploads, text-based category suggestions, heuristic priority scoring, possible duplicate detection, role-based report visibility, staff status updates, basic admin statistics, and an OpenStreetMap view for reports with coordinates.

## Requirements
- Windows 10/11
- Python 3.10 or newer
- Node.js 20 or newer
- VS Code (recommended)

## Run the backend
Open a terminal in the project folder:
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```
Keep this terminal open. API docs: http://127.0.0.1:8000/docs

## Run the frontend
Open a SECOND terminal in the project folder:
```powershell
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite, normally http://localhost:5173.

## Demo admin role
Registration intentionally creates normal users. To test staff/admin screens locally, stop the backend and use a SQLite browser to open `backend/reality_mapper.db`, edit your user's `role` from `user` to `admin`, save, restart backend, sign out and sign back in. You can also use `staff`.

## Current implementation boundary
This is a working MVP foundation, not a completed production AI system. Classification currently uses keyword rules; priority is a transparent heuristic; duplicate matching uses text similarity plus matching location/category. Uploaded photos are stored and displayed but are not yet classified by a trained vision model. Kannada/English audio transcription, trained YOLO detection, image-based repair verification, notifications, predictive maintenance, and production-grade deployment are planned next phases. Do not deploy publicly with the demo JWT secret or SQLite configuration unchanged.
