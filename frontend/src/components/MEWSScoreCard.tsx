import React from 'react';
import { useVitals } from '../context/VitalsContext';

export const MEWSScoreCard: React.FC = () => {
  const { state } = useVitals();
  const { riskAssessment, mewsThreshold } = state;

  const getScoreColor = (score: number | null) => {
    if (score === null) return '#6b7280';
    if (score >= mewsThreshold + 2) return '#dc2626'; // red - critical
    if (score >= mewsThreshold) return '#f59e0b'; // amber - warning
    return '#10b981'; // green - normal
  };

  const getScoreLevel = (score: number | null) => {
    if (score === null) return 'Unknown';
    if (score >= mewsThreshold + 2) return 'Critical';
    if (score >= mewsThreshold) return 'Warning';
    return 'Normal';
  };

  const scoreColor = getScoreColor(riskAssessment?.mews_total || null);
  const scoreLevel = getScoreLevel(riskAssessment?.mews_total || null);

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
          .mews-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
          }
          
          .mews-title {
            font-size: 18px;
            font-weight: 600;
            color: #1f2937;
            margin: 0;
          }
          
          .threshold-info {
            font-size: 12px;
            color: '#6b7280';
            background-color: '#f9fafb';
            padding: 4px 8px;
            border-radius: 4px;
          }
          
          .mews-score-display {
            text-align: center;
            margin-bottom: 20px;
          }
          
          .mews-score {
            font-size: 48px;
            font-weight: 700;
            margin-bottom: 8px;
            transition: color 0.3s ease;
          }
          
          .mews-level {
            font-size: 16px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          
          .mews-details {
            border-top: 1px solid #f3f4f6;
            padding-top: 16px;
          }
          
          .mews-detail-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
            font-size: 14px;
          }
          
          .mews-detail-label {
            color: '#6b7280';
          }
          
          .mews-detail-value {
            font-weight: 600;
            color: '#1f2937';
          }
          
          .mews-message {
            margin-top: 16px;
            padding: 12px;
            background-color: '#f9fafb';
            border-radius: 6px;
            font-size: 14px;
            color: '#4b5563';
            border-left: 4px solid ${scoreColor};
          }
          
          .no-data {
            text-align: center;
            color: '#6b7280';
            font-style: italic;
            padding: 20px 0;
          }
        `}
      </style>

      <div className="mews-header">
        <h3 className="mews-title">MEWS Score</h3>
        <div className="threshold-info">
          Threshold: {mewsThreshold}
        </div>
      </div>

      {riskAssessment ? (
        <>
          <div className="mews-score-display">
            <div 
              className="mews-score" 
              style={{ color: scoreColor }}
            >
              {riskAssessment.mews_total.toFixed(1)}
            </div>
            <div 
              className="mews-level"
              style={{ color: scoreColor }}
            >
              {scoreLevel}
            </div>
          </div>

          <div className="mews-details">
            <div className="mews-detail-row">
              <span className="mews-detail-label">Alert Level:</span>
              <span 
                className="mews-detail-value"
                style={{ 
                  color: riskAssessment.alert_level === 'emergency' ? '#dc2626' :
                         riskAssessment.alert_level === 'critical' ? '#dc2626' :
                         riskAssessment.alert_level === 'warning' ? '#f59e0b' : '#10b981'
                }}
              >
                {riskAssessment.alert_level.charAt(0).toUpperCase() + riskAssessment.alert_level.slice(1)}
              </span>
            </div>
            
            <div className="mews-detail-row">
              <span className="mews-detail-label">Device:</span>
              <span className="mews-detail-value">{riskAssessment.device_id}</span>
            </div>
            
            <div className="mews-detail-row">
              <span className="mews-detail-label">Last Updated:</span>
              <span className="mews-detail-value">
                {new Date(riskAssessment.assessed_at).toLocaleTimeString()}
              </span>
            </div>
          </div>

          {riskAssessment.message && (
            <div className="mews-message">
              {riskAssessment.message}
            </div>
          )}
        </>
      ) : (
        <div className="no-data">
          No MEWS assessment available
        </div>
      )}
    </div>
  );
};
