# 📱 GuardianEye Frontend

The GuardianEye mobile application is built with **React Native** and **Expo**, providing a seamless interface for drivers to monitor their safety and receive critical alerts.

## ✨ Features

-   **Dashboard**: Quick access to active vehicles and session history.
-   **Live Monitor**: Real-time visualization of drowsiness alerts.
-   **Smart Alerts**: Visual and audio notifications using `expo-av`, with escalation logic.
-   **Manager View**: (For manager accounts) Real-time fleet monitoring and summaries.

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Create a `.env` file or update the API client config in `src/api/client.ts` to point to your backend IP:
```typescript
const BASE_URL = 'http://YOUR_BACKEND_IP:8000/api';
```

### 3. Run the App
```bash
# Start Expo Metro Bundler
npx expo start
```

Use the **Expo Go** app on your physical device or an emulator to scan the QR code.

## 🛠️ Tech Stack

-   **Framework**: Expo / React Native (SDK 52)
-   **Routing**: Expo Router (File-based)
-   **Styling**: NativeWind (Tailwind CSS)
-   **State Management**: React Hooks + AsyncStorage for tokens
-   **Icons**: Lucide React Native / FontAwesome

## 📁 Directory Structure

-   `app/`: Expo Router pages and navigation tabs.
-   `src/api/`: API clients and service logic.
-   `components/`: Reusable UI components (Alert cards, buttons, etc.).
-   `hooks/`: Custom React hooks for session tracking and auth.
-   `assets/`: Images and audio files for alerts.

---

Developed for **GuardianEye - TechSolve 2026**.
