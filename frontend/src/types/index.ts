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

export interface AlertRecord {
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

export interface VitalsState {
  rawReadings: SensorPayload[];
  processedVitals: ProcessedVitals | null;
  riskAssessment: RiskAssessment | null;
  alertHistory: AlertRecord[];
  deviceStatus: DeviceStatus | null;
  isConnected: boolean;
  deviceId: string;
  mewsThreshold: number;
  buzzerEnabled: boolean;
}

export type VitalsAction =
  | { type: 'ADD_RAW_READING'; payload: SensorPayload }
  | { type: 'SET_PROCESSED_VITALS'; payload: ProcessedVitals }
  | { type: 'SET_RISK_ASSESSMENT'; payload: RiskAssessment }
  | { type: 'SET_ALERT_HISTORY'; payload: AlertRecord[] }
  | { type: 'SET_DEVICE_STATUS'; payload: DeviceStatus | null }
  | { type: 'SET_CONNECTION_STATUS'; payload: boolean }
  | { type: 'SET_DEVICE_ID'; payload: string }
  | { type: 'SET_MEWS_THRESHOLD'; payload: number }
  | { type: 'SET_BUZZER_ENABLED'; payload: boolean }
  | { type: 'CLEAR_DATA' };

export interface ChartDataPoint {
  timestamp: string;
  timeLabel: string;
  spo2: number;
  heartRate: number;
}

export interface DeviceConfig {
  device_id: string;
  mews_threshold: number;
  buzzer_enabled: boolean;
}

export interface SettingsState {
  isOpen: boolean;
  deviceId: string;
  mewsThreshold: number;
  buzzerEnabled: boolean;
  isLoading: boolean;
  error: string | null;
}
