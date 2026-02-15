"""
Conflict Archetype Classifier
Deep psychological profiling of conflict behavior patterns
"""
from typing import List, Dict, Tuple
import numpy as np
from collections import Counter

class ArchetypeClassifier:
    """Classify users into conflict archetypes with deep analysis"""
    
    def __init__(self):
        self.archetypes = {
            "control_driven": {
                "name": "Control-Driven",
                "description": "Seeks control and order; struggles with uncertainty",
                "core_need": "Predictability and influence",
                "typical_language": ["should", "must", "need to", "supposed to", "have to"],
                "escalation_trigger": "Loss of control or being challenged",
                "de_escalation_strategy": "Offer choices and collaborative decision-making",
                "icon": "⚙️"
            },
            "validation_seeking": {
                "name": "Validation-Seeking",
                "description": "Deeply needs to be heard and understood",
                "core_need": "Recognition and acknowledgment",
                "typical_language": ["understand me", "listen", "hear me", "acknowledge", "see me"],
                "escalation_trigger": "Feeling unheard or dismissed",
                "de_escalation_strategy": "Active listening and reflecting back their feelings",
                "icon": "👂"
            },
            "avoidant": {
                "name": "Conflict-Avoidant",
                "description": "Withdraws from confrontation; prefers peace over resolution",
                "core_need": "Harmony and emotional safety",
                "typical_language": ["later", "not now", "don't want to talk", "can we drop this", "fine"],
                "escalation_trigger": "Being cornered or pressured to engage",
                "de_escalation_strategy": "Give space, then schedule discussion when ready",
                "icon": "🚪"
            },
            "defensive": {
                "name": "Self-Protective",
                "description": "Quick to defend; perceives attacks easily",
                "core_need": "Protection from blame and criticism",
                "typical_language": ["not my fault", "but you", "you always", "you never", "that's not fair"],
                "escalation_trigger": "Perceived blame or criticism",
                "de_escalation_strategy": "Start with validation before addressing issues",
                "icon": "🛡️"
            },
            "competitive": {
                "name": "Win-Oriented",
                "description": "Views conflict as competition; must win arguments",
                "core_need": "Being right and achieving victory",
                "typical_language": ["actually", "wrong", "I'm right", "prove it", "you don't understand"],
                "escalation_trigger": "Being proven wrong or losing face",
                "de_escalation_strategy": "Frame discussion as collaborative problem-solving",
                "icon": "🏆"
            },
            "justice_focused": {
                "name": "Justice-Focused",
                "description": "Driven by fairness; cannot tolerate perceived injustice",
                "core_need": "Fairness and equity",
                "typical_language": ["fair", "unfair", "not right", "principle", "should", "deserve"],
                "escalation_trigger": "Perceived unfairness or double standards",
                "de_escalation_strategy": "Acknowledge fairness concerns, then explore balanced solutions",
                "icon": "⚖️"
            }
        }
        
        # Escalation contribution patterns
        self.escalation_patterns = {
            "initiator": "Frequently starts conflicts",
            "amplifier": "Intensifies existing tensions",
            "reactor": "Escalates in response to provocation",
            "sustainer": "Keeps conflicts going longer than necessary",
            "de_escalator": "Works to calm situations"
        }
    
    def classify_archetype(
        self,
        user_turns: List[Dict],
        conflict_history: List[Dict] = None
    ) -> Dict:
        """
        Classify user into primary and secondary archetypes
        """
        
        # Score each archetype
        archetype_scores = {}
        
        for archetype_id, archetype_data in self.archetypes.items():
            score = self._score_archetype(user_turns, archetype_data)
            archetype_scores[archetype_id] = score
        
        # Get top 2 archetypes
        sorted_archetypes = sorted(
            archetype_scores.items(),
            key=lambda x: x[1],
            reverse=True
        )
        
        primary_id, primary_score = sorted_archetypes[0]
        secondary_id, secondary_score = sorted_archetypes[1] if len(sorted_archetypes) > 1 else (None, 0)
        
        # Determine if archetype is strong or mixed
        archetype_strength = "strong" if primary_score > 0.6 else "moderate" if primary_score > 0.4 else "mixed"
        
        # Calculate escalation contribution
        escalation_contribution = self._calculate_escalation_contribution_index(user_turns, conflict_history)
        
        # Identify trigger topics
        trigger_heatmap = self._identify_trigger_topics(user_turns, conflict_history)
        
        # Generate behavioral diagnosis
        diagnosis = self._generate_diagnosis(
            primary_id,
            primary_score,
            secondary_id,
            escalation_contribution,
            trigger_heatmap
        )
        
        return {
            "primary_archetype": {
                "id": primary_id,
                "name": self.archetypes[primary_id]["name"],
                "description": self.archetypes[primary_id]["description"],
                "score": primary_score,
                "icon": self.archetypes[primary_id]["icon"],
                "core_need": self.archetypes[primary_id]["core_need"],
                "escalation_trigger": self.archetypes[primary_id]["escalation_trigger"],
                "de_escalation_strategy": self.archetypes[primary_id]["de_escalation_strategy"]
            },
            "secondary_archetype": {
                "id": secondary_id,
                "name": self.archetypes[secondary_id]["name"] if secondary_id else None,
                "score": secondary_score,
                "icon": self.archetypes[secondary_id]["icon"] if secondary_id else None
            } if secondary_id else None,
            "archetype_strength": archetype_strength,
            "all_scores": archetype_scores,
            "escalation_contribution_index": escalation_contribution,
            "trigger_heatmap": trigger_heatmap,
            "behavioral_diagnosis": diagnosis
        }
    
    def _score_archetype(self, turns: List[Dict], archetype_data: Dict) -> float:
        """Score how much user matches an archetype"""
        
        if not turns:
            return 0.0
        
        score = 0.0
        language_patterns = archetype_data["typical_language"]
        
        # Count language pattern matches
        pattern_matches = 0
        for turn in turns:
            text = turn.get("text", "").lower()
            for pattern in language_patterns:
                if pattern in text:
                    pattern_matches += 1
        
        # Normalize by turns
        language_score = min(pattern_matches / len(turns), 1.0)
        
        # Behavioral indicators based on archetype type
        archetype_id = [k for k, v in self.archetypes.items() if v == archetype_data][0]
        
        if archetype_id == "control_driven":
            # High "should" statements + low flexibility
            should_count = sum(1 for t in turns if "should" in t.get("text", "").lower())
            score = (language_score * 0.6 + min(should_count / len(turns), 1.0) * 0.4)
        
        elif archetype_id == "validation_seeking":
            # High need for acknowledgment + emotional expression
            emotion_words = ["feel", "hurt", "upset", "frustrated"]
            emotion_count = sum(
                1 for t in turns
                for word in emotion_words
                if word in t.get("text", "").lower()
            )
            score = (language_score * 0.5 + min(emotion_count / len(turns), 1.0) * 0.5)
        
        elif archetype_id == "avoidant":
            # Short messages + withdrawal language
            avg_length = np.mean([len(t.get("text", "")) for t in turns])
            short_message_penalty = 1.0 if avg_length < 30 else 0.5
            score = (language_score * 0.7 + short_message_penalty * 0.3)
        
        elif archetype_id == "defensive":
            # High "but you" + blame deflection
            deflection_count = sum(
                1 for t in turns
                if "but you" in t.get("text", "").lower() or "not my" in t.get("text", "").lower()
            )
            score = (language_score * 0.6 + min(deflection_count / len(turns), 1.0) * 0.4)
        
        elif archetype_id == "competitive":
            # Correction language + absolutism
            correction_words = ["actually", "wrong", "incorrect", "no,"]
            correction_count = sum(
                1 for t in turns
                for word in correction_words
                if word in t.get("text", "").lower()
            )
            score = (language_score * 0.6 + min(correction_count / len(turns), 1.0) * 0.4)
        
        elif archetype_id == "justice_focused":
            # Fairness language + principle statements
            fairness_count = sum(
                1 for t in turns
                if "fair" in t.get("text", "").lower() or "should" in t.get("text", "").lower()
            )
            score = (language_score * 0.6 + min(fairness_count / len(turns), 1.0) * 0.4)
        
        return min(score, 1.0)
    
    def _calculate_escalation_contribution_index(
        self,
        user_turns: List[Dict],
        conflict_history: List[Dict] = None
    ) -> Dict:
        """
        Calculate how often user escalates conflicts
        Percentage of time user increases conflict vs de-escalates
        """
        
        if not user_turns or len(user_turns) < 2:
            return {
                "escalation_percentage": 0,
                "de_escalation_percentage": 0,
                "neutral_percentage": 100,
                "pattern": "insufficient_data"
            }
        
        escalations = 0
        de_escalations = 0
        neutral = 0
        
        # Analyze turn-by-turn changes
        for i in range(1, len(user_turns)):
            current_conflict = user_turns[i].get("conflict_score", 0)
            previous_conflict = user_turns[i-1].get("conflict_score", 0)
            
            delta = current_conflict - previous_conflict
            
            if delta > 0.1:
                escalations += 1
            elif delta < -0.1:
                de_escalations += 1
            else:
                neutral += 1
        
        total = escalations + de_escalations + neutral
        
        escalation_pct = (escalations / total * 100) if total > 0 else 0
        de_escalation_pct = (de_escalations / total * 100) if total > 0 else 0
        neutral_pct = (neutral / total * 100) if total > 0 else 0
        
        # Determine pattern
        if escalation_pct > 50:
            pattern = "initiator"
        elif escalation_pct > 30:
            pattern = "amplifier"
        elif de_escalation_pct > 40:
            pattern = "de_escalator"
        else:
            pattern = "reactor"
        
        return {
            "escalation_percentage": round(escalation_pct, 1),
            "de_escalation_percentage": round(de_escalation_pct, 1),
            "neutral_percentage": round(neutral_pct, 1),
            "pattern": pattern,
            "pattern_description": self.escalation_patterns.get(pattern, "Mixed pattern"),
            "total_interactions": total
        }
    
    def _identify_trigger_topics(
        self,
        user_turns: List[Dict],
        conflict_history: List[Dict] = None
    ) -> Dict:
        """
        Identify topics that trigger user's escalation
        """
        
        # Common conflict topics
        topic_keywords = {
            "finances": ["money", "spending", "budget", "cost", "expensive", "afford"],
            "time_management": ["time", "late", "schedule", "deadline", "hurry", "wait"],
            "responsibilities": ["chore", "task", "responsibility", "supposed to", "should have"],
            "communication": ["talk", "listen", "hear", "understand", "communicate"],
            "respect": ["respect", "disrespect", "rude", "inconsiderate"],
            "trust": ["trust", "lie", "honest", "secret", "hide"],
            "family": ["family", "parent", "mother", "father", "child", "kids"],
            "work": ["work", "job", "boss", "colleague", "career"],
            "intimacy": ["love", "affection", "close", "intimate", "together"]
        }
        
        topic_escalations = {topic: {"count": 0, "avg_conflict": 0.0, "conflicts": []} for topic in topic_keywords.keys()}
        
        for turn in user_turns:
            text = turn.get("text", "").lower()
            conflict_score = turn.get("conflict_score", 0)
            
            for topic, keywords in topic_keywords.items():
                if any(keyword in text for keyword in keywords):
                    topic_escalations[topic]["count"] += 1
                    topic_escalations[topic]["conflicts"].append(conflict_score)
        
        # Calculate average conflict per topic
        for topic in topic_escalations:
            if topic_escalations[topic]["conflicts"]:
                topic_escalations[topic]["avg_conflict"] = np.mean(topic_escalations[topic]["conflicts"])
        
        # Sort by average conflict
        sorted_topics = sorted(
            topic_escalations.items(),
            key=lambda x: x[1]["avg_conflict"],
            reverse=True
        )
        
        # Get top 5 triggers
        top_triggers = [
            {
                "topic": topic,
                "escalation_level": data["avg_conflict"],
                "frequency": data["count"],
                "severity": "high" if data["avg_conflict"] > 0.6 else "medium" if data["avg_conflict"] > 0.3 else "low"
            }
            for topic, data in sorted_topics[:5]
            if data["count"] > 0
        ]
        
        return {
            "top_triggers": top_triggers,
            "total_topics_analyzed": len(topic_keywords),
            "identified_triggers": len(top_triggers)
        }
    
    def _generate_diagnosis(
        self,
        primary_id: str,
        primary_score: float,
        secondary_id: str,
        escalation_contribution: Dict,
        trigger_heatmap: Dict
    ) -> Dict:
        """Generate comprehensive behavioral diagnosis"""
        
        primary_archetype = self.archetypes[primary_id]
        
        # Core insight
        if primary_score > 0.7:
            strength_desc = "strongly"
        elif primary_score > 0.5:
            strength_desc = "moderately"
        else:
            strength_desc = "somewhat"
        
        core_insight = f"You {strength_desc} exhibit {primary_archetype['name']} patterns in conflict. Your core need is {primary_archetype['core_need'].lower()}."
        
        # Escalation insight
        esc_pct = escalation_contribution["escalation_percentage"]
        if esc_pct > 50:
            escalation_insight = f"⚠️ High escalation contribution ({esc_pct:.0f}%). You often intensify conflicts."
        elif esc_pct > 30:
            escalation_insight = f"⚡ Moderate escalation ({esc_pct:.0f}%). You sometimes amplify tensions."
        else:
            escalation_insight = f"✅ Low escalation ({esc_pct:.0f}%). You generally manage conflict well."
        
        # Trigger insight
        top_triggers = trigger_heatmap.get("top_triggers", [])
        if top_triggers:
            trigger_insight = f"Your main triggers: {', '.join([t['topic'] for t in top_triggers[:3]])}."
        else:
            trigger_insight = "Insufficient data to identify specific triggers."
        
        # Growth recommendation
        growth_recommendation = f"To improve: {primary_archetype['de_escalation_strategy']}"
        
        return {
            "core_insight": core_insight,
            "escalation_insight": escalation_insight,
            "trigger_insight": trigger_insight,
            "growth_recommendation": growth_recommendation,
            "archetype_description": primary_archetype["description"],
            "watch_for": primary_archetype["escalation_trigger"]
        }
