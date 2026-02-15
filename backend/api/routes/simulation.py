"""
Simulation API Routes - Digital Twin
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Dict

from database.connection import get_db
from database.models import DialogueTurn, OpponentModel
from services.simulation_service import SimulationService

router = APIRouter()


class SimulateRequest(BaseModel):
    user_draft: str


def get_simulation_service() -> SimulationService:
    """Dependency injector for SimulationService."""
    import main
    if main.ml_service is None or main.conflict_analyzer is None:
        raise HTTPException(status_code=503, detail="ML models not initialized yet")
    return SimulationService(main.ml_service, main.conflict_analyzer)


@router.post("/session/{session_id}/simulate")
async def simulate_response(
    session_id: int,
    request: SimulateRequest,
    db: Session = Depends(get_db),
    simulation_service: SimulationService = Depends(get_simulation_service)
):
    """Simulate opponent response to user's draft message."""
    
    # Load conversation turns
    turns: List[DialogueTurn] = db.query(DialogueTurn).filter(
        DialogueTurn.session_id == session_id
    ).order_by(DialogueTurn.turn_id).all()
    
    if not turns:
        raise HTTPException(status_code=404, detail="No conversation found for this session")

    # Load or build opponent model
    opponent_model_db = db.query(OpponentModel).filter(
        OpponentModel.session_id == session_id
    ).first()

    if opponent_model_db:
        opponent_model = {
            "linguistic_style": opponent_model_db.linguistic_style,
            "sentiment_baseline": opponent_model_db.sentiment_baseline,
            "aggression_baseline": opponent_model_db.personality_profile.get("aggression_baseline", 0.3),
            "passive_aggression_baseline": opponent_model_db.personality_profile.get("passive_aggression_baseline", 0.2),
            "trigger_words": opponent_model_db.trigger_words,
            "response_patterns": opponent_model_db.response_patterns,
            "communication_style": opponent_model_db.personality_profile.get("communication_style", "neutral")
        }
    else:
        opponent_turns = [
            {
                "text": t.text,
                "speaker": t.speaker,
                "aggression_score": t.aggression_score,
                "passive_aggression_score": t.passive_aggression_score
            }
            for t in turns if t.speaker == "opponent"
        ]
        opponent_model = simulation_service.build_opponent_model(opponent_turns)

        # Save to DB
        opponent_model_db = OpponentModel(
            session_id=session_id,
            linguistic_style=opponent_model["linguistic_style"],
            sentiment_baseline=opponent_model["sentiment_baseline"],
            response_patterns=opponent_model["response_patterns"],
            trigger_words=opponent_model["trigger_words"],
            personality_profile={
                "communication_style": opponent_model["communication_style"],
                "aggression_baseline": opponent_model["aggression_baseline"],
                "passive_aggression_baseline": opponent_model["passive_aggression_baseline"]
            }
        )
        db.add(opponent_model_db)
        db.commit()

    # Prepare conversation history
    conversation_history: List[Dict] = [
        {
            "speaker": t.speaker,
            "text": t.text,
            "aggression_score": t.aggression_score,
            "passive_aggression_score": t.passive_aggression_score,
            "conflict_score": t.conflict_score,
            "bias_tags": t.bias_tags
        }
        for t in turns
    ]

    # Run simulation
    result = simulation_service.simulate_response(
        request.user_draft,
        opponent_model,
        conversation_history
    )

    return {
        "user_draft": request.user_draft,
        "simulated_opponent_response": result["simulated_response"],
        "response_analysis": result["response_analysis"],
        "predicted_escalation": result["predicted_escalation"],
        "conflict_score_change": result["conflict_score_change"],
        "recommendation": result["recommendation"],
        "opponent_profile": {
            "communication_style": opponent_model["communication_style"],
            "sentiment_baseline": opponent_model["sentiment_baseline"]
        }
    }


@router.get("/session/{session_id}/opponent-profile")
async def get_opponent_profile(
    session_id: int,
    db: Session = Depends(get_db),
    simulation_service: SimulationService = Depends(get_simulation_service)
):
    """Get opponent personality profile for a session."""

    opponent_model_db = db.query(OpponentModel).filter(
        OpponentModel.session_id == session_id
    ).first()

    if opponent_model_db:
        profile = {
            "linguistic_style": opponent_model_db.linguistic_style,
            "sentiment_baseline": opponent_model_db.sentiment_baseline,
            "communication_style": opponent_model_db.personality_profile.get("communication_style", "neutral"),
            "aggression_baseline": opponent_model_db.personality_profile.get("aggression_baseline", 0.3),
            "passive_aggression_baseline": opponent_model_db.personality_profile.get("passive_aggression_baseline", 0.2),
            "trigger_words": opponent_model_db.trigger_words
        }
    else:
        # Build profile on-the-fly
        turns = db.query(DialogueTurn).filter(
            DialogueTurn.session_id == session_id,
            DialogueTurn.speaker == "opponent"
        ).all()
        if not turns:
            raise HTTPException(status_code=404, detail="No opponent data found")
        
        opponent_turns = [
            {
                "text": t.text,
                "speaker": t.speaker,
                "aggression_score": t.aggression_score,
                "passive_aggression_score": t.passive_aggression_score
            }
            for t in turns
        ]
        profile = simulation_service.build_opponent_model(opponent_turns)

    return {
        "session_id": session_id,
        "opponent_profile": profile
    }
