import asyncio
import os
from typing import List, Dict, Any
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException, BackgroundTasks, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import desc
from datetime import datetime
import httpx

from ..database import get_db, AlertLog
from ..models.alert import AlertTriggerRequest, RiskAssessment, AlertLog as AlertLogModel
from ..services.connection_manager import connection_manager
from ..services.firebase_client import firebase_client

router = APIRouter(prefix="/api/v1/alerts", tags=["alerts"])

# ESP8266 device IP mapping (in production, this should come from device registry)
ESP8266_DEVICES = {
    "esp8266_001": "192.168.1.100",
    "esp8266_002": "192.168.1.101",
    # Add more devices as needed
}


@router.websocket("/ws/{device_id}")
async def websocket_endpoint(websocket: WebSocket, device_id: str):
    """WebSocket endpoint for real-time alert updates"""
    await connection_manager.connect(websocket, device_id)
    
    try:
        # Send current alert status on connection
        current_alert = RiskAssessment(
            device_id=device_id,
            alert_level="normal",
            mews_total=0.0,
            message="Connected to alert system"
        )
        await connection_manager.send_personal(current_alert, device_id)
        
        # Keep connection alive
        while True:
            try:
                # Wait for ping message or timeout
                data = await asyncio.wait_for(websocket.receive_text(), timeout=30.0)
                # Echo back for keep-alive
                await websocket.send_text(f"echo: {data}")
            except asyncio.TimeoutError:
                # Send keep-alive ping
                await websocket.send_text("ping")
                
    except WebSocketDisconnect:
        connection_manager.disconnect(websocket, device_id)
    except Exception as e:
        print(f"WebSocket error for device {device_id}: {e}")
        connection_manager.disconnect(websocket, device_id)


@router.post("/trigger")
async def trigger_alert(
    request: AlertTriggerRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    """Trigger an alert for a specific device"""
    
    try:
        # Create risk assessment
        risk_assessment = RiskAssessment(
            device_id=request.device_id,
            alert_level=request.alert_level,
            mews_total=request.mews_total,
            message=request.message
        )
        
        # Log to database
        alert_log = AlertLog(
            device_id=request.device_id,
            alert_level=request.alert_level,
            mews_total=request.mews_total,
            message=request.message,
            timestamp=datetime.utcnow()
        )
        
        db.add(alert_log)
        await db.commit()
        await db.refresh(alert_log)
        
        # Broadcast to WebSocket connections
        await connection_manager.send_personal(risk_assessment, request.device_id)
        
        # Handle critical/emergency alerts
        if request.alert_level in ["critical", "emergency"]:
            # Firebase sync
            background_tasks.add_task(firebase_client.write_alert, risk_assessment)
            
            # ESP8266 hardware alert
            background_tasks.add_task(trigger_esp8266_alert, request.device_id)
            
            # Update database with sync status
            alert_log.firebase_synced = True
            alert_log.esp8266_triggered = True
            await db.commit()
        
        return {
            "status": "success",
            "alert_id": alert_log.id,
            "message": f"Alert triggered for device {request.device_id}"
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to trigger alert: {str(e)}"
        )


@router.get("/history/{device_id}")
async def get_alert_history(
    device_id: str,
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db)
):
    """Get alert history for a specific device"""
    
    try:
        # Query database for alert history
        query = db.query(AlertLog).filter(
            AlertLog.device_id == device_id
        ).order_by(desc(AlertLog.timestamp)).limit(limit)
        
        result = await db.execute(query)
        alerts = result.scalars().all()
        
        # Convert to response models
        alert_history = [
            AlertLogModel(
                id=alert.id,
                device_id=alert.device_id,
                alert_level=alert.alert_level,
                mews_total=alert.mews_total,
                message=alert.message,
                timestamp=alert.timestamp,
                firebase_synced=alert.firebase_synced,
                esp8266_triggered=alert.esp8266_triggered
            )
            for alert in alerts
        ]
        
        return {
            "device_id": device_id,
            "total_alerts": len(alert_history),
            "alerts": alert_history
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to get alert history: {str(e)}"
        )


