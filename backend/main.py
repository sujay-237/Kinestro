import os
import json
from datetime import datetime, timedelta
from typing import Optional, List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from dotenv import load_dotenv

from database import patients_collection, stats_collection, settings_collection
from models import Patient, QueueState, DailyStats
from websocket_manager import manager

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

PORT = int(os.getenv("PORT", 8000))

# ── Helpers ──────────────────────────────────────────────────────────────

def today_str() -> str:
    return datetime.now().strftime("%Y-%m-%d")

async def get_or_create_daily_stats() -> DailyStats:
    date = today_str()
    doc = await stats_collection.find_one({"date": date})
    if not doc:
        doc = {"date": date, "total_served": 0, "hourly_counts": {}}
        await stats_collection.insert_one(doc)
    return DailyStats(**doc)

async def get_next_token() -> int:
    setting = await settings_collection.find_one({"key": "next_token"})
    if not setting:
        await settings_collection.insert_one({"key": "next_token", "value": 1})
        return 1
    return setting["value"]

async def increment_next_token():
    await settings_collection.update_one(
        {"key": "next_token"},
        {"$inc": {"value": 1}},
        upsert=True
    )

async def get_avg_consultation() -> int:
    setting = await settings_collection.find_one({"key": "avg_consultation"})
    return setting["value"] if setting else 15

async def set_avg_consultation(minutes: int):
    await settings_collection.update_one(
        {"key": "avg_consultation"},
        {"$set": {"value": minutes}},
        upsert=True
    )

def determine_theme(active_count: int, total_wait: int) -> str:
    if total_wait > 45 or active_count > 10:
        return "long_wait"
    if active_count >= 5:
        return "moderate"
    return "calm"

async def build_queue_state() -> QueueState:
    today = today_str()
    today_start = datetime.combine(datetime.now().date(), datetime.min.time())
    
    # Fetch active waiting patients, sorted by priority then issued_at
    cursor = patients_collection.find({
        "status": {"$in": ["waiting", "serving"]},
        "issued_at": {"$gte": today_start}
    }).sort([("triage_priority", 1), ("issued_at", 1)])
    
    patients = []
    currently_serving = None
    async for doc in cursor:
        p = Patient(**doc)
        if p.status == "serving":
            currently_serving = p
        else:
            patients.append(p)
    
    # On hold
    hold_cursor = patients_collection.find({
        "status": {"$in": ["hold", "no_show"]},
        "issued_at": {"$gte": today_start}
    }).sort("issued_at", 1)
    on_hold = [Patient(**doc) async for doc in hold_cursor]
    
    avg = await get_avg_consultation()
    total_wait = len(patients) * avg
    theme = determine_theme(len(patients), total_wait)
    
    stats = await get_or_create_daily_stats()
    next_token = await get_next_token()
    
    return QueueState(
        active=patients,
        on_hold=on_hold,
        currently_serving=currently_serving,
        next_token_number=next_token,
        avg_consultation_minutes=avg,
        total_served_today=stats.total_served,
        theme=theme,
        total_wait_minutes=total_wait,
        hourly_counts=stats.hourly_counts,
        avg_actual_time=stats.avg_actual_time
    )

async def broadcast_state():
    state = await build_queue_state()
    await manager.broadcast({
        "type": "state",
        "payload": state.model_dump(mode="json", by_alias=True)
    })
    # Also broadcast theme
    await manager.broadcast({
        "type": "theme_shift",
        "payload": {"queue_length": len(state.active), "theme": state.theme}
    })
    # Check queue cleared
    if len(state.active) == 0 and not state.currently_serving:
        await manager.broadcast({"type": "queue_cleared"})

# ── App Lifecycle ────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup — verify Atlas connection
    try:
        from database import client
        await client.admin.command("ping")
        print("✅ MongoDB Atlas connected successfully.")
    except Exception as e:
        print(f"⚠️ MongoDB Atlas connection warning: {e}")
    await get_or_create_daily_stats()
    yield
    # Shutdown
    pass

