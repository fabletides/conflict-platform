import { useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, TrendingUp, TrendingDown, AlertCircle, CheckCircle } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function RewriteLab() {
  const [activeTab, setActiveTab] = useState<'compare' | 'bridge'>('compare');
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-blue-50 py-12">
      <div className="max-w-6xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            🔬 Rewrite Lab
          </h1>
          <p className="text-xl text-gray-600">
            Improve your messages and find common ground
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8">
          <button
            onClick={() => setActiveTab('compare')}
            className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === 'compare'
                ? 'bg-green-600 text-white shadow-lg'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            📝 Message Comparison
          </button>
          <button
            onClick={() => setActiveTab('bridge')}
            className={`flex-1 px-6 py-3 rounded-lg font-medium transition-all ${
              activeTab === 'bridge'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            🌉 Bridge Generator
          </button>
        </div>

        {activeTab === 'compare' ? <CompareMode /> : <BridgeMode />}
      </div>
    </div>
  );
}

function CompareMode() {
  const [original, setOriginal] = useState('');
  const [improved, setImproved] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleCompare = async () => {
    if (!original.trim() || !improved.trim()) return;

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/api/rewrite/compare`, {
        original,
        improved
      });
      setResult(response.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Input Area */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Original Message</h3>
          <textarea
            value={original}
            onChange={(e) => setOriginal(e.target.value)}
            placeholder="Enter your original message..."
            rows={6}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
          />
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Improved Version</h3>
          <textarea
            value={improved}
            onChange={(e) => setImproved(e.target.value)}
            placeholder="Enter your improved version..."
            rows={6}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
          />
        </div>
      </div>

      <button
        onClick={handleCompare}
        disabled={loading || !original.trim() || !improved.trim()}
        className="w-full bg-green-600 text-white px-6 py-4 rounded-lg font-medium hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 text-lg"
      >
        {loading ? (
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
        ) : (
          <>
            <RefreshCw className="w-5 h-5" />
            Compare Messages
          </>
        )}
      </button>

      {/* Results */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Improvement Score */}
          <div className="bg-gradient-to-r from-green-500 to-blue-500 rounded-xl shadow-lg p-8 text-white text-center">
            <div className="text-6xl font-bold mb-2">
              {Math.round(result.improvement_percentage)}%
            </div>
            <div className="text-xl mb-4">Improvement</div>
            <div className="text-lg opacity-90">{result.grade}</div>
          </div>

          {/* Deltas */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <DeltaCard
              label="Aggression"
              value={result.deltas.aggression}
              isPositive={result.deltas.aggression > 0}
            />
            <DeltaCard
              label="Passive Agg"
              value={result.deltas.passive_aggression}
              isPositive={result.deltas.passive_aggression > 0}
            />
            <DeltaCard
              label="Conflict"
              value={result.deltas.conflict_score}
              isPositive={result.deltas.conflict_score > 0}
            />
            <DeltaCard
              label="Biases Fixed"
              value={result.deltas.bias_reduction}
              isPositive={result.deltas.bias_reduction > 0}
              isCount={true}
            />
          </div>

          {/* Improvements Made */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">✨ Improvements Made</h3>
            <div className="space-y-2">
              {result.improvements_made.map((improvement: string, idx: number) => (
                <div key={idx} className="flex items-start gap-2 text-gray-700">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span>{improvement}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Further Suggestions */}
          {result.further_suggestions.length > 0 && (
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">💡 Further Suggestions</h3>
              <div className="space-y-2">
                {result.further_suggestions.map((suggestion: string, idx: number) => (
                  <div key={idx} className="flex items-start gap-2 text-gray-700">
                    <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <span>{suggestion}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

function BridgeMode() {
  const [userContext, setUserContext] = useState('');
  const [opponentContext, setOpponentContext] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!userContext.trim() || !opponentContext.trim()) return;

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/api/rewrite/bridge`, {
        user_context: userContext,
        opponent_context: opponentContext
      });
      setResult(response.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Input */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Your Perspective</h3>
          <textarea
            value={userContext}
            onChange={(e) => setUserContext(e.target.value)}
            placeholder="Describe what you need or want from this situation..."
            rows={6}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Their Perspective</h3>
          <textarea
            value={opponentContext}
            onChange={(e) => setOpponentContext(e.target.value)}
            placeholder="Describe what they seem to need or want..."
            rows={6}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>
      </div>

      <button
        onClick={handleGenerate}
        disabled={loading || !userContext.trim() || !opponentContext.trim()}
        className="w-full bg-blue-600 text-white px-6 py-4 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 text-lg"
      >
        {loading ? (
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
        ) : (
          <>
            🌉 Generate Bridge Message
          </>
        )}
      </button>

      {/* Results */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Need Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-blue-50 rounded-xl p-6 border-2 border-blue-200">
              <div className="text-blue-700 font-medium mb-2">Your Need</div>
              <div className="text-gray-900 font-bold">{result.user_need}</div>
            </div>
            
            <div className="bg-purple-50 rounded-xl p-6 border-2 border-purple-200">
              <div className="text-purple-700 font-medium mb-2">Common Ground</div>
              <div className="text-gray-900 font-bold">{result.intersection}</div>
            </div>
            
            <div className="bg-green-50 rounded-xl p-6 border-2 border-green-200">
              <div className="text-green-700 font-medium mb-2">Their Need</div>
              <div className="text-gray-900 font-bold">{result.opponent_need}</div>
            </div>
          </div>

          {/* Bridge Message */}
          <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl shadow-lg p-8 text-white">
            <h3 className="text-2xl font-bold mb-4">🌉 Bridge Message</h3>
            <p className="text-lg leading-relaxed">{result.bridge_message}</p>
          </div>

          {/* Alternatives */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Alternative Approaches</h3>
            <div className="space-y-4">
              {result.alternatives.map((alt: any, idx: number) => (
                <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                  <div className="font-medium text-blue-600 mb-2">{alt.style}</div>
                  <p className="text-gray-700">{alt.message}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Explanation */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">How It Works</h3>
            <pre className="text-gray-700 whitespace-pre-wrap font-sans">{result.explanation}</pre>
            <div className="mt-4 text-sm text-gray-600">
              Framework: <span className="font-medium text-blue-600">{result.framework}</span>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function DeltaCard({ label, value, isPositive, isCount = false }: { 
  label: string; 
  value: number; 
  isPositive: boolean;
  isCount?: boolean;
}) {
  const displayValue = isCount ? value : Math.abs(value).toFixed(2);
  
  return (
    <div className={`bg-white rounded-xl shadow-lg p-4 border-2 ${
      isPositive ? 'border-green-200' : 'border-gray-200'
    }`}>
      <div className="text-sm text-gray-600 mb-1">{label}</div>
      <div className="flex items-center gap-2">
        {isPositive ? (
          <TrendingDown className="w-5 h-5 text-green-600" />
        ) : (
          <TrendingUp className="w-5 h-5 text-gray-400" />
        )}
        <span className={`text-xl font-bold ${
          isPositive ? 'text-green-600' : 'text-gray-600'
        }`}>
          {isPositive && !isCount ? '-' : ''}{displayValue}
        </span>
      </div>
    </div>
  );
}
