"""
Conflict Branch Tree
Multi-path simulation showing different conversation outcomes
The "intellectual wow" feature
"""
from typing import List, Dict, Tuple
from services.simulation_service import SimulationService
from services.conflict_analyzer import ConflictAnalyzer
import random

class ConflictBranchTree:
    """
    Generate decision tree showing multiple conversation paths
    Shows how different responses lead to different outcomes
    """
    
    def __init__(self, simulation_service: SimulationService, conflict_analyzer: ConflictAnalyzer):
        self.simulation_service = simulation_service
        self.conflict_analyzer = conflict_analyzer
    
    def generate_branch_tree(
        self,
        conversation_history: List[Dict],
        opponent_model: Dict,
        user_options: List[str] = None,
        depth: int = 2
    ) -> Dict:
        """
        Generate multi-path conversation tree
        
        Args:
            conversation_history: Current conversation state
            opponent_model: Digital twin model of opponent
            user_options: Optional list of user response options (generates if None)
            depth: How many turns ahead to simulate (default 2)
        
        Returns:
            Branch tree structure with escalation probabilities
        """
        
        # Generate user response options if not provided
        if not user_options:
            user_options = self._generate_response_options(conversation_history)
        
        # Build tree
        tree = {
            "current_state": {
                "conflict_score": conversation_history[-1]["conflict_score"] if conversation_history else 0,
                "turns": len(conversation_history)
            },
            "branches": []
        }
        
        for option_idx, user_response in enumerate(user_options):
            branch = self._build_branch(
                user_response,
                conversation_history,
                opponent_model,
                depth,
                option_idx
            )
            tree["branches"].append(branch)
        
        # Rank branches by outcome
        tree["branches"].sort(key=lambda x: x["final_outcome"]["escalation_probability"])
        
        # Add recommendations
        tree["recommendation"] = self._generate_tree_recommendation(tree["branches"])
        
        return tree
    
    def _generate_response_options(self, conversation_history: List[Dict]) -> List[str]:
        """Generate 3-4 distinct response options"""
        
        if not conversation_history:
            return [
                "I understand your concern. Let's discuss this calmly.",
                "I disagree, but I'm willing to listen to your perspective.",
                "This is frustrating. Can we take a break and revisit this?"
            ]
        
        last_turn = conversation_history[-1]
        last_text = last_turn.get("text", "")
        
        # Generate responses of different styles
        options = []
        
        # 1. Empathetic/De-escalation
        options.append(
            self._generate_empathetic_response(last_text)
        )
        
        # 2. Assertive/Boundary-setting
        options.append(
            self._generate_assertive_response(last_text)
        )
        
        # 3. Defensive/Reactive (to show what NOT to do)
        options.append(
            self._generate_defensive_response(last_text)
        )
        
        # 4. Avoidant
        options.append(
            self._generate_avoidant_response(last_text)
        )
        
        return options
    
    def _build_branch(
        self,
        user_response: str,
        conversation_history: List[Dict],
        opponent_model: Dict,
        depth: int,
        branch_id: int
    ) -> Dict:
        """Build a single conversation branch"""
        
        # Analyze user response
        user_analysis = self.conflict_analyzer.analyze_turn(user_response, "user")
        
        # Simulate opponent response
        simulation = self.simulation_service.simulate_response(
            user_response,
            opponent_model,
            conversation_history
        )
        
        # Create branch node
        branch = {
            "branch_id": branch_id,
            "user_response": user_response,
            "user_analysis": {
                "conflict_score": user_analysis["conflict_score"],
                "aggression": user_analysis["aggression_score"],
                "passive_aggression": user_analysis["passive_aggression_score"],
                "sentiment": user_analysis["sentiment"]["label"]
            },
            "opponent_responses": []
        }
        
        # Generate 2-3 possible opponent reactions
        opponent_reactions = self._generate_opponent_reactions(
            simulation["simulated_response"],
            simulation["response_analysis"],
            opponent_model
        )
        
        for reaction in opponent_reactions:
            reaction_node = {
                "response_text": reaction["text"],
                "probability": reaction["probability"],
                "analysis": {
                    "conflict_score": reaction["conflict_score"],
                    "aggression": reaction["aggression_score"],
                    "escalation_change": reaction["escalation_change"]
                }
            }
            
            # If depth > 1, simulate one more turn
            if depth > 1:
                # Simulate user's next response to this
                next_user_response = self._generate_likely_user_response(
                    reaction["text"],
                    user_analysis
                )
                
                next_analysis = self.conflict_analyzer.analyze_turn(next_user_response, "user")
                
                reaction_node["user_followup"] = {
                    "text": next_user_response,
                    "conflict_score": next_analysis["conflict_score"]
                }
            
            branch["opponent_responses"].append(reaction_node)
        
        # Calculate final outcome
        branch["final_outcome"] = self._calculate_branch_outcome(branch)
        
        return branch
    
    def _generate_opponent_reactions(
        self,
        base_response: str,
        base_analysis: Dict,
        opponent_model: Dict
    ) -> List[Dict]:
        """Generate 2-3 possible opponent reactions with probabilities"""
        
        style = opponent_model.get("communication_style", "neutral")
        aggression_baseline = opponent_model.get("aggression_baseline", 0.3)
        
        reactions = []
        
        # Reaction 1: Escalated (if user's message was provoking)
        if base_analysis.get("conflict_score", 0) > 0.5:
            escalated = self._escalate_response(base_response, style)
            reactions.append({
                "text": escalated,
                "probability": 0.6,
                "conflict_score": min(base_analysis.get("conflict_score", 0.5) + 0.2, 1.0),
                "aggression_score": min(aggression_baseline + 0.3, 1.0),
                "escalation_change": 0.2
            })
        
        # Reaction 2: De-escalated (if user was constructive)
        if base_analysis.get("conflict_score", 0) < 0.4:
            de_escalated = self._de_escalate_response(base_response, style)
            reactions.append({
                "text": de_escalated,
                "probability": 0.7,
                "conflict_score": max(base_analysis.get("conflict_score", 0.5) - 0.2, 0),
                "aggression_score": max(aggression_baseline - 0.2, 0),
                "escalation_change": -0.2
            })
        
        # Reaction 3: Neutral/Similar
        reactions.append({
            "text": base_response,
            "probability": 0.5,
            "conflict_score": base_analysis.get("conflict_score", 0.5),
            "aggression_score": aggression_baseline,
            "escalation_change": 0
        })
        
        # Normalize probabilities
        total_prob = sum(r["probability"] for r in reactions)
        for r in reactions:
            r["probability"] = round(r["probability"] / total_prob, 2)
        
        return reactions[:2]  # Return top 2 most likely
    
    def _escalate_response(self, base: str, style: str) -> str:
        """Generate escalated version"""
        escalation_prefixes = [
            "Oh really? ",
            "That's rich coming from you. ",
            "Seriously? ",
            "Wow. "
        ]
        return random.choice(escalation_prefixes) + base
    
    def _de_escalate_response(self, base: str, style: str) -> str:
        """Generate de-escalated version"""
        de_escalation_prefixes = [
            "I appreciate you saying that. ",
            "Thank you for sharing. ",
            "I hear you. "
        ]
        
        # Make base less aggressive
        softened = base.replace("You", "I").replace("you", "I")
        return random.choice(de_escalation_prefixes) + softened
    
    def _generate_likely_user_response(self, opponent_text: str, user_profile: Dict) -> str:
        """Generate likely user response based on their pattern"""
        
        # Simple heuristic based on user's typical conflict score
        user_conflict_level = user_profile.get("conflict_score", 0.5)
        
        if user_conflict_level > 0.6:
            return "That's not what I meant at all."
        elif user_conflict_level > 0.4:
            return "I understand, but I still think we need to address this."
        else:
            return "I appreciate you being open to discussing this."
    
    def _calculate_branch_outcome(self, branch: Dict) -> Dict:
        """Calculate overall outcome for this branch"""
        
        # Average escalation across opponent responses
        avg_escalation = np.mean([
            r["analysis"]["conflict_score"]
            for r in branch["opponent_responses"]
        ])
        
        # Weighted by probability
        weighted_escalation = sum(
            r["analysis"]["conflict_score"] * r["probability"]
            for r in branch["opponent_responses"]
        )
        
        # Determine outcome label
        if weighted_escalation < 0.3:
            outcome_label = "✅ De-escalation Likely"
            color = "green"
        elif weighted_escalation < 0.6:
            outcome_label = "⚡ Mixed Outcome"
            color = "yellow"
        else:
            outcome_label = "⚠️ Escalation Likely"
            color = "red"
        
        # Calculate resolution probability
        resolution_prob = max(0, 1.0 - weighted_escalation)
        
        return {
            "escalation_probability": round(weighted_escalation, 2),
            "resolution_probability": round(resolution_prob, 2),
            "outcome_label": outcome_label,
            "color": color,
            "confidence": 0.75  # Simulated confidence
        }
    
    def _generate_tree_recommendation(self, branches: List[Dict]) -> str:
        """Generate recommendation based on all branches"""
        
        best_branch = branches[0]  # Already sorted by escalation
        worst_branch = branches[-1]
        
        best_escalation = best_branch["final_outcome"]["escalation_probability"]
        worst_escalation = worst_branch["final_outcome"]["escalation_probability"]
        
        if best_escalation < 0.3:
            return f"✅ RECOMMENDED: '{best_branch['user_response'][:50]}...' has highest de-escalation potential ({(1-best_escalation)*100:.0f}% resolution probability)."
        elif best_escalation < 0.6:
            return f"⚡ PROCEED WITH CAUTION: '{best_branch['user_response'][:50]}...' is your best option, but outcome is uncertain."
        else:
            return f"⚠️ ALL PATHS RISKY: Consider taking a break before responding. All simulated paths show escalation risk >{best_escalation*100:.0f}%."
    
    def _generate_empathetic_response(self, last_text: str) -> str:
        """Generate empathetic response option"""
        return f"I hear what you're saying, and I understand this is important to you. Can we explore this together?"
    
    def _generate_assertive_response(self, last_text: str) -> str:
        """Generate assertive response option"""
        return f"I appreciate your perspective. I also need to share that this is affecting me, and I'd like us to find a solution that works for both of us."
    
    def _generate_defensive_response(self, last_text: str) -> str:
        """Generate defensive response (to show what NOT to do)"""
        return f"That's not fair. You always bring this up, but you never acknowledge what I do."
    
    def _generate_avoidant_response(self, last_text: str) -> str:
        """Generate avoidant response"""
        return f"Can we talk about this another time? I'm not really in the mood to get into this right now."


import numpy as np  # Add missing import
