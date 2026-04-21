# Smart Health Mask - Sensing Layer

A complete FastAPI + React implementation for the Smart Health Mask sensing layer using MAX30102 PPG sensor connected to NodeMCU ESP8266.

## Architecture

- **Backend**: FastAPI with PostgreSQL + SQLAlchemy async ORM
- **Frontend**: React 18 + TypeScript + Vite
- **Sensor**: MAX30102 PPG sensor on NodeMCU ESP8266
- **Communication**: WiFi HTTP POST + Server-Sent Events (SSE)

## Setup Instructions

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Set up PostgreSQL database:
```bash
# Create database and update DATABASE_URL in app/database.py
export DATABASE_URL="postgresql+asyncpg://user:password@localhost/health_mask"
```

5. Run the FastAPI server:
```bash
python -m app.main
```

Backend will be available at: `http://localhost:8000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

Frontend will be available at: `http://localhost:5173`

## API Endpoints

### POST /api/v1/sensor/ingest
Accepts raw sensor payloads from ESP8266.

**Request Body:**
```json
{
  "device_id": "esp8266_001",
  "timestamp": "2024-01-01T12:00:00Z",
  "red_raw": [100, 102, 98, ...],
  "ir_raw": [50, 52, 48, ...],
  "battery_pct": 85.5
}
```

**Validation:**
- `red_raw` and `ir_raw` must contain 25-128 samples each
- `battery_pct` must be between 0-100

### GET /api/v1/sensor/stream
Server-Sent Events endpoint for real-time sensor data.

### GET /api/v1/sensor/health
Returns device health status including last seen timestamp and battery percentage.

## ESP8266 Integration

The ESP8266 should send POST requests to:
```
http://<backend-ip>:8000/api/v1/sensor/ingest
```

With the payload format shown above.

## Usage

1. Start both backend and frontend servers
2. Use the `useSensorStream()` hook in React components:
```typescript
import { useSensorStream } from './hooks/useSensorStream';

function SensorMonitor() {
  const { sensorData, deviceStatus, isConnected, error } = useSensorStream();
  
  return (
    <div>
      <div>Connection: {isConnected ? 'Connected' : 'Disconnected'}</div>
      {error && <div>Error: {error}</div>}
      <div>Devices: {deviceStatus.length}</div>
      <div>Latest readings: {sensorData.length}</div>
    </div>
  );
}
```

## Features

- Real-time sensor data streaming via SSE
- Automatic reconnection on connection loss
- Data persistence in PostgreSQL
- Device health monitoring
- CORS support for frontend integration
- Input validation with proper error responses