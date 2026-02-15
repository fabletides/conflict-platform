"""
Profile Engine - Advanced User Analytics
Calculates deep behavioral metrics and conflict responsibility
"""
from typing import List, Dict, Tuple
import numpy as np
from datetime import datetime, timedelta
from collections import defaultdict

class ProfileEngine:
    """Advanced user profiling and analytics engine"""
    
    def __init__(self):
        self.style_thresholds = {
            "attacking": {"aggression": 0.6, "you_statements": 0.7},
            "passive_aggressive": {"passive_agg": 0.5, "sarcasm": 0.3},
            "avoidant": {"engagement": 0.3, "deflection": 0.5},
            "constructive": {"i_statements": 0.6, "empathy": 0.5}
        }
    
    def calculate_comprehensive_profile(
        self,
        user_turns: List[Dict],
        opponent_turns: List[Dict],
        all_turns: List[Dict]
    ) -> Dict:
        """
        Calculate complete user conflict profile
        """
        
        # Basic metrics
        blame_freq = self._calculate_blame_frequency(user_turns)
        you_ratio = self._calculate_you_statement_ratio(user_turns)
        i_ratio = self._calculate_i_statement_ratio(user_turns)
        
        # Aggression metrics
        avg_aggression = np.mean([t.get("aggression_score", 0) for t in user_turns]) if user_turns else 0
        avg_passive_agg = np.mean([t.get("passive_aggression_score", 0) for t in user_turns]) if user_turns else 0
        
        # Escalation contribution
        escalation_contrib = self._calculate_escalation_contribution(user_turns, opponent_turns, all_turns)
        
        # Style classification
        conflict_style = self._classify_conflict_style(
            avg_aggression,
            avg_passive_agg,
            you_ratio,
            i_ratio,
            user_turns
        )
        
        # Weekly patterns
        weekly_heatmap = self._generate_weekly_heatmap(user_turns)
        
        # Escalation trend
        escalation_trend = self._calculate_escalation_trend(all_turns)
        
        # Style distribution
        style_distribution = self._calculate_style_distribution(
            avg_aggression,
            avg_passive_agg,
            you_ratio,
            i_ratio
        )
        
        # Responsibility index
        responsibility = self._calculate_responsibility_index(user_turns, opponent_turns)
        
        return {
            "blame_frequency": blame_freq,
            "you_statement_ratio": you_ratio,
            "i_statement_ratio": i_ratio,
            "escalation_contribution": escalation_contrib["user_percentage"],
            "aggression_average": avg_aggression,
            "passive_aggression_average": avg_passive_agg,
            "conflict_style": conflict_style,
            "style_distribution": style_distribution,
            "weekly_heatmap": weekly_heatmap,
            "escalation_trend": escalation_trend,
            "responsibility_index": responsibility,
            "empathy_score": self._calculate_empathy_score(user_turns),
            "assertiveness_score": self._calculate_assertiveness_score(user_turns),
            "clarity_score": self._calculate_clarity_score(user_turns)
        }
    
    def _calculate_blame_frequency(self, turns: List[Dict]) -> float:
        """Calculate how often user blames others"""
        if not turns:
            return 0.0
        
        blame_count = 0
        for turn in turns:
            biases = turn.get("bias_tags", [])
            if any(b.get("type") == "personalization" for b in biases):
                blame_count += 1
            
            # Also check text patterns
            text = turn.get("text", "").lower()
            blame_patterns = ["your fault", "you caused", "because of you", "you made me"]
            if any(pattern in text for pattern in blame_patterns):
                blame_count += 1
        
        return blame_count / len(turns)
    
    def _calculate_you_statement_ratio(self, turns: List[Dict]) -> float:
        """Calculate ratio of 'you' statements"""
        if not turns:
            return 0.0
        
        total_statements = 0
        you_statements = 0
        
        for turn in turns:
            text = turn.get("text", "")
            sentences = text.split('.')
            total_statements += len(sentences)
            
            for sentence in sentences:
                if " you " in sentence.lower() or sentence.lower().startswith("you "):
                    you_statements += 1
        
        return you_statements / max(total_statements, 1)
    
    def _calculate_i_statement_ratio(self, turns: List[Dict]) -> float:
        """Calculate ratio of 'I' statements"""
        if not turns:
            return 0.0
        
        total_statements = 0
        i_statements = 0
        
        for turn in turns:
            text = turn.get("text", "")
            sentences = text.split('.')
            total_statements += len(sentences)
            
            for sentence in sentences:
                if " i " in sentence.lower() or sentence.lower().startswith("i "):
                    i_statements += 1
        
        return i_statements / max(total_statements, 1)
    
    def _calculate_escalation_contribution(
        self,
        user_turns: List[Dict],
        opponent_turns: List[Dict],
        all_turns: List[Dict]
    ) -> Dict:
        """
        Calculate how much each party contributed to escalation
        """
        
        if len(all_turns) < 2:
            return {"user_percentage": 50, "opponent_percentage": 50}
        
        user_escalations = 0
        opponent_escalations = 0
        
        # Analyze turn-by-turn escalation
        for i in range(1, len(all_turns)):
            current = all_turns[i]
            previous = all_turns[i-1]
            
            conflict_increase = current.get("conflict_score", 0) - previous.get("conflict_score", 0)
            
            if conflict_increase > 0.1:  # Significant escalation
                if current.get("speaker") == "user":
                    user_escalations += conflict_increase
                else:
                    opponent_escalations += conflict_increase
        
        # Calculate percentages
        total = user_escalations + opponent_escalations
        if total == 0:
            return {"user_percentage": 50, "opponent_percentage": 50}
        
        user_pct = (user_escalations / total) * 100
        opponent_pct = (opponent_escalations / total) * 100
        
        return {
            "user_percentage": round(user_pct, 1),
            "opponent_percentage": round(opponent_pct, 1),
            "user_escalations": user_escalations,
            "opponent_escalations": opponent_escalations
        }
    
    def _classify_conflict_style(
        self,
        aggression: float,
        passive_agg: float,
        you_ratio: float,
        i_ratio: float,
        turns: List[Dict]
    ) -> str:
        """Classify user's dominant conflict style"""
        
        # Attacking: High aggression + High you-statements
        if aggression > 0.6 and you_ratio > 0.5:
            return "attacking"
        
        # Passive-Aggressive: High passive aggression
        if passive_agg > 0.5:
            return "passive_aggressive"
        
        # Avoidant: Short messages, low engagement
        if turns:
            avg_length = np.mean([len(t.get("text", "")) for t in turns])
            if avg_length < 30 and aggression < 0.3:
                return "avoidant"
        
        # Constructive: High I-statements, low aggression
        if i_ratio > 0.4 and aggression < 0.3 and passive_agg < 0.3:
            return "constructive"
        
        return "mixed"
    
    def _calculate_style_distribution(
        self,
        aggression: float,
        passive_agg: float,
        you_ratio: float,
        i_ratio: float
    ) -> Dict[str, float]:
        """Calculate distribution across all styles"""
        
        return {
            "attacking": min(aggression + you_ratio * 0.5, 1.0),
            "passive_aggressive": passive_agg,
            "avoidant": max(0, 1.0 - (aggression + passive_agg)),
            "constructive": min(i_ratio + (1.0 - aggression), 1.0)
        }
    
    def _generate_weekly_heatmap(self, turns: List[Dict]) -> List[Dict]:
        """Generate weekly conflict heatmap data"""
        
        # Group by day of week and hour
        heatmap_data = defaultdict(lambda: defaultdict(float))
        
        for turn in turns:
            timestamp = turn.get("timestamp")
            if isinstance(timestamp, str):
                dt = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
            else:
                dt = timestamp
            
            day = dt.strftime("%A")
            hour = dt.hour
            
            conflict_score = turn.get("conflict_score", 0)
            heatmap_data[day][hour] = max(heatmap_data[day][hour], conflict_score)
        
        # Convert to list format
        days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        result = []
        
        for day in days:
            for hour in range(24):
                result.append({
                    "day": day,
                    "hour": hour,
                    "value": heatmap_data[day].get(hour, 0)
                })
        
        return result
    
    def _calculate_escalation_trend(self, all_turns: List[Dict]) -> List[Dict]:
        """Calculate conflict score trend over conversation"""
        
        trend = []
        for i, turn in enumerate(all_turns):
            trend.append({
                "message_number": i + 1,
                "conflict_score": turn.get("conflict_score", 0),
                "speaker": turn.get("speaker"),
                "is_turning_point": self._is_turning_point(all_turns, i)
            })
        
        return trend
    
    def _is_turning_point(self, turns: List[Dict], index: int) -> bool:
        """Detect if this is a turning point in the conversation"""
        
        if index < 1 or index >= len(turns) - 1:
            return False
        
        prev = turns[index - 1].get("conflict_score", 0)
        current = turns[index].get("conflict_score", 0)
        next_turn = turns[index + 1].get("conflict_score", 0)
        
        # Turning point if direction changes significantly
        if (current - prev) * (next_turn - current) < -0.1:
            return True
        
        return False
    
    def _calculate_responsibility_index(
        self,
        user_turns: List[Dict],
        opponent_turns: List[Dict]
    ) -> Dict:
        """Calculate detailed responsibility breakdown"""
        
        if not user_turns or not opponent_turns:
            return {"user": 50, "opponent": 50, "breakdown": {}}
        
        # Multiple factors
        user_aggression = np.mean([t.get("aggression_score", 0) for t in user_turns])
        opponent_aggression = np.mean([t.get("aggression_score", 0) for t in opponent_turns])
        
        user_biases = sum(len(t.get("bias_tags", [])) for t in user_turns)
        opponent_biases = sum(len(t.get("bias_tags", [])) for t in opponent_turns)
        
        # Weighted calculation
        total_aggression = user_aggression + opponent_aggression
        total_biases = user_biases + opponent_biases
        
        if total_aggression > 0:
            user_resp = (user_aggression / total_aggression) * 60
        else:
            user_resp = 50
        
        if total_biases > 0:
            user_resp = user_resp * 0.6 + (user_biases / total_biases) * 40 * 0.4
        
        return {
            "user": round(user_resp, 1),
            "opponent": round(100 - user_resp, 1),
            "breakdown": {
                "user_aggression": user_aggression,
                "opponent_aggression": opponent_aggression,
                "user_biases": user_biases,
                "opponent_biases": opponent_biases
            }
        }
    
    def _calculate_empathy_score(self, turns: List[Dict]) -> float:
        """Calculate empathy score based on language patterns"""
        
        if not turns:
            return 0.5
        
        empathy_indicators = [
            "i understand", "i hear you", "i see", "that must be",
            "i appreciate", "i recognize", "makes sense", "i get it"
        ]
        
        empathy_count = 0
        for turn in turns:
            text = turn.get("text", "").lower()
            empathy_count += sum(1 for indicator in empathy_indicators if indicator in text)
        
        # Normalize
        return min(empathy_count / len(turns), 1.0)
    
    def _calculate_assertiveness_score(self, turns: List[Dict]) -> float:
        """Calculate assertiveness vs passivity"""
        
        if not turns:
            return 0.5
        
        # High I-statements + Clear requests = Assertive
        i_ratio = self._calculate_i_statement_ratio(turns)
        
        # Check for clear requests
        request_count = 0
        for turn in turns:
            text = turn.get("text", "").lower()
            if any(word in text for word in ["i need", "i want", "i would like", "could you"]):
                request_count += 1
        
        request_ratio = request_count / len(turns)
        
        # Assertiveness = I-statements + Clear requests - Aggression
        avg_aggression = np.mean([t.get("aggression_score", 0) for t in turns])
        
        assertiveness = (i_ratio * 0.4 + request_ratio * 0.4 - avg_aggression * 0.2)
        
        return max(0, min(assertiveness, 1.0))
    
    def _calculate_clarity_score(self, turns: List[Dict]) -> float:
        """Calculate communication clarity"""
        
        if not turns:
            return 0.5
        
        clarity_scores = []
        
        for turn in turns:
            text = turn.get("text", "")
            
            # Clarity factors
            has_specific_examples = any(word in text.lower() for word in ["when you", "yesterday", "last", "specifically"])
            not_vague = not any(word in text.lower() for word in ["whatever", "stuff", "things", "maybe"])
            reasonable_length = 20 < len(text) < 200
            
            score = 0
            if has_specific_examples:
                score += 0.4
            if not_vague:
                score += 0.3
            if reasonable_length:
                score += 0.3
            
            clarity_scores.append(score)
        
        return np.mean(clarity_scores) if clarity_scores else 0.5
