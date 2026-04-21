import React from 'react';
import { useSensorStream } from '../hooks/useSensorStream';

export const SensorMonitor: React.FC = () => {
  const { sensorData, deviceStatus, isConnected, error, reconnect } = useSensorStream();

  return (
    <div className="sensor-monitor">
      <h2>Smart Health Mask Monitor</h2>
      
      <div className="status-bar">
        <span className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
          {isConnected ? 'Connected' : 'Disconnected'}
        </span>
        {error && (
          <span className="error">
            {error}
            <button onClick={reconnect}>Reconnect</button>
          </span>
        )}
      </div>

      <div className="metrics">
        <div className="metric">
          <h3>Active Devices</h3>
          <p>{deviceStatus.length}</p>
        </div>
        <div className="metric">
          <h3>Latest Readings</h3>
          <p>{sensorData.length}</p>
        </div>
      </div>

      {deviceStatus.length > 0 && (
        <div className="device-status">
          <h3>Device Status</h3>
          {deviceStatus.map((device) => (
            <div key={device.device_id} className="device-card">
              <h4>{device.device_id}</h4>
              <p>Battery: {device.battery_pct.toFixed(1)}%</p>
              <p>Last Seen: {new Date(device.last_seen).toLocaleTimeString()}</p>
            </div>
          ))}
        </div>
      )}

      {sensorData.length > 0 && (
        <div className="latest-reading">
          <h3>Latest Sensor Reading</h3>
          <div className="reading-details">
            <p><strong>Device:</strong> {sensorData[0].device_id}</p>
            <p><strong>Timestamp:</strong> {new Date(sensorData[0].timestamp).toLocaleString()}</p>
            <p><strong>Red Samples:</strong> {sensorData[0].red_raw.length}</p>
            <p><strong>IR Samples:</strong> {sensorData[0].ir_raw.length}</p>
            <p><strong>Battery:</strong> {sensorData[0].battery_pct.toFixed(1)}%</p>
          </div>
        </div>
      )}
    </div>
  );
};
