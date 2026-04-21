import json
from typing import Dict, List
from fastapi import WebSocket
from ..models.alert import RiskAssessment


class ConnectionManager:
    def __init__(self):
        # Store active connections by device_id
        self.active_connections: Dict[str, List[WebSocket]] = {}
        # Store last known alert level per device to avoid duplicate broadcasts
        self.last_alert_level: Dict[str, str] = {}

    async def connect(self, websocket: WebSocket, device_id: str):
        """Accept a WebSocket connection and add it to the device's connection pool"""
        await websocket.accept()
        
        if device_id not in self.active_connections:
            self.active_connections[device_id] = []
        
        self.active_connections[device_id].append(websocket)
        print(f"WebSocket connected for device {device_id}. Total connections: {len(self.active_connections[device_id])}")

    def disconnect(self, websocket: WebSocket, device_id: str):
        """Remove a WebSocket connection from the device's connection pool"""
        if device_id in self.active_connections:
            try:
                self.active_connections[device_id].remove(websocket)
                print(f"WebSocket disconnected for device {device_id}. Remaining connections: {len(self.active_connections[device_id])}")
                
                # Clean up empty device entries
                if len(self.active_connections[device_id]) == 0:
                    del self.active_connections[device_id]
                    if device_id in self.last_alert_level:
                        del self.last_alert_level[device_id]
            except ValueError:
                # Connection was already removed
                pass

    async def send_personal(self, message: RiskAssessment, device_id: str):
        """Send a message to all connections for a specific device"""
        if device_id not in self.active_connections:
            return
        
        # Check if this is a duplicate alert level to avoid spam
        current_level = message.alert_level
        last_level = self.last_alert_level.get(device_id, "")
        
        if current_level == last_level and current_level != "normal":
            # Only skip duplicates for non-normal alerts
            return
        
        # Update last known alert level
        self.last_alert_level[device_id] = current_level
        
        # Prepare message
        message_data = message.dict()
        json_message = json.dumps(message_data)
        
        # Send to all connections for this device
        disconnected_connections = []
        for connection in self.active_connections[device_id]:
            try:
                await connection.send_text(json_message)
            except Exception as e:
                print(f"Error sending to WebSocket: {e}")
                disconnected_connections.append(connection)
        
        # Clean up dead connections
        for connection in disconnected_connections:
            self.disconnect(connection, device_id)

    async def broadcast(self, message: RiskAssessment):
        """Broadcast a message to all connected devices"""
        for device_id in list(self.active_connections.keys()):
            await self.send_personal(message, device_id)

    async def broadcast_to_device(self, message: RiskAssessment, device_id: str):
        """Alias for send_personal for consistency"""
        await self.send_personal(message, device_id)

    def get_connected_devices(self) -> List[str]:
        """Get list of currently connected device IDs"""
        return list(self.active_connections.keys())

    def get_connection_count(self, device_id: str) -> int:
        """Get number of active connections for a specific device"""
        return len(self.active_connections.get(device_id, []))

    def get_total_connections(self) -> int:
        """Get total number of active connections across all devices"""
        return sum(len(connections) for connections in self.active_connections.values())


# Global connection manager instance
connection_manager = ConnectionManager()
