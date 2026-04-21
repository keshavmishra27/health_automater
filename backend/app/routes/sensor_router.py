from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import desc
from datetime import datetime
import json
import asyncio
from typing import Dict, Any

from ..database import get_db, SensorReading
from ..models.sensor import SensorPayload

router = APIRouter(prefix="/api/v1/sensor", tags=["sensor"])

# In-memory storage for the latest device status and SSE connections
device_status: Dict[str, Dict[str, Any]] = {}
sse_connections = set()


@router.post("/ingest")
async def ingest_sensor_data(
    payload: SensorPayload,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Accept raw sensor payloads from ESP8266 over WiFi"""
    
    # Store in database
    sensor_reading = SensorReading(
        device_id=payload.device_id,
        timestamp=payload.timestamp,
        red_raw=payload.red_raw,
        ir_raw=payload.ir_raw,
        battery_pct=payload.battery_pct
    )
    
    db.add(sensor_reading)
    await db.commit()
    await db.refresh(sensor_reading)
    
    # Update device status for health checks
    device_status[payload.device_id] = {
        "device_id": payload.device_id,
        "last_seen": payload.timestamp,
        "battery_pct": payload.battery_pct
    }
    
    # Broadcast to SSE connections
    background_tasks.add_task(broadcast_to_sse, payload.dict())
    
    return {"status": "success", "id": sensor_reading.id}


@router.get("/stream")
async def sensor_stream():
    """SSE endpoint for real-time sensor data"""
    
    async def event_generator():
        queue = asyncio.Queue()
        sse_connections.add(queue)
        
        try:
            # Send current device status as initial message
            if device_status:
                yield f"data: {json.dumps({'type': 'status_update', 'data': list(device_status.values())})}\n\n"
            
            while True:
                try:
                    # Wait for new data (with timeout to keep connection alive)
                    data = await asyncio.wait_for(queue.get(), timeout=30.0)
                    yield f"data: {json.dumps({'type': 'sensor_data', 'data': data})}\n\n"
                except asyncio.TimeoutError:
                    # Send keep-alive ping
                    yield "data: {\"type\": \"ping\"}\n\n"
        except Exception as e:
            print(f"SSE connection error: {e}")
        finally:
            sse_connections.discard(queue)
    
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Access-Control-Allow-Origin": "*",
        }
    )


@router.get("/health")
async def sensor_health():
    """Returns device health status"""
    
    if not device_status:
        return {"devices": [], "message": "No devices connected"}
    
    return {
        "devices": list(device_status.values()),
        "total_devices": len(device_status)
    }


async def broadcast_to_sse(data: Dict[str, Any]):
    """Broadcast data to all SSE connections"""
    for queue in sse_connections:
        try:
            await queue.put(data)
        except Exception as e:
            print(f"Error broadcasting to SSE: {e}")
            # Remove dead connections
            sse_connections.discard(queue)
