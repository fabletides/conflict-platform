import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Target, Zap, Award, ArrowRight, MessageSquare } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function TrainingMode() {
  const [personas, setPersonas] = useState<any[]>([]);
  const [selectedPersona, setSelectedPersona] = useState<any>(null);
  const [session, setSession] = useState<any>(null);
  const [conversation, setConversation] = useState<any[]>([]);
  const [userInput, setUserInput] = useState('');
  const [totalPoints, setTotalPoints] = useState(0);
  const [level, setLevel] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPersonas();
    loadLevel();
  }, []);

  const loadPersonas = async () => {
    try {
      const response = await axios.get("/api/training/personas");
      setPersonas(response.data.personas);
    } catch (err) {
      console.error("Failed to load personas", err);
    }
  };


  const loadLevel = async () => {
    const response = await axios.post(`${API_URL}/api/training/calculate-level?total_points=${totalPoints}`);
    setLevel(response.data);
  };

  const startSession = async (personaId: string) => {
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/api/training/start`, {
        persona_id: personaId
      });
      setSession(response.data);
      setConversation([{
        speaker: 'ai',
        text: response.data.opening_statement,
        analysis: {}
      }]);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!userInput.trim() || !session) return;

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/api/training/turn`, {
        session_id: session.session_id,
        persona_id: selectedPersona.id,
        user_message: userInput,
        conversation_history: conversation
      });

      // Add user message
      setConversation([...conversation, {
        speaker: 'user',
        text: userInput,
        analysis: response.data.user_analysis,
        score: response.data.turn_score,
        feedback: response.data.feedback,
        tips: response.data.tips
      }, {
        speaker: 'ai',
        text: response.data.ai_response,
        analysis: response.data.ai_analysis
      }]);

      // Update points
      const newPoints = totalPoints + response.data.turn_score.total_points;
      setTotalPoints(newPoints);
      
      // Reload level
      const levelResponse = await axios.post(`${API_URL}/api/training/calculate-level?total_points=${newPoints}`);
      setLevel(levelResponse.data);

      setUserInput('');
    } finally {
      setLoading(false);
    }
  };

  if (!selectedPersona) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 py-12">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              🎯 Training Mode
            </h1>
            <p className="text-xl text-gray-600">
              Practice conflict resolution with AI personas
            </p>
          </div>

          {/* Level Display */}
          {level && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-lg p-6 mb-8 border border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-5xl">{level.emoji}</div>
                  <div>
                    <div className="text-2xl font-bold text-gray-900">{level.title}</div>
                    <div className="text-gray-600">{level.points} points</div>
                  </div>
                </div>
                
                {level.next_level && (
                  <div className="text-right">
                    <div className="text-sm text-gray-600 mb-1">
                      Next: {level.next_level}
                    </div>
                    <div className="w-48 h-3 bg-gray-200 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-gradient-to-r from-purple-500 to-blue-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${level.progress * 100}%` }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Persona Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {personas.map((persona, idx) => (
              <motion.div
                key={persona.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                onClick={() => {
                  setSelectedPersona(persona);
                  startSession(persona.id);
                }}
                className="bg-white rounded-xl shadow-lg p-6 border-2 border-gray-200 hover:border-purple-500 hover:shadow-xl transition-all cursor-pointer group"
              >
                <div className="text-4xl mb-3">{persona.emoji}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-purple-600">
                  {persona.name}
                </h3>
                <p className="text-gray-600 text-sm mb-4">{persona.description}</p>
                <div className="flex items-center justify-between">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    persona.level === 'easy' ? 'bg-green-100 text-green-800' :
                    persona.level === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {persona.level.toUpperCase()}
                  </span>
                  <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-purple-600 group-hover:translate-x-1 transition-transform" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Training Session View
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setSelectedPersona(null);
                setSession(null);
                setConversation([]);
              }}
              className="text-gray-600 hover:text-gray-900"
            >
              ← Back
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl">{selectedPersona.emoji}</span>
                <h2 className="text-xl font-bold text-gray-900">{selectedPersona.name}</h2>
              </div>
              <p className="text-sm text-gray-600">Practice Session</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{totalPoints}</div>
              <div className="text-xs text-gray-600">Points</div>
            </div>
            <div className="text-3xl">{level?.emoji}</div>
          </div>
        </div>

        {/* Conversation */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6 max-h-96 overflow-y-auto">
          <AnimatePresence>
            {conversation.map((turn, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mb-4 ${turn.speaker === 'user' ? 'text-right' : 'text-left'}`}
              >
                <div className={`inline-block max-w-[80%] p-4 rounded-lg ${
                  turn.speaker === 'user'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}>
                  {turn.text}
                </div>
                
                {/* Score Display */}
                {turn.score && (
                  <div className="mt-2 inline-block max-w-[80%]">
                    <div className="bg-white border border-gray-200 rounded-lg p-3 text-left">
                      <div className="grid grid-cols-4 gap-2 mb-2">
                        <ScoreBadge label="Empathy" value={turn.score.empathy} />
                        <ScoreBadge label="Assert" value={turn.score.assertiveness} />
                        <ScoreBadge label="Clarity" value={turn.score.clarity} />
                        <ScoreBadge label="De-esc" value={turn.score.de_escalation} />
                      </div>
                      
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-lg">+{turn.score.total_points} pts</span>
                        <span className={`px-2 py-1 rounded text-sm font-medium ${
                          turn.score.grade.startsWith('A') ? 'bg-green-100 text-green-800' :
                          turn.score.grade.startsWith('B') ? 'bg-blue-100 text-blue-800' :
                          turn.score.grade.startsWith('C') ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {turn.score.grade}
                        </span>
                      </div>
                      
                      <div className="text-sm text-gray-700 mb-2">{turn.feedback}</div>
                      
                      {turn.tips && turn.tips.length > 0 && (
                        <div className="text-xs text-gray-600 space-y-1">
                          {turn.tips.map((tip: string, i: number) => (
                            <div key={i}>💡 {tip}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Input */}
        <div className="bg-white rounded-xl shadow-lg p-4">
          <textarea
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Type your response..."
            rows={3}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
          />
          <div className="flex justify-between items-center mt-3">
            <div className="text-sm text-gray-600">
              Press Enter to send, Shift+Enter for new line
            </div>
            <button
              onClick={sendMessage}
              disabled={loading || !userInput.trim()}
              className="bg-purple-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all flex items-center gap-2"
            >
              {loading ? 'Sending...' : (
                <>
                  <MessageSquare className="w-4 h-4" />
                  Send
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScoreBadge({ label, value }: { label: string; value: number }) {
  const percentage = Math.round(value * 100);
  const color = percentage >= 70 ? 'green' : percentage >= 50 ? 'yellow' : 'red';
  
  return (
    <div className="text-center">
      <div className={`text-xs font-medium mb-1 ${
        color === 'green' ? 'text-green-700' :
        color === 'yellow' ? 'text-yellow-700' :
        'text-red-700'
      }`}>
        {label}
      </div>
      <div className={`text-lg font-bold ${
        color === 'green' ? 'text-green-600' :
        color === 'yellow' ? 'text-yellow-600' :
        'text-red-600'
      }`}>
        {percentage}%
      </div>
    </div>
  );
}
