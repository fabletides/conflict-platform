"""
Training Engine - AI Roleplay Sandbox
Allows users to practice conflict resolution with AI personas
"""
from typing import List, Dict, Optional
import random
from services.ml_service import MLService

class TrainingEngine:
    """Training sandbox with AI personas"""
    
    def __init__(self, ml_service: MLService):
        self.ml_service = ml_service
        
        # Define AI personas
        self.personas = {
            "toxic_boss": {
                "name": "Toxic Boss",
                "description": "Micromanaging, dismissive, blames others",
                "aggression_baseline": 0.7,
                "passive_agg_baseline": 0.3,
                "response_style": "dismissive",
                "triggers": ["mistake", "late", "problem", "issue"],
                "level": "hard"
            },
            "defensive_partner": {
                "name": "Defensive Partner",
                "description": "Takes things personally, feels attacked easily",
                "aggression_baseline": 0.4,
                "passive_agg_baseline": 0.5,
                "response_style": "defensive",
                "triggers": ["you always", "you never", "your fault"],
                "level": "medium"
            },
            "passive_colleague": {
                "name": "Passive-Aggressive Colleague",
                "description": "Indirect communication, subtle sabotage",
                "aggression_baseline": 0.2,
                "passive_agg_baseline": 0.8,
                "response_style": "passive_aggressive",
                "triggers": ["help", "deadline", "meeting"],
                "level": "medium"
            },
            "angry_customer": {
                "name": "Angry Customer",
                "description": "Frustrated, demanding, expects immediate solutions",
                "aggression_baseline": 0.8,
                "passive_agg_baseline": 0.1,
                "response_style": "aggressive",
                "triggers": ["wait", "policy", "can't", "not possible"],
                "level": "hard"
            },
            "concerned_parent": {
                "name": "Concerned Parent",
                "description": "Worried, protective, sometimes overwhelming",
                "aggression_baseline": 0.3,
                "passive_agg_baseline": 0.2,
                "response_style": "worried",
                "triggers": ["fine", "don't worry", "it's okay"],
                "level": "easy"
            }
        }
        
        # Level progression thresholds
        self.level_thresholds = {
            "novice": {"min_score": 0, "title": "Novice", "emoji": "🌱"},
            "mediator": {"min_score": 100, "title": "Mediator", "emoji": "🌿"},
            "diplomat": {"min_score": 300, "title": "Diplomat", "emoji": "🌳"},
            "strategist": {"min_score": 600, "title": "Strategist", "emoji": "🏆"}
        }
    
    def start_training_session(self, persona_id: str, scenario: Optional[str] = None) -> Dict:
        """Start a new training session with an AI persona"""
        
        if persona_id not in self.personas:
            raise ValueError(f"Unknown persona: {persona_id}")
        
        persona = self.personas[persona_id]
        
        # Generate opening statement
        opening = self._generate_opening_statement(persona, scenario)
        
        return {
            "session_id": f"training_{persona_id}_{random.randint(1000, 9999)}",
            "persona": persona,
            "opening_statement": opening,
            "turn_count": 0,
            "user_score": {
                "empathy": 0.5,
                "assertiveness": 0.5,
                "clarity": 0.5,
                "de_escalation": 0.5
            }
        }
    
    def generate_ai_response(
        self,
        persona_id: str,
        user_message: str,
        conversation_history: List[Dict],
        user_analysis: Dict
    ) -> Dict:
        """Generate AI persona response to user message"""
        
        persona = self.personas[persona_id]
        
        # Check if user triggered persona
        is_triggered = self._check_triggers(user_message, persona["triggers"])
        
        # Generate response based on persona style and user's message
        response_text = self._generate_persona_response(
            persona,
            user_message,
            user_analysis,
            is_triggered
        )
        
        # Analyze the AI response
        ai_analysis = {
            "text": response_text,
            "aggression_score": persona["aggression_baseline"] + (0.2 if is_triggered else 0),
            "passive_aggression_score": persona["passive_agg_baseline"],
            "is_triggered": is_triggered
        }
        
        # Score the user's message
        turn_score = self._score_user_turn(user_analysis, persona, is_triggered)
        
        return {
            "ai_response": response_text,
            "ai_analysis": ai_analysis,
            "turn_score": turn_score,
            "feedback": self._generate_feedback(turn_score, user_analysis),
            "tips": self._generate_tips(persona, user_analysis, is_triggered)
        }
    
    def _generate_opening_statement(self, persona: Dict, scenario: Optional[str]) -> str:
        """Generate opening statement for persona"""
        
        templates = {
            "toxic_boss": [
                "We need to talk about your performance. I'm seeing a lot of mistakes lately.",
                "I noticed you were late again this morning. This is becoming a pattern.",
                "The client complained about your work. This reflects poorly on the entire team."
            ],
            "defensive_partner": [
                "Why are you bringing this up now? You always wait until the worst time.",
                "I feel like you're attacking me. Can't we ever have a normal conversation?",
                "Here we go again. Every time I do something, it's wrong."
            ],
            "passive_colleague": [
                "Oh, about that project you asked me to help with... I've been really busy.",
                "Sure, I can help. I mean, I have my own deadlines, but whatever you need.",
                "Interesting approach you took there. Not how I would have done it, but okay."
            ],
            "angry_customer": [
                "This is unacceptable! I've been waiting for 3 days and nothing has been resolved!",
                "I want to speak to your manager. This is terrible service!",
                "I paid good money for this and you're telling me you can't help me?"
            ],
            "concerned_parent": [
                "You've seemed stressed lately. Are you eating properly? Getting enough sleep?",
                "I'm worried about you. You never call anymore. Is everything okay?",
                "I just want to make sure you're making good decisions. You know I care."
            ]
        }
        
        persona_type = persona["name"].lower().replace(" ", "_")
        if persona_type in templates:
            return random.choice(templates[persona_type])
        
        return "Let's discuss this situation."
    
    def _check_triggers(self, message: str, triggers: List[str]) -> bool:
        """Check if user message contains persona triggers"""
        
        message_lower = message.lower()
        return any(trigger in message_lower for trigger in triggers)
    
    def _generate_persona_response(
        self,
        persona: Dict,
        user_message: str,
        user_analysis: Dict,
        is_triggered: bool
    ) -> str:
        """Generate contextual response from AI persona"""
        
        style = persona["response_style"]
        
        # Base response templates by style
        responses = {
            "dismissive": {
                "calm": [
                    "I don't think you understand the situation.",
                    "That's not really how things work here.",
                    "I've been doing this longer than you."
                ],
                "triggered": [
                    "Now you're just making excuses.",
                    "That's exactly the kind of attitude I'm talking about.",
                    "If you can't handle this, maybe you're not right for this role."
                ]
            },
            "defensive": {
                "calm": [
                    "I feel like you're not hearing me.",
                    "Why does it always have to be about what I did wrong?",
                    "I'm trying my best here."
                ],
                "triggered": [
                    "There you go again, blaming me for everything!",
                    "You never acknowledge anything I do right!",
                    "Maybe if you actually listened to me for once!"
                ]
            },
            "passive_aggressive": {
                "calm": [
                    "Sure, whatever you think is best.",
                    "I guess I'll just do it your way then.",
                    "No, it's fine. Don't worry about it."
                ],
                "triggered": [
                    "Oh, I'm sorry my work isn't perfect like yours.",
                    "Must be nice to have all the answers.",
                    "I'll get right on that. Right after everything else I'm doing."
                ]
            },
            "aggressive": {
                "calm": [
                    "This is still not resolved. What are you going to do about it?",
                    "I expect better than this.",
                    "Time is money and you're wasting both."
                ],
                "triggered": [
                    "Are you even listening to me?!",
                    "This is ridiculous! I want someone who can actually help!",
                    "I'm done with excuses. Fix this NOW!"
                ]
            },
            "worried": {
                "calm": [
                    "I just want to understand what's going on.",
                    "You know I'm here for you, right?",
                    "I care about you and I'm concerned."
                ],
                "triggered": [
                    "Why won't you talk to me? I'm your parent!",
                    "You can't just shut me out like this.",
                    "Fine, if you don't want my help, I guess I'll stop trying."
                ]
            }
        }
        
        # Choose response based on trigger state
        mood = "triggered" if is_triggered else "calm"
        
        if style in responses:
            return random.choice(responses[style][mood])
        
        return "I'm not sure how to respond to that."
    
    def _score_user_turn(
        self,
        user_analysis: Dict,
        persona: Dict,
        is_triggered: bool
    ) -> Dict:
        """Score user's performance in this turn"""
        
        # Empathy score (based on "I" statements, understanding language)
        empathy = self._calculate_empathy_score_from_analysis(user_analysis)
        
        # Assertiveness (clear without aggression)
        assertiveness = self._calculate_assertiveness_from_analysis(user_analysis)
        
        # Clarity (specific, not vague)
        clarity = self._calculate_clarity_from_analysis(user_analysis)
        
        # De-escalation (reduced conflict from persona baseline)
        de_escalation = 1.0 - min(user_analysis.get("conflict_score", 0.5), 1.0)
        
        # Penalty if user triggered persona
        if is_triggered:
            empathy *= 0.7
            de_escalation *= 0.6
        
        # Calculate total points (0-100)
        total_points = int(
            empathy * 25 +
            assertiveness * 25 +
            clarity * 25 +
            de_escalation * 25
        )
        
        return {
            "empathy": round(empathy, 2),
            "assertiveness": round(assertiveness, 2),
            "clarity": round(clarity, 2),
            "de_escalation": round(de_escalation, 2),
            "total_points": total_points,
            "grade": self._get_grade(total_points)
        }
    
    def _calculate_empathy_score_from_analysis(self, analysis: Dict) -> float:
        """Calculate empathy from message analysis"""
        
        text = analysis.get("text", "").lower()
        
        # Empathy indicators
        empathy_words = ["understand", "feel", "hear", "see why", "appreciate", "recognize"]
        empathy_count = sum(1 for word in empathy_words if word in text)
        
        # I-statements bonus
        i_statements = text.count(" i ") + (1 if text.startswith("i ") else 0)
        
        # Aggression penalty
        aggression_penalty = analysis.get("aggression_score", 0)
        
        score = min((empathy_count * 0.2 + i_statements * 0.1 - aggression_penalty * 0.5), 1.0)
        
        return max(score, 0)
    
    def _calculate_assertiveness_from_analysis(self, analysis: Dict) -> float:
        """Calculate assertiveness score"""
        
        text = analysis.get("text", "").lower()
        
        # Clear requests/boundaries
        assertive_phrases = ["i need", "i want", "i expect", "i would like", "it's important"]
        assertiveness = sum(1 for phrase in assertive_phrases if phrase in text) * 0.3
        
        # Balance: Not too passive, not too aggressive
        aggression = analysis.get("aggression_score", 0)
        passive_agg = analysis.get("passive_aggression_score", 0)
        
        # Assertiveness is high when aggression and passive-agg are both low
        balance_score = 1.0 - aggression - passive_agg
        
        return min(assertiveness + balance_score * 0.5, 1.0)
    
    def _calculate_clarity_from_analysis(self, analysis: Dict) -> float:
        """Calculate message clarity"""
        
        text = analysis.get("text", "")
        
        # Specific examples
        specific_words = ["when", "specifically", "example", "yesterday", "last time"]
        has_specifics = any(word in text.lower() for word in specific_words)
        
        # Not too short, not too long
        optimal_length = 30 < len(text) < 150
        
        # No vague terms
        vague_terms = ["whatever", "stuff", "things", "maybe", "kind of", "sort of"]
        not_vague = not any(term in text.lower() for term in vague_terms)
        
        score = (
            (0.4 if has_specifics else 0) +
            (0.3 if optimal_length else 0) +
            (0.3 if not_vague else 0)
        )
        
        return score
    
    def _get_grade(self, points: int) -> str:
        """Convert points to letter grade"""
        
        if points >= 90:
            return "A"
        elif points >= 80:
            return "B"
        elif points >= 70:
            return "C"
        elif points >= 60:
            return "D"
        else:
            return "F"
    
    def _generate_feedback(self, turn_score: Dict, user_analysis: Dict) -> str:
        """Generate contextual feedback for user"""
        
        total = turn_score["total_points"]
        
        if total >= 80:
            return "Excellent response! You balanced empathy with assertiveness."
        elif total >= 60:
            return "Good attempt. Consider being more specific and empathetic."
        elif total >= 40:
            return "Room for improvement. Try using more 'I' statements and less blame."
        else:
            return "This approach escalated the conflict. Focus on understanding their perspective first."
    
    def _generate_tips(
        self,
        persona: Dict,
        user_analysis: Dict,
        is_triggered: bool
    ) -> List[str]:
        """Generate actionable tips for improvement"""
        
        tips = []
        
        # If triggered persona
        if is_triggered:
            tips.append(f"⚠️ You triggered {persona['name']}. Avoid words like: {', '.join(persona['triggers'][:3])}")
        
        # If high aggression
        if user_analysis.get("aggression_score", 0) > 0.5:
            tips.append("🔥 Lower aggression by removing 'you' accusations. Use 'I feel' statements.")
        
        # If passive aggressive
        if user_analysis.get("passive_aggression_score", 0) > 0.4:
            tips.append("💭 Be more direct. Say what you mean clearly.")
        
        # If too vague
        text = user_analysis.get("text", "")
        if len(text) < 20:
            tips.append("📝 Add specific examples to make your point clearer.")
        
        # Biases detected
        biases = user_analysis.get("bias_tags", [])
        if biases:
            tips.append(f"🧠 Cognitive bias detected: {biases[0].get('type')}. Be more objective.")
        
        # Always add persona-specific tip
        tips.append(self._get_persona_specific_tip(persona["name"]))
        
        return tips[:3]  # Max 3 tips
    
    def _get_persona_specific_tip(self, persona_name: str) -> str:
        """Get tip specific to persona type"""
        
        tips_map = {
            "Toxic Boss": "💼 With bosses: Acknowledge their concerns, then redirect to solutions.",
            "Defensive Partner": "💑 With defensive people: Start with validation before making requests.",
            "Passive-Aggressive Colleague": "🤝 With passive-aggressive people: Call out the behavior kindly and directly.",
            "Angry Customer": "😤 With angry people: Acknowledge emotion first, then problem-solve.",
            "Concerned Parent": "👪 With worried people: Reassure, then set boundaries."
        }
        
        return tips_map.get(persona_name, "💡 Stay calm and focused on the issue, not the person.")
    
    def calculate_user_level(self, total_points: int) -> Dict:
        """Calculate user's current level based on total points"""
        
        for level_id, level_data in sorted(
            self.level_thresholds.items(),
            key=lambda x: x[1]["min_score"],
            reverse=True
        ):
            if total_points >= level_data["min_score"]:
                return {
                    "level": level_id,
                    "title": level_data["title"],
                    "emoji": level_data["emoji"],
                    "points": total_points,
                    "next_level": self._get_next_level(level_id),
                    "progress": self._calculate_level_progress(total_points, level_id)
                }
        
        return {
            "level": "novice",
            "title": "Novice",
            "emoji": "🌱",
            "points": total_points,
            "next_level": "mediator",
            "progress": min(total_points / 100, 1.0)
        }
    
    def _get_next_level(self, current_level: str) -> Optional[str]:
        """Get next level name"""
        
        levels = ["novice", "mediator", "diplomat", "strategist"]
        current_idx = levels.index(current_level) if current_level in levels else 0
        
        if current_idx < len(levels) - 1:
            return levels[current_idx + 1]
        
        return None
    
    def _calculate_level_progress(self, points: int, current_level: str) -> float:
        """Calculate progress to next level"""
        
        current_min = self.level_thresholds[current_level]["min_score"]
        next_level_name = self._get_next_level(current_level)
        
        if not next_level_name:
            return 1.0
        
        next_min = self.level_thresholds[next_level_name]["min_score"]
        
        progress = (points - current_min) / (next_min - current_min)
        
        return max(0, min(progress, 1.0))