@router.get("/status")
async def get_alert_system_status():
    """Get alert system status and connected devices"""
    
    connected_devices = connection_manager.get_connected_devices()
    device_status = {}
    
    for device_id in connected_devices:
        device_status[device_id] = {
            "connected": True,
            "connection_count": connection_manager.get_connection_count(device_id),
            "last_alert_level": connection_manager.last_alert_level.get(device_id, "normal")
        }
    
    return {
        "total_connections": connection_manager.get_total_connections(),
        "connected_devices": device_status,
        "firebase_initialized": firebase_client.is_initialized,
        "esp8266_devices": list(ESP8266_DEVICES.keys())
    }


async def trigger_esp8266_alert(device_id: str):
    """Trigger hardware alert on ESP8266 device"""
    esp8266_ip = ESP8266_DEVICES.get(device_id)
    
    if not esp8266_ip:
        print(f"No IP address found for device {device_id}")
        return
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                f"http://{esp8266_ip}/trigger-alert",
                json={"buzzer": True, "led": True}
            )
            
            if response.status_code == 200:
                print(f"Hardware alert triggered successfully for {device_id}")
            else:
                print(f"Failed to trigger hardware alert for {device_id}: {response.status_code}")
                
    except Exception as e:
        print(f"Error triggering ESP8266 alert for {device_id}: {e}")


# Background task for polling intelligence endpoint
async def poll_intelligence_endpoint():
    """Background task to poll intelligence endpoint and auto-trigger alerts"""
    
    while True:
        try:
            # Get connected devices
            connected_devices = connection_manager.get_connected_devices()
            
            for device_id in connected_devices:
                try:
                    # Poll intelligence endpoint (this would be your ML evaluation endpoint)
                    async with httpx.AsyncClient(timeout=10.0) as client:
                        response = await client.get(
                            f"http://localhost:8000/api/v1/intelligence/evaluate/{device_id}"
                        )
                        
                        if response.status_code == 200:
                            evaluation = response.json()
                            
                            # Check if alert should be triggered
                            alert_level = evaluation.get("alert_level", "normal")
                            current_level = connection_manager.last_alert_level.get(device_id, "normal")
                            
                            # Trigger alert if level changed and is warning or above
                            if alert_level != current_level and alert_level in ["warning", "critical", "emergency"]:
                                alert_request = AlertTriggerRequest(
                                    device_id=device_id,
                                    alert_level=alert_level,
                                    mews_total=evaluation.get("mews_total", 0.0),
                                    message=evaluation.get("message", f"Auto-triggered {alert_level} alert")
                                )
                                
                                # Trigger the alert
                                await trigger_alert_internal(alert_request)
                        
                except Exception as e:
                    print(f"Error polling intelligence for device {device_id}: {e}")
            
            # Wait 3 seconds before next poll
            await asyncio.sleep(3)
            
        except Exception as e:
            print(f"Error in intelligence polling loop: {e}")
            await asyncio.sleep(3)


async def trigger_alert_internal(request: AlertTriggerRequest):
    """Internal alert triggering without database dependency"""
    risk_assessment = RiskAssessment(
        device_id=request.device_id,
        alert_level=request.alert_level,
        mews_total=request.mews_total,
        message=request.message
    )
    
    # Broadcast to WebSocket connections
    await connection_manager.send_personal(risk_assessment, request.device_id)
    
    # Handle critical/emergency alerts
    if request.alert_level in ["critical", "emergency"]:
        # Firebase sync
        await firebase_client.write_alert(risk_assessment)
        
        # ESP8266 hardware alert
        await trigger_esp8266_alert(request.device_id)


# Start background polling task
def start_background_polling():
    """Start the background intelligence polling task"""
    asyncio.create_task(poll_intelligence_endpoint())
