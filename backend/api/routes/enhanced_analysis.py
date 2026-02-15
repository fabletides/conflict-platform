"""
Enhanced Analysis API with Escalation Explanation and Branch Tree
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional

from database.connection import get_db
from database.models import ConflictSession, DialogueTurn
from services.escalation_explainer import EscalationExplainer
from services.archetype_classifier import ArchetypeClassifier
from services.branch_tree import ConflictBranchTree
import main

router = APIRouter()

escalation_explainer = None
archetype_classifier = None
branch_tree = None

@router.on_event("startup")
async def startup():
    global escalation_explainer, archetype_classifier, branch_tree
    escalation_explainer = EscalationExplainer()
    archetype_classifier = ArchetypeClassifier()
    
    # Branch tree requires simulation service
    from services.simulation_service import SimulationService
    simulation_service = SimulationService(main.ml_service, main.conflict_analyzer)
    branch_tree = ConflictBranchTree(simulation_service, main.conflict_analyzer)

class ExplainEscalationRequest(BaseModel):
    session_id: int
    turn_index: int

class ArchetypeAnalysisRequest(BaseModel):
    user_id: str

class BranchTreeRequest(BaseModel):
    session_id: int
    user_options: Optional[List[str]] = None
    depth: int = 2

@router.post("/explain-escalation")
async def explain_escalation(request: ExplainEscalationRequest, db: Session = Depends(get_db)):
    """
    Get deep causal explanation for why conflict escalated at a specific turn
    """
    
    # Get conversation history
    turns = db.query(DialogueTurn).filter(
        DialogueTurn.session_id == request.session_id
    ).order_by(DialogueTurn.turn_id).all()
    
    if request.turn_index >= len(turns):
        raise HTTPException(status_code=404, detail="Turn not found")
    
    # Convert to analysis format
    conversation_history = [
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
    
    current_turn = conversation_history[request.turn_index]
    
    # Generate explanation
    explanation = escalation_explainer.explain_escalation(
        conversation_history,
        current_turn,
        request.turn_index
    )
    
    return {
        "turn_index": request.turn_index,
        "turn_text": current_turn["text"],
        "explanation": explanation
    }

@router.post("/archetype-analysis")
async def archetype_analysis(request: ArchetypeAnalysisRequest, db: Session = Depends(get_db)):
    """
    Deep psychological archetype analysis of user
    """
    
    # Get all user sessions
    sessions = db.query(ConflictSession).filter(
        ConflictSession.user_id == request.user_id
    ).all()
    
    if not sessions:
        raise HTTPException(status_code=404, detail="No sessions found for user")
    
    # Get all user turns
    all_user_turns = []
    for session in sessions:
        turns = db.query(DialogueTurn).filter(
            DialogueTurn.session_id == session.id,
            DialogueTurn.speaker == "user"
        ).all()
        
        all_user_turns.extend([
            {
                "text": t.text,
                "aggression_score": t.aggression_score,
                "passive_aggression_score": t.passive_aggression_score,
                "conflict_score": t.conflict_score,
                "bias_tags": t.bias_tags,
                "timestamp": t.timestamp
            }
            for t in turns
        ])
    
    # Perform archetype classification
    archetype_result = archetype_classifier.classify_archetype(
        all_user_turns,
        conflict_history=[]  # Could add session-level history
    )
    
    return archetype_result

@router.post("/branch-tree")
async def generate_branch_tree(request: BranchTreeRequest, db: Session = Depends(get_db)):
    """
    Generate conflict branch tree showing multiple conversation paths
    """
    
    # Получаем историю диалога
    turns = db.query(DialogueTurn).filter(
        DialogueTurn.session_id == request.session_id
    ).order_by(DialogueTurn.turn_id).all()
    
    if not turns:
        raise HTTPException(status_code=404, detail="Session not found")
    
    conversation_history = [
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
    
    # Модель оппонента
    opponent_turns = [t for t in conversation_history if t["speaker"] == "opponent"]
    opponent_model = branch_tree.simulation_service.build_opponent_model(opponent_turns)
    
    # Генерация дерева
    tree = branch_tree.generate_branch_tree(
        conversation_history=conversation_history,
        opponent_model=opponent_model,
        user_options=request.user_options,
        depth=request.depth
    )
    
    return {"session_id": request.session_id, "branch_tree": tree}


@router.get("/conflict-acceleration/{session_id}")
async def get_conflict_acceleration(session_id: int, db: Session = Depends(get_db)):
    """
    Calculate conflict acceleration (derivative of conflict score)
    Shows rate of change, not just level
    """
    
    turns = db.query(DialogueTurn).filter(
        DialogueTurn.session_id == session_id
    ).order_by(DialogueTurn.turn_id).all()
    
    if len(turns) < 2:
        return {"acceleration": [], "boiling_point": None}
    
    # Calculate acceleration (second derivative)
    conflict_scores = [t.conflict_score for t in turns]
    
    # First derivative (velocity)
    velocity = []
    for i in range(1, len(conflict_scores)):
        velocity.append(conflict_scores[i] - conflict_scores[i-1])
    
    # Second derivative (acceleration)
    acceleration = []
    for i in range(1, len(velocity)):
        acceleration.append(velocity[i] - velocity[i-1])
    
    # Identify turning points (where acceleration changes sign)
    turning_points = []
    for i in range(1, len(acceleration)):
        if acceleration[i] * acceleration[i-1] < 0:  # Sign change
            turning_points.append({
                "turn_index": i + 1,
                "type": "peak" if acceleration[i] < 0 else "valley",
                "conflict_score": conflict_scores[i+1]
            })
    
    # Find boiling point (highest acceleration spike)
    if acceleration:
        max_accel_idx = acceleration.index(max(acceleration))
        boiling_point = {
            "turn_index": max_accel_idx + 2,
            "acceleration": max(acceleration),
            "conflict_score": conflict_scores[max_accel_idx + 2]
        }
    else:
        boiling_point = None
    
    return {
        "conflict_scores": conflict_scores,
        "velocity": velocity,
        "acceleration": acceleration,
        "turning_points": turning_points,
        "boiling_point": boiling_point,
        "current_momentum": velocity[-1] if velocity else 0
    }
