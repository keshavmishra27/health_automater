import React, { useState } from 'react';
import { useVitals, vitalsActions } from '../context/VitalsContext';
import { SettingsState } from '../types';

export const SettingsPanel: React.FC = () => {
  const { state, dispatch } = useVitals();
  const [settingsState, setSettingsState] = useState<SettingsState>({
    isOpen: false,
    deviceId: state.deviceId,
    mewsThreshold: state.mewsThreshold,
    buzzerEnabled: state.buzzerEnabled,
    isLoading: false,
    error: null
  });

  const toggleSettings = () => {
    setSettingsState(prev => ({
      ...prev,
      isOpen: !prev.isOpen,
      deviceId: state.deviceId,
      mewsThreshold: state.mewsThreshold,
      buzzerEnabled: state.buzzerEnabled,
      error: null
    }));
  };

  const saveSettings = async () => {
    setSettingsState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // Update local state immediately
      dispatch(vitalsActions.setDeviceId(settingsState.deviceId));
      dispatch(vitalsActions.setMewsThreshold(settingsState.mewsThreshold));
      dispatch(vitalsActions.setBuzzerEnabled(settingsState.buzzerEnabled));

      // Send device config to backend
      const response = await fetch('/api/v1/device/config', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          device_id: settingsState.deviceId,
          mews_threshold: settingsState.mewsThreshold,
          buzzer_enabled: settingsState.buzzerEnabled
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to save settings: ${response.statusText}`);
      }

      setSettingsState(prev => ({ ...prev, isOpen: false }));
    } catch (error) {
      setSettingsState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to save settings'
      }));
    } finally {
      setSettingsState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const resetSettings = () => {
    setSettingsState(prev => ({
      ...prev,
      deviceId: 'esp8266_001',
      mewsThreshold: 5,
      buzzerEnabled: true,
      error: null
    }));
  };

  return (
    <>
      {/* Settings Button */}
      <button
        onClick={toggleSettings}
        style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          backgroundColor: '#3b82f6',
          color: '#ffffff',
          border: 'none',
          cursor: 'pointer',
          fontSize: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
          zIndex: 1000,
          transition: 'background-color 0.2s'
        }}
        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#2563eb'}
        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#3b82f6'}
      >
        ⚙️
      </button>

      {/* Settings Panel */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          right: settingsState.isOpen ? 0 : '-400px',
          width: '400px',
          height: '100vh',
          backgroundColor: '#ffffff',
          boxShadow: '-4px 0 6px rgba(0, 0, 0, 0.1)',
          zIndex: 1001,
          transition: 'right 0.3s ease-in-out',
          overflow: 'auto'
        }}
      >
        <style>
          {`
            .settings-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 24px;
              border-bottom: 1px solid #e5e7eb;
            }
            
            .settings-title {
              font-size: 20px;
              font-weight: 600;
              color: #1f2937;
              margin: 0;
            }
            
            .close-button {
              background: none;
              border: none;
              font-size: 24px;
              cursor: pointer;
              color: #6b7280;
              padding: 4px;
              border-radius: 4px;
              transition: background-color 0.2s;
            }
            
            .close-button:hover {
              background-color: #f3f4f6;
            }
            
            .settings-content {
              padding: 24px;
            }
            
            .setting-group {
              margin-bottom: 32px;
            }
            
            .setting-label {
              display: block;
              font-size: 14px;
              font-weight: 600;
              color: #374151;
              margin-bottom: 8px;
            }
            
            .setting-description {
              font-size: 12px;
              color: '#6b7280';
              margin-bottom: 12px;
            }
            
            .text-input {
              width: 100%;
              padding: 10px 12px;
              border: 1px solid #d1d5db;
              border-radius: 6px;
              font-size: 14px;
              transition: border-color 0.2s;
            }
            
            .text-input:focus {
              outline: none;
              border-color: #3b82f6;
              box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
            }
            
            .slider-container {
              display: flex;
              align-items: center;
              gap: 12px;
            }
            
            .slider {
              flex: 1;
              height: 6px;
              border-radius: 3px;
              outline: none;
              background: #e5e7eb;
              -webkit-appearance: none;
            }
            
            .slider::-webkit-slider-thumb {
              -webkit-appearance: none;
              appearance: none;
              width: 20px;
              height: 20px;
              border-radius: 50%;
              background: #3b82f6;
              cursor: pointer;
            }
            
            .slider::-moz-range-thumb {
              width: 20px;
              height: 20px;
              border-radius: 50%;
              background: #3b82f6;
              cursor: pointer;
              border: none;
            }
            
            .slider-value {
              min-width: 30px;
              text-align: center;
              font-weight: 600;
              color: #1f2937;
            }
            
            .toggle-container {
              display: flex;
              align-items: center;
              gap: 12px;
            }
            
            .toggle {
              position: relative;
              width: 48px;
              height: 24px;
              background-color: #d1d5db;
              border-radius: 12px;
              cursor: pointer;
              transition: background-color 0.2s;
            }
            
            .toggle.active {
              background-color: #3b82f6;
            }
            
            .toggle-slider {
              position: absolute;
              top: 2px;
              left: 2px;
              width: 20px;
              height: 20px;
              background-color: #ffffff;
              border-radius: 50%;
              transition: transform 0.2s;
            }
            
            .toggle.active .toggle-slider {
              transform: translateX(24px);
            }
            
            .settings-footer {
              padding: 24px;
              border-top: 1px solid #e5e7eb;
              display: flex;
              gap: 12px;
              justify-content: flex-end;
            }
            
            .button {
              padding: 10px 16px;
              border-radius: 6px;
              font-size: 14px;
              font-weight: 500;
              cursor: pointer;
              border: none;
              transition: background-color 0.2s;
            }
            
            .button-primary {
              background-color: #3b82f6;
              color: #ffffff;
            }
            
            .button-primary:hover:not(:disabled) {
              background-color: #2563eb;
            }
            
            .button-secondary {
              background-color: #f3f4f6;
              color: #374151;
            }
            
            .button-secondary:hover:not(:disabled) {
              background-color: #e5e7eb;
            }
            
            .button:disabled {
              opacity: 0.5;
              cursor: not-allowed;
            }
            
            .error-message {
              background-color: #fef2f2;
              border: 1px solid #fecaca;
              color: #dc2626;
              padding: 12px;
              border-radius: 6px;
              font-size: 14px;
              margin-bottom: 16px;
            }
          `}
        </style>

        <div className="settings-header">
          <h2 className="settings-title">Settings</h2>
          <button className="close-button" onClick={toggleSettings}>
            ✕
          </button>
        </div>

        <div className="settings-content">
          {settingsState.error && (
            <div className="error-message">
              {settingsState.error}
            </div>
          )}

          <div className="setting-group">
            <label className="setting-label">Device ID</label>
            <div className="setting-description">
              Unique identifier for the ESP8266 device
            </div>
            <input
              type="text"
              className="text-input"
              value={settingsState.deviceId}
              onChange={(e) => setSettingsState(prev => ({ ...prev, deviceId: e.target.value }))}
              placeholder="esp8266_001"
            />
          </div>

          <div className="setting-group">
            <label className="setting-label">MEWS Alert Threshold</label>
            <div className="setting-description">
              Trigger alerts when MEWS score reaches this value
            </div>
            <div className="slider-container">
              <input
                type="range"
                className="slider"
                min="5"
                max="9"
                step="0.5"
                value={settingsState.mewsThreshold}
                onChange={(e) => setSettingsState(prev => ({ ...prev, mewsThreshold: parseFloat(e.target.value) }))}
              />
              <span className="slider-value">{settingsState.mewsThreshold}</span>
            </div>
          </div>

          <div className="setting-group">
            <label className="setting-label">Buzzer Alert</label>
            <div className="setting-description">
              Enable/disable buzzer for critical alerts
            </div>
            <div className="toggle-container">
              <div 
                className={`toggle ${settingsState.buzzerEnabled ? 'active' : ''}`}
                onClick={() => setSettingsState(prev => ({ ...prev, buzzerEnabled: !prev.buzzerEnabled }))}
              >
                <div className="toggle-slider"></div>
              </div>
              <span>{settingsState.buzzerEnabled ? 'Enabled' : 'Disabled'}</span>
            </div>
          </div>
        </div>

        <div className="settings-footer">
          <button className="button button-secondary" onClick={resetSettings}>
            Reset
          </button>
          <button className="button button-secondary" onClick={toggleSettings}>
            Cancel
          </button>
          <button 
            className="button button-primary" 
            onClick={saveSettings}
            disabled={settingsState.isLoading}
          >
            {settingsState.isLoading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* Overlay */}
      {settingsState.isOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 1000
          }}
          onClick={toggleSettings}
        />
      )}
    </>
  );
};
