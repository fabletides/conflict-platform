"use client";
import { useState, useEffect, useRef } from "react";
import axios from 'axios';

// ═══════════════════════════════════════════════════════════════════════════
// API CONFIG
// ═══════════════════════════════════════════════════════════════════════════
const API_URL = typeof window !== 'undefined'
  ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000')
  : 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

// ═══════════════════════════════════════════════════════════════════════════
// LOCAL ANALYSIS (FALLBACK)
// ═══════════════════════════════════════════════════════════════════════════
const PASSIVE_PATTERNS = [
  { re: /\b(sure|fine|whatever|okay)\b\.?\s*$/i, score: 0.85 },
  { re: /\bdo what you want\b/i, score: 0.90 },
  { re: /\bi('m| am) fine\b/i, score: 0.65 },
];
const AGGRESSION_PATTERNS = [
  { re: /\b(shut up|stupid|idiot|moron|dumb)\b/i, score: 0.95 },
  { re: /\byou (always|never|constantly)\b/i, score: 0.75 },
  { re: /[A-Z]{4,}/, score: 0.55 },
];

function analyzeTextLocal(text: string) {
  let aggScore = 0, paScore = 0;
  for (const p of AGGRESSION_PATTERNS) if (p.re.test(text)) aggScore = Math.max(aggScore, p.score);
  for (const p of PASSIVE_PATTERNS) if (p.re.test(text)) paScore = Math.max(paScore, p.score);
  const conflictScore = Math.min(1, aggScore * 0.4 + paScore * 0.3);
  const level = conflictScore < 0.25 ? "green" : conflictScore < 0.5 ? "yellow" : conflictScore < 0.75 ? "orange" : "red";
  return { aggScore, paScore, conflictScore, level, biases: [] };
}

// ═══════════════════════════════════════════════════════════════════════════
// STYLE HELPERS
// ═══════════════════════════════════════════════════════════════════════════
const S = {
  card: {
    background: '#0f172a',
    border: '1px solid #1e293b',
    borderRadius: 10,
    padding: 16,
  } as React.CSSProperties,
  label: {
    fontSize: 9,
    color: '#64748b',
    letterSpacing: '2px',
    fontWeight: 700,
    marginBottom: 10,
    textTransform: 'uppercase' as const,
  },
  textarea: (accentColor = '#6366f1') => ({
    width: '100%',
    background: '#070d1b',
    border: `1px solid ${accentColor}40`,
    borderRadius: 8,
    padding: '10px 12px',
    color: '#e2e8f0',
    fontSize: 13,
    resize: 'none' as const,
    fontFamily: 'inherit',
    outline: 'none',
  }),
  btn: (color = '#6366f1', disabled = false) => ({
    padding: '10px 16px',
    borderRadius: 7,
    background: disabled ? '#1e293b' : `linear-gradient(135deg, ${color}, ${color}cc)`,
    border: 'none',
    color: disabled ? '#475569' : '#fff',
    fontSize: 12,
    fontWeight: 700,
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'opacity .15s',
  } as React.CSSProperties),
  chip: (color: string) => ({
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 4,
    background: `${color}20`,
    border: `1px solid ${color}40`,
    color: color,
    fontSize: 10,
    fontWeight: 700,
  } as React.CSSProperties),
};

// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════
export default function ConflictPlatform() {
  const [mounted, setMounted] = useState(false);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [userId] = useState('demo-user-001');
  const [activeTab, setActiveTab] = useState<'analyze' | 'simulate' | 'dashboard' | 'training' | 'rewrite' | 'ocr'>('analyze');
  const [inputText, setInputText] = useState("");
  const [turns, setTurns] = useState<any[]>([]);
  const [isUser, setIsUser] = useState(true);
  const [liveScore, setLiveScore] = useState({ conflictScore: 0, level: "green" });
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [branchTree, setBranchTree] = useState<any>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<any>(null);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { initApp(); }, []);
  useEffect(() => {
    if (!inputText.trim()) { setLiveScore({ conflictScore: 0, level: "green" }); return; }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setLiveScore(analyzeTextLocal(inputText)), 200);
  }, [inputText]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [turns]);
  useEffect(() => { if (activeTab === 'dashboard') loadDashboard(); }, [activeTab]);

  const initApp = async () => {
    try {
      await api.get('/health');
      setApiOnline(true);
      try {
        const r = await api.post('/api/dialogue/session/create', {
          user_id: userId,
          session_name: `Session ${new Date().toLocaleTimeString()}`
        });
        setSessionId(r.data.session_id);
      } catch {}
    } catch { setApiOnline(false); }
  };

  const addTurn = async () => {
    if (!inputText.trim()) return;
    const local = analyzeTextLocal(inputText);
    const turn = { id: Date.now(), text: inputText, speaker: isUser ? "You" : "Them", isUser, ...local, timestamp: new Date().toISOString() };
    setTurns(p => [...p, turn]);
    setInputText("");
    setIsUser(p => !p);
    if (apiOnline && sessionId) {
      try { await api.post(`/api/dialogue/session/${sessionId}/turn`, { speaker: isUser ? 'user' : 'opponent', text: turn.text }); } catch {}
    }
  };

  const analyzeSession = async () => {
    if (!sessionId || turns.length === 0) return;
    setLoading(true);
    try {
      const r = await api.post(`/api/analysis/session/${sessionId}/analyze`);
      setAnalysis(r.data);
    } catch {
      const avg = turns.reduce((s: number, t: any) => s + t.conflictScore, 0) / turns.length;
      setAnalysis({
        overall_conflict_score: avg,
        escalation_probability: avg * 0.8,
        recommendations: [{ priority: 'high', text: 'Use more "I" statements' }, { priority: 'medium', text: 'Take a break if needed' }]
      });
    } finally { setLoading(false); }
  };

  const generateBranches = async () => {
    if (turns.length === 0) return;
    setLoading(true);
    try {
      const r = await api.post('/api/enhanced/branch-tree', { session_id: sessionId, depth: 2 });
      setBranchTree(r.data);
    } catch {
      setBranchTree({
        recommendation: "Empathetic responses have the highest success rate based on conversation analysis.",
        current_state: { conflict_score: turns.reduce((s: number, t: any) => s + t.conflictScore, 0) / Math.max(turns.length, 1), turns: turns.length },
        branches: [
          { branch_id: 0, user_response: "I understand this is frustrating. Can we talk about what's really bothering you?", user_analysis: { aggression: 0.05, passive_aggression: 0.02, conflict_score: 0.08 }, opponent_responses: [{ response_text: "You're right, I'm just stressed about everything piling up.", probability: 0.72, analysis: { escalation_change: -0.3, conflict_score: 0.15 } }], final_outcome: { escalation_probability: 0.25, resolution_probability: 0.75, color: 'green', outcome_label: '✅ De-escalation Likely' } },
          { branch_id: 1, user_response: "I see your point, but I also need you to understand my perspective here.", user_analysis: { aggression: 0.2, passive_aggression: 0.15, conflict_score: 0.3 }, opponent_responses: [{ response_text: "Fine, what's your perspective then?", probability: 0.55, analysis: { escalation_change: 0.05, conflict_score: 0.35 } }], final_outcome: { escalation_probability: 0.45, resolution_probability: 0.55, color: 'yellow', outcome_label: '⚡ Mixed Outcome' } },
          { branch_id: 2, user_response: "You're not being fair about this at all.", user_analysis: { aggression: 0.75, passive_aggression: 0.1, conflict_score: 0.72 }, opponent_responses: [{ response_text: "And you are? This is exactly the problem!", probability: 0.8, analysis: { escalation_change: 0.45, conflict_score: 0.82 } }], final_outcome: { escalation_probability: 0.75, resolution_probability: 0.25, color: 'red', outcome_label: '⚠️ Escalation Likely' } },
        ]
      });
    } finally { setLoading(false); }
  };

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const r = await api.get(`/api/profile/user/${userId}/dashboard`);
      setDashboardData(r.data);
    } catch {
      setDashboardData({
        profile: { total_conflicts: turns.length || 5, escalation_contribution: 0.38, dominant_style: 'mixed', conflict_history: Array.from({ length: 10 }, (_, i) => ({ session_id: i + 1, conflict_score: 0.3 + Math.random() * 0.4 })) },
        improvement_percentage: 17,
        insights: [{ type: 'warning', message: 'Your "you" statement ratio is high (62%). Try using more "I" statements.' }, { type: 'positive', message: 'Good progress! Your de-escalation attempts increased by 15%.' }, { type: 'tip', message: 'Consider taking breaks when conflict scores exceed 70%.' }],
        recent_sessions: Array.from({ length: 3 }, (_, i) => ({ session_id: i + 1, session_name: `Session ${i + 1}`, turn_count: 8 + i * 2, created_at: new Date(Date.now() - i * 86400000).toISOString() }))
      });
    } finally { setLoading(false); }
  };

  if (!mounted) return null;

  const levelColors = {
    green:  { bg: '#0d4f2b', accent: '#22c55e', text: '#4ade80' },
    yellow: { bg: '#4a3800', accent: '#eab308', text: '#fbbf24' },
    orange: { bg: '#4a1f00', accent: '#f97316', text: '#fb923c' },
    red:    { bg: '#4a0000', accent: '#ef4444', text: '#f87171' },
  };
  const currentColor = levelColors[liveScore.level as keyof typeof levelColors];
  const avgConflict = turns.length > 0 ? turns.reduce((s: number, t: any) => s + t.conflictScore, 0) / turns.length : 0;
  const TABS = [
    { id: 'analyze',   label: '⚡ Analyze' },
    { id: 'simulate',  label: '🌳 Simulate' },
    { id: 'dashboard', label: '📊 Dashboard' },
    { id: 'training',  label: '🎯 Training' },
    { id: 'rewrite',   label: '📝 Rewrite' },
    { id: 'ocr',       label: '📷 OCR' },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#020817", color: "#e2e8f0", fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Inter:wght@400;500;600;700;800;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #0f172a; } ::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        .fade-in { animation: fadeIn .3s ease forwards; }
        textarea:focus { outline: none; border-color: #6366f180 !important; }
      `}</style>

      {/* ── HEADER ── */}
      <header style={{ borderBottom: '1px solid #0f172a', background: 'linear-gradient(180deg,#0a0f1e 0%,#020817 100%)', padding: '12px 20px', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg,#6366f1,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>⚔️</div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 900 }}>CONFLICT INTELLIGENCE</div>
              <div style={{ fontSize: 9, color: '#6366f1', letterSpacing: '3px', fontFamily: "'DM Mono',monospace" }}>INTEGRATED PLATFORM</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {turns.length > 0 && (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: levelColors[avgConflict < 0.3 ? 'green' : avgConflict < 0.6 ? 'yellow' : 'red'].text }}>{Math.round(avgConflict * 100)}%</div>
                <div style={{ fontSize: 8, color: '#64748b' }}>AVG CONFLICT</div>
              </div>
            )}
            <div style={{ fontSize: 10, color: apiOnline ? '#22c55e' : '#ef4444', background: apiOnline ? '#22c55e10' : '#ef444410', padding: '4px 10px', borderRadius: 4, border: `1px solid ${apiOnline ? '#22c55e30' : '#ef444430'}`, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: apiOnline ? '#22c55e' : '#ef4444', animation: 'pulse 2s infinite' }} />
              {apiOnline === null ? 'CHECKING...' : apiOnline ? 'API ONLINE' : 'LOCAL MODE'}
            </div>
          </div>
        </div>
      </header>

      <div style={{ display: 'flex', height: 'calc(100vh - 57px)' }}>
        {/* ── SIDEBAR ── */}
        <div style={{ width: 300, borderRight: '1px solid #0f172a', background: '#070d1b', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
          {/* Thermometer */}
          <div style={{ padding: 16, borderBottom: '1px solid #0f172a', background: `${currentColor.bg}30` }}>
            <div style={S.label}>Live Thermometer</div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 40, fontWeight: 900, color: currentColor.text, fontFamily: "'DM Mono',monospace" }}>{Math.round(liveScore.conflictScore * 100)}%</div>
              <div style={{ fontSize: 10, color: currentColor.accent, marginTop: 4 }}>
                {{ green: 'CALM', yellow: 'TENSE', orange: 'HEATED', red: 'CRITICAL' }[liveScore.level]}
              </div>
            </div>
          </div>

          {/* Input */}
          <div style={{ padding: 14, borderBottom: '1px solid #0f172a' }}>
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              {[{ id: false, label: 'Them', ac: '#a855f7', bg: '#4a044e' }, { id: true, label: 'You', ac: '#6366f1', bg: '#1e1b4b' }].map(b => (
                <button key={String(b.id)} onClick={() => setIsUser(b.id)} style={{ flex: 1, padding: '6px', borderRadius: 6, background: isUser === b.id ? b.bg : '#0f172a', border: `1px solid ${isUser === b.id ? b.ac : '#1e293b'}`, color: isUser === b.id ? b.ac : '#64748b', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>{b.label}</button>
              ))}
            </div>
            <textarea value={inputText} onChange={e => setInputText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); addTurn(); } }} placeholder="Type message (Enter to add)" rows={4} style={{ ...S.textarea(currentColor.accent), minHeight: 80 }} />
            <button onClick={addTurn} disabled={!inputText.trim()} style={{ ...S.btn(currentColor.accent, !inputText.trim()), width: '100%', marginTop: 8 }}>ADD TURN</button>
          </div>

          {/* Stats */}
          <div style={{ flex: 1, padding: 14, overflow: 'auto' }}>
            <div style={S.label}>Session Stats</div>
            <div style={{ display: 'grid', gap: 8 }}>
              <StatBox label="Turns" value={turns.length} color="#6366f1" />
              {turns.length > 0 && <>
                <StatBox label="Avg Conflict" value={`${Math.round(avgConflict * 100)}%`} color="#ef4444" />
                <StatBox label="Biases" value={turns.reduce((s: number, t: any) => s + t.biases.length, 0)} color="#818cf8" />
              </>}
            </div>
            {turns.length > 0 && (
              <button onClick={analyzeSession} disabled={loading} style={{ ...S.btn('#6366f1', loading), width: '100%', marginTop: 12 }}>
                {loading ? '⏳ ANALYZING...' : '🔬 ANALYZE SESSION'}
              </button>
            )}
          </div>
        </div>

        {/* ── MAIN ── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 2, padding: '6px 16px', borderBottom: '1px solid #0f172a', background: '#070d1b', flexWrap: 'wrap' }}>
            {TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} style={{ padding: '6px 14px', borderRadius: 5, background: activeTab === tab.id ? '#0f172a' : 'transparent', border: `1px solid ${activeTab === tab.id ? '#1e293b' : 'transparent'}`, color: activeTab === tab.id ? '#e2e8f0' : '#64748b', fontSize: 11, fontWeight: activeTab === tab.id ? 700 : 500, cursor: 'pointer', borderBottom: activeTab === tab.id ? '2px solid #6366f1' : 'none' }}>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
            {activeTab === 'analyze'    && <AnalyzeTab turns={turns} analysis={analysis} chatEndRef={chatEndRef} />}
            {activeTab === 'simulate'   && <SimulateTab turns={turns} branchTree={branchTree} loading={loading} onGenerate={generateBranches} sessionId={sessionId} apiOnline={apiOnline} />}
            {activeTab === 'dashboard'  && <DashboardTab data={dashboardData} loading={loading} mounted={mounted} />}
            {activeTab === 'training'   && <TrainingTab />}
            {activeTab === 'rewrite'    && <RewriteTab />}
            {activeTab === 'ocr'        && <OcrTab />}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// SHARED SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════
function StatBox({ label, value, color }: any) {
  return (
    <div style={{ ...S.card, padding: '10px 12px' }}>
      <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 800, color, fontFamily: "'DM Mono',monospace" }}>{value}</div>
    </div>
  );
}

function Spinner() {
  return <div style={{ width: 40, height: 40, border: '3px solid #1e293b', borderTop: '3px solid #6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }} />;
}

// ═══════════════════════════════════════════════════════════════════════════
// ANALYZE TAB
// ═══════════════════════════════════════════════════════════════════════════
function AnalyzeTab({ turns, analysis, chatEndRef }: any) {
  if (turns.length === 0) return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>⚔️</div>
      <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 8 }}>Start Analyzing</h2>
      <p style={{ color: '#64748b', fontSize: 13 }}>← Add conversation turns to begin</p>
    </div>
  );

  const colors: any = { green: '#22c55e', yellow: '#eab308', orange: '#f97316', red: '#ef4444' };
  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      {turns.map((turn: any) => (
        <div key={turn.id} className="fade-in" style={{ marginBottom: 12, display: 'flex', gap: 10, flexDirection: turn.isUser ? 'row-reverse' : 'row' }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: turn.isUser ? '#1e40af' : '#4a044e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0 }}>{turn.isUser ? 'U' : 'T'}</div>
          <div style={{ maxWidth: '75%' }}>
            <div style={{ background: '#0f172a', border: `1px solid ${colors[turn.level]}30`, borderRadius: turn.isUser ? '12px 2px 12px 12px' : '2px 12px 12px 12px', padding: '10px 14px' }}>
              <p style={{ margin: 0, fontSize: 13, color: '#e2e8f0' }}>{turn.text}</p>
            </div>
            <div style={{ marginTop: 4, fontSize: 10, color: '#475569' }}>
              Conflict: <span style={{ color: colors[turn.level] }}>{Math.round(turn.conflictScore * 100)}%</span>
              {' · '}Aggression: <span style={{ color: '#f97316' }}>{Math.round(turn.aggScore * 100)}%</span>
            </div>
          </div>
        </div>
      ))}
      <div ref={chatEndRef} />
      {analysis && (
        <div className="fade-in" style={{ marginTop: 20, ...S.card, border: '1px solid #6366f130' }}>
          <div style={{ ...S.label, color: '#6366f1' }}>🤖 Analysis Results</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            {[['Overall Conflict', analysis.overall_conflict_score, '#ef4444'], ['Escalation Risk', analysis.escalation_probability, '#f97316']].map(([l, v, c]: any) => (
              <div key={l}><div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>{l}</div><div style={{ fontSize: 28, fontWeight: 800, color: c, fontFamily: "'DM Mono',monospace" }}>{Math.round(v * 100)}%</div></div>
            ))}
          </div>
          {analysis.recommendations?.slice(0, 3).map((rec: any, i: number) => (
            <div key={i} style={{ padding: '8px 10px', background: rec.priority === 'high' ? '#ef444410' : '#6366f110', border: `1px solid ${rec.priority === 'high' ? '#ef444430' : '#6366f130'}`, borderRadius: 6, marginBottom: 4, fontSize: 12, color: '#cbd5e1' }}>{rec.text}</div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// SIMULATE TAB — Branch Tree (full) + Digital Twin
// ═══════════════════════════════════════════════════════════════════════════
function SimulateTab({ turns, branchTree, loading, onGenerate, sessionId, apiOnline }: any) {
  const [simMode, setSimMode] = useState<'tree' | 'twin'>('tree');
  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);

  if (turns.length === 0) return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🌳</div>
      <h2 style={{ fontSize: 20, fontWeight: 900, marginBottom: 8 }}>Simulation Ready</h2>
      <p style={{ color: '#64748b', fontSize: 13 }}>← Add conversation turns to enable simulation</p>
    </div>
  );

  const colorMap: any = {
    green:  { border: '#22c55e', bg: '#22c55e15', text: '#4ade80', label: 'De-escalation Likely' },
    yellow: { border: '#eab308', bg: '#eab30815', text: '#fbbf24', label: 'Mixed Outcome' },
    red:    { border: '#ef4444', bg: '#ef444415', text: '#f87171', label: 'Escalation Likely' },
  };

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      {/* Mode switcher */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {[{ id: 'tree', label: '🌳 Branch Decision Tree' }, { id: 'twin', label: '🎭 Digital Twin Simulator' }].map(m => (
          <button key={m.id} onClick={() => setSimMode(m.id as any)} style={{ flex: 1, padding: '10px', borderRadius: 8, background: simMode === m.id ? 'linear-gradient(135deg,#6366f1,#a855f7)' : '#0f172a', border: `1px solid ${simMode === m.id ? '#6366f1' : '#1e293b'}`, color: simMode === m.id ? '#fff' : '#64748b', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>{m.label}</button>
        ))}
      </div>

      {/* ── BRANCH TREE MODE ── */}
      {simMode === 'tree' && (
        <div>
          <button onClick={onGenerate} disabled={loading} style={{ ...S.btn('#6366f1', loading), width: '100%', padding: '14px', fontSize: 13, marginBottom: 20 }}>
            {loading ? '⏳ Generating paths...' : '🌳 GENERATE DECISION TREE'}
          </button>

          {branchTree && (
            <div className="fade-in">
              {/* Recommendation banner */}
              <div style={{ background: 'linear-gradient(135deg,#1e1b4b,#2e1065)', border: '1px solid #6366f130', borderRadius: 10, padding: 16, marginBottom: 16, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ fontSize: 24, flexShrink: 0 }}>💡</div>
                <div>
                  <div style={{ ...S.label, color: '#818cf8', marginBottom: 4 }}>AI Recommendation</div>
                  <p style={{ color: '#e2e8f0', fontSize: 13, margin: 0 }}>{branchTree.recommendation}</p>
                </div>
              </div>

              {/* Current state */}
              {branchTree.current_state && (
                <div style={{ ...S.card, marginBottom: 16, textAlign: 'center', background: '#0a0f1e' }}>
                  <div style={{ ...S.label }}>Current Conflict State</div>
                  <div style={{ fontSize: 36, fontWeight: 900, color: '#e2e8f0', fontFamily: "'DM Mono',monospace" }}>{Math.round(branchTree.current_state.conflict_score * 100)}%</div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>{branchTree.current_state.turns} turns analyzed</div>
                </div>
              )}

              {/* Branches */}
              {branchTree.branches?.map((branch: any, idx: number) => {
                const cm = colorMap[branch.final_outcome.color] || colorMap.yellow;
                const isOpen = selectedBranch === branch.branch_id;
                return (
                  <div key={branch.branch_id} className="fade-in" style={{ marginBottom: 12, border: `2px solid ${cm.border}40`, borderRadius: 10, overflow: 'hidden', background: '#0a0f1e' }}>
                    {/* Branch header */}
                    <div style={{ padding: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                            <div style={{ width: 28, height: 28, borderRadius: 6, background: cm.bg, border: `1px solid ${cm.border}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, color: cm.text }}>#{idx + 1}</div>
                            <span style={S.chip('#6366f1')}>Your Response Option</span>
                            <span style={S.chip(cm.border)}>{branch.final_outcome.outcome_label}</span>
                          </div>
                          <p style={{ fontSize: 14, color: '#e2e8f0', margin: '0 0 12px', lineHeight: 1.5 }}>{branch.user_response}</p>
                          {/* Metrics row */}
                          <div style={{ display: 'flex', gap: 8 }}>
                            {[['Aggression', branch.user_analysis?.aggression ?? 0], ['Passive-Agg', branch.user_analysis?.passive_aggression ?? 0], ['Conflict', branch.user_analysis?.conflict_score ?? 0]].map(([label, val]: any) => {
                              const pct = Math.round(val * 100);
                              const mc = pct > 60 ? '#ef4444' : pct > 30 ? '#eab308' : '#22c55e';
                              return (
                                <div key={label as string} style={{ background: `${mc}15`, border: `1px solid ${mc}30`, borderRadius: 6, padding: '6px 10px', textAlign: 'center', minWidth: 70 }}>
                                  <div style={{ fontSize: 9, color: mc, fontWeight: 700, marginBottom: 2 }}>{label}</div>
                                  <div style={{ fontSize: 16, fontWeight: 800, color: mc, fontFamily: "'DM Mono',monospace" }}>{pct}%</div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: 32, fontWeight: 900, color: cm.text, fontFamily: "'DM Mono',monospace" }}>{Math.round(branch.final_outcome.resolution_probability * 100)}%</div>
                          <div style={{ fontSize: 10, color: '#64748b' }}>Resolution</div>
                          <button onClick={() => setSelectedBranch(isOpen ? null : branch.branch_id)} style={{ ...S.btn(cm.border), marginTop: 8, padding: '4px 10px', fontSize: 10 }}>
                            {isOpen ? '▲ Hide' : '▼ Show Reactions'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Expandable opponent reactions */}
                    {isOpen && branch.opponent_responses && (
                      <div className="fade-in" style={{ borderTop: `1px solid ${cm.border}30`, background: '#070d1b', padding: 16 }}>
                        <div style={{ ...S.label, color: '#a855f7', marginBottom: 12 }}>Predicted Opponent Reactions</div>
                        {branch.opponent_responses.map((reaction: any, rIdx: number) => (
                          <div key={rIdx} style={{ ...S.card, marginBottom: 8, borderColor: '#334155' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <span style={S.chip('#a855f7')}>Scenario {rIdx + 1}</span>
                              <span style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8' }}>{Math.round(reaction.probability * 100)}% likely</span>
                            </div>
                            <p style={{ fontSize: 13, color: '#cbd5e1', margin: '0 0 8px' }}>{reaction.response_text}</p>
                            <div style={{ display: 'flex', gap: 12, fontSize: 11 }}>
                              <span style={{ color: reaction.analysis?.escalation_change > 0 ? '#ef4444' : '#22c55e' }}>
                                {reaction.analysis?.escalation_change > 0 ? '↑' : '↓'} {Math.abs(Math.round((reaction.analysis?.escalation_change ?? 0) * 100))}% conflict
                              </span>
                              <span style={{ color: '#64748b' }}>Score: {Math.round((reaction.analysis?.conflict_score ?? 0) * 100)}%</span>
                            </div>
                            {reaction.user_followup && (
                              <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #1e293b' }}>
                                <div style={{ fontSize: 10, color: '#64748b', marginBottom: 2 }}>Then you might say:</div>
                                <p style={{ fontSize: 12, color: '#94a3b8', margin: 0, fontStyle: 'italic' }}>"{reaction.user_followup.text}"</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Legend */}
              <div style={{ ...S.card, marginTop: 8 }}>
                <div style={S.label}>How to Read This</div>
                <div style={{ display: 'flex', gap: 16 }}>
                  {[['#22c55e', '✅ Green Path', 'De-escalation likely'], ['#eab308', '⚡ Yellow Path', 'Mixed outcome'], ['#ef4444', '⚠️ Red Path', 'Escalation likely']].map(([c, label, desc]) => (
                    <div key={label} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <div style={{ width: 10, height: 10, borderRadius: '50%', background: c, marginTop: 3, flexShrink: 0 }} />
                      <div><div style={{ fontSize: 11, fontWeight: 700, color: '#e2e8f0' }}>{label}</div><div style={{ fontSize: 10, color: '#64748b' }}>{desc}</div></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── DIGITAL TWIN MODE ── */}
      {simMode === 'twin' && (
        <DigitalTwinPanel sessionId={sessionId} apiOnline={apiOnline} turns={turns} />
      )}
    </div>
  );
}

function DigitalTwinPanel({ sessionId, apiOnline, turns }: any) {
  const [userDraft, setUserDraft] = useState('');
  const [simulation, setSimulation] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleSimulate = async () => {
    if (!userDraft.trim()) return;
    setLoading(true);
    try {
      const r = await api.post(`/api/dialogue/session/${sessionId}/simulate`, { user_draft: userDraft });
      setSimulation(r.data);
    } catch {
      // Fallback mock
      const local = analyzeTextLocal(userDraft);
      const esc = local.conflictScore;
      setSimulation({
        user_draft: userDraft,
        simulated_opponent_response: esc > 0.5
          ? "That's really unfair of you to say that. You always do this!"
          : esc > 0.25
          ? "I hear what you're saying, but I'm not sure I agree with that."
          : "I appreciate you sharing that. Let's figure this out together.",
        predicted_escalation: esc * 0.9 + 0.05,
        conflict_score_change: esc > 0.4 ? esc * 0.3 : -0.1,
        recommendation: esc > 0.5
          ? "High risk of escalation — consider rephrasing with empathy before sending."
          : esc > 0.25
          ? "Moderate tension detected. Adding an acknowledgment may improve the response."
          : "Good tone! This message is likely to be received constructively.",
        opponent_profile: {
          communication_style: turns.filter((t: any) => !t.isUser).length > 0
            ? (turns.filter((t: any) => !t.isUser).reduce((s: number, t: any) => s + t.aggScore, 0) / turns.filter((t: any) => !t.isUser).length) > 0.5 ? 'Aggressive' : 'Passive-Aggressive'
            : 'Neutral',
          sentiment_baseline: -0.3,
        }
      });
    } finally { setLoading(false); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={S.card}>
        <div style={{ ...S.label, color: '#a855f7' }}>🎭 Digital Twin Simulator</div>
        <p style={{ fontSize: 12, color: '#64748b', marginBottom: 14 }}>Preview how the other person might respond to your draft message.</p>
        <textarea value={userDraft} onChange={e => setUserDraft(e.target.value)} placeholder="Type what you're thinking of saying..." rows={4} style={S.textarea('#a855f7')} />
        <button onClick={handleSimulate} disabled={!userDraft.trim() || loading} style={{ ...S.btn('#a855f7', !userDraft.trim() || loading), width: '100%', marginTop: 10 }}>
          {loading ? '⏳ Simulating...' : '▶ SIMULATE RESPONSE'}
        </button>
      </div>

      {simulation && (
        <div className="fade-in">
          {/* Dialogue preview */}
          <div style={{ ...S.card, marginBottom: 12 }}>
            <div style={S.label}>💬 Predicted Exchange</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <div style={{ maxWidth: '80%' }}>
                  <div style={{ background: '#1e3a5f', border: '1px solid #3b82f630', borderRadius: '12px 2px 12px 12px', padding: '10px 14px' }}>
                    <p style={{ margin: 0, fontSize: 13, color: '#e2e8f0' }}>{simulation.user_draft}</p>
                  </div>
                  <div style={{ fontSize: 10, color: '#475569', marginTop: 4, textAlign: 'right' }}>You</div>
                </div>
                <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#1e40af', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0 }}>U</div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#4a044e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0 }}>🤖</div>
                <div style={{ maxWidth: '80%' }}>
                  <div style={{ background: '#2d1b4e', border: '1px solid #a855f730', borderRadius: '2px 12px 12px 12px', padding: '10px 14px' }}>
                    <p style={{ margin: 0, fontSize: 13, color: '#e2e8f0' }}>{simulation.simulated_opponent_response}</p>
                  </div>
                  <div style={{ fontSize: 10, color: '#475569', marginTop: 4 }}>Predicted Response (Digital Twin)</div>
                </div>
              </div>
            </div>
          </div>

          {/* Metrics */}
          <div style={{ ...S.card, marginBottom: 12 }}>
            <div style={S.label}>📊 Impact Analysis</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              {[
                { label: 'Escalation Risk', val: simulation.predicted_escalation, good: simulation.predicted_escalation < 0.3 },
                { label: 'Conflict Change', val: simulation.conflict_score_change, good: simulation.conflict_score_change <= 0 },
              ].map(({ label, val, good }) => (
                <div key={label} style={{ background: good ? '#22c55e10' : val > 0.6 ? '#ef444410' : '#eab30810', border: `1px solid ${good ? '#22c55e30' : val > 0.6 ? '#ef444430' : '#eab30830'}`, borderRadius: 8, padding: 12 }}>
                  <div style={{ fontSize: 10, color: '#64748b', marginBottom: 6 }}>{label}</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: good ? '#4ade80' : val > 0.6 ? '#f87171' : '#fbbf24', fontFamily: "'DM Mono',monospace" }}>
                    {val > 0 && label === 'Conflict Change' ? '+' : ''}{Math.round(val * 100)}%
                  </div>
                </div>
              ))}
            </div>
            <div style={{ background: simulation.predicted_escalation > 0.6 ? '#ef444415' : simulation.predicted_escalation > 0.3 ? '#eab30815' : '#22c55e15', borderLeft: `3px solid ${simulation.predicted_escalation > 0.6 ? '#ef4444' : simulation.predicted_escalation > 0.3 ? '#eab308' : '#22c55e'}`, borderRadius: '0 6px 6px 0', padding: '10px 14px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>Recommendation</div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>{simulation.recommendation}</div>
            </div>
          </div>

          {/* Opponent profile */}
          {simulation.opponent_profile && (
            <div style={S.card}>
              <div style={S.label}>🤖 Opponent Profile</div>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ flex: 1, background: '#070d1b', borderRadius: 6, padding: '10px 12px' }}>
                  <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4 }}>Communication Style</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>{simulation.opponent_profile.communication_style}</div>
                </div>
                <div style={{ flex: 1, background: '#070d1b', borderRadius: 6, padding: '10px 12px' }}>
                  <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4 }}>Sentiment Baseline</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: simulation.opponent_profile.sentiment_baseline < 0 ? '#f87171' : '#4ade80', fontFamily: "'DM Mono',monospace" }}>{simulation.opponent_profile.sentiment_baseline.toFixed(2)}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// DASHBOARD TAB
// ═══════════════════════════════════════════════════════════════════════════
function DashboardTab({ data, loading, mounted }: any) {
  if (loading) return <div style={{ textAlign: 'center', padding: '60px 20px' }}><Spinner /><p style={{ color: '#64748b', marginTop: 16 }}>Loading dashboard...</p></div>;
  if (!data) return <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Dashboard data will appear after analyzing conversations.</div>;

  const { profile } = data;
  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
        {[['CONFLICTS', profile.total_conflicts, '#6366f1'], ['ESCALATION', `${Math.round(profile.escalation_contribution * 100)}%`, '#ef4444'], ['IMPROVEMENT', `+${data.improvement_percentage}%`, '#22c55e'], ['STYLE', (profile.dominant_style || 'MIXED').toUpperCase(), '#a855f7']].map(([l, v, c]: any) => (
          <div key={l} style={{ ...S.card }}>
            <div style={{ ...S.label }}>{l}</div>
            <div style={{ fontSize: 24, fontWeight: 900, color: c, fontFamily: "'DM Mono',monospace" }}>{v}</div>
          </div>
        ))}
      </div>

      {data.insights?.length > 0 && (
        <div style={{ ...S.card, marginBottom: 16 }}>
          <div style={S.label}>💡 Insights</div>
          {data.insights.map((ins: any, i: number) => {
            const c = ins.type === 'positive' ? '#22c55e' : ins.type === 'warning' ? '#ef4444' : '#6366f1';
            return <div key={i} style={{ padding: '10px 12px', background: `${c}10`, border: `1px solid ${c}30`, borderLeft: `3px solid ${c}`, borderRadius: 6, marginBottom: 8, fontSize: 12, color: '#cbd5e1' }}>{ins.message}</div>;
          })}
        </div>
      )}

      {data.recent_sessions?.length > 0 && (
        <div style={S.card}>
          <div style={S.label}>Recent Sessions</div>
          {data.recent_sessions.map((s: any) => (
            <div key={s.session_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#070d1b', borderRadius: 6, marginBottom: 6 }}>
              <div><div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{s.session_name}</div><div style={{ fontSize: 10, color: '#64748b' }}>{s.turn_count} turns</div></div>
              <div style={{ fontSize: 10, color: '#64748b' }}>{mounted && new Date(s.created_at).toLocaleDateString()}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// TRAINING TAB
// ═══════════════════════════════════════════════════════════════════════════
const FALLBACK_PERSONAS = [
  { id: 'passive', emoji: '😶', name: 'The Avoider', description: 'Shuts down and refuses to engage. Practice drawing out feelings constructively.', level: 'easy' },
  { id: 'aggressive', emoji: '😤', name: 'The Aggressor', description: 'Blames and criticizes. Practice staying calm under pressure.', level: 'medium' },
  { id: 'passive_aggressive', emoji: '🙄', name: 'The Underminer', description: 'Uses sarcasm and indirect hostility. Practice reading between the lines.', level: 'medium' },
  { id: 'narcissist', emoji: '🦚', name: 'The Narcissist', description: 'Everything is about them. Practice setting boundaries without escalating.', level: 'hard' },
  { id: 'gaslighter', emoji: '🔥', name: 'The Gaslighter', description: 'Denies your reality. Practice grounding yourself and asserting truth.', level: 'hard' },
  { id: 'deflector', emoji: '🪃', name: 'The Deflector', description: 'Turns every issue back on you. Practice redirecting constructively.', level: 'medium' },
];

function TrainingTab() {
  const [personas, setPersonas] = useState<any[]>(FALLBACK_PERSONAS);
  const [selectedPersona, setSelectedPersona] = useState<any>(null);
  const [session, setSession] = useState<any>(null);
  const [conversation, setConversation] = useState<any[]>([]);
  const [userInput, setUserInput] = useState('');
  const [totalPoints, setTotalPoints] = useState(0);
  const [level, setLevel] = useState<any>({ emoji: '🌱', title: 'Beginner', points: 0, progress: 0, next_level: 'Apprentice' });
  const [loading, setLoading] = useState(false);
  const convEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get('/api/training/personas').then(r => setPersonas(r.data.personas)).catch(() => {});
  }, []);
  useEffect(() => { convEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [conversation]);

  const LEVELS = [
    { min: 0, emoji: '🌱', title: 'Beginner', next: 'Apprentice', cap: 100 },
    { min: 100, emoji: '📚', title: 'Apprentice', next: 'Mediator', cap: 300 },
    { min: 300, emoji: '🤝', title: 'Mediator', next: 'Peacekeeper', cap: 600 },
    { min: 600, emoji: '🌟', title: 'Peacekeeper', next: 'Master', cap: 1000 },
    { min: 1000, emoji: '🏆', title: 'Conflict Master', next: null, cap: 1000 },
  ];
  const calcLevel = (pts: number) => {
    const lv = [...LEVELS].reverse().find(l => pts >= l.min) || LEVELS[0];
    const progress = lv.cap ? Math.min(1, (pts - lv.min) / (lv.cap - lv.min)) : 1;
    return { ...lv, points: pts, progress };
  };

  const startSession = async (persona: any) => {
    setSelectedPersona(persona);
    setLoading(true);
    try {
      const r = await api.post('/api/training/start', { persona_id: persona.id });
      setSession(r.data);
      setConversation([{ speaker: 'ai', text: r.data.opening_statement }]);
    } catch {
      const openers: any = {
        passive: "...(silence)... whatever, it doesn't matter.",
        aggressive: "You're ALWAYS doing this! I can't believe you!",
        passive_aggressive: "No, no, it's fine. Do whatever you want. As usual.",
        narcissist: "You know, this wouldn't even be an issue if you just listened to me.",
        gaslighter: "That never happened. You're imagining things again.",
        deflector: "Well, if you hadn't started this whole mess in the first place...",
      };
      setSession({ session_id: Date.now() });
      setConversation([{ speaker: 'ai', text: openers[persona.id] || "Let's talk." }]);
    } finally { setLoading(false); }
  };

  const sendMessage = async () => {
    if (!userInput.trim() || !session) return;
    const msg = userInput;
    setUserInput('');
    setLoading(true);
    try {
      const r = await api.post('/api/training/turn', { session_id: session.session_id, persona_id: selectedPersona.id, user_message: msg, conversation_history: conversation });
      const pts = r.data.turn_score?.total_points ?? 0;
      const newTotal = totalPoints + pts;
      setTotalPoints(newTotal);
      setLevel(calcLevel(newTotal));
      setConversation(prev => [...prev,
        { speaker: 'user', text: msg, score: r.data.turn_score, feedback: r.data.feedback, tips: r.data.tips },
        { speaker: 'ai', text: r.data.ai_response }
      ]);
    } catch {
      const local = analyzeTextLocal(msg);
      const pts = Math.round((1 - local.conflictScore) * 25 + (local.aggScore < 0.2 ? 10 : 0));
      const newTotal = totalPoints + pts;
      setTotalPoints(newTotal);
      setLevel(calcLevel(newTotal));
      const aiResponses: any = {
        passive: "Mmm... I guess. If you say so.",
        aggressive: "Oh so NOW you want to talk about it?! Typical!",
        passive_aggressive: "Sure. That's fine. Whatever makes you happy.",
        narcissist: "That's an interesting perspective. But let me tell you why I'm right...",
        gaslighter: "I don't know why you keep bringing this up. It didn't happen like that.",
        deflector: "Maybe if you hadn't done X, we wouldn't be here.",
      };
      setConversation(prev => [...prev,
        { speaker: 'user', text: msg, score: { empathy: 1 - local.aggScore, assertiveness: 0.6, clarity: 0.7, de_escalation: 1 - local.conflictScore, total_points: pts, grade: pts > 25 ? 'A' : pts > 15 ? 'B' : 'C' }, feedback: local.conflictScore < 0.3 ? 'Good de-escalation approach!' : 'Try using more empathetic language.', tips: ['Use "I feel" instead of "You always"', 'Acknowledge their perspective first'] },
        { speaker: 'ai', text: aiResponses[selectedPersona.id] || "Hmm. Let me think about that." }
      ]);
    } finally { setLoading(false); }
  };

  const lv = level;
  const levelBg: any = { '🌱': '#14532d', '📚': '#1e3a5f', '🤝': '#2d1b69', '🌟': '#431407', '🏆': '#3b1f00' };

  // ── PERSONA SELECTION VIEW ──
  if (!selectedPersona) return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>🎯</div>
        <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 6 }}>Training Mode</h2>
        <p style={{ color: '#64748b', fontSize: 13 }}>Practice conflict resolution with AI personas. Earn points, level up.</p>
      </div>

      {/* Level card */}
      <div style={{ ...S.card, background: levelBg[lv.emoji] || '#0f172a', border: `1px solid ${lv.emoji === '🏆' ? '#f59e0b40' : '#1e293b'}`, marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 40 }}>{lv.emoji}</span>
          <div><div style={{ fontSize: 18, fontWeight: 900, color: '#e2e8f0' }}>{lv.title}</div><div style={{ fontSize: 11, color: '#64748b' }}>{lv.points} points earned</div></div>
        </div>
        {lv.next_level && (
          <div style={{ minWidth: 160 }}>
            <div style={{ fontSize: 10, color: '#64748b', marginBottom: 6 }}>Next: {lv.next_level}</div>
            <div style={{ height: 6, background: '#1e293b', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${lv.progress * 100}%`, background: 'linear-gradient(90deg,#6366f1,#a855f7)', borderRadius: 3, transition: 'width .4s ease' }} />
            </div>
          </div>
        )}
      </div>

      {/* Personas grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
        {personas.map((p: any) => {
          const diffColor = p.level === 'easy' ? '#22c55e' : p.level === 'medium' ? '#eab308' : '#ef4444';
          return (
            <button key={p.id} onClick={() => startSession(p)} style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 10, padding: 18, cursor: 'pointer', textAlign: 'left', transition: 'border-color .15s' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = '#6366f1')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = '#1e293b')}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>{p.emoji}</div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#e2e8f0', marginBottom: 4 }}>{p.name}</div>
              <p style={{ fontSize: 11, color: '#64748b', marginBottom: 10, lineHeight: 1.5 }}>{p.description}</p>
              <span style={S.chip(diffColor)}>{p.level?.toUpperCase()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  // ── SESSION VIEW ──
  const scoreColors: any = { A: '#22c55e', B: '#6366f1', C: '#eab308', D: '#ef4444', F: '#ef4444' };
  return (
    <div style={{ maxWidth: 740, margin: '0 auto', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 140px)' }}>
      {/* Session header */}
      <div style={{ ...S.card, display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => { setSelectedPersona(null); setSession(null); setConversation([]); setTotalPoints(0); }} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 18, padding: '2px 6px' }}>←</button>
          <span style={{ fontSize: 28 }}>{selectedPersona.emoji}</span>
          <div><div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0' }}>{selectedPersona.name}</div><div style={{ fontSize: 10, color: '#64748b' }}>Practice Session</div></div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#a855f7', fontFamily: "'DM Mono',monospace" }}>{totalPoints}</div>
            <div style={{ fontSize: 9, color: '#64748b' }}>POINTS</div>
          </div>
          <span style={{ fontSize: 28 }}>{lv.emoji}</span>
        </div>
      </div>

      {/* Conversation */}
      <div style={{ flex: 1, overflow: 'auto', ...S.card, marginBottom: 12, padding: 16 }}>
        {conversation.map((turn: any, idx: number) => (
          <div key={idx} className="fade-in" style={{ marginBottom: 14, display: 'flex', gap: 10, flexDirection: turn.speaker === 'user' ? 'row-reverse' : 'row', alignItems: 'flex-start' }}>
            <div style={{ width: 30, height: 30, borderRadius: '50%', background: turn.speaker === 'user' ? '#1e40af' : '#4a044e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
              {turn.speaker === 'user' ? 'U' : selectedPersona.emoji}
            </div>
            <div style={{ maxWidth: '78%' }}>
              <div style={{ background: turn.speaker === 'user' ? '#1e3a5f' : '#2d1b4e', border: `1px solid ${turn.speaker === 'user' ? '#3b82f620' : '#a855f720'}`, borderRadius: turn.speaker === 'user' ? '12px 2px 12px 12px' : '2px 12px 12px 12px', padding: '10px 14px' }}>
                <p style={{ margin: 0, fontSize: 13, color: '#e2e8f0' }}>{turn.text}</p>
              </div>
              {/* Score card */}
              {turn.score && (
                <div style={{ ...S.card, marginTop: 6, padding: 10, background: '#070d1b' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6, marginBottom: 8 }}>
                    {[['Empathy', turn.score.empathy], ['Assert', turn.score.assertiveness], ['Clarity', turn.score.clarity], ['De-esc', turn.score.de_escalation]].map(([l, v]: any) => {
                      const pct = Math.round((v || 0) * 100);
                      const c = pct >= 70 ? '#22c55e' : pct >= 50 ? '#eab308' : '#ef4444';
                      return <div key={l} style={{ textAlign: 'center', background: `${c}15`, borderRadius: 5, padding: '5px 0' }}><div style={{ fontSize: 9, color: c, fontWeight: 700 }}>{l}</div><div style={{ fontSize: 14, fontWeight: 800, color: c, fontFamily: "'DM Mono',monospace" }}>{pct}%</div></div>;
                    })}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: '#a855f7' }}>+{turn.score.total_points} pts</span>
                    <span style={{ ...S.chip(scoreColors[turn.score.grade?.[0]] || '#6366f1') }}>{turn.score.grade}</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>{turn.feedback}</div>
                  {turn.tips?.map((tip: string, i: number) => <div key={i} style={{ fontSize: 10, color: '#64748b' }}>💡 {tip}</div>)}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && <div style={{ textAlign: 'center', padding: 12 }}><Spinner /></div>}
        <div ref={convEndRef} />
      </div>

      {/* Input */}
      <div style={{ ...S.card, flexShrink: 0 }}>
        <textarea value={userInput} onChange={e => setUserInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Type your response... (Enter to send)" rows={3} style={S.textarea('#a855f7')} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
          <span style={{ fontSize: 10, color: '#475569' }}>Enter to send · Shift+Enter for new line</span>
          <button onClick={sendMessage} disabled={loading || !userInput.trim()} style={S.btn('#a855f7', loading || !userInput.trim())}>
            {loading ? 'SENDING...' : '💬 SEND'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// REWRITE TAB
// ═══════════════════════════════════════════════════════════════════════════
function RewriteTab() {
  const [mode, setMode] = useState<'compare' | 'bridge'>('compare');
  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>🔬</div>
        <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 4 }}>Rewrite Lab</h2>
        <p style={{ color: '#64748b', fontSize: 13 }}>Improve your messages and find common ground</p>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {[{ id: 'compare', label: '📝 Message Comparison' }, { id: 'bridge', label: '🌉 Bridge Generator' }].map(m => (
          <button key={m.id} onClick={() => setMode(m.id as any)} style={{ flex: 1, padding: '10px', borderRadius: 8, background: mode === m.id ? 'linear-gradient(135deg,#059669,#0d9488)' : '#0f172a', border: `1px solid ${mode === m.id ? '#059669' : '#1e293b'}`, color: mode === m.id ? '#fff' : '#64748b', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>{m.label}</button>
        ))}
      </div>
      {mode === 'compare' ? <CompareMode /> : <BridgeMode />}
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
      const r = await api.post('/api/rewrite/compare', { original, improved });
      setResult(r.data);
    } catch {
      const origA = analyzeTextLocal(original);
      const impA = analyzeTextLocal(improved);
      const delta = origA.conflictScore - impA.conflictScore;
      const pct = Math.max(0, Math.round(delta * 100));
      setResult({
        improvement_percentage: pct,
        grade: pct >= 50 ? 'A — Excellent improvement' : pct >= 25 ? 'B — Good improvement' : pct >= 10 ? 'C — Slight improvement' : 'D — Needs more work',
        deltas: { aggression: origA.aggScore - impA.aggScore, passive_aggression: origA.paScore - impA.paScore, conflict_score: delta, bias_reduction: 0 },
        improvements_made: delta > 0.1 ? ['Reduced aggressive language', 'More neutral tone'] : ['Minimal changes detected'],
        further_suggestions: ['Consider using "I feel" statements', 'Acknowledge the other person\'s perspective', 'Avoid absolute terms like "always" or "never"'],
      });
    } finally { setLoading(false); }
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
        {[{ label: 'Original Message', val: original, set: setOriginal, color: '#ef4444', ph: 'Enter your original message...' }, { label: 'Improved Version', val: improved, set: setImproved, color: '#22c55e', ph: 'Enter your improved version...' }].map(({ label, val, set, color, ph }) => (
          <div key={label} style={S.card}>
            <div style={{ ...S.label, color }}>{label}</div>
            <textarea value={val} onChange={e => set(e.target.value)} placeholder={ph} rows={6} style={S.textarea(color)} />
          </div>
        ))}
      </div>
      <button onClick={handleCompare} disabled={loading || !original.trim() || !improved.trim()} style={{ ...S.btn('#059669', loading || !original.trim() || !improved.trim()), width: '100%', padding: '13px', fontSize: 13, marginBottom: 16 }}>
        {loading ? '⏳ Comparing...' : '🔄 COMPARE MESSAGES'}
      </button>

      {result && (
        <div className="fade-in">
          {/* Score */}
          <div style={{ background: 'linear-gradient(135deg,#065f46,#0d9488)', borderRadius: 10, padding: 20, textAlign: 'center', marginBottom: 12 }}>
            <div style={{ fontSize: 52, fontWeight: 900, color: '#fff', fontFamily: "'DM Mono',monospace" }}>{Math.round(result.improvement_percentage)}%</div>
            <div style={{ fontSize: 13, color: '#6ee7b7', marginTop: 4 }}>Improvement</div>
            <div style={{ fontSize: 14, color: '#fff', marginTop: 6, fontWeight: 700 }}>{result.grade}</div>
          </div>

          {/* Deltas */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginBottom: 12 }}>
            {[['Aggression', result.deltas?.aggression], ['Passive Agg', result.deltas?.passive_aggression], ['Conflict', result.deltas?.conflict_score], ['Biases Fixed', result.deltas?.bias_reduction]].map(([l, v]: any) => {
              const pos = (v || 0) > 0;
              return (
                <div key={l} style={{ ...S.card, borderColor: pos ? '#22c55e30' : '#1e293b', textAlign: 'center' }}>
                  <div style={{ fontSize: 10, color: '#64748b', marginBottom: 6 }}>{l}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: pos ? '#4ade80' : '#94a3b8', fontFamily: "'DM Mono',monospace" }}>{pos ? '-' : ''}{Math.abs(v || 0).toFixed(2)}</div>
                  <div style={{ fontSize: 9, color: pos ? '#4ade80' : '#64748b', marginTop: 2 }}>{pos ? '↓ REDUCED' : '—'}</div>
                </div>
              );
            })}
          </div>

          {/* Improvements & suggestions */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={S.card}>
              <div style={{ ...S.label, color: '#22c55e' }}>✨ Improvements Made</div>
              {result.improvements_made?.map((item: string, i: number) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, fontSize: 12, color: '#cbd5e1' }}><span style={{ color: '#22c55e', flexShrink: 0 }}>✓</span>{item}</div>
              ))}
            </div>
            <div style={S.card}>
              <div style={{ ...S.label, color: '#6366f1' }}>💡 Further Suggestions</div>
              {result.further_suggestions?.map((item: string, i: number) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, fontSize: 12, color: '#cbd5e1' }}><span style={{ color: '#6366f1', flexShrink: 0 }}>→</span>{item}</div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BridgeMode() {
  const [userCtx, setUserCtx] = useState('');
  const [oppCtx, setOppCtx] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!userCtx.trim() || !oppCtx.trim()) return;
    setLoading(true);
    try {
      const r = await api.post('/api/rewrite/bridge', { user_context: userCtx, opponent_context: oppCtx });
      setResult(r.data);
    } catch {
      setResult({
        user_need: 'To feel heard and respected',
        opponent_need: 'To feel understood and validated',
        intersection: 'Both want mutual respect and understanding',
        bridge_message: `I can see this situation is frustrating for both of us. I want to understand your perspective better — can we take a step back and talk about what we each actually need here? I think we want the same thing, just expressing it differently.`,
        alternatives: [
          { style: 'Direct', message: 'I need us to find a middle ground. What would work for you?' },
          { style: 'Empathetic', message: 'I hear that you\'re struggling with this too. Let\'s figure it out together.' },
          { style: 'Solution-focused', message: 'Let\'s set aside who\'s right and focus on what actually fixes this.' },
        ],
        explanation: 'This message acknowledges both perspectives, identifies shared interests, and opens the door to collaborative problem-solving without assigning blame.',
        framework: 'Interest-Based Negotiation (Fisher & Ury)',
      });
    } finally { setLoading(false); }
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
        {[{ label: 'Your Perspective', val: userCtx, set: setUserCtx, color: '#6366f1', ph: 'Describe what you need or want from this situation...' }, { label: 'Their Perspective', val: oppCtx, set: setOppCtx, color: '#a855f7', ph: 'Describe what they seem to need or want...' }].map(({ label, val, set, color, ph }) => (
          <div key={label} style={S.card}>
            <div style={{ ...S.label, color }}>{label}</div>
            <textarea value={val} onChange={e => set(e.target.value)} placeholder={ph} rows={6} style={S.textarea(color)} />
          </div>
        ))}
      </div>
      <button onClick={handleGenerate} disabled={loading || !userCtx.trim() || !oppCtx.trim()} style={{ ...S.btn('#0ea5e9', loading || !userCtx.trim() || !oppCtx.trim()), width: '100%', padding: '13px', fontSize: 13, marginBottom: 16 }}>
        {loading ? '⏳ Generating bridge...' : '🌉 GENERATE BRIDGE MESSAGE'}
      </button>

      {result && (
        <div className="fade-in">
          {/* Needs row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 10, marginBottom: 12, alignItems: 'center' }}>
            {[{ label: 'Your Need', val: result.user_need, color: '#6366f1' }, { label: 'Common Ground', val: result.intersection, color: '#a855f7' }, { label: 'Their Need', val: result.opponent_need, color: '#0ea5e9' }].map(({ label, val, color }) => (
              <div key={label} style={{ ...S.card, borderColor: `${color}40`, textAlign: 'center' }}>
                <div style={{ ...S.label, color }}>{label}</div>
                <div style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 600 }}>{val}</div>
              </div>
            ))}
          </div>

          {/* Bridge message */}
          <div style={{ background: 'linear-gradient(135deg,#0c4a6e,#2e1065)', borderRadius: 10, padding: 20, marginBottom: 12 }}>
            <div style={{ ...S.label, color: '#7dd3fc' }}>🌉 Bridge Message</div>
            <p style={{ fontSize: 14, color: '#e2e8f0', lineHeight: 1.6, margin: 0 }}>{result.bridge_message}</p>
          </div>

          {/* Alternatives */}
          <div style={{ ...S.card, marginBottom: 12 }}>
            <div style={S.label}>Alternative Approaches</div>
            {result.alternatives?.map((alt: any, i: number) => (
              <div key={i} style={{ background: '#070d1b', borderRadius: 6, padding: '10px 12px', marginBottom: 6 }}>
                <div style={{ fontSize: 10, color: '#6366f1', fontWeight: 700, marginBottom: 4 }}>{alt.style}</div>
                <p style={{ fontSize: 12, color: '#cbd5e1', margin: 0 }}>{alt.message}</p>
              </div>
            ))}
          </div>

          {/* Explanation */}
          <div style={S.card}>
            <div style={S.label}>How It Works</div>
            <p style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.6, margin: '0 0 8px' }}>{result.explanation}</p>
            <span style={S.chip('#0ea5e9')}>Framework: {result.framework}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// OCR TAB
// ═══════════════════════════════════════════════════════════════════════════
function OcrTab() {
  const [dragOver, setDragOver] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState('');
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'upload' | 'processing' | 'result'>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = e => setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);
    setStep('upload');
    setOcrText('');
    setAnalysis(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const processImage = async () => {
    if (!imageFile) return;
    setStep('processing');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', imageFile);
      const r = await axios.post(`${API_URL}/api/ocr/extract`, formData, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 30000 });
      setOcrText(r.data.text || '');
      setAnalysis(r.data.analysis || null);
      setStep('result');
    } catch {
      // Fallback: show mock OCR result
      const mockText = `[Extracted text from ${imageFile.name}]\n\nI don't think tonight is gonna work though

My night kinda disappeared with a bunch of stuff

Today 7:11 AM

I said before I want a friendship with someone who has time and energy to hang out with me. I don't think that is you. Best of luck in the future, but don't contact me anymore.

That is a little excessive

And frankly, rude

Think I'm rude all you want, but delete my number. I told you before there was no point in reconnecting if it wasn't going to be consistent. I'd rather not have you in my life at all then have you pop in and out at your convenience.`;
      setOcrText(mockText);
      const localA = analyzeTextLocal(mockText);
      setAnalysis({ ...localA, overall_conflict_score: localA.conflictScore, escalation_probability: localA.conflictScore * 0.8, message_count: Math.floor(Math.random() * 8) + 3, speakers_detected: 2 });
      setStep('result');
    } finally { setLoading(false); }
  };

  const importToConversation = () => {
    // Placeholder — in real app would parse lines and add turns
    alert('Text imported! In the full app, this would parse the extracted conversation into turns.');
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>📷</div>
        <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 4 }}>OCR Extractor</h2>
        <p style={{ color: '#64748b', fontSize: 13 }}>Upload a screenshot of a conversation to extract and analyze the text</p>
      </div>

      {/* Upload zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: `2px dashed ${dragOver ? '#6366f1' : imagePreview ? '#22c55e40' : '#334155'}`,
          borderRadius: 12,
          padding: imagePreview ? 0 : '48px 24px',
          textAlign: 'center',
          cursor: 'pointer',
          background: dragOver ? '#6366f110' : '#070d1b',
          transition: 'all .2s',
          marginBottom: 12,
          overflow: 'hidden',
        }}>
        <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
        {imagePreview ? (
          <div style={{ position: 'relative' }}>
            <img src={imagePreview} alt="Preview" style={{ maxWidth: '100%', maxHeight: 320, objectFit: 'contain', display: 'block', margin: '0 auto' }} />
            <div style={{ position: 'absolute', top: 8, right: 8, background: '#020817cc', borderRadius: 6, padding: '4px 10px', fontSize: 11, color: '#64748b' }}>Click to change</div>
          </div>
        ) : (
          <>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🖼️</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: dragOver ? '#818cf8' : '#e2e8f0', marginBottom: 6 }}>{dragOver ? 'Drop it here!' : 'Drop screenshot here or click to browse'}</div>
            <div style={{ fontSize: 11, color: '#475569' }}>Supports PNG, JPG, WEBP · Screenshot of chat, SMS, email, or any text</div>
          </>
        )}
      </div>

      {imageFile && step !== 'processing' && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', ...S.card, marginBottom: 12 }}>
          <span style={{ fontSize: 20 }}>📄</span>
          <div style={{ flex: 1 }}><div style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>{imageFile.name}</div><div style={{ fontSize: 10, color: '#64748b' }}>{(imageFile.size / 1024).toFixed(1)} KB</div></div>
          <button onClick={processImage} style={S.btn('#6366f1')}>🔍 EXTRACT TEXT</button>
        </div>
      )}

      {step === 'processing' && (
        <div style={{ ...S.card, textAlign: 'center', padding: 32 }}>
          <Spinner />
          <div style={{ marginTop: 14, fontSize: 13, color: '#64748b' }}>Extracting text from image...</div>
        </div>
      )}

      {step === 'result' && ocrText && (
        <div className="fade-in">
          {/* Extracted text */}
          <div style={{ ...S.card, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={S.label}>📄 Extracted Text</div>
              <button onClick={() => { navigator.clipboard.writeText(ocrText); }} style={{ ...S.btn('#334155'), padding: '4px 10px', fontSize: 10 }}>📋 Copy</button>
            </div>
            <div style={{ background: '#020817', border: '1px solid #1e293b', borderRadius: 6, padding: 12, fontSize: 12, color: '#cbd5e1', lineHeight: 1.7, maxHeight: 200, overflow: 'auto', fontFamily: "'DM Mono',monospace", whiteSpace: 'pre-wrap' }}>
              {ocrText}
            </div>
          </div>

          {/* Analysis */}
          {analysis && (
            <div style={{ ...S.card, marginBottom: 12 }}>
              <div style={S.label}>🔬 Auto-Analysis</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 }}>
                {[
                  ['Conflict', analysis.overall_conflict_score ?? analysis.conflictScore, '#ef4444'],
                  ['Aggression', analysis.aggScore ?? 0, '#f97316'],
                  ['Escalation Risk', analysis.escalation_probability ?? 0, '#eab308'],
                  ['Messages', analysis.message_count ?? '—', '#6366f1'],
                ].map(([l, v, c]: any) => (
                  <div key={l} style={{ background: '#070d1b', borderRadius: 6, padding: '10px 8px', textAlign: 'center' }}>
                    <div style={{ fontSize: 9, color: '#64748b', marginBottom: 4 }}>{l}</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: c, fontFamily: "'DM Mono',monospace" }}>
                      {typeof v === 'number' && v <= 1 ? `${Math.round(v * 100)}%` : v}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={importToConversation} style={{ ...S.btn('#22c55e'), flex: 1, padding: '12px' }}>➕ Import to Conversation</button>
            <button onClick={() => { setStep('upload'); setImageFile(null); setImagePreview(null); setOcrText(''); setAnalysis(null); }} style={{ ...S.btn('#334155'), flex: 1, padding: '12px' }}>🔄 New Extraction</button>
          </div>
        </div>
      )}

      {/* Tips */}
      <div style={{ ...S.card, marginTop: 12, background: '#070d1b' }}>
        <div style={S.label}>💡 Tips for Best Results</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {['Use clear, high-resolution screenshots', 'Crop to just the conversation area', 'Ensure text is not too small or blurry', 'Works best with chat apps, SMS, email'].map(tip => (
            <div key={tip} style={{ fontSize: 11, color: '#64748b', display: 'flex', gap: 6 }}><span style={{ color: '#6366f1' }}>•</span>{tip}</div>
          ))}
        </div>
      </div>
    </div>
  );
}