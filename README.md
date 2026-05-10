# 👁️ GuardianEye: Smart Driver Safety Monitoring System

GuardianEye is an AI-powered solution designed to enhance driver safety by detecting drowsiness and fatigue in real-time. Using advanced computer vision and machine learning, the system monitors eye behavior and provides instant alerts to prevent accidents.

---

## 🚀 Overview

GuardianEye consists of three main components working in sync:
1.  **FastAPI Backend**: A robust server that handles authentication, session management, and stores safety events.
2.  **React Native (Expo) Frontend**: A cross-platform mobile application for drivers to start sessions and receive real-time alerts.
3.  **AI Station (MediaPipe)**: A dedicated Python module that uses a laptop camera or external webcam to perform high-precision drowsiness detection.

## ✨ Key Features

-   **Real-time Drowsiness Detection**: Monitors EAR (Eye Aspect Ratio) using MediaPipe Face Landmarker.
-   **State-based Alert Escalation**: Intelligently escalates alerts from **FOCUS** → **MEDIUM** → **HIGH** → **SUPER HIGH** based on persistent fatigue patterns.
-   **Multi-Role Dashboard**:
    -   **Drivers**: Start/stop monitoring sessions and view active status.
    -   **Managers**: Monitor fleet-wide events and safety summaries.
-   **Secure Authentication**: JWT-based auth for both mobile and web users.
-   **Platform Agnostic**: Optimized for both Web and Mobile (Android/iOS) via Expo.

---

## 🏗️ System Architecture

```mermaid
graph TD
    A[Driver Mobile App] <-->|REST API| B(FastAPI Backend)
    C[AI Camera Station] -->|Stream Analysis| B
    B <-->|SQLAlchemy| D[(Database)]
    E[Manager Dashboard] <-->|REST API| B
    
    subgraph "AI Logic"
    C -->|EAR Detection| F[Escalation Engine]
    F -->|Trigger Alert| B
    end
```

---

## 🛠️ Tech Stack

### Backend
-   **FastAPI**: High-performance Python framework.
-   **SQLAlchemy**: Database ORM.
-   **MediaPipe**: Google's ML framework for face landmark detection.
-   **OpenCV**: Image processing and camera streaming.

### Frontend
-   **React Native / Expo**: Cross-platform development.
-   **NativeWind (Tailwind CSS)**: For modern, responsive UI styling.
-   **Expo AV**: For audio-based alert systems.

---

## 🚦 Getting Started

### 1. Backend Setup
```bash
cd backend
# Create virtual environment (Python 3.11 recommended)
py -3.11 -m venv venv
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Seed initial data (optional)
python seed.py

# Start the server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
# Install dependencies
npm install

# Start Expo
npx expo start
```

### 3. AI Station (Camera Sender)
Ensure the backend is running before starting the camera sender.
```bash
cd backend
python ai_station/laptop_camera_sender.py
```

---

## 🔑 Demo Credentials

| Role | Username | Password |
| :--- | :--- | :--- |
| **Driver** | `driver01` | `123456` |
| **Manager** | `manager01` | `123456` |

---

## 📱 Screenshots

| Monitoring Session | Alert States | Manager Summary |
| :---: | :---: | :---: |
| ![Monitoring](https://via.placeholder.com/200x400?text=Monitoring+Screen) | ![Alerts](https://via.placeholder.com/200x400?text=Alert+States) | ![Manager](https://via.placeholder.com/200x400?text=Manager+Dashboard) |

---

## 📄 License

This project is developed for **TechSolve 2026**. All rights reserved.
