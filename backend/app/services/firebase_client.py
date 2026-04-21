import os
import json
from typing import Dict, Any, Optional
from datetime import datetime
import firebase_admin
from firebase_admin import credentials, db
from ..models.alert import RiskAssessment


class FirebaseClient:
    def __init__(self):
        self.app = None
        self.database = None
        self.is_initialized = False
        
    def initialize(self):
        """Initialize Firebase Admin SDK"""
        try:
            # Try to initialize with service account key file
            service_account_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_KEY")
            
            if service_account_path and os.path.exists(service_account_path):
                cred = credentials.Certificate(service_account_path)
            else:
                # Try to initialize with environment variable
                firebase_config = os.getenv("FIREBASE_CONFIG")
                if firebase_config:
                    config_dict = json.loads(firebase_config)
                    cred = credentials.Certificate(config_dict)
                else:
                    # For development, skip Firebase initialization
                    print("Firebase credentials not found. Running without Firebase integration.")
                    return False
            
            # Initialize Firebase app
            self.app = firebase_admin.initialize_app(cred, {
                'databaseURL': os.getenv("FIREBASE_DATABASE_URL", "https://smart-health-mask-default-rtdb.firebaseio.com/")
            })
            
            self.database = db.reference()
            self.is_initialized = True
            print("Firebase initialized successfully")
            return True
            
        except Exception as e:
            print(f"Failed to initialize Firebase: {e}")
            return False
    
    async def write_alert(self, alert: RiskAssessment) -> bool:
        """Write alert to Firebase Realtime Database"""
        if not self.is_initialized:
            print("Firebase not initialized, skipping cloud sync")
            return False
        
        try:
            alert_ref = self.database.child(f"alerts/{alert.device_id}/latest")
            alert_data = {
                "device_id": alert.device_id,
                "alert_level": alert.alert_level,
                "mews_total": alert.mews_total,
                "message": alert.message,
                "assessed_at": alert.assessed_at.isoformat(),
                "timestamp": datetime.utcnow().isoformat()
            }
            
            alert_ref.set(alert_data)
            print(f"Alert written to Firebase for device {alert.device_id}")
            return True
            
        except Exception as e:
            print(f"Failed to write alert to Firebase: {e}")
            return False
    
    async def get_alert_history(self, device_id: str, limit: int = 50) -> list:
        """Get alert history from Firebase"""
        if not self.is_initialized:
            return []
        
        try:
            alerts_ref = self.database.child(f"alerts/{device_id}")
            alerts_snapshot = alerts_ref.order_by_child("timestamp").limit_to_last(limit).get()
            
            if alerts_snapshot:
                return list(alerts_snapshot.values())
            return []
            
        except Exception as e:
            print(f"Failed to get alert history from Firebase: {e}")
            return []
    
    async def update_device_status(self, device_id: str, status: Dict[str, Any]) -> bool:
        """Update device status in Firebase"""
        if not self.is_initialized:
            return False
        
        try:
            status_ref = self.database.child(f"devices/{device_id}")
            status["last_updated"] = datetime.utcnow().isoformat()
            status_ref.update(status)
            return True
            
        except Exception as e:
            print(f"Failed to update device status in Firebase: {e}")
            return False


# Global Firebase client instance
firebase_client = FirebaseClient()
