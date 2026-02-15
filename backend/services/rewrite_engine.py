"""
Rewrite Lab & Bridge Generator
Advanced message improvement and need alignment
"""
from typing import Dict, List, Tuple
from services.ml_service import MLService
from services.conflict_analyzer import ConflictAnalyzer

class RewriteEngine:
    """Message rewriting and improvement analyzer"""
    
    def __init__(self, ml_service: MLService, conflict_analyzer: ConflictAnalyzer):
        self.ml_service = ml_service
        self.conflict_analyzer = conflict_analyzer
    
    def compare_messages(self, original: str, improved: str) -> Dict:
        """
        Compare original vs improved message
        Calculate improvement delta
        """
        
        # Analyze both messages
        original_analysis = self.conflict_analyzer.analyze_turn(original, "user")
        improved_analysis = self.conflict_analyzer.analyze_turn(improved, "user")
        
        # Calculate deltas
        aggression_delta = original_analysis["aggression_score"] - improved_analysis["aggression_score"]
        passive_agg_delta = original_analysis["passive_aggression_score"] - improved_analysis["passive_aggression_score"]
        conflict_delta = original_analysis["conflict_score"] - improved_analysis["conflict_score"]
        
        # Calculate overall improvement percentage
        improvement_pct = self._calculate_improvement_percentage(
            original_analysis,
            improved_analysis
        )
        
        # Generate specific improvements
        improvements = self._identify_improvements(original_analysis, improved_analysis)
        
        # Generate suggestions for further improvement
        suggestions = self._generate_suggestions(improved_analysis)
        
        return {
            "original": {
                "text": original,
                "analysis": original_analysis
            },
            "improved": {
                "text": improved,
                "analysis": improved_analysis
            },
            "deltas": {
                "aggression": round(aggression_delta, 3),
                "passive_aggression": round(passive_agg_delta, 3),
                "conflict_score": round(conflict_delta, 3),
                "bias_reduction": len(original_analysis["bias_tags"]) - len(improved_analysis["bias_tags"])
            },
            "improvement_percentage": improvement_pct,
            "improvements_made": improvements,
            "further_suggestions": suggestions,
            "grade": self._grade_rewrite(improvement_pct)
        }
    
    def _calculate_improvement_percentage(
        self,
        original: Dict,
        improved: Dict
    ) -> float:
        """Calculate overall improvement percentage"""
        
        # Multiple factors
        factors = []
        
        # Conflict score improvement (0-40 points)
        conflict_improvement = (original["conflict_score"] - improved["conflict_score"]) * 40
        factors.append(max(0, conflict_improvement))
        
        # Aggression reduction (0-30 points)
        aggression_improvement = (original["aggression_score"] - improved["aggression_score"]) * 30
        factors.append(max(0, aggression_improvement))
        
        # Bias reduction (0-20 points)
        bias_reduction = len(original["bias_tags"]) - len(improved["bias_tags"])
        factors.append(max(0, bias_reduction * 10))
        
        # Sentiment improvement (0-10 points)
        sentiment_improvement = improved["sentiment"]["score"] - original["sentiment"]["score"]
        if improved["sentiment"]["label"] == "POSITIVE":
            factors.append(max(0, sentiment_improvement * 10))
        
        total = sum(factors)
        
        return min(total, 100)
    
    def _identify_improvements(
        self,
        original: Dict,
        improved: Dict
    ) -> List[str]:
        """Identify specific improvements made"""
        
        improvements = []
        
        # Check aggression reduction
        if original["aggression_score"] - improved["aggression_score"] > 0.1:
            improvements.append("✅ Reduced aggression significantly")
        
        # Check passive aggression
        if original["passive_aggression_score"] - improved["passive_aggression_score"] > 0.1:
            improvements.append("✅ Removed passive-aggressive tone")
        
        # Check bias reduction
        original_biases = {b["type"] for b in original["bias_tags"]}
        improved_biases = {b["type"] for b in improved["bias_tags"]}
        removed_biases = original_biases - improved_biases
        
        for bias in removed_biases:
            improvements.append(f"✅ Eliminated {bias} bias")
        
        # Check for I-statements
        original_text = original["text"].lower()
        improved_text = improved["text"].lower()
        
        original_i_count = original_text.count(" i ")
        improved_i_count = improved_text.count(" i ")
        
        if improved_i_count > original_i_count:
            improvements.append("✅ Added more 'I' statements")
        
        # Check for specificity
        specific_words = ["when", "specifically", "example", "yesterday"]
        if any(word in improved_text and word not in original_text for word in specific_words):
            improvements.append("✅ Made message more specific")
        
        # Check sentiment
        if improved["sentiment"]["label"] == "POSITIVE" and original["sentiment"]["label"] == "NEGATIVE":
            improvements.append("✅ Changed tone from negative to positive")
        
        return improvements if improvements else ["ℹ️ Minor adjustments made"]
    
    def _generate_suggestions(self, analysis: Dict) -> List[str]:
        """Generate suggestions for further improvement"""
        
        suggestions = []
        
        # Still has aggression
        if analysis["aggression_score"] > 0.3:
            suggestions.append("Consider softening language further with 'perhaps' or 'might'")
        
        # Still has biases
        if analysis["bias_tags"]:
            suggestions.append(f"Address remaining {analysis['bias_tags'][0]['type']} bias")
        
        # Could be more specific
        if len(analysis["text"]) < 30:
            suggestions.append("Add specific examples to strengthen your point")
        
        # Check for "you" statements
        you_count = analysis["text"].lower().count(" you ")
        if you_count > 2:
            suggestions.append("Replace some 'you' statements with 'I' statements")
        
        # Add empathy
        empathy_words = ["understand", "feel", "appreciate"]
        has_empathy = any(word in analysis["text"].lower() for word in empathy_words)
        if not has_empathy:
            suggestions.append("Consider adding empathetic language (I understand, I hear you)")
        
        return suggestions if suggestions else ["Excellent! This message is well-crafted."]
    
    def _grade_rewrite(self, improvement_pct: float) -> str:
        """Grade the rewrite quality"""
        
        if improvement_pct >= 80:
            return "A - Excellent improvement"
        elif improvement_pct >= 60:
            return "B - Good improvement"
        elif improvement_pct >= 40:
            return "C - Moderate improvement"
        elif improvement_pct >= 20:
            return "D - Minor improvement"
        else:
            return "F - Needs more work"


