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

async def get_actual_avg_consultation() -> Optional[float]:
    """Calculate rolling average of actual consultation times (in minutes)
    from today's completed patients. Returns None if no data yet."""
    today_start = datetime.combine(datetime.now().date(), datetime.min.time())
    
    pipeline = [
        {
            "$match": {
                "status": "served",
                "called_at": {"$exists": True, "$ne": None},
                "served_at": {"$exists": True, "$ne": None},
                "served_at": {"$gte": today_start}
            }
        },
        {
            "$group": {
                "_id": None,
                "avg_seconds": {
                    "$avg": {
                        "$subtract": [
                            {"$toLong": "$served_at"},
                            {"$toLong": "$called_at"}
                        ]
                    }
                }
            }
        }
    ]
    
    result = await patients_collection.aggregate(pipeline).to_list(length=1)
    if result and result[0].get("avg_seconds"):
        return round(result[0]["avg_seconds"] / 60000, 1)  # Convert ms to minutes
    return None


async def get_effective_avg_consultation() -> int:
    """Return actual average from today's served patients, or hardcoded default."""
    actual = await get_actual_avg_consultation()
    if actual is not None:
        return int(actual)
    return 15  # Hardcoded default — no manual override


async def update_actual_avg_in_stats():
    """Recompute and store the actual average consultation time in daily stats."""
    avg = await get_actual_avg_consultation()
    if avg is not None:
        await stats_collection.update_one(
            {"date": today_str()},
            {"$set": {"avg_actual_time": avg}},
            upsert=True
        )
    return avg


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
    
    # Use real-time average if available, else hardcoded default
    effective_avg = await get_effective_avg_consultation()
    actual_avg = await get_actual_avg_consultation()
    
    total_wait = len(patients) * effective_avg
    theme = determine_theme(len(patients), total_wait)
    
    stats = await get_or_create_daily_stats()
    next_token = await get_next_token()
    
    return QueueState(
        active=patients,
        on_hold=on_hold,
        currently_serving=currently_serving,
        next_token_number=next_token,
        avg_consultation_minutes=effective_avg,
        total_served_today=stats.total_served,
        theme=theme,
        total_wait_minutes=total_wait,
        hourly_counts=stats.hourly_counts,
        avg_actual_time=actual_avg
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
    print(f"[DEBUG] _add_patient_logic called: name={name}, triage={triage}")
    if triage not in ("Standard", "Urgent", "Emergency"):
        raise ValueError("Invalid triage")
    
    token = await get_next_token()
    print(f"[DEBUG] Next token: {token}")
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
    print(f"[DEBUG] Patient dump before insert: {dump}")
    
    # Remove _id if None so MongoDB auto-generates it
    if dump.get("_id") is None:
        del dump["_id"]
    
    result = await patients_collection.insert_one(dump)
    print(f"[DEBUG] Inserted patient _id={result.inserted_id}")
    
    if triage == "Emergency":
        await manager.broadcast({
            "type": "emergency_alert",
            "payload": {"token": token, "name": name}
        })
    
    await broadcast_state()
    return patient.model_dump(mode="json", by_alias=True)

async def _call_next_logic():
    now = datetime.now()
    
    # ── Track actual consultation times for patients being marked served ──
    serving_cursor = patients_collection.find({"status": "serving"})
    async for doc in serving_cursor:
        called_at = doc.get("called_at")
        if called_at:
            actual_seconds = (now - called_at).total_seconds()
            await patients_collection.update_one(
                {"_id": doc["_id"]},
                {
                    "$set": {
                        "status": "served",
                        "served_at": now,
                        "actual_consultation_seconds": actual_seconds
                    }
                }
            )
    
    # Also mark any serving patients without called_at (edge case)
    await patients_collection.update_many(
        {"status": "serving", "called_at": {"$exists": False}},
        {"$set": {"status": "served", "served_at": now}}
    )
    
    # Update the rolling average in daily stats
    await update_actual_avg_in_stats()
    
    # ── Find and call next waiting patient ──
    cursor = patients_collection.find({
        "status": "waiting",
        "issued_at": {"$gte": datetime.combine(datetime.now().date(), datetime.min.time())}
    }).sort([("triage_priority", 1), ("issued_at", 1)]).limit(1)
    
    next_patient = None
    async for doc in cursor:
        next_patient = Patient(**doc)
    
    if next_patient:
        await patients_collection.update_one(
            {"token": next_patient.token},
            {"$set": {"status": "serving", "called_at": now}}
        )
        
        # Update stats
        hour = now.hour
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
            print(f"[DEBUG] WS received: type={msg_type}, payload={payload}")
            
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
            
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as e:
        manager.disconnect(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=PORT)
