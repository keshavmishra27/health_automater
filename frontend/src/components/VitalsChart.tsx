import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { useVitals } from '../context/VitalsContext';
import { ChartDataPoint } from '../types';

export const VitalsChart: React.FC = () => {
  const { state } = useVitals();
  const { processedVitals, rawReadings } = state;

  // Transform raw readings into chart data
  const chartData = useMemo(() => {
    const data: ChartDataPoint[] = [];
    
    // Take the last 60 readings (most recent first)
    const recentReadings = rawReadings.slice(0, 60).reverse();
    
    recentReadings.forEach((reading, index) => {
      const timestamp = new Date(reading.timestamp);
      data.push({
        timestamp: reading.timestamp,
        timeLabel: timestamp.toLocaleTimeString('en-US', { 
          hour12: false, 
          hour: '2-digit', 
          minute: '2-digit', 
          second: '2-digit' 
        }).substring(0, 8), // HH:MM:SS format
        spo2: processedVitals?.spo2_pct || 0, // Use latest processed vitals for all points
        heartRate: processedVitals?.heart_rate_bpm || 0
      });
    });
    
    // If no raw readings, add current processed vitals
    if (data.length === 0 && processedVitals) {
      const now = new Date();
      data.push({
        timestamp: now.toISOString(),
        timeLabel: now.toLocaleTimeString('en-US', { 
          hour12: false, 
          hour: '2-digit', 
          minute: '2-digit', 
          second: '2-digit' 
        }).substring(0, 8),
        spo2: processedVitals.spo2_pct,
        heartRate: processedVitals.heart_rate_bpm
      });
    }
    
    return data;
  }, [rawReadings, processedVitals]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: '6px',
          padding: '12px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        }}>
          <p style={{ margin: '0 0 8px 0', fontWeight: '600', color: '#1f2937' }}>
            {label}
          </p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ 
              margin: '4px 0', 
              color: entry.color,
              fontSize: '14px'
            }}>
              {entry.name}: {entry.value?.toFixed(1)}{entry.dataKey === 'spo2' ? '%' : ' BPM'}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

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
          .chart-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
          }
          
          .chart-title {
            font-size: 18px;
            font-weight: 600;
            color: #1f2937;
            margin: 0;
          }
          
          .chart-legend {
            display: flex;
            gap: 20px;
            font-size: 14px;
          }
          
          .legend-item {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          
          .legend-dot {
            width: 12px;
            height: 12px;
            border-radius: 50%;
          }
          
          .chart-container {
            height: 300px;
            width: 100%;
          }
        `}
      </style>

      <div className="chart-header">
        <h3 className="chart-title">Real-time Vitals Monitoring</h3>
        <div className="chart-legend">
          <div className="legend-item">
            <div className="legend-dot" style={{ backgroundColor: '#1D9E75' }}></div>
            <span>SpO2 (%)</span>
          </div>
          <div className="legend-item">
            <div className="legend-dot" style={{ backgroundColor: '#534AB7' }}></div>
            <span>Heart Rate (BPM)</span>
          </div>
        </div>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            
            <XAxis 
              dataKey="timeLabel"
              tick={{ fontSize: 12, fill: '#6b7280' }}
              interval="preserveStartEnd"
            />
            
            <YAxis 
              yAxisId="spo2"
              orientation="left"
              domain={[85, 100]}
              tick={{ fontSize: 12, fill: '#1D9E75' }}
              label={{ 
                value: 'SpO2 (%)', 
                angle: -90, 
                position: 'insideLeft',
                style: { fill: '#1D9E75', fontSize: 14 }
              }}
            />
            
            <YAxis 
              yAxisId="heartRate"
              orientation="right"
              domain={[40, 160]}
              tick={{ fontSize: 12, fill: '#534AB7' }}
              label={{ 
                value: 'Heart Rate (BPM)', 
                angle: 90, 
                position: 'insideRight',
                style: { fill: '#534AB7', fontSize: 14 }
              }}
            />
            
            <Tooltip content={<CustomTooltip />} />
            
            {/* Critical SpO2 threshold line */}
            <ReferenceLine 
              y={90} 
              yAxisId="spo2"
              stroke="#ef4444" 
              strokeDasharray="5 5" 
              label={{ 
                value: "Critical threshold", 
                position: "topRight",
                fill: "#ef4444",
                fontSize: 12
              }} 
            />
            
            <Line
              yAxisId="spo2"
              type="monotone"
              dataKey="spo2"
              stroke="#1D9E75"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              connectNulls={false}
            />
            
            <Line
              yAxisId="heartRate"
              type="monotone"
              dataKey="heartRate"
              stroke="#534AB7"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              connectNulls={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {chartData.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '40px',
          color: '#6b7280',
          fontSize: '14px'
        }}>
          No data available. Waiting for sensor readings...
        </div>
      )}
    </div>
  );
};
