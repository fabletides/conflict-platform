"""
Rewrite Lab & Bridge Generator API Routes
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from services.rewrite_engine import RewriteEngine, BridgeGenerator
import main

router = APIRouter()

rewrite_engine = None
bridge_generator = None

@router.on_event("startup")
async def startup():
    global rewrite_engine, bridge_generator
    rewrite_engine = RewriteEngine(main.ml_service, main.conflict_analyzer)
    bridge_generator = BridgeGenerator(main.ml_service)

class CompareRequest(BaseModel):
    original: str
    improved: str

class BridgeRequest(BaseModel):
    user_context: str
    opponent_context: str
    user_need: Optional[str] = None
    opponent_need: Optional[str] = None

@router.post("/compare")
async def compare_messages(request: CompareRequest):
    """
    Compare original vs improved message
    Calculate improvement metrics
    """
    
    if not request.original.strip() or not request.improved.strip():
        raise HTTPException(status_code=400, detail="Both messages must be non-empty")
    
    result = rewrite_engine.compare_messages(request.original, request.improved)
    
    return result

@router.post("/bridge")
async def generate_bridge(request: BridgeRequest):
    """
    Generate a bridge message that aligns both parties' needs
    """
    
    if not request.user_context.strip() or not request.opponent_context.strip():
        raise HTTPException(status_code=400, detail="Both contexts must be provided")
    
    result = bridge_generator.generate_bridge(
        request.user_context,
        request.opponent_context,
        request.user_need,
        request.opponent_need
    )
    
    return result

@router.post("/suggest-rewrite")
async def suggest_rewrite(message: str):
    """
    Suggest improved version of a message
    """
    
    if not message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    
    # Analyze original
    analysis = main.conflict_analyzer.analyze_turn(message, "user")
    
    # Generate suggestions based on issues found
    suggestions = []
    
    if analysis["aggression_score"] > 0.5:
        suggestions.append({
            "type": "aggression",
            "original": message,
            "suggestion": _reduce_aggression(message),
            "reason": "Reduce aggressive tone"
        })
    
    if analysis["passive_aggression_score"] > 0.4:
        suggestions.append({
            "type": "passive_aggression",
            "original": message,
            "suggestion": _reduce_passive_aggression(message),
            "reason": "Be more direct"
        })
    
    for bias in analysis["bias_tags"]:
        if bias["type"] == "overgeneralization":
            suggestions.append({
                "type": "bias",
                "original": message,
                "suggestion": _fix_overgeneralization(message),
                "reason": "Remove absolute terms"
            })
    
    # If no issues, provide general enhancement
    if not suggestions:
        suggestions.append({
            "type": "enhancement",
            "original": message,
            "suggestion": _add_empathy(message),
            "reason": "Add empathetic framing"
        })
    
    return {
        "original": message,
        "analysis": analysis,
        "suggestions": suggestions
    }

def _reduce_aggression(message: str) -> str:
    """Suggest less aggressive version"""
    
    # Replace aggressive patterns
    replacements = {
        "you always": "it seems like often",
        "you never": "I notice that sometimes",
        "your fault": "this situation",
        "you make me": "I feel",
        "you need to": "I would appreciate if",
        "you should": "it would help if"
    }
    
    improved = message
    for old, new in replacements.items():
        improved = improved.replace(old, new)
    
    # Add "I feel" if not present
    if "i feel" not in improved.lower():
        improved = f"I feel concerned when {improved.lower()}"
    
    return improved

def _reduce_passive_aggression(message: str) -> str:
    """Make passive-aggressive message more direct"""
    
    # Common passive-aggressive phrases
    if "whatever" in message.lower():
        return "I'd like to discuss this further to reach a mutual understanding."
    
    if "sure" == message.lower().strip().rstrip('.'):
        return "I understand. Can we talk about what would work better for both of us?"
    
    if "do what you want" in message.lower():
        return "I have concerns about this approach. Can we explore alternatives together?"
    
    if "fine" == message.lower().strip().rstrip('.'):
        return "I need to share how I'm feeling about this situation."
    
    return "I appreciate you bringing this up. Here's what I'm thinking: " + message

def _fix_overgeneralization(message: str) -> str:
    """Fix overgeneralization bias"""
    
    replacements = {
        "always": "often",
        "never": "rarely",
        "everyone": "some people",
        "no one": "few people",
        "every time": "many times"
    }
    
    improved = message
    for old, new in replacements.items():
        improved = improved.replace(old, new)
        improved = improved.replace(old.capitalize(), new.capitalize())
    
    return improved

def _add_empathy(message: str) -> str:
    """Add empathetic framing"""
    
    empathy_starters = [
        "I understand this might be difficult, and ",
        "I appreciate your perspective. ",
        "I hear what you're saying. ",
    ]
    
    import random
    starter = random.choice(empathy_starters)
    
    # Make first letter lowercase if adding starter
    if message[0].isupper():
        message = message[0].lower() + message[1:]
    
    return starter + message
