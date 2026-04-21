import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { VitalsState, VitalsAction, SensorPayload, ProcessedVitals, RiskAssessment, AlertRecord, DeviceStatus } from '../types';

const MAX_READINGS = 60;

const initialState: VitalsState = {
  rawReadings: [],
  processedVitals: null,
  riskAssessment: null,
  alertHistory: [],
  deviceStatus: null,
  isConnected: false,
  deviceId: localStorage.getItem('deviceId') || 'esp8266_001',
  mewsThreshold: parseFloat(localStorage.getItem('mewsThreshold') || '5'),
  buzzerEnabled: localStorage.getItem('buzzerEnabled') !== 'false'
};

function vitalsReducer(state: VitalsState, action: VitalsAction): VitalsState {
  switch (action.type) {
    case 'ADD_RAW_READING':
      const newReadings = [action.payload, ...state.rawReadings].slice(0, MAX_READINGS);
      return {
        ...state,
        rawReadings: newReadings
      };
    
    case 'SET_PROCESSED_VITALS':
      return {
        ...state,
        processedVitals: action.payload
      };
    
    case 'SET_RISK_ASSESSMENT':
      return {
        ...state,
        riskAssessment: action.payload
      };
    
    case 'SET_ALERT_HISTORY':
      return {
        ...state,
        alertHistory: action.payload
      };
    
    case 'SET_DEVICE_STATUS':
      return {
        ...state,
        deviceStatus: action.payload
      };
    
    case 'SET_CONNECTION_STATUS':
      return {
        ...state,
        isConnected: action.payload
      };
    
    case 'SET_DEVICE_ID':
      localStorage.setItem('deviceId', action.payload);
      return {
        ...state,
        deviceId: action.payload
      };
    
    case 'SET_MEWS_THRESHOLD':
      localStorage.setItem('mewsThreshold', action.payload.toString());
      return {
        ...state,
        mewsThreshold: action.payload
      };
    
    case 'SET_BUZZER_ENABLED':
      localStorage.setItem('buzzerEnabled', action.payload.toString());
      return {
        ...state,
        buzzerEnabled: action.payload
      };
    
    case 'CLEAR_DATA':
      return {
        ...state,
        rawReadings: [],
        processedVitals: null,
        riskAssessment: null,
        alertHistory: []
      };
    
    default:
      return state;
  }
}

interface VitalsContextType {
  state: VitalsState;
  dispatch: React.Dispatch<VitalsAction>;
}

const VitalsContext = createContext<VitalsContextType | undefined>(undefined);

interface VitalsProviderProps {
  children: ReactNode;
}

export const VitalsProvider: React.FC<VitalsProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(vitalsReducer, initialState);

  // Auto-save settings to localStorage when they change
  useEffect(() => {
    localStorage.setItem('deviceId', state.deviceId);
  }, [state.deviceId]);

  useEffect(() => {
    localStorage.setItem('mewsThreshold', state.mewsThreshold.toString());
  }, [state.mewsThreshold]);

  useEffect(() => {
    localStorage.setItem('buzzerEnabled', state.buzzerEnabled.toString());
  }, [state.buzzerEnabled]);

  return (
    <VitalsContext.Provider value={{ state, dispatch }}>
      {children}
    </VitalsContext.Provider>
  );
};

export const useVitals = (): VitalsContextType => {
  const context = useContext(VitalsContext);
  if (context === undefined) {
    throw new Error('useVitals must be used within a VitalsProvider');
  }
  return context;
};

// Helper functions for common actions
export const vitalsActions = {
  addRawReading: (payload: SensorPayload): VitalsAction => ({ type: 'ADD_RAW_READING', payload }),
  setProcessedVitals: (payload: ProcessedVitals): VitalsAction => ({ type: 'SET_PROCESSED_VITALS', payload }),
  setRiskAssessment: (payload: RiskAssessment): VitalsAction => ({ type: 'SET_RISK_ASSESSMENT', payload }),
  setAlertHistory: (payload: AlertRecord[]): VitalsAction => ({ type: 'SET_ALERT_HISTORY', payload }),
  setDeviceStatus: (payload: DeviceStatus | null): VitalsAction => ({ type: 'SET_DEVICE_STATUS', payload }),
  setConnectionStatus: (payload: boolean): VitalsAction => ({ type: 'SET_CONNECTION_STATUS', payload }),
  setDeviceId: (payload: string): VitalsAction => ({ type: 'SET_DEVICE_ID', payload }),
  setMewsThreshold: (payload: number): VitalsAction => ({ type: 'SET_MEWS_THRESHOLD', payload }),
  setBuzzerEnabled: (payload: boolean): VitalsAction => ({ type: 'SET_BUZZER_ENABLED', payload }),
  clearData: (): VitalsAction => ({ type: 'CLEAR_DATA' })
};