app = FastAPI(title="Kinestro API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Business Logic ────────────────────────────────────────────────────────

async def _add_patient_logic(name: str, triage: str = "Standard"):
    if triage not in ("Standard", "Urgent", "Emergency"):
        raise ValueError("Invalid triage")
    
    token = await get_next_token()
    await increment_next_token()
    
    priority = {"Standard": 3, "Urgent": 2, "Emergency": 1}[triage]
    
    patient = Patient(
        token=token,
        name=name,
        triage=triage,
        status="waiting",
        issued_at=datetime.now(),
        triage_priority=priority
    )
    
    dump = patient.model_dump(by_alias=True)
    
    # Remove _id if None so MongoDB auto-generates it
    if dump.get("_id") is None:
        del dump["_id"]
    
    await patients_collection.insert_one(dump)
    
    if triage == "Emergency":
        await manager.broadcast({
            "type": "emergency_alert",
            "payload": {"token": token, "name": name}
        })
    
    await broadcast_state()
    return patient.model_dump(mode="json", by_alias=True)

async def _call_next_logic():
    # Mark currently serving as served
    await patients_collection.update_many(
        {"status": "serving"},
        {"$set": {"status": "served", "served_at": datetime.now()}}
    )
    
    # Find next waiting patient
    cursor = patients_collection.find({
        "status": "waiting",
        "issued_at": {"$gte": datetime.combine(datetime.now().date(), datetime.min.time())}
    }).sort([("triage_priority", 1), ("issued_at", 1)]).limit(1)
    
    next_patient = None
    async for doc in cursor:
        next_patient = Patient(**doc)
    
    if next_patient:
        # Use token as filter (more robust than _id conversion)
        await patients_collection.update_one(
            {"token": next_patient.token},
            {"$set": {"status": "serving", "called_at": datetime.now()}}
        )
        
        # Update stats
        hour = datetime.now().hour
        await stats_collection.update_one(
            {"date": today_str()},
            {
                "$inc": {"total_served": 1, f"hourly_counts.{hour}": 1}
            },
            upsert=True
        )
        
        await manager.broadcast({
            "type": "announce",
            "payload": {
                "token": next_patient.token,
                "name": next_patient.name,
                "message": f"Token {next_patient.token}, {next_patient.name}, please proceed to the doctor's cabin."
            }
        })
    
    await broadcast_state()
    return {"success": True, "patient": next_patient.model_dump(mode="json", by_alias=True) if next_patient else None}

async def _hold_patient_logic(token: int):
    await patients_collection.update_one(
        {"token": token, "status": {"$in": ["waiting", "serving"]}},
        {"$set": {"status": "hold"}}
    )
    await broadcast_state()
    return {"success": True}

async def _restore_patient_logic(token: int):
    await patients_collection.update_one(
        {"token": token, "status": {"$in": ["hold", "no_show"]}},
        {"$set": {"status": "waiting"}}
    )
    await broadcast_state()
    return {"success": True}

async def _reorder_logic(ordered_tokens: List[int]):
    now = datetime.now()
    for idx, token in enumerate(ordered_tokens):
        await patients_collection.update_one(
            {"token": token},
            {"$set": {"issued_at": now + timedelta(milliseconds=idx), "triage_priority": 3}}
        )
    await broadcast_state()
    return {"success": True}

async def _update_avg_consultation_logic(minutes: int):
    await set_avg_consultation(minutes)
    await broadcast_state()
    return {"success": True, "avg_consultation_minutes": minutes}

# ── HTTP Routes ───────────────────────────────────────────────────────────

@app.get("/api/queue")
async def get_queue():
    return (await build_queue_state()).model_dump(mode="json", by_alias=True)

@app.post("/api/patients")
async def add_patient(name: str, triage: str = "Standard"):
    try:
        return await _add_patient_logic(name, triage)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/queue/call-next")
async def call_next():
    return await _call_next_logic()

@app.post("/api/queue/hold/{token}")
async def hold_patient(token: int):
    return await _hold_patient_logic(token)

@app.post("/api/queue/restore/{token}")
async def restore_patient(token: int):
    return await _restore_patient_logic(token)

@app.post("/api/queue/reorder")
async def reorder_queue(ordered_tokens: List[int]):
    return await _reorder_logic(ordered_tokens)

@app.post("/api/stats/avg-consultation")
async def update_avg_consultation(minutes: int):
    return await _update_avg_consultation_logic(minutes)

@app.get("/api/stats/today")
async def get_today_stats():
    stats = await get_or_create_daily_stats()
    return stats.model_dump(mode="json", by_alias=True)

# ── WebSocket ───────────────────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    view = "patient"
    await manager.connect(websocket, view)
    
    # Send initial state
    state = await build_queue_state()
    await websocket.send_json({
        "type": "state",
        "payload": state.model_dump(mode="json", by_alias=True)
    })
    
    try:
        while True:
            data = await websocket.receive_json()
            msg_type = data.get("type")
            payload = data.get("payload", {})
            
            if msg_type == "subscribe":
                manager.view_registry[websocket] = payload.get("view", "patient")
            
            elif msg_type == "doctor_next":
                await _call_next_logic()
            
            elif msg_type == "add_patient":
                await _add_patient_logic(payload.get("name"), payload.get("triage", "Standard"))
            
            elif msg_type == "reorder":
                await _reorder_logic(payload.get("ordered_tokens", []))
            
            elif msg_type == "hold":
                await _hold_patient_logic(payload.get("token"))
            
            elif msg_type == "restore":
                await _restore_patient_logic(payload.get("token"))
            
            elif msg_type == "call_next":
                await _call_next_logic()
            
            elif msg_type == "set_avg_consultation":
                await _update_avg_consultation_logic(payload.get("minutes", 15))
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        manager.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=PORT)
