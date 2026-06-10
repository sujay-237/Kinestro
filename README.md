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

## MongoDB Setup

The app will auto-create the `kinestro` database with collections on first use:
- `patients` — patient records
- `daily_stats` — daily analytics
- `settings` — token counter and avg consultation time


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
