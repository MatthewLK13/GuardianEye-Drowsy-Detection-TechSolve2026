# GuardianEye Backend

FastAPI backend for GuardianEye hackathon demo.

## Run

```bash
py -3.11 -m venv venv
venv\Scripts\activate
# Windows
venv\Scripts\activate# macOS/Linux
source .venv/bin/activate

pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## Demo accounts

```text
Driver:  driver01 / 123456
Manager: manager01 / 123456
```

## Main API

- POST `/api/auth/login`
- GET `/api/auth/me`
- GET `/api/vehicles/my-vehicles`
- POST `/api/sessions/start`
- POST `/api/sessions/{session_id}/stop`
- POST `/api/drowsiness/analyze-frame`
- GET `/api/manager/events`
- GET `/api/manager/summary`

Open docs: `http://localhost:8000/docs`
