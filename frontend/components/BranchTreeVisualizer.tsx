import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GitBranch, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Zap } from 'lucide-react';
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface BranchTreeProps {
  sessionId: number;
}

export default function BranchTreeVisualizer({ sessionId }: BranchTreeProps) {
  const [tree, setTree] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);

  const loadTree = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/api/enhanced/branch-tree`, {
        session_id: sessionId,
        depth: 2
      });
      setTree(response.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionId) {
      loadTree();
    }
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Simulating conversation paths...</p>
        </div>
      </div>
    );
  }

  if (!tree) {
    return (
      <div className="text-center p-12">
        <button
          onClick={loadTree}
          className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-8 py-4 rounded-xl font-bold text-lg hover:shadow-2xl transform hover:scale-105 transition-all"
        >
          <GitBranch className="inline-block w-6 h-6 mr-2" />
          Generate Conflict Branch Tree
        </button>
        <p className="text-gray-600 mt-4">See how different responses lead to different outcomes</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 via-blue-600 to-indigo-600 rounded-2xl shadow-2xl p-8 text-white">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
            <GitBranch className="w-10 h-10" />
          </div>
          <div>
            <h2 className="text-3xl font-bold">Conflict Branch Tree</h2>
            <p className="text-blue-100 text-lg">Multi-Path Decision Simulator</p>
          </div>
        </div>
        
        <div className="bg-white bg-opacity-10 rounded-xl p-4 backdrop-blur-sm">
          <p className="text-lg">{tree.recommendation}</p>
        </div>
      </div>

      {/* Current State */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-xl shadow-lg p-6 border-4 border-gray-300"
      >
        <div className="text-center">
          <div className="text-sm text-gray-600 mb-2">Current Conflict State</div>
          <div className="text-4xl font-bold text-gray-900 mb-2">
            {(tree.current_state.conflict_score * 100).toFixed(0)}%
          </div>
          <div className="text-gray-600">{tree.current_state.turns} turns</div>
        </div>
      </motion.div>

      {/* Branches */}
      <div className="space-y-6">
        {tree.branches.map((branch: any, idx: number) => (
          <motion.div
            key={branch.branch_id}
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <BranchNode
              branch={branch}
              isSelected={selectedBranch === branch.branch_id}
              onSelect={() => setSelectedBranch(branch.branch_id === selectedBranch ? null : branch.branch_id)}
              rank={idx + 1}
            />
          </motion.div>
        ))}
      </div>

      {/* Legend */}
      <div className="bg-gray-50 rounded-xl p-6">
        <h3 className="font-bold text-gray-900 mb-3">How to Read This</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-start gap-2">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
            <div>
              <div className="font-medium">Green Path</div>
              <div className="text-gray-600">De-escalation likely</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Zap className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div>
              <div className="font-medium">Yellow Path</div>
              <div className="text-gray-600">Mixed outcome</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" />
            <div>
              <div className="font-medium">Red Path</div>
              <div className="text-gray-600">Escalation likely</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BranchNode({ branch, isSelected, onSelect, rank }: any) {
  const outcome = branch.final_outcome;
  const color = outcome.color;
  
  const colorClasses = {
    green: {
      border: 'border-green-500',
      bg: 'bg-green-50',
      text: 'text-green-700',
      icon: 'text-green-600'
    },
    yellow: {
      border: 'border-yellow-500',
      bg: 'bg-yellow-50',
      text: 'text-yellow-700',
      icon: 'text-yellow-600'
    },
    red: {
      border: 'border-red-500',
      bg: 'bg-red-50',
      text: 'text-red-700',
      icon: 'text-red-600'
    }
  };

  const classes = colorClasses[color] || colorClasses.yellow;

  return (
    <div
      onClick={onSelect}
      className={`cursor-pointer bg-white rounded-xl shadow-lg border-4 ${classes.border} hover:shadow-2xl transition-all ${
        isSelected ? 'ring-4 ring-purple-300 scale-102' : ''
      }`}
    >
      {/* User Response */}
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div className={`flex-shrink-0 w-12 h-12 rounded-xl ${classes.bg} flex items-center justify-center`}>
            <span className="text-2xl font-bold ${classes.text}">#{rank}</span>
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                Your Response Option
              </span>
              <span className={`px-3 py-1 ${classes.bg} ${classes.text} rounded-full text-sm font-medium`}>
                {outcome.outcome_label}
              </span>
            </div>
            
            <p className="text-gray-900 text-lg mb-3">{branch.user_response}</p>
            
            <div className="grid grid-cols-3 gap-3">
              <MetricBadge
                label="Aggression"
                value={branch.user_analysis.aggression}
                color={branch.user_analysis.aggression > 0.6 ? 'red' : branch.user_analysis.aggression > 0.3 ? 'yellow' : 'green'}
              />
              <MetricBadge
                label="Passive-Agg"
                value={branch.user_analysis.passive_aggression}
                color={branch.user_analysis.passive_aggression > 0.5 ? 'red' : branch.user_analysis.passive_aggression > 0.3 ? 'yellow' : 'green'}
              />
              <MetricBadge
                label="Conflict"
                value={branch.user_analysis.conflict_score}
                color={branch.user_analysis.conflict_score > 0.6 ? 'red' : branch.user_analysis.conflict_score > 0.3 ? 'yellow' : 'green'}
              />
            </div>
          </div>

          <div className="text-right">
            <div className="text-3xl font-bold ${classes.text} mb-1">
              {(outcome.resolution_probability * 100).toFixed(0)}%
            </div>
            <div className="text-sm text-gray-600">Resolution</div>
          </div>
        </div>
      </div>

      {/* Opponent Reactions */}
      <AnimatePresence>
        {isSelected && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t-4 ${classes.border} overflow-hidden"
          >
            <div className="p-6 space-y-4 bg-gray-50">
              <div className="flex items-center gap-2 mb-4">
                <TrendingDown className="w-5 h-5 text-gray-600" />
                <span className="font-bold text-gray-900">Predicted Opponent Reactions:</span>
              </div>
              
              {branch.opponent_responses.map((reaction: any, idx: number) => (
                <div
                  key={idx}
                  className="bg-white rounded-lg p-4 border-2 border-gray-200"
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
                      Scenario {idx + 1}
                    </span>
                    <span className="text-lg font-bold text-gray-700">
                      {(reaction.probability * 100).toFixed(0)}% likely
                    </span>
                  </div>
                  
                  <p className="text-gray-900 mb-3">{reaction.response_text}</p>
                  
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      {reaction.analysis.escalation_change > 0 ? (
                        <TrendingUp className="w-4 h-4 text-red-600" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-green-600" />
                      )}
                      <span className={`text-sm font-medium ${
                        reaction.analysis.escalation_change > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {reaction.analysis.escalation_change > 0 ? '+' : ''}
                        {(reaction.analysis.escalation_change * 100).toFixed(0)}% conflict
                      </span>
                    </div>
                    
                    <div className="text-sm text-gray-600">
                      Conflict: {(reaction.analysis.conflict_score * 100).toFixed(0)}%
                    </div>
                  </div>

                  {/* User Followup */}
                  {reaction.user_followup && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <div className="text-xs text-gray-600 mb-1">Then you might say:</div>
                      <p className="text-sm text-gray-700 italic">"{reaction.user_followup.text}"</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MetricBadge({ label, value, color }: { label: string; value: number; color: string }) {
  const percentage = Math.round(value * 100);
  
  const colorClasses = {
    green: 'bg-green-100 text-green-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    red: 'bg-red-100 text-red-800'
  };

  return (
    <div className={`${colorClasses[color]} rounded-lg p-2 text-center`}>
      <div className="text-xs font-medium mb-1">{label}</div>
      <div className="text-lg font-bold">{percentage}%</div>
    </div>
  );
}
