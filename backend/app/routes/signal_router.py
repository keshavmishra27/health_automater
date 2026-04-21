from fastapi import APIRouter, HTTPException
from datetime import datetime
from ..models.sensor import SensorPayload
from ..models.signal import ProcessedVitals
from ..services.signal_processor import signal_processor

router = APIRouter(prefix="/api/v1/signal", tags=["signal"])


@router.post("/process", response_model=ProcessedVitals)
async def process_signal(payload: SensorPayload) -> ProcessedVitals:
    """
    Process raw PPG signal data and extract vital signs.
    
    This endpoint implements a complete signal processing pipeline:
    1. DC offset removal
    2. Butterworth low-pass filtering (4 Hz cutoff)
    3. Pan-Tompkins peak detection
    4. Heart rate calculation from RR intervals
    5. SpO2 calculation using red/IR ratio method
    
    Args:
        payload: Raw sensor data with red_raw and ir_raw arrays
        
    Returns:
        ProcessedVitals: Extracted vital signs with quality assessment
        
    Raises:
        HTTPException: If input validation fails
    """
    try:
        # Validate input data
        if not payload.red_raw or not payload.ir_raw:
            raise HTTPException(
                status_code=400, 
                detail="Both red_raw and ir_raw must contain data"
            )
        
        if len(payload.red_raw) != len(payload.ir_raw):
            raise HTTPException(
                status_code=400,
                detail="red_raw and ir_raw must have the same length"
            )
        
        if len(payload.red_raw) < 50:
            raise HTTPException(
                status_code=400,
                detail="Signal must contain at least 50 samples for reliable processing"
            )
        
        # Process the signal
        processed_vitals = signal_processor.process_signal(payload)
        
        return processed_vitals
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Signal processing failed: {str(e)}"
        )
