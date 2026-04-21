import React, { useState, useEffect } from 'react';
import { useVitals } from '../context/VitalsContext';

export const AlertBanner: React.FC = () => {
  const { state } = useVitals();
  const { riskAssessment } = state;
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    if (riskAssessment && riskAssessment.alert_level !== 'normal' && !isDismissed) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  }, [riskAssessment, isDismissed]);

  const handleDismiss = () => {
    setIsVisible(false);
    setIsDismissed(true);
  };

  const getAlertStyles = () => {
    switch (riskAssessment?.alert_level) {
      case 'emergency':
        return {
          backgroundColor: 'var(--color-background-danger, #dc2626)',
          color: 'var(--color-text-on-danger, #ffffff)',
          borderColor: 'var(--color-border-danger, #b91c1c)'
        };
      case 'critical':
        return {
          backgroundColor: 'var(--color-background-danger, #dc2626)',
          color: 'var(--color-text-on-danger, #ffffff)',
          borderColor: 'var(--color-border-danger, #b91c1c)'
        };
      case 'warning':
        return {
          backgroundColor: 'var(--color-background-warning, #f59e0b)',
          color: 'var(--color-text-on-warning, #ffffff)',
          borderColor: 'var(--color-border-warning, #d97706)'
        };
      default:
        return {
          backgroundColor: 'var(--color-background-default, #6b7280)',
          color: 'var(--color-text-on-default, #ffffff)',
          borderColor: 'var(--color-border-default, #4b5563)'
        };
    }
  };

  const getAlertIcon = () => {
    switch (riskAssessment?.alert_level) {
      case 'emergency':
        return '🚨';
      case 'critical':
        return '⚠️';
      case 'warning':
        return '⚡';
      default:
        return 'ℹ️';
    }
  };

  const getAlertTitle = () => {
    switch (riskAssessment?.alert_level) {
      case 'emergency':
        return 'EMERGENCY ALERT';
      case 'critical':
        return 'CRITICAL ALERT';
      case 'warning':
        return 'WARNING';
      default:
        return 'NOTICE';
    }
  };

  if (!isVisible || !riskAssessment || riskAssessment.alert_level === 'normal') {
    return null;
  }

  const styles = getAlertStyles();

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: styles.backgroundColor,
        color: styles.color,
        borderTop: `2px solid ${styles.borderColor}`,
        padding: '16px 24px',
        zIndex: 1000,
        boxShadow: '0 -4px 6px -1px rgba(0, 0, 0, 0.1), 0 -2px 4px -1px rgba(0, 0, 0, 0.06)',
        animation: 'slideUp 0.3s ease-out'
      }}
    >
      <style>
        {`
          @keyframes slideUp {
            from {
              transform: translateY(100%);
              opacity: 0;
            }
            to {
              transform: translateY(0);
              opacity: 1;
            }
          }
          
          .alert-banner-content {
            display: flex;
            align-items: center;
            justify-content: space-between;
            max-width: 1200px;
            margin: 0 auto;
          }
          
          .alert-banner-info {
            display: flex;
            align-items: center;
            gap: 12px;
            flex: 1;
          }
          
          .alert-banner-icon {
            font-size: 24px;
            animation: pulse 2s infinite;
          }
          
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.7; }
          }
          
          .alert-banner-text {
            flex: 1;
          }
          
          .alert-banner-title {
            font-weight: 600;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            margin-bottom: 4px;
          }
          
          .alert-banner-message {
            font-size: 16px;
            line-height: 1.4;
          }
          
          .alert-banner-meta {
            font-size: 12px;
            opacity: 0.9;
            margin-top: 4px;
          }
          
          .alert-banner-dismiss {
            background: rgba(255, 255, 255, 0.2);
            border: 1px solid rgba(255, 255, 255, 0.3);
            color: inherit;
            padding: 8px 16px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 500;
            transition: background-color 0.2s;
          }
          
          .alert-banner-dismiss:hover {
            background: rgba(255, 255, 255, 0.3);
          }
        `}
      </style>
      
      <div className="alert-banner-content">
        <div className="alert-banner-info">
          <div className="alert-banner-icon">
            {getAlertIcon()}
          </div>
          
          <div className="alert-banner-text">
            <div className="alert-banner-title">
              {getAlertTitle()}
            </div>
            <div className="alert-banner-message">
              {alert.message}
            </div>
            <div className="alert-banner-meta">
              Device: {alert.device_id} • MEWS: {alert.mews_total.toFixed(1)} • 
              {new Date(alert.assessed_at).toLocaleTimeString()}
            </div>
          </div>
        </div>
        
        <button
          className="alert-banner-dismiss"
          onClick={handleDismiss}
          aria-label="Dismiss alert"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
};
