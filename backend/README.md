# Reality Mapper AI — Backend

## Setup (Windows PowerShell)
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```
Open http://127.0.0.1:8000/docs to test the API.

The first registered account is a normal user. For local demo administration, open the SQLite database using DB Browser for SQLite and change that user's `role` value to `admin` (or `staff`). Never expose this demo setup in production.

This MVP uses transparent keyword classification and heuristic priority/duplicate detection. It is not a trained computer-vision or speech model yet.
