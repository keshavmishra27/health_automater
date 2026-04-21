import { useState, useEffect, useCallback, useRef } from 'react';
import { SensorPayload, DeviceStatus, SSEMessage } from '../types/sensor';

interface UseSensorStreamReturn {
  sensorData: SensorPayload[];
  deviceStatus: DeviceStatus[];
  isConnected: boolean;
  error: string | null;
  reconnect: () => void;
}

export const useSensorStream = (): UseSensorStreamReturn => {
  const [sensorData, setSensorData] = useState<SensorPayload[]>([]);
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);

  const connect = useCallback(() => {
    // Close existing connection if any
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    setError(null);
    setIsConnected(false);

    try {
      const eventSource = new EventSource('http://localhost:8000/api/v1/sensor/stream');
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        setIsConnected(true);
        setError(null);
        console.log('SSE connection opened');
      };

      eventSource.onmessage = (event) => {
        try {
          const message: SSEMessage = JSON.parse(event.data);
          
          switch (message.type) {
            case 'sensor_data':
              if (message.data) {
                const sensorPayload = message.data as SensorPayload;
                setSensorData((prev: SensorPayload[]) => {
                  // Keep only last 100 readings to prevent memory issues
                  const newData = [sensorPayload, ...prev];
                  return newData.slice(0, 100);
                });
              }
              break;

            case 'status_update':
              if (message.data && Array.isArray(message.data)) {
                setDeviceStatus(message.data as DeviceStatus[]);
              }
              break;

            case 'ping':
              // Keep-alive ping, no action needed
              break;

            default:
              console.warn('Unknown SSE message type:', message.type);
          }
        } catch (parseError) {
          console.error('Error parsing SSE message:', parseError);
          setError('Failed to parse server message');
        }
      };

      eventSource.onerror = (event) => {
        console.error('SSE connection error:', event);
        setIsConnected(false);
        setError('Connection lost. Attempting to reconnect...');
        
        // Auto-reconnect after 3 seconds
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
        }
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 3000);
      };

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to establish connection';
      setError(errorMessage);
      setIsConnected(false);
    }
  }, []);

  const reconnect = useCallback(() => {
    connect();
  }, [connect]);

  useEffect(() => {
    connect();

    // Cleanup on unmount
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [connect]);

  return {
    sensorData,
    deviceStatus,
    isConnected,
    error,
    reconnect
  };
};
