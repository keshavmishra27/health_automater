import { useState, useEffect, useCallback, useRef } from 'react';
import { SensorPayload, ProcessedVitals } from '../types/sensor';

interface UseProcessedVitalsReturn {
  processedVitals: ProcessedVitals | null;
  isLoading: boolean;
  error: string | null;
  lastProcessed: string | null;
  stopPolling: () => void;
  startPolling: () => void;
}

export const useProcessedVitals = (deviceId: string): UseProcessedVitalsReturn => {
  const [processedVitals, setProcessedVitals] = useState<ProcessedVitals | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastProcessed, setLastProcessed] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  
  const pollingIntervalRef = useRef<number | null>(null);
  const latestPayloadRef = useRef<SensorPayload | null>(null);

  const processSignal = useCallback(async (payload: SensorPayload): Promise<ProcessedVitals | null> => {
    try {
      const response = await fetch('http://localhost:8000/api/v1/signal/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `HTTP ${response.status}: ${response.statusText}`);
      }

      const vitals: ProcessedVitals = await response.json();
      return vitals;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      console.error('Signal processing failed:', errorMessage);
      throw err;
    }
  }, []);

  const pollSignalProcessing = useCallback(async () => {
    if (!latestPayloadRef.current) {
      console.log('No sensor data available for processing');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const vitals = await processSignal(latestPayloadRef.current);
      if (vitals) {
        setProcessedVitals(vitals);
        setLastProcessed(new Date().toISOString());
        console.log('Processed vitals:', vitals);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Processing failed';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [processSignal]);

  const startPolling = useCallback(() => {
    if (isPolling) return;
    
    setIsPolling(true);
    console.log('Starting signal processing polling for device:', deviceId);
    
    // Poll every 5 seconds
    pollingIntervalRef.current = window.setInterval(() => {
      pollSignalProcessing();
    }, 5000);

    // Process immediately when starting
    pollSignalProcessing();
  }, [deviceId, pollSignalProcessing, isPolling]);

  const stopPolling = useCallback(() => {
    if (!isPolling) return;
    
    setIsPolling(false);
    console.log('Stopping signal processing polling for device:', deviceId);
    
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, [deviceId, isPolling]);

  // Listen for sensor data updates from SSE
  useEffect(() => {
    const handleSensorData = (event: CustomEvent<SensorPayload>) => {
      const sensorData = event.detail;
      
      // Only process data for the specified device
      if (sensorData.device_id === deviceId) {
        latestPayloadRef.current = sensorData;
        console.log('Received sensor data for device:', deviceId);
        
        // If polling is active, process immediately
        if (isPolling) {
          pollSignalProcessing();
        }
      }
    };

    // Listen for custom sensor data events
    window.addEventListener('sensorDataReceived', handleSensorData as EventListener);
    
    return () => {
      window.removeEventListener('sensorDataReceived', handleSensorData as EventListener);
    };
  }, [deviceId, isPolling, pollSignalProcessing]);

  // Auto-start polling when component mounts
  useEffect(() => {
    startPolling();
    
    return () => {
      stopPolling();
    };
  }, [startPolling, stopPolling]);

  return {
    processedVitals,
    isLoading,
    error,
    lastProcessed,
    stopPolling,
    startPolling,
  };
};

// Helper function to emit sensor data events (to be used with useSensorStream hook)
export const emitSensorDataEvent = (sensorData: SensorPayload) => {
  const event = new CustomEvent('sensorDataReceived', { detail: sensorData });
  window.dispatchEvent(event);
};
