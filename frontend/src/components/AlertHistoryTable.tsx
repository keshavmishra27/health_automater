import React, { useState, useEffect } from 'react';
import { AlertLog } from '../types/sensor';

interface AlertHistoryTableProps {
  deviceId: string;
  limit?: number;
}

export const AlertHistoryTable: React.FC<AlertHistoryTableProps> = ({ 
  deviceId, 
  limit = 50 
}) => {
  const [alerts, setAlerts] = useState<AlertLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAlertHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(
        `http://localhost:8000/api/v1/alerts/history/${deviceId}?limit=${limit}`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      setAlerts(data.alerts || []);
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch alert history';
      setError(errorMessage);
      console.error('Error fetching alert history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (deviceId) {
      fetchAlertHistory();
    }
  }, [deviceId, limit]);

  const getAlertLevelBadge = (level: string) => {
    const baseStyles = {
      padding: '4px 8px',
      borderRadius: '4px',
      fontSize: '12px',
      fontWeight: '600',
      textTransform: 'uppercase' as const,
      letterSpacing: '0.05em'
    };

    switch (level) {
      case 'emergency':
        return {
          ...baseStyles,
          backgroundColor: '#dc2626',
          color: '#ffffff'
        };
      case 'critical':
        return {
          ...baseStyles,
          backgroundColor: '#dc2626',
          color: '#ffffff'
        };
      case 'warning':
        return {
          ...baseStyles,
          backgroundColor: '#f59e0b',
          color: '#ffffff'
        };
      case 'normal':
        return {
          ...baseStyles,
          backgroundColor: '#10b981',
          color: '#ffffff'
        };
      default:
        return {
          ...baseStyles,
          backgroundColor: '#6b7280',
          color: '#ffffff'
        };
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const getStatusIcon = (synced: boolean) => {
    return synced ? '✅' : '❌';
  };

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <div>Loading alert history...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <div style={{ color: '#dc2626', marginBottom: '10px' }}>Error: {error}</div>
        <button
          onClick={fetchAlertHistory}
          style={{
            padding: '8px 16px',
            backgroundColor: '#3b82f6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#6b7280' }}>
        <div>No alerts found for device {deviceId}</div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px' }}>
      <style>
        {`
          .alert-history-table {
            width: 100%;
            border-collapse: collapse;
            background: #ffffff;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
          }
          
          .alert-history-table th {
            background: #f8fafc;
            padding: 12px 16px;
            text-align: left;
            font-weight: 600;
            color: #374151;
            border-bottom: 1px solid #e5e7eb;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          
          .alert-history-table td {
            padding: 12px 16px;
            border-bottom: 1px solid #f3f4f6;
            font-size: 14px;
            color: #1f2937;
          }
          
          .alert-history-table tr:hover {
            background: #f9fafb;
          }
          
          .alert-history-table tr:last-child td {
            border-bottom: none;
          }
          
          .alert-message {
            max-width: 300px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          
          .sync-status {
            display: flex;
            align-items: center;
            gap: 4px;
            font-size: 12px;
          }
          
          .refresh-button {
            padding: 8px 16px;
            background: #3b82f6;
            color: #ffffff;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            margin-bottom: 16px;
            transition: background-color 0.2s;
          }
          
          .refresh-button:hover {
            background: #2563eb;
          }
          
          .table-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
          }
          
          .table-title {
            font-size: 18px;
            font-weight: 600;
            color: #1f2937;
          }
        `}
      </style>
      
      <div className="table-header">
        <h3 className="table-title">
          Alert History - {deviceId}
        </h3>
        <button
          className="refresh-button"
          onClick={fetchAlertHistory}
        >
          Refresh
        </button>
      </div>
      
      <table className="alert-history-table">
        <thead>
          <tr>
            <th>Timestamp</th>
            <th>Alert Level</th>
            <th>MEWS Score</th>
            <th>Message</th>
            <th>Firebase</th>
            <th>Hardware</th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => (
            <tr key={alert.id}>
              <td>{formatTimestamp(alert.timestamp)}</td>
              <td>
                <span style={getAlertLevelBadge(alert.alert_level)}>
                  {alert.alert_level}
                </span>
              </td>
              <td>{alert.mews_total.toFixed(1)}</td>
              <td>
                <div className="alert-message" title={alert.message}>
                  {alert.message}
                </div>
              </td>
              <td>
                <div className="sync-status">
                  {getStatusIcon(alert.firebase_synced)}
                  <span>{alert.firebase_synced ? 'Synced' : 'Pending'}</span>
                </div>
              </td>
              <td>
                <div className="sync-status">
                  {getStatusIcon(alert.esp8266_triggered)}
                  <span>{alert.esp8266_triggered ? 'Triggered' : 'Pending'}</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      
      {alerts.length > 0 && (
        <div style={{ 
          marginTop: '16px', 
          fontSize: '12px', 
          color: '#6b7280',
          textAlign: 'center' 
        }}>
          Showing {alerts.length} most recent alerts
        </div>
      )}
    </div>
  );
};
