"""
Escalation Explanation Engine
Provides deep causal analysis of WHY conflicts escalate
"""
from typing import List, Dict, Tuple
import numpy as np
from collections import deque

class EscalationExplainer:
    """Deep causality engine for conflict escalation"""
    
    def __init__(self):
        self.explanation_templates = {
            "consecutive_accusations": "Detected {count} consecutive accusatory statements using 'you' language",
            "aggression_slope": "Aggression increased by {delta:.1%} over {turns} turns",
            "passive_cluster": "Passive-aggressive pattern cluster detected ({count} markers)",
            "bias_accumulation": "Cognitive biases accumulated: {types}",
            "trigger_word": "Trigger word '{word}' detected, historically increases conflict by {impact:.0%}",
            "tone_shift": "Sudden tone shift from {from_tone} to {to_tone}",
            "reciprocal_escalation": "Reciprocal escalation pattern: each party mirrors aggression",
            "unmet_need": "Unmet need detected: {need} (expressed {count} times without acknowledgment)",
            "defensive_spiral": "Defensive spiral: {count} defensive responses in sequence",
            "boundary_violation": "Perceived boundary violation: {violation_type}",
            "invalidation": "Invalidation pattern: dismissing other's feelings {count} times",
            "historical_pattern": "This matches your historical escalation pattern #{pattern_id}"
        }
        
        self.archetype_indicators = {
            "control_driven": ["should", "must", "need to", "have to", "supposed to"],
            "validation_seeking": ["understand me", "listen to me", "hear me", "acknowledge"],
            "avoidant": ["later", "not now", "don't want to talk", "can we drop this"],
            "defensive": ["not my fault", "you always", "you never", "but you"]
        }
    
    def explain_escalation(
        self,
        conversation_history: List[Dict],
        current_turn: Dict,
        turn_index: int
    ) -> Dict:
        """
        Generate deep causal explanation for escalation
        """
        
        explanations = []
        severity_scores = []
        
        # Analyze recent context (last 5 turns)
        recent_turns = conversation_history[max(0, turn_index-5):turn_index+1]
        
        # 1. Consecutive accusatory statements
        accusation_result = self._detect_consecutive_accusations(recent_turns)
        if accusation_result["detected"]:
            explanations.append({
                "type": "consecutive_accusations",
                "explanation": self.explanation_templates["consecutive_accusations"].format(
                    count=accusation_result["count"]
                ),
                "severity": accusation_result["severity"],
                "turns_involved": accusation_result["turns"]
            })
            severity_scores.append(accusation_result["severity"])
        
        # 2. Aggression slope
        slope_result = self._calculate_aggression_slope(recent_turns)
        if slope_result["is_escalating"]:
            explanations.append({
                "type": "aggression_slope",
                "explanation": self.explanation_templates["aggression_slope"].format(
                    delta=slope_result["delta"],
                    turns=slope_result["turns"]
                ),
                "severity": slope_result["severity"],
                "trend": "increasing"
            })
            severity_scores.append(slope_result["severity"])
        
        # 3. Passive-aggressive cluster
        passive_result = self._detect_passive_cluster(recent_turns)
        if passive_result["detected"]:
            explanations.append({
                "type": "passive_cluster",
                "explanation": self.explanation_templates["passive_cluster"].format(
                    count=passive_result["count"]
                ),
                "severity": passive_result["severity"],
                "markers": passive_result["markers"]
            })
            severity_scores.append(passive_result["severity"])
        
        # 4. Bias accumulation
        bias_result = self._analyze_bias_accumulation(recent_turns)
        if bias_result["significant"]:
            explanations.append({
                "type": "bias_accumulation",
                "explanation": self.explanation_templates["bias_accumulation"].format(
                    types=", ".join(bias_result["types"])
                ),
                "severity": bias_result["severity"],
                "bias_count": bias_result["total_count"]
            })
            severity_scores.append(bias_result["severity"])
        
        # 5. Reciprocal escalation
        reciprocal_result = self._detect_reciprocal_escalation(recent_turns)
        if reciprocal_result["detected"]:
            explanations.append({
                "type": "reciprocal_escalation",
                "explanation": self.explanation_templates["reciprocal_escalation"],
                "severity": reciprocal_result["severity"],
                "pattern": reciprocal_result["pattern"]
            })
            severity_scores.append(reciprocal_result["severity"])
        
        # 6. Unmet needs
        need_result = self._identify_unmet_needs(recent_turns)
        if need_result["detected"]:
            explanations.append({
                "type": "unmet_need",
                "explanation": self.explanation_templates["unmet_need"].format(
                    need=need_result["need"],
                    count=need_result["count"]
                ),
                "severity": need_result["severity"],
                "need_type": need_result["need"]
            })
            severity_scores.append(need_result["severity"])
        
        # 7. Defensive spiral
        defensive_result = self._detect_defensive_spiral(recent_turns)
        if defensive_result["detected"]:
            explanations.append({
                "type": "defensive_spiral",
                "explanation": self.explanation_templates["defensive_spiral"].format(
                    count=defensive_result["count"]
                ),
                "severity": defensive_result["severity"]
            })
            severity_scores.append(defensive_result["severity"])
        
        # 8. Invalidation pattern
        invalidation_result = self._detect_invalidation(recent_turns)
        if invalidation_result["detected"]:
            explanations.append({
                "type": "invalidation",
                "explanation": self.explanation_templates["invalidation"].format(
                    count=invalidation_result["count"]
                ),
                "severity": invalidation_result["severity"]
            })
            severity_scores.append(invalidation_result["severity"])
        
        # Calculate overall explanation confidence
        avg_severity = np.mean(severity_scores) if severity_scores else 0
        
        # Rank by severity
        explanations.sort(key=lambda x: x["severity"], reverse=True)
        
        # Generate summary
        summary = self._generate_summary(explanations, avg_severity)
        
        # Generate recommendations
        recommendations = self._generate_causal_recommendations(explanations)
        
        return {
            "explanations": explanations[:5],  # Top 5 causes
            "primary_cause": explanations[0] if explanations else None,
            "overall_severity": avg_severity,
            "summary": summary,
            "recommendations": recommendations,
            "confidence": min(len(explanations) * 0.2, 1.0)  # More causes = higher confidence
        }
    
    def _detect_consecutive_accusations(self, turns: List[Dict]) -> Dict:
        """Detect consecutive 'you' accusations"""
        
        consecutive_count = 0
        max_consecutive = 0
        involved_turns = []
        
        for i, turn in enumerate(turns):
            text = turn.get("text", "").lower()
            
            # Check for accusatory patterns
            accusatory_patterns = [
                "you always", "you never", "your fault", "because of you",
                "you made", "you caused", "you're the one", "you did"
            ]
            
            is_accusatory = any(pattern in text for pattern in accusatory_patterns)
            
            if is_accusatory:
                consecutive_count += 1
                involved_turns.append(i)
                max_consecutive = max(max_consecutive, consecutive_count)
            else:
                consecutive_count = 0
        
        detected = max_consecutive >= 2
        severity = min(max_consecutive * 0.25, 1.0)
        
        return {
            "detected": detected,
            "count": max_consecutive,
            "severity": severity,
            "turns": involved_turns
        }
    
    def _calculate_aggression_slope(self, turns: List[Dict]) -> Dict:
        """Calculate rate of aggression increase"""
        
        if len(turns) < 2:
            return {"is_escalating": False, "delta": 0, "turns": 0, "severity": 0}
        
        aggression_scores = [t.get("aggression_score", 0) for t in turns]
        
        # Linear regression slope
        x = np.arange(len(aggression_scores))
        slope = np.polyfit(x, aggression_scores, 1)[0]
        
        # Delta between first and last
        delta = aggression_scores[-1] - aggression_scores[0]
        
        is_escalating = slope > 0.05  # Significant positive slope
        severity = min(abs(slope) * 5, 1.0)
        
        return {
            "is_escalating": is_escalating,
            "delta": delta,
            "turns": len(turns),
            "severity": severity,
            "slope": slope
        }
    
    def _detect_passive_cluster(self, turns: List[Dict]) -> Dict:
        """Detect cluster of passive-aggressive markers"""
        
        markers = []
        
        for turn in turns:
            score = turn.get("passive_aggression_score", 0)
            if score > 0.3:
                markers.append({
                    "text": turn.get("text", "")[:50],
                    "score": score
                })
        
        detected = len(markers) >= 2
        severity = min(len(markers) * 0.3, 1.0)
        
        return {
            "detected": detected,
            "count": len(markers),
            "severity": severity,
            "markers": markers
        }
    
    def _analyze_bias_accumulation(self, turns: List[Dict]) -> Dict:
        """Analyze accumulation of cognitive biases"""
        
        all_biases = []
        bias_types = set()
        
        for turn in turns:
            biases = turn.get("bias_tags", [])
            for bias in biases:
                bias_type = bias.get("type")
                all_biases.append(bias)
                bias_types.add(bias_type)
        
        significant = len(all_biases) >= 3
        severity = min(len(all_biases) * 0.2, 1.0)
        
        return {
            "significant": significant,
            "total_count": len(all_biases),
            "types": list(bias_types),
            "severity": severity
        }
    
    def _detect_reciprocal_escalation(self, turns: List[Dict]) -> Dict:
        """Detect reciprocal escalation (mirroring)"""
        
        if len(turns) < 4:
            return {"detected": False, "severity": 0}
        
        # Check if conflict scores increase in alternating pattern
        pattern = []
        for i in range(1, len(turns)):
            if turns[i]["speaker"] != turns[i-1]["speaker"]:
                current_conflict = turns[i].get("conflict_score", 0)
                prev_conflict = turns[i-1].get("conflict_score", 0)
                
                if current_conflict > prev_conflict:
                    pattern.append("escalate")
                else:
                    pattern.append("stable")
        
        # Check for consistent escalation pattern
        escalation_ratio = pattern.count("escalate") / len(pattern) if pattern else 0
        detected = escalation_ratio > 0.6
        
        return {
            "detected": detected,
            "severity": escalation_ratio,
            "pattern": pattern
        }
    
    def _identify_unmet_needs(self, turns: List[Dict]) -> Dict:
        """Identify repeated unmet needs"""
        
        need_expressions = {
            "respect": ["respect", "disrespect", "appreciate"],
            "understanding": ["understand", "hear me", "listen"],
            "autonomy": ["control", "decide", "choice"],
            "safety": ["safe", "secure", "trust"]
        }
        
        need_counts = {need: 0 for need in need_expressions.keys()}
        
        for turn in turns:
            text = turn.get("text", "").lower()
            for need, keywords in need_expressions.items():
                if any(keyword in text for keyword in keywords):
                    need_counts[need] += 1
        
        # Find most frequently expressed need
        max_need = max(need_counts, key=need_counts.get)
        max_count = need_counts[max_need]
        
        detected = max_count >= 2
        severity = min(max_count * 0.25, 1.0)
        
        return {
            "detected": detected,
            "need": max_need,
            "count": max_count,
            "severity": severity
        }
    
    def _detect_defensive_spiral(self, turns: List[Dict]) -> Dict:
        """Detect defensive response spiral"""
        
        defensive_count = 0
        defensive_patterns = ["not my", "but you", "you're the one", "i didn't", "that's not true"]
        
        for turn in turns:
            text = turn.get("text", "").lower()
            if any(pattern in text for pattern in defensive_patterns):
                defensive_count += 1
        
        detected = defensive_count >= 2
        severity = min(defensive_count * 0.3, 1.0)
        
        return {
            "detected": detected,
            "count": defensive_count,
            "severity": severity
        }
    
    def _detect_invalidation(self, turns: List[Dict]) -> Dict:
        """Detect invalidation of feelings"""
        
        invalidation_patterns = [
            "you're overreacting", "you're too sensitive", "it's not a big deal",
            "you're imagining", "calm down", "relax", "don't be"
        ]
        
        invalidation_count = 0
        
        for turn in turns:
            text = turn.get("text", "").lower()
            if any(pattern in text for pattern in invalidation_patterns):
                invalidation_count += 1
        
        detected = invalidation_count >= 1
        severity = min(invalidation_count * 0.4, 1.0)
        
        return {
            "detected": detected,
            "count": invalidation_count,
            "severity": severity
        }
    
    def _generate_summary(self, explanations: List[Dict], severity: float) -> str:
        """Generate human-readable summary"""
        
        if not explanations:
            return "No significant escalation factors detected."
        
        primary = explanations[0]["explanation"]
        
        if severity > 0.7:
            return f"⚠️ CRITICAL: {primary}. Multiple escalation factors detected."
        elif severity > 0.5:
            return f"⚡ WARNING: {primary}. Conflict is intensifying."
        else:
            return f"ℹ️ NOTICE: {primary}. Monitor for escalation."
    
    def _generate_causal_recommendations(self, explanations: List[Dict]) -> List[str]:
        """Generate recommendations based on causes"""
        
        recommendations = []
        
        for exp in explanations[:3]:  # Top 3 causes
            exp_type = exp["type"]
            
            if exp_type == "consecutive_accusations":
                recommendations.append("Replace 'you' statements with 'I feel' statements")
            elif exp_type == "aggression_slope":
                recommendations.append("Take a break to prevent further escalation")
            elif exp_type == "passive_cluster":
                recommendations.append("Be more direct and clear about your needs")
            elif exp_type == "bias_accumulation":
                recommendations.append("Focus on specific behaviors, not generalizations")
            elif exp_type == "reciprocal_escalation":
                recommendations.append("Break the cycle by de-escalating first")
            elif exp_type == "unmet_need":
                recommendations.append(f"Explicitly express your need for {exp.get('need_type', 'understanding')}")
            elif exp_type == "defensive_spiral":
                recommendations.append("Acknowledge their concern before defending yourself")
            elif exp_type == "invalidation":
                recommendations.append("Validate their feelings before presenting your view")
        
        return recommendations if recommendations else ["Continue with empathetic communication"]
