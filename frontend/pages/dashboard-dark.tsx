import { useEffect, useState } from 'react';
import { profileApi } from '../services/api';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { TrendingUp, Award, Target, AlertCircle, Activity, Zap } from 'lucide-react';

export default function Dashboard() {
  const [userId] = useState('demo-user-001');
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const data = await profileApi.getDashboard(userId);
      setDashboard(data);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#020817', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, border: '3px solid #1e293b', borderTop: '3px solid #6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
          <p style={{ marginTop: 16, color: '#64748b', fontSize: 14 }}>Loading intelligence...</p>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div style={{ minHeight: '100vh', background: '#020817', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#64748b' }}>No profile data available</p>
      </div>
    );
  }

  const profile = dashboard.profile;
  const styleData = Object.entries(profile.style_distribution).map(([key, value]) => ({
    style: key.replace('_', ' ').toUpperCase(),
    value: (value as number) * 100,
  }));

  const levelColors = {
    green:  { bg: '#0d4f2b', accent: '#22c55e', text: '#4ade80' },
    yellow: { bg: '#4a3800', accent: '#eab308', text: '#fbbf24' },
    orange: { bg: '#4a1f00', accent: '#f97316', text: '#fb923c' },
    red:    { bg: '#4a0000', accent: '#ef4444', text: '#f87171' },
  };

  const getColorForScore = (score: number) => {
    if (score < 0.3) return levelColors.green;
    if (score < 0.6) return levelColors.yellow;
    if (score < 0.8) return levelColors.orange;
    return levelColors.red;
  };

  const escalationColor = getColorForScore(profile.escalation_contribution);

  return (
    <div style={{ minHeight: '100vh', background: '#020817', color: '#e2e8f0', fontFamily: "'Inter', -apple-system, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Inter:wght@400;500;600;700;800;900&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: #0f172a; }
        ::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
      `}</style>

      {/* Header */}
      <header style={{
        borderBottom: '1px solid #0f172a',
        background: 'linear-gradient(180deg, #0a0f1e 0%, #020817 100%)',
        padding: '12px 20px',
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backdropFilter: 'blur(10px)',
      }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: 'linear-gradient(135deg, #6366f1, #a855f7)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18,
              boxShadow: '0 0 20px #6366f140'
            }}>📊</div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 900, letterSpacing: '-0.5px', color: '#e2e8f0' }}>
                CONFLICT PROFILE
              </div>
              <div style={{ fontSize: 9, color: '#6366f1', letterSpacing: '3px', fontFamily: "'DM Mono', monospace" }}>
                BEHAVIORAL ANALYTICS
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#6366f1', fontFamily: "'DM Mono', monospace" }}>
                {profile.total_conflicts}
              </div>
              <div style={{ fontSize: 8, color: '#64748b', letterSpacing: '1px' }}>TOTAL CONFLICTS</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '24px 20px' }}>
        
        {/* Key Metrics Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
          <MetricCard
            icon={<Target style={{ width: 20, height: 20 }} />}
            label="ESCALATION RATE"
            value={`${(profile.escalation_contribution * 100).toFixed(0)}%`}
            color={escalationColor.accent}
            sublabel={`You escalate ${(profile.escalation_contribution * 100).toFixed(0)}% of time`}
          />
          <MetricCard
            icon={<TrendingUp style={{ width: 20, height: 20 }} />}
            label="IMPROVEMENT"
            value={`+${dashboard.improvement_percentage.toFixed(0)}%`}
            color="#22c55e"
            sublabel="Growth this period"
          />
          <MetricCard
            icon={<Activity style={{ width: 20, height: 20 }} />}
            label="BLAME FREQ"
            value={`${(profile.blame_frequency * 100).toFixed(0)}%`}
            color={profile.blame_frequency > 0.5 ? '#ef4444' : '#eab308'}
            sublabel="Personalization usage"
          />
          <MetricCard
            icon={<Award style={{ width: 20, height: 20 }} />}
            label="STYLE"
            value={profile.dominant_style.replace('_', ' ')}
            color="#a855f7"
            sublabel="Communication pattern"
          />
        </div>

        {/* Charts Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          
          {/* Communication Style Radar */}
          <div style={{
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: 12,
            padding: 20,
          }}>
            <div style={{ fontSize: 10, color: '#64748b', letterSpacing: '2px', fontWeight: 700, marginBottom: 16 }}>
              COMMUNICATION PROFILE
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={styleData}>
                <PolarGrid stroke="#1e293b" />
                <PolarAngleAxis dataKey="style" tick={{ fill: '#64748b', fontSize: 10 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#475569', fontSize: 9 }} />
                <Radar name="Style" dataKey="value" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Conflict History Trend */}
          <div style={{
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: 12,
            padding: 20,
          }}>
            <div style={{ fontSize: 10, color: '#64748b', letterSpacing: '2px', fontWeight: 700, marginBottom: 16 }}>
              CONFLICT SCORE HISTORY
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={profile.conflict_history.slice(-10)}>
                <defs>
                  <linearGradient id="conflictGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="session_id" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis domain={[0, 1]} tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 8 }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
                <Area type="monotone" dataKey="conflict_score" stroke="#ef4444" fill="url(#conflictGradient)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Behavioral Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
          <StatBar
            label="Aggression Average"
            value={profile.aggression_average}
            color="#ef4444"
          />
          <StatBar
            label="Passive-Aggressive"
            value={profile.passive_aggression_average}
            color="#eab308"
          />
          <StatBar
            label="You-Statement Ratio"
            value={profile.you_statement_ratio}
            color="#f97316"
          />
        </div>

        {/* Insights Grid */}
        {dashboard.insights && dashboard.insights.length > 0 && (
          <div style={{
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: 12,
            padding: 20,
            marginBottom: 16
          }}>
            <div style={{ fontSize: 10, color: '#64748b', letterSpacing: '2px', fontWeight: 700, marginBottom: 12 }}>
              💡 PERSONALIZED INSIGHTS
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              {dashboard.insights.map((insight: any, idx: number) => (
                <InsightCard key={idx} insight={insight} />
              ))}
            </div>
          </div>
        )}

        {/* Recent Sessions */}
        {dashboard.recent_sessions && dashboard.recent_sessions.length > 0 && (
          <div style={{
            background: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: 12,
            padding: 20,
          }}>
            <div style={{ fontSize: 10, color: '#64748b', letterSpacing: '2px', fontWeight: 700, marginBottom: 12 }}>
              RECENT SESSIONS
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              {dashboard.recent_sessions.map((session: any) => (
                <div key={session.session_id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  background: '#070d1b',
                  borderRadius: 8,
                  border: '1px solid #1e293b'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: '#6366f1',
                      animation: 'pulse 2s infinite'
                    }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{session.session_name}</div>
                      <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>{session.turn_count} turns</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 10, color: '#64748b', fontFamily: "'DM Mono', monospace" }}>
                    {new Date(session.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MetricCard({ icon, label, value, color, sublabel }: any) {
  return (
    <div style={{
      background: '#0f172a',
      border: '1px solid #1e293b',
      borderRadius: 12,
      padding: '16px 18px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      <div style={{ position: 'absolute', top: 0, right: 0, width: 60, height: 60, background: `${color}10`, borderRadius: '0 12px 0 100%' }} />
      <div style={{ position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <div style={{ color }}>{icon}</div>
          <div style={{ fontSize: 8, color: '#64748b', letterSpacing: '2px', fontWeight: 700 }}>
            {label}
          </div>
        </div>
        <div style={{ fontSize: 28, fontWeight: 900, color, fontFamily: "'DM Mono', monospace", lineHeight: 1 }}>
          {value}
        </div>
        <div style={{ fontSize: 9, color: '#475569', marginTop: 6 }}>{sublabel}</div>
      </div>
    </div>
  );
}

function StatBar({ label, value, color }: any) {
  const percentage = Math.round(value * 100);
  
  return (
    <div style={{
      background: '#0f172a',
      border: '1px solid #1e293b',
      borderRadius: 10,
      padding: '14px 16px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>{label}</span>
        <span style={{ fontSize: 14, color, fontFamily: "'DM Mono', monospace", fontWeight: 800 }}>{percentage}%</span>
      </div>
      <div style={{ background: '#1e293b', borderRadius: 4, height: 6, overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${percentage}%`,
          background: `linear-gradient(90deg, ${color}80, ${color})`,
          borderRadius: 4,
          transition: 'width 0.5s ease'
        }} />
      </div>
    </div>
  );
}

function InsightCard({ insight }: any) {
  const colors = {
    positive: { border: '#22c55e30', bg: '#22c55e10', text: '#4ade80' },
    warning: { border: '#ef444430', bg: '#ef444410', text: '#f87171' },
    tip: { border: '#6366f130', bg: '#6366f110', text: '#818cf8' }
  };
  
  const style = colors[insight.type as keyof typeof colors] || colors.tip;
  
  return (
    <div style={{
      padding: '12px 16px',
      background: style.bg,
      border: `1px solid ${style.border}`,
      borderRadius: 8,
      borderLeft: `3px solid ${style.text}`
    }}>
      <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5, margin: 0 }}>{insight.message}</p>
    </div>
  );
}
