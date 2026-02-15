"""
Conflict Intelligence Platform - Main Application
A production-grade conflict analysis and mediation system
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn

from api.routes import (
    dialogue, analysis, simulation, profile,
    ocr, realtime, training, rewrite, enhanced_analysis
)
from database.connection import engine, Base
from services.ml_service import MLService
from services.conflict_analyzer import ConflictAnalyzer
from services.simulation_service import SimulationService

# Global instances
ml_service: MLService | None = None
conflict_analyzer: ConflictAnalyzer | None = None
simulation_service: SimulationService | None = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle management for ML models and services"""
    global ml_service, conflict_analyzer, simulation_service

    print("🚀 Initializing ML models...")
    ml_service = MLService()
    await ml_service.initialize()
    
    conflict_analyzer = ConflictAnalyzer(ml_service)

    simulation_service = SimulationService(ml_service, conflict_analyzer)
    
    print("✅ ML models and Simulation Service loaded successfully")

    # Initialize database
    Base.metadata.create_all(bind=engine)
    print("✅ Database initialized")
    
    yield
    print("🔄 Shutting down...")

# FastAPI app
app = FastAPI(
    title="Conflict Intelligence Platform",
    description="AI-powered conflict analysis and mediation system",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(dialogue.router, prefix="/api/dialogue", tags=["Dialogue"])
app.include_router(analysis.router, prefix="/api/analysis", tags=["Analysis"])
app.include_router(simulation.router, prefix="/api/simulation", tags=["Simulation"])
app.include_router(profile.router, prefix="/api/profile", tags=["Profile"])
app.include_router(ocr.router, prefix="/api/ocr", tags=["OCR"])
app.include_router(realtime.router, prefix="/api/realtime", tags=["Realtime"])
app.include_router(training.router, prefix="/api/training", tags=["Training"])
app.include_router(rewrite.router, prefix="/api/rewrite", tags=["Rewrite Lab"])
app.include_router(enhanced_analysis.router, prefix="/api/enhanced", tags=["Enhanced Analysis"])

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "operational",
        "service": "Conflict Intelligence Platform",
        "version": "1.0.0"
    }

@app.get("/health")
async def health_check():
    """Detailed health check"""
    return {
        "status": "healthy",
        "ml_service": ml_service is not None,
        "conflict_analyzer": conflict_analyzer is not None,
        "simulation_service": simulation_service is not None,
        "database": "connected"
    }

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
