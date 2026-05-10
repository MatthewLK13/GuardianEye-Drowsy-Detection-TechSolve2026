# 🛠️ GuardianEye Backend

This is the core engine for the GuardianEye safety monitoring system. It provides high-performance APIs for driver authentication, session management, and real-time fatigue analysis.

## 📁 Structure

-   `app/api/`: REST endpoints grouped by feature (auth, sessions, drowsiness, etc.).
-   `app/core/`: Global configurations and security settings.
-   `app/db/`: Database session management and models.
-   `app/schemas/`: Pydantic models for request/response validation.
-   `ai_station/`: Local processing scripts for camera-based detection.

## 🛠️ Installation & Execution

### Prerequisites
- Python 3.11+
- Webcam (for AI Station)

### Steps
1.  **Environment Setup**:
    ```bash
    py -3.11 -m venv venv
    source venv/bin/activate # Windows: venv\Scripts\activate
    ```
2.  **Install Dependencies**:
    ```bash
    pip install -r requirements.txt
    ```
3.  **Database Seeding**:
    Initialize the database with demo accounts and vehicles.
    ```bash
    python seed.py
    ```
4.  **Run Server**:
    ```bash
    uvicorn main:app --reload --host 0.0.0.0 --port 8000
    ```

## 📡 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Driver/Manager login |
| `GET` | `/api/vehicles/my-vehicles` | List vehicles assigned to driver |
| `POST` | `/api/sessions/start` | Initialize a new monitoring session |
| `POST` | `/api/drowsiness/analyze-frame` | AI Station frame analysis |
| `GET` | `/api/manager/events` | Fetch latest safety events |

Explore the full interactive documentation at: `http://localhost:8000/docs`

## 🧠 AI Integration

The `ai_station` module uses **MediaPipe Face Landmarker** to track:
- **EAR (Eye Aspect Ratio)**: Detects eye closure duration.
- **MAR (Mouth Aspect Ratio)**: Detects yawning (planned).
- **Head Orientation**: Detects distraction.

Status updates are pushed to the backend, which then manages the alert escalation state for the connected frontend.
