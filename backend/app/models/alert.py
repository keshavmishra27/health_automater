from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


class RiskAssessment(BaseModel):
    device_id: str
    alert_level: Literal["normal", "warning", "critical", "emergency"]
    mews_total: float = Field(..., ge=0.0, le=30.0, description="Modified Early Warning Score total")
    message: str
    assessed_at: datetime = Field(default_factory=datetime.utcnow)
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


class AlertTriggerRequest(BaseModel):
    device_id: str = Field(..., description="Device identifier")
    alert_level: Literal["warning", "critical", "emergency"] = Field(..., description="Alert severity level")
    mews_total: float = Field(..., ge=0.0, le=30.0, description="MEWS score")
    message: str = Field(..., description="Alert message")


class AlertLog(BaseModel):
    id: int
    device_id: str
    alert_level: Literal["normal", "warning", "critical", "emergency"]
    mews_total: float
    message: str
    timestamp: datetime
    firebase_synced: bool = False
    esp8266_triggered: bool = False
    
    class Config:
        from_attributes = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }
