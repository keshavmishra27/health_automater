import React, { useEffect } from 'react';
import { VitalsProvider, useVitals, vitalsActions } from './context/VitalsContext';
import { useSensorStream } from './hooks/useSensorStream';
import { useProcessedVitals } from './hooks/useProcessedVitals';
import { useAlertWebSocket } from './hooks/useAlertWebSocket';
import { PatientInfo } from './components/PatientInfo';
import { VitalsGauge } from './components/VitalsGauge';
import { MEWSScoreCard } from './components/MEWSScoreCard';
import { VitalsChart } from './components/VitalsChart';
import { AlertBanner } from './components/AlertBanner';
import { AlertHistoryTable } from './components/AlertHistoryTable';
import { SettingsPanel } from './components/SettingsPanel';

const DashboardContent: React.FC = () => {
  const { state, dispatch } = useVitals();
  const { deviceId } = state;

  // Sensor data streaming
  const { sensorData, deviceStatus, isConnected: sensorConnected } = useSensorStream();
  
  // Processed vitals polling
  const { processedVitals, isLoading: processingLoading } = useProcessedVitals(deviceId);
  
  // Alert WebSocket
  const { latestAlert, isConnected: alertConnected } = useAlertWebSocket(deviceId);

  // Update context with sensor data
  useEffect(() => {
    if (sensorData.length > 0) {
      const latestReading = sensorData[0];
      dispatch(vitalsActions.addRawReading(latestReading));
    }
  }, [sensorData, dispatch]);

  // Update context with device status
  useEffect(() => {
    if (deviceStatus.length > 0) {
      const latestStatus = deviceStatus[0];
      dispatch(vitalsActions.setDeviceStatus(latestStatus));
    }
  }, [deviceStatus, dispatch]);

  // Update context with processed vitals
  useEffect(() => {
    if (processedVitals) {
      dispatch(vitalsActions.setProcessedVitals(processedVitals));
    }
  }, [processedVitals, dispatch]);

  // Update context with risk assessment
  useEffect(() => {
    if (latestAlert) {
      dispatch(vitalsActions.setRiskAssessment(latestAlert));
    }
  }, [latestAlert, dispatch]);

  // Update connection status
  useEffect(() => {
    const overallConnected = sensorConnected && alertConnected;
    dispatch(vitalsActions.setConnectionStatus(overallConnected));
  }, [sensorConnected, alertConnected, dispatch]);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb' }}>
      <style>
        {`
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
              'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
              sans-serif;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
          }
          
          .app-container {
            min-height: 100vh;
            padding: 20px;
            padding-bottom: 120px; /* Space for alert banner */
          }
          
          .app-header {
            margin-bottom: 24px;
          }
          
          .app-title {
            font-size: 28px;
            font-weight: 700;
            color: #1f2937;
            margin-bottom: 8px;
          }
          
          .app-subtitle {
            font-size: 16px;
            color: #6b7280;
          }
          
          .dashboard-layout {
            display: grid;
            grid-template-columns: 35% 65%;
            gap: 24px;
            max-width: 1400px;
            margin: 0 auto;
          }
          
          .left-column {
            display: flex;
            flex-direction: column;
            gap: 24px;
          }
          
          .right-column {
            display: flex;
            flex-direction: column;
            gap: 24px;
          }
          
          .connection-indicator {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 14px;
            font-weight: 500;
            margin-left: 16px;
          }
          
          .connection-indicator.connected {
            background-color: #dcfce7;
            color: #166534;
          }
          
          .connection-indicator.disconnected {
            background-color: #fef2f2;
            color: #dc2626;
          }
          
          .status-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            animation: pulse 2s infinite;
          }
          
          .status-dot.connected {
            background-color: #166534;
          }
          
          .status-dot.disconnected {
            background-color: #dc2626;
          }
          
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
          
          @media (max-width: 1024px) {
            .dashboard-layout {
              grid-template-columns: 1fr;
              gap: 20px;
            }
            
            .app-container {
              padding: 16px;
            }
          }
        `}
      </style>

      <div className="app-container">
        <header className="app-header">
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <h1 className="app-title">Smart Health Mask Dashboard</h1>
            <div className={`connection-indicator ${state.isConnected ? 'connected' : 'disconnected'}`}>
              <div className={`status-dot ${state.isConnected ? 'connected' : 'disconnected'}`}></div>
              {state.isConnected ? 'Connected' : 'Disconnected'}
            </div>
          </div>
          <p className="app-subtitle">Real-time patient monitoring and alert system</p>
        </header>

        <div className="dashboard-layout">
          {/* Left Column (35%) */}
          <div className="left-column">
            <PatientInfo />
            
            <VitalsGauge 
              value={state.processedVitals?.spo2_pct || 0}
              label="SpO2"
              unit="%"
              min={85}
              max={100}
              size={180}
            />
            
            <MEWSScoreCard />
          </div>

          {/* Right Column (65%) */}
          <div className="right-column">
            <VitalsChart />
            
            <AlertHistoryTable deviceId={deviceId} limit={20} />
          </div>
        </div>
      </div>

      <AlertBanner />
      <SettingsPanel />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <VitalsProvider>
      <DashboardContent />
    </VitalsProvider>
  );
};

export default App;
