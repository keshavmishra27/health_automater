from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class ProcessedVitals(BaseModel):
    heart_rate_bpm: float = Field(..., ge=0.0, le=300.0, description="Heart rate in beats per minute")
    spo2_pct: float = Field(..., ge=70.0, le=100.0, description="Blood oxygen saturation percentage")
    rr_interval_ms: float = Field(..., ge=0.0, description="RR interval in milliseconds")
    signal_quality: Literal["good", "fair", "poor"] = Field(..., description="Signal quality assessment")
    processed_at: datetime = Field(default_factory=datetime.utcnow, description="Processing timestamp")

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }
