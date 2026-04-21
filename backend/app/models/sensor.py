from datetime import datetime
from typing import List
from pydantic import BaseModel, Field, validator


class SensorPayload(BaseModel):
    device_id: str = Field(..., description="Unique identifier for the ESP8266 device")
    timestamp: datetime = Field(..., description="Timestamp when the sensor data was captured")
    red_raw: List[int] = Field(..., description="Red 660nm channel raw readings (50-100 samples)")
    ir_raw: List[int] = Field(..., description="IR 880nm channel raw readings (50-100 samples)")
    battery_pct: float = Field(..., ge=0.0, le=100.0, description="Battery percentage")

    @validator('red_raw')
    def validate_red_raw(cls, v):
        if not (25 <= len(v) <= 128):
            raise ValueError('red_raw must contain between 25 and 128 samples')
        return v

    @validator('ir_raw')
    def validate_ir_raw(cls, v):
        if not (25 <= len(v) <= 128):
            raise ValueError('ir_raw must contain between 25 and 128 samples')
        return v

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }
