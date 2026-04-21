from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes import sensor_router, signal_router, alert_router
from .database import engine, Base
from .services.firebase_client import firebase_client
import uvicorn

app = FastAPI(
    title="Smart Heaslth Mask API",
    description="Sensing Layer for Smart Health Mask with MAX30102 PPG sensor",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Vite dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(sensor_router.router)
app.include_router(signal_router.router)
app.include_router(alert_router.router)


@app.on_event("startup")
async def startup_event():
    """Create database tables and initialize services on startup"""
    # Create database tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    # Initialize Firebase
    firebase_client.initialize()
    
    # Start background intelligence polling
    alert_router.start_background_polling()


@app.get("/")
async def root():
    return {"message": "Smart Health Mask API is running"}


if __name__ == "__main__":
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