class BridgeGenerator:
    """Generate messages that bridge both parties' needs"""
    
    def __init__(self, ml_service: MLService):
        self.ml_service = ml_service
    
    def generate_bridge(
        self,
        user_context: str,
        opponent_context: str,
        user_need: str = None,
        opponent_need: str = None
    ) -> Dict:
        """
        Generate a bridge message that addresses both parties' needs
        """
        
        # Infer needs if not provided
        if not user_need:
            user_need = self._infer_need(user_context)
        
        if not opponent_need:
            opponent_need = self._infer_need(opponent_context)
        
        # Find intersection
        intersection = self._find_need_intersection(user_need, opponent_need)
        
        # Generate bridge message
        bridge_message = self._generate_bridge_message(
            user_need,
            opponent_need,
            intersection
        )
        
        # Generate alternative phrasings
        alternatives = self._generate_alternatives(user_need, opponent_need, intersection)
        
        return {
            "user_need": user_need,
            "opponent_need": opponent_need,
            "intersection": intersection,
            "bridge_message": bridge_message,
            "alternatives": alternatives,
            "framework": "NVC (Nonviolent Communication)",
            "explanation": self._explain_bridge(user_need, opponent_need, intersection)
        }
    
    def _infer_need(self, context: str) -> str:
        """Infer underlying need from context"""
        
        # Analyze emotions
        emotions = self.ml_service.analyze_emotions(context)
        dominant_emotion = emotions["dominant_emotion"]
        
        # Map emotions to needs (NVC framework)
        emotion_to_need = {
            "anger": "respect, fairness, autonomy",
            "fear": "safety, security, trust",
            "sadness": "connection, understanding, support",
            "joy": "celebration, appreciation, contribution",
            "disgust": "integrity, authenticity, boundaries",
            "surprise": "clarity, predictability, information"
        }
        
        inferred = emotion_to_need.get(dominant_emotion, "understanding, connection")
        
        # Check for explicit need statements
        need_indicators = {
            "need": "stated need",
            "want": "desire",
            "expect": "expectation",
            "deserve": "fairness",
            "should": "principle"
        }
        
        context_lower = context.lower()
        for indicator, need_type in need_indicators.items():
            if indicator in context_lower:
                return f"{need_type}: {inferred}"
        
        return inferred
    
    def _find_need_intersection(self, need1: str, need2: str) -> str:
        """Find common ground between two needs"""
        
        # Common meta-needs
        universal_needs = [
            "respect",
            "understanding",
            "safety",
            "connection",
            "autonomy",
            "fairness",
            "clarity"
        ]
        
        # Check for shared needs
        shared = []
        for universal in universal_needs:
            if universal in need1.lower() and universal in need2.lower():
                shared.append(universal)
        
        if shared:
            return ", ".join(shared)
        
        # If no direct overlap, find complementary needs
        complementary_pairs = {
            "autonomy": "trust",
            "safety": "freedom",
            "clarity": "flexibility",
            "control": "collaboration"
        }
        
        for key, value in complementary_pairs.items():
            if key in need1.lower() and value in need2.lower():
                return f"{key} and {value}"
            if value in need1.lower() and key in need2.lower():
                return f"{value} and {key}"
        
        return "mutual understanding and respect"
    
    def _generate_bridge_message(
        self,
        user_need: str,
        opponent_need: str,
        intersection: str
    ) -> str:
        """Generate collaborative bridge message"""
        
        # Template structure: Acknowledge + Common ground + Collaborative proposal
        
        templates = [
            f"I hear that {opponent_need.split(':')[0] if ':' in opponent_need else 'this matter'} is important to you. "
            f"For me, {user_need.split(':')[0] if ':' in user_need else 'this situation'} matters because we both value {intersection}. "
            f"What if we explored options that honor both our needs?",
            
            f"I understand you need {opponent_need.split(',')[0] if ',' in opponent_need else opponent_need}. "
            f"I also need {user_need.split(',')[0] if ',' in user_need else user_need}. "
            f"Since we both care about {intersection}, can we work together to find a solution that works for both of us?",
            
            f"I appreciate you sharing your perspective. It sounds like {opponent_need} is key for you. "
            f"Similarly, {user_need} is important to me. "
            f"Our shared interest in {intersection} gives us a foundation. How can we move forward together?",
        ]
        
        return templates[0]  # Return first template (can be randomized)
    
    def _generate_alternatives(
        self,
        user_need: str,
        opponent_need: str,
        intersection: str
    ) -> List[Dict]:
        """Generate alternative phrasings"""
        
        return [
            {
                "style": "Empathetic",
                "message": f"I really want to understand what {opponent_need} means for you, "
                          f"while also honoring that {user_need} matters to me. "
                          f"Can we explore this together?"
            },
            {
                "style": "Solution-Focused",
                "message": f"Since we both value {intersection}, "
                          f"let's brainstorm ways to meet both {user_need.split(',')[0]} "
                          f"and {opponent_need.split(',')[0]}."
            },
            {
                "style": "Collaborative",
                "message": f"I'm committed to finding a path forward that respects both "
                          f"your need for {opponent_need.split(',')[0]} "
                          f"and my need for {user_need.split(',')[0]}. "
                          f"Will you work with me on this?"
            }
        ]
    
    def _explain_bridge(self, user_need: str, opponent_need: str, intersection: str) -> str:
        """Explain the bridge strategy"""
        
        return (
            f"This bridge message works by:\n"
            f"1. Acknowledging their need ({opponent_need})\n"
            f"2. Stating your need ({user_need})\n"
            f"3. Highlighting shared values ({intersection})\n"
            f"4. Inviting collaboration instead of competition"
        )
