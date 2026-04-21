import React from 'react';

interface VitalsGaugeProps {
  value: number;
  label: string;
  unit: string;
  min?: number;
  max?: number;
  size?: number;
}

export const VitalsGauge: React.FC<VitalsGaugeProps> = ({
  value,
  label,
  unit,
  min = 0,
  max = 100,
  size = 200
}) => {
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const centerX = size / 2;
  const centerY = size / 2;
  
  // Create semicircle path (180 degrees)
  const startAngle = -180; // Start from left
  const endAngle = 0; // End at right
  
  // Convert angles to radians
  const startRad = (startAngle * Math.PI) / 180;
  const endRad = (endAngle * Math.PI) / 180;
  
  // Calculate path coordinates
  const startX = centerX + radius * Math.cos(startRad);
  const startY = centerY + radius * Math.sin(startRad);
  const endX = centerX + radius * Math.cos(endRad);
  const endY = centerY + radius * Math.sin(endRad);
  
  // Background arc
  const backgroundArc = `M ${startX} ${startY} A ${radius} ${radius} 0 0 1 ${endX} ${endY}`;
  
  // Value arc
  const valuePercentage = ((value - min) / (max - min)) * 100;
  const valueAngle = startAngle + (valuePercentage * 1.8); // 180 degrees / 100%
  const valueRad = (valueAngle * Math.PI) / 180;
  const valueX = centerX + radius * Math.cos(valueRad);
  const valueY = centerY + radius * Math.sin(valueRad);
  
  const largeArcFlag = valuePercentage > 50 ? 1 : 0;
  const valueArc = `M ${startX} ${startY} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${valueX} ${valueY}`;
  
  // Determine color based on SpO2 thresholds
  const getGaugeColor = (val: number) => {
    if (val >= 95) return '#10b981'; // green
    if (val >= 90) return '#f59e0b'; // amber
    return '#ef4444'; // red
  };
  
  const gaugeColor = getGaugeColor(value);
  
  // Add tick marks
  const ticks = [];
  for (let i = 0; i <= 10; i++) {
    const tickAngle = startAngle + (i * 18); // 180 degrees / 10 ticks
    const tickRad = (tickAngle * Math.PI) / 180;
    const tickStartRadius = radius - 10;
    const tickEndRadius = radius + 5;
    
    const tickStartX = centerX + tickStartRadius * Math.cos(tickRad);
    const tickStartY = centerY + tickStartRadius * Math.sin(tickRad);
    const tickEndX = centerX + tickEndRadius * Math.cos(tickRad);
    const tickEndY = centerY + tickEndRadius * Math.sin(tickRad);
    
    ticks.push(
      <line
        key={i}
        x1={tickStartX}
        y1={tickStartY}
        x2={tickEndX}
        y2={tickEndY}
        stroke="#9ca3af"
        strokeWidth="2"
      />
    );
  }
  
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
      <svg width={size} height={size / 2 + 40} viewBox={`0 0 ${size} ${size / 2 + 40}`}>
        {/* Background arc */}
        <path
          d={backgroundArc}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        
        {/* Value arc */}
        <path
          d={valueArc}
          fill="none"
          stroke={gaugeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          style={{
            transition: 'stroke-dasharray 0.5s ease-in-out, stroke 0.3s ease-in-out'
          }}
        />
        
        {/* Tick marks */}
        {ticks}
        
        {/* Value text */}
        <text
          x={centerX}
          y={centerY + 10}
          textAnchor="middle"
          dominantBaseline="middle"
          style={{
            fontSize: '32px',
            fontWeight: 'bold',
            fill: '#1f2937'
          }}
        >
          {Math.round(value)}
        </text>
        
        {/* Unit text */}
        <text
          x={centerX}
          y={centerY + 30}
          textAnchor="middle"
          dominantBaseline="middle"
          style={{
            fontSize: '14px',
            fill: '#6b7280'
          }}
        >
          {unit}
        </text>
        
        {/* Label text */}
        <text
          x={centerX}
          y={size / 2 + 25}
          textAnchor="middle"
          dominantBaseline="middle"
          style={{
            fontSize: '16px',
            fontWeight: '600',
            fill: '#374151'
          }}
        >
          {label}
        </text>
      </svg>
    </div>
  );
};
