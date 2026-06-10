from typing import List, Dict
from fastapi import WebSocket
import json
from datetime import datetime

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.view_registry: Dict[WebSocket, str] = {}

    async def connect(self, websocket: WebSocket, view: str = "patient"):
        await websocket.accept()
        self.active_connections.append(websocket)
        self.view_registry[websocket] = view

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        self.view_registry.pop(websocket, None)

    async def broadcast(self, message: dict):
        dead = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                dead.append(connection)
        for d in dead:
            self.disconnect(d)

    async def send_to_view(self, view: str, message: dict):
        dead = []
        for connection, conn_view in self.view_registry.items():
            if conn_view == view:
                try:
                    await connection.send_json(message)
                except Exception:
                    dead.append(connection)
        for d in dead:
            self.disconnect(d)

manager = ConnectionManager()
