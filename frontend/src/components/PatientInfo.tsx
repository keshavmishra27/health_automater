import React from 'react';
import { useVitals } from '../context/VitalsContext';

export const PatientInfo: React.FC = () => {
  const { state } = useVitals();
  const { processedVitals, deviceStatus, isConnected } = state;

  // Get SpO2 color based on value
  const getSpO2Color = (spo2: number | null) => {
    if (spo2 === null) return '#6b7280'; // gray
    if (spo2 >= 95) return '#10b981'; // green
    if (spo2 >= 90) return '#f59e0b'; // amber
    return '#ef4444'; // red
  };

  const spo2Color = getSpO2Color(processedVitals?.spo2_pct || null);
  const batteryColor = (deviceStatus?.battery_pct || 0) > 20 ? '#10b981' : '#ef4444';

  return (
    <div style={{
      backgroundColor: '#ffffff',
      borderRadius: '12px',
      padding: '24px',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
      border: '1px solid #e5e7eb'
    }}>
      <style>
        {`
          .patient-info-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 24px;
          }
          
          .patient-info-title {
            font-size: 20px;
            font-weight: 600;
            color: #1f2937;
            margin: 0;
          }
          
          .connection-status {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 14px;
            color: #6b7280;
          }
          
          .status-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background-color: ${isConnected ? '#10b981' : '#9ca3af'};
            animation: ${isConnected ? 'pulse 2s infinite' : 'none'};
          }
          
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
          
          .vitals-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 20px;
          }
          
          .vital-item {
            text-align: center;
          }
          
          .vital-value {
            font-size: 36px;
            font-weight: 700;
            margin-bottom: 4px;
            transition: color 0.3s ease;
          }
          
          .vital-label {
            font-size: 14px;
            color: #6b7280;
            font-weight: 500;
          }
          
          .device-info {
            padding-top: 20px;
            border-top: 1px solid #f3f4f6;
          }
          
          .device-info-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
            font-size: 14px;
          }
          
          .device-info-label {
            color: #6b7280;
          }
          
          .device-info-value {
            font-weight: 600;
            color: #1f2937;
          }
          
          .battery-indicator {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          
          .battery-bar {
            width: 60px;
            height: 8px;
            background-color: #e5e7eb;
            border-radius: 4px;
            overflow: hidden;
            position: relative;
          }
          
          .battery-fill {
            height: 100%;
            background-color: ${batteryColor};
            transition: width 0.3s ease, background-color 0.3s ease;
          }
        `}
      </style>

      <div className="patient-info-header">
        <h2 className="patient-info-title">Patient Vitals</h2>
        <div className="connection-status">
          <div className="status-dot"></div>
          <span>{isConnected ? 'Connected' : 'Offline'}</span>
        </div>
      </div>

      <div className="vitals-grid">
        <div className="vital-item">
          <div 
            className="vital-value" 
            style={{ color: spo2Color }}
          >
            {processedVitals?.spo2_pct ? `${Math.round(processedVitals.spo2_pct)}%` : '--'}
          </div>
          <div className="vital-label">SpO2</div>
        </div>
        
        <div className="vital-item">
          <div className="vital-value" style={{ color: '#534AB7' }}>
            {processedVitals?.heart_rate_bpm ? Math.round(processedVitals.heart_rate_bpm) : '--'}
          </div>
          <div className="vital-label">Heart Rate (BPM)</div>
        </div>
      </div>

      <div className="device-info">
        <div className="device-info-row">
          <span className="device-info-label">Device ID:</span>
          <span className="device-info-value">{state.deviceId}</span>
        </div>
        
        <div className="device-info-row">
          <span className="device-info-label">Battery:</span>
          <div className="battery-indicator">
            <div className="battery-bar">
              <div 
                className="battery-fill"
                style={{ 
                  width: `${deviceStatus?.battery_pct || 0}%`,
                  backgroundColor: batteryColor
                }}
              />
            </div>
            <span className="device-info-value">
              {deviceStatus?.battery_pct ? `${Math.round(deviceStatus.battery_pct)}%` : '--'}
            </span>
          </div>
        </div>
        
        <div className="device-info-row">
          <span className="device-info-label">Signal Quality:</span>
          <span 
            className="device-info-value"
            style={{ 
              color: processedVitals?.signal_quality === 'good' ? '#10b981' :
                     processedVitals?.signal_quality === 'fair' ? '#f59e0b' : '#ef4444'
            }}
          >
            {processedVitals?.signal_quality ? 
              processedVitals.signal_quality.charAt(0).toUpperCase() + 
              processedVitals.signal_quality.slice(1) : '--'}
          </span>
        </div>
        
        {deviceStatus?.last_seen && (
          <div className="device-info-row">
            <span className="device-info-label">Last Seen:</span>
            <span className="device-info-value">
              {new Date(deviceStatus.last_seen).toLocaleTimeString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
