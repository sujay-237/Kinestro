# Kinestro Design Specification

## Overview
Real-time clinic queue management web application.
**Tagline:** "Kinestro | Where waiting becomes a beautiful transition."

## Tech Stack
- **Backend:** Python FastAPI, Motor (async MongoDB), native WebSockets
- **Frontend:** React 18 + Vite, Tailwind CSS, Framer Motion, canvas-confetti
- **Database:** MongoDB
- **Real-time:** FastAPI WebSockets broadcasting to all connected clients

## Project Structure
```
kinestro/
├── .env
├── backend/
│   ├── main.py              # FastAPI app, HTTP routes, WebSocket endpoint
│   ├── database.py          # Motor MongoDB connection, collections
│   ├── models.py            # Pydantic models: Patient, QueueState, Stats
│   ├── websocket_manager.py # Connection manager + broadcast logic
│   └── requirements.txt     # FastAPI, motor, uvicorn, python-dotenv
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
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

## Backend API Contract

### HTTP Endpoints
- `GET /api/queue` → current queue state (active, on_hold, stats)
- `POST /api/patients` → add patient `{name, triage}`
- `PATCH /api/patients/{token}/triage` → update triage
- `POST /api/queue/call-next` → call next token
- `POST /api/queue/hold/{token}` → move to hold
- `POST /api/queue/restore/{token}` → restore from hold
- `POST /api/queue/reorder` → `{ordered_tokens: [...]}`
- `POST /api/stats/avg-consultation` → `{minutes}`
- `GET /api/stats/today` → today's stats

### WebSocket Events (JSON messages)
**Client → Server:**
- `{type: "subscribe", view: "receptionist|patient"}`
- `{type: "doctor_next"}`
- `{type: "add_patient", payload: {...}}`
- `{type: "reorder", payload: {ordered_tokens: [...]}}`
- `{type: "hold", payload: {token}}`
- `{type: "restore", payload: {token}}`
- `{type: "call_next"}`
- `{type: "set_avg_consultation", payload: {minutes}}`

**Server → Client:**
- `{type: "state", payload: QueueState}`
- `{type: "announce", payload: {token, name, message}}`
- `{type: "emergency_alert", payload: {token, name}}`
- `{type: "queue_cleared"}`
- `{type: "theme_shift", payload: {queue_length, theme}}`

### Data Models (Pydantic)
```python
class Patient(BaseModel):
    token: int
    name: str
    triage: Literal["Standard", "Urgent", "Emergency"]
    status: Literal["waiting", "serving", "served", "hold", "no_show"]
    issued_at: datetime
    called_at: Optional[datetime]
    served_at: Optional[datetime]

class QueueState(BaseModel):
    active: List[Patient]
    on_hold: List[Patient]
    currently_serving: Optional[Patient]
    next_token_number: int
    avg_consultation_minutes: int
    total_served_today: int
    theme: str  # "calm" | "moderate" | "long_wait"
```

### MongoDB Schema
- `patients` collection: documents matching Patient model
- `daily_stats` collection: `{date: "YYYY-MM-DD", total_served, peak_hour, avg_actual_time, avg_estimated_time}`

## Frontend Design System

### Color Themes (Dynamic)
- **Calm (< 5):** `bg-gradient-to-br from-teal-900 via-cyan-900 to-slate-900`
- **Moderate (5-10):** `bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900`
- **Long Wait (> 45 min cumulative or > 10 people):** `bg-gradient-to-br from-amber-900 via-rose-900 to-orange-950`

### Typography
- Display: `font-sans`, tracking-tight
- Hero numbers: `text-9xl font-black`
- Headers: `text-4xl font-bold`
- Body: `text-base font-medium`

### Glassmorphism
- Cards: `bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl`
- Buttons: `bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 rounded-xl`

### Animations
- Background: Continuous floating organic shapes (Framer Motion `repeat: Infinity`)
- Cards: `layout` prop on Framer Motion for smooth reordering
- List items: `AnimatePresence` with `initial={{ opacity: 0, y: 20 }}` `animate={{ opacity: 1, y: 0 }}` `exit={{ opacity: 0, x: -100 }}`
- Emergency: Red pulsing border ring `animate={{ scale: [1, 1.02, 1] }}` with `repeat: Infinity`
- Confetti: `canvas-confetti` on queue cleared

## Views

### Receptionist View
- **Header:** Kinestro logo + live clock + queue length indicator with theme dot
- **Triage Form:** Name input, triage selector (Standard/Urgent/Emergency), Issue Token button
- **Queue Panel:** Reorder.Group of patient cards. Each card shows token, name, triage badge, wait time.
  - Drag handle on cards
  - Call Next button (large, prominent)
  - Hold/No Show button per card
- **On Hold Sidebar:** Collapsible panel with hold cards, restore button
- **Analytics Drawer:** Slide-out from right. Bar chart of hourly volume, stats cards.
- **Avg Consultation Input:** Number input that updates wait estimates

### Patient View (Digital Signage)
- **Header:** "Kinestro" large + tagline
- **Hero:** "Now Serving" with massive token number, neon glow ring
- **Stats Row:** Tokens ahead, estimated wait time
- **Scrollboard:** Vertical list of upcoming tokens with Framer Motion whileInView animations
- **Emergency Banner:** Full-width red flash when emergency added
- **Theme:** Background gradient shifts based on queue state

### Doctor Widget
- **Floating Widget:** Small fixed-position panel with "Next" button and current token
- **Keyboard:** `Ctrl + Shift + Space` triggers next
- **Visual:** Minimal, always-on-top feel, subtle pulse when active

## WebSocket Hook Contract
```javascript
const { state, send, connected, lastAnnouncement } = useWebSocket(url);
// state: QueueState
// send: (type, payload) => void
// connected: boolean
// lastAnnouncement: {token, name, message} | null
```

## Audio Hook Contract
```javascript
const { speak, playWarning } = useAudio();
// speak(text): uses Web Speech API synthesis
// playWarning(): plays emergency warning tone (OscillatorNode)
```

## Theme Hook Contract
```javascript
const { theme, themeColors } = useTheme(queueLength, totalWaitMinutes);
// theme: "calm" | "moderate" | "long_wait"
// themeColors: {bg, accent, glow} for inline styles
```
