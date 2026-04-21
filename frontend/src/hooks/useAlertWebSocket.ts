import { useState, useEffect, useCallback, useRef } from 'react';
import { RiskAssessment } from '../types/sensor';

interface UseAlertWebSocketReturn {
  latestAlert: RiskAssessment | null;
  isConnected: boolean;
  error: string | null;
  reconnect: () => void;
  disconnect: () => void;
}

export const useAlertWebSocket = (deviceId: string): UseAlertWebSocketReturn => {
  const [latestAlert, setLatestAlert] = useState<RiskAssessment | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const websocketRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 10;
  const baseReconnectDelay = 1000; // 1 second

  const connect = useCallback(() => {
    // Close existing connection if any
    if (websocketRef.current) {
      websocketRef.current.close();
    }

    setError(null);
    setIsConnected(false);

    try {
      const wsUrl = `ws://localhost:8000/api/v1/alerts/ws/${deviceId}`;
      const websocket = new WebSocket(wsUrl);
      websocketRef.current = websocket;

      websocket.onopen = () => {
        setIsConnected(true);
        setError(null);
        reconnectAttemptsRef.current = 0;
        console.log(`Alert WebSocket connected for device: ${deviceId}`);
      };

      websocket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          // Handle ping/pong for keep-alive
          if (event.data === 'ping' || event.data.startsWith('echo:')) {
            return;
          }

          // Parse RiskAssessment
          const alert: RiskAssessment = data as RiskAssessment;
          setLatestAlert(alert);
          console.log('Received alert update:', alert);
          
        } catch (parseError) {
          console.error('Error parsing WebSocket message:', parseError);
          setError('Failed to parse alert message');
        }
      };

      websocket.onclose = (event) => {
        setIsConnected(false);
        console.log(`Alert WebSocket disconnected for device: ${deviceId}, code: ${event.code}`);
        
        // Auto-reconnect with exponential backoff
        if (event.code !== 1000 && reconnectAttemptsRef.current < maxReconnectAttempts) {
          const delay = Math.min(
            baseReconnectDelay * Math.pow(2, reconnectAttemptsRef.current),
            30000 // Max 30 seconds
          );
          
          reconnectAttemptsRef.current++;
          console.log(`Attempting to reconnect in ${delay}ms (attempt ${reconnectAttemptsRef.current})`);
          
          reconnectTimeoutRef.current = window.setTimeout(() => {
            connect();
          }, delay);
        } else if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
          setError('Max reconnection attempts reached. Please refresh the page.');
        }
      };

      websocket.onerror = (event) => {
        console.error('Alert WebSocket error:', event);
        setError('WebSocket connection error');
        setIsConnected(false);
      };

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to establish WebSocket connection';
      setError(errorMessage);
      setIsConnected(false);
    }
  }, [deviceId]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (websocketRef.current) {
      websocketRef.current.close(1000, 'User disconnected');
      websocketRef.current = null;
    }
    
    setIsConnected(false);
    setLatestAlert(null);
    setError(null);
    reconnectAttemptsRef.current = 0;
  }, []);

  const reconnect = useCallback(() => {
    reconnectAttemptsRef.current = 0;
    connect();
  }, [connect]);

  // Send ping every 30 seconds to keep connection alive
  useEffect(() => {
    if (!isConnected) return;

    const pingInterval = setInterval(() => {
      if (websocketRef.current && websocketRef.current.readyState === WebSocket.OPEN) {
        websocketRef.current.send('ping');
      }
    }, 30000);

    return () => clearInterval(pingInterval);
  }, [isConnected]);

  // Auto-connect on component mount
  useEffect(() => {
    connect();

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    latestAlert,
    isConnected,
    error,
    reconnect,
    disconnect
  };
};
