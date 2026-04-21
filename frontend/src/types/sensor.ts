export interface SensorPayload {
  device_id: string;
  timestamp: string;
  red_raw: number[];
  ir_raw: number[];
  battery_pct: number;
}

export interface DeviceStatus {
  device_id: string;
  last_seen: string;
  battery_pct: number;
}

export interface ProcessedVitals {
  heart_rate_bpm: number;
  spo2_pct: number;
  rr_interval_ms: number;
  signal_quality: 'good' | 'fair' | 'poor';
  processed_at: string;
}

export interface RiskAssessment {
  device_id: string;
  alert_level: 'normal' | 'warning' | 'critical' | 'emergency';
  mews_total: number;
  message: string;
  assessed_at: string;
}

export interface AlertLog {
  id: number;
  device_id: string;
  alert_level: 'normal' | 'warning' | 'critical' | 'emergency';
  mews_total: number;
  message: string;
  timestamp: string;
  firebase_synced: boolean;
  esp8266_triggered: boolean;
}

export interface SSEMessage {
  type: 'sensor_data' | 'status_update' | 'ping';
  data?: SensorPayload | DeviceStatus[] | null;
}
