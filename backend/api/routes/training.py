"""
Training API Routes - Sandbox Mode
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List

from database.connection import get_db
from services.training_engine import TrainingEngine
import main

router = APIRouter()

training_engine = None

@router.on_event("startup")
async def startup():
    global training_engine
    training_engine = TrainingEngine(main.ml_service)

class StartTrainingRequest(BaseModel):
    persona_id: str
    scenario: Optional[str] = None

class TrainingTurnRequest(BaseModel):
    session_id: str
    persona_id: str
    user_message: str
    conversation_history: List[dict] = []

@router.get("/personas")
async def get_personas():
    """Get available AI personas for training"""
    
    return {
        "personas": [
            {
                "id": persona_id,
                "name": persona["name"],
                "description": persona["description"],
                "level": persona["level"],
                "emoji": "👔" if "boss" in persona_id else "💼" if "colleague" in persona_id else 
                        "💑" if "partner" in persona_id else "😤" if "customer" in persona_id else "👪"
            }
            for persona_id, persona in training_engine.personas.items()
        ]
    }

@router.post("/start")
async def start_training(request: StartTrainingRequest):
    """Start a new training session"""
    
    try:
        session = training_engine.start_training_session(
            request.persona_id,
            request.scenario
        )
        return session
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/turn")
async def training_turn(request: TrainingTurnRequest):
    """Process a training turn"""
    
    # Analyze user message
    user_analysis = main.conflict_analyzer.analyze_turn(request.user_message, "user")
    
    # Generate AI response
    result = training_engine.generate_ai_response(
        request.persona_id,
        request.user_message,
        request.conversation_history,
        user_analysis
    )
    
    return {
        "user_message": request.user_message,
        "user_analysis": user_analysis,
        "ai_response": result["ai_response"],
        "ai_analysis": result["ai_analysis"],
        "turn_score": result["turn_score"],
        "feedback": result["feedback"],
        "tips": result["tips"]
    }

@router.post("/calculate-level")
async def calculate_level(total_points: int):
    """Calculate user level based on total points"""
    
    level_info = training_engine.calculate_user_level(total_points)
    return level_info

@router.get("/leaderboard")
async def get_leaderboard(db: Session = Depends(get_db)):
    """Get training leaderboard (mock for MVP)"""
    
    # In production, this would query actual user data
    return {
        "leaderboard": [
            {"rank": 1, "user": "User123", "level": "Strategist", "points": 847},
            {"rank": 2, "user": "User456", "level": "Diplomat", "points": 612},
            {"rank": 3, "user": "User789", "level": "Diplomat", "points": 534},
            {"rank": 4, "user": "You", "level": "Mediator", "points": 156},
            {"rank": 5, "user": "User234", "level": "Mediator", "points": 143},
        ]
    }
