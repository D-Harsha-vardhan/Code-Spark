# EduNexus

AI-powered student success Android mobile application and FastAPI backend addressing adaptive learning & remediation, intelligent subjective grading, and early dropout prediction.


> **Support student success with timely insight:** Combine adaptive learning, AI-assisted grading, and early dropout-risk signals in one mobile-and-backend platform.
## Repository Structure

- `mobile/` — Expo / React Native / TypeScript / Expo Router Android application
- `backend/` — Python FastAPI, SQLAlchemy, Alembic, PostgreSQL backend

## Backend Setup & Run (`backend/`)

1. Copy environment variables:
   ```powershell
   cd backend
   Copy-Item .env.example .env
   ```
2. Start PostgreSQL (via Docker Compose or local PostgreSQL 18):
   ```powershell
   docker compose up -d
   ```
3. Create virtual environment, install dependencies, and run Alembic migrations:
   ```powershell
   uv venv .venv
   uv pip install --python .venv\Scripts\python.exe -r requirements.txt
   .\.venv\Scripts\alembic.exe upgrade head
   ```
4. Start the FastAPI server:
   ```powershell
   .\.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
5. Verify health check:
   ```powershell
   Invoke-RestMethod http://localhost:8000/health
   ```
6. Run backend tests:
   ```powershell
   .\.venv\Scripts\python.exe -m pytest -v
   ```

## Android Mobile App Setup & Run (`mobile/`)

1. Configure environment variables:
   ```powershell
   cd mobile
   Copy-Item .env.example .env
   ```
   - Android Emulator: keep `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000`
   - Physical Android device: set `EXPO_PUBLIC_API_BASE_URL=http://<YOUR_PC_LAN_IP>:8000` (or run `adb reverse tcp:8000 tcp:8000` and use `http://localhost:8000`)

2. Install dependencies:
   ```powershell
   npm install
   ```

3. Run on an **Android Emulator**:
   ```powershell
   npx expo start --android
   ```

4. Run on a **Physical Android Device** (via Expo Go / Development Build over USB or Wi-Fi):
   ```powershell
   # Optional over USB for local backend access:
   adb reverse tcp:8000 tcp:8000
   adb reverse tcp:8081 tcp:8081
   npx expo start
   ```
   Scan the QR code in Expo Go on Android, or press `a` in the terminal when the device is connected with USB debugging enabled.

5. Typecheck:
   ```powershell
   npm run typecheck
   ```

