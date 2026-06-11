# Kinestro

**Kinestro | Where waiting becomes a beautiful transition.**

A real-time clinic queue management web application with premium immersive UI, WebSocket-powered sync, and intelligent triage.

## Features

- **Real-Time Sync**: WebSocket broadcasting ensures all screens update instantly
- **Dynamic Themes**: Background morphs based on queue length (calm teal → moderate purple → urgent amber/rose)
- **Triage System**: Standard, Urgent, and Emergency levels with automatic queue prioritization
- **Drag & Drop Reordering**: Receptionist can manually reorder the queue
- **Audio Announcements**: Web Speech API calls out token numbers
- **Doctor Widget**: Floating widget with `Ctrl+Shift+Space` hotkey to call next
- **Analytics Dashboard**: Peak hours chart, actual vs. estimated consultation times
- **Celebration Effects**: Canvas confetti fires when the queue clears

## Tech Stack

- **Backend**: Python FastAPI + Motor (async MongoDB) + native WebSockets
- **Frontend**: React 18 + Vite + Tailwind CSS + Framer Motion + Recharts
- **Database**: MongoDB Atlas (cloud-hosted)

## Project Structure

```
kinestro/
├── .env.example           # Copy to .env and configure
├── backend/
│   ├── main.py            # FastAPI app, HTTP + WebSocket
│   ├── database.py        # Motor MongoDB connection
│   ├── models.py          # Pydantic models
│   ├── websocket_manager.py
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── hooks/
        │   ├── useWebSocket.js
        │   ├── useTheme.js
        │   └── useAudio.js
        ├── components/
        │   ├── BackgroundCanvas.jsx
        │   ├── GlassCard.jsx
        │   ├── TriageBadge.jsx
        │   ├── ConfettiCelebration.jsx
        │   └── AudioAnnouncer.jsx
        ├── views/
        │   ├── ReceptionistView.jsx
        │   └── PatientView.jsx
        └── widgets/
            └── DoctorWidget.jsx
```

## Setup Instructions

### 1. Clone / Extract

Place this project in your desired directory.

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`


> **Note**: The `@` in your password has been URL-encoded to `%40` so the MongoDB driver parses the connection string correctly.

### 3. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv .venv

# Activate (Windows Git Bash)
source .venv/Scripts/activate

# Activate (Windows CMD)
.venv\Scripts\activate.bat

# Activate (macOS/Linux)
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run server
python main.py
```

The backend will start on `http://localhost:8000`.

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

The frontend will start on `http://localhost:3000`.

### 5. Access the Application

- **Patient View (Digital Signage)**: http://localhost:3000/patient
- **Receptionist View**: http://localhost:3000/receptionist
- **Doctor Widget**: Appears as a floating button on any page. Press `Ctrl+Shift+K` to toggle, `Ctrl+Shift+Space` to call next.

## MongoDB Setup (MongoDB Atlas)

This application uses **MongoDB Atlas** — a free cloud-hosted MongoDB service. Follow these steps to create your own cluster and get a connection string.

### Step 1: Create a MongoDB Atlas Account

1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Click **"Try Free"** and sign up with your email, Google, or GitHub account
3. Complete the onboarding wizard (you can skip most questions)

### Step 2: Create a Free Cluster

1. In the Atlas dashboard, click **"Build a Database"**
2. Choose **M0 (Free Tier)** — this is free forever for development
3. Select your preferred cloud provider (AWS, Google Cloud, or Azure) and region closest to you
4. Click **"Create Cluster"** (this takes 1–3 minutes)

### Step 3: Create a Database User

1. In the left sidebar, click **"Database Access"** under Security
2. Click **"Add New Database User"**
3. Choose **"Password"** authentication method
4. Enter a **username** (e.g., `kinestro`) and a **strong password**
5. Under **Database User Privileges**, select **"Read and write to any database"**
6. Click **"Add User"**

> **Important**: If your password contains special characters like `@`, `:` , `/`, or `#`, you must URL-encode them in the connection string. For example, `@` becomes `%40`.

### Step 4: Whitelist Your IP Address

1. In the left sidebar, click **"Network Access"** under Security
2. Click **"Add IP Address"**
3. Click **"Allow Access from Anywhere"** (adds `0.0.0.0/0`) for development, or enter your specific IP
4. Click **"Confirm"**

> **Note**: For production, restrict IP access to only your server's IP address.

### Step 5: Get Your Connection String

1. Go back to **"Database"** in the left sidebar
2. Click **"Connect"** on your cluster
3. Choose **"Drivers"**
4. Select **"Python"** and version **3.12 or later**
5. Copy the connection string — it looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
   ```
6. Replace `<username>` and `<password>` with your actual credentials
7. URL-encode special characters in the password (e.g., `@` → `%40`)

### Step 6: Configure Your `.env` File

```bash
cp .env.example .env
```

Paste your connection string into `.env`:
```
MONGO_URI=mongodb+srv://kinestro:YourPassword%40Here@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
PORT=8000
```

### Step 7: Verify the Connection

Start the backend:
```bash
cd backend
.venv\Scripts\activate.bat  # Windows
python main.py
```

You should see:
```
✅ MongoDB Atlas connected successfully.
INFO:     Started server process [...]
INFO:     Uvicorn running on http://0.0.0.0:8000
```

If you see a connection error, double-check:
- Your password is URL-encoded correctly
- Your IP address is whitelisted in Network Access
- Your cluster is fully created (not still provisioning)

---

## How Real-Time Wait Times Work

Kinestro automatically calculates estimated wait times using **live consultation data** — no manual input required:

1. When a patient is called (`Call Next`), the timer starts
2. When the next patient is called, the previous patient's actual consultation time is recorded
3. The system computes a **rolling average** of all actual times from today's completed patients
4. This real-time average is used to estimate wait times for everyone still in the queue
5. If no patients have been served yet today, the system uses a **default estimate** (15 minutes) until real data becomes available

The UI shows a **"Live"** badge when the average is based on actual patient data, and **"Default"** when using the initial estimate before any patients have been served.

## WebSocket Events

All clients connect to `ws://localhost:8000/ws` and receive real-time updates:
- `state` — full queue state
- `announce` — token call announcement
- `emergency_alert` — emergency patient alert
- `queue_cleared` — celebration trigger
- `theme_shift` — background theme change

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + Shift + Space` | Call next token (Doctor Widget) |
| `Ctrl + Shift + K` | Toggle Doctor Widget visibility |

## License

MIT
