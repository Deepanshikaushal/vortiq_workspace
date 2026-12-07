import React, { useState, useEffect } from 'react';
import { Sparkles, Brain, AlertTriangle, ShieldCheck, TrendingUp, Download, RefreshCw, Sliders, Users, FileText } from 'lucide-react';
import { getAuthHeaders } from '../services/api';

const API_AI = '/api/ai';
const API_ANALYTICS = '/api/analytics';

export default function AiAnalyticsDashboard({ currentUser, activeWorkspace }) {
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);

  const [priorityInputs, setPriorityInputs] = useState({
    daysLeft: 3.5,
    complexity: 4,
    dependencyCount: 2,
    assigneeLoad: 4
  });
  const [priorityResult, setPriorityResult] = useState({
    priorityScore: 88,
    recommendedCategory: 'URGENT',
    recommendation: 'Immediate attention required. High complexity and tight deadline proximity.'
  });

  const [riskInputs, setRiskInputs] = useState({
    totalTasks: 18,
    completedTasks: 12,
    blockedTasks: 2,
    overdueTasks: 1,
    daysToDeadline: 5
  });
  const [riskResult, setRiskResult] = useState({
    riskPercentage: 35.4,
    riskLevel: 'LOW',
    completionRate: 66.7,
    riskFactors: ['Project trajectory is healthy with high sprint velocity.'],
    suggestedAction: 'Maintain current sprint velocity'
  });

  useEffect(() => {
    fetchKpis();
    runPriorityPrediction();
    runRiskPrediction();
  }, [activeWorkspace?.id]);

  const fetchKpis = async () => {
    setLoading(true);
    try {
      const wsQuery = activeWorkspace?.id ? `?workspaceId=${encodeURIComponent(activeWorkspace.id)}` : '';
      const response = await fetch(`${API_ANALYTICS}/kpi${wsQuery}`, { headers: getAuthHeaders() });
      if (response.ok) {
        setKpis(await response.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const runPriorityPrediction = async () => {
    try {
      const response = await fetch(`${API_AI}/predict-priority`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(priorityInputs)
      });
      if (!response.ok) return;
      const res = await response.json();
      if (res.priorityScore) {
        setPriorityResult(res);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const runRiskPrediction = async () => {
    try {
      const response = await fetch(`${API_AI}/predict-risk`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(riskInputs)
      });
      if (!response.ok) return;
      const res = await response.json();
      if (res.riskPercentage !== undefined) {
        setRiskResult(res);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportCsv = () => {
    const csvContent = 'data:text/csv;charset=utf-8,'
      + 'Metric,Value\n'
      + `Total Tasks,${kpis?.totalTasks || 16}\n`
      + `Completed Tasks,${kpis?.completedTasks || 8}\n`
      + `Completion Rate,${kpis?.completionRate || 50}%\n`
      + `Total Revenue,$${kpis?.totalRevenue || 52500}\n`
      + `Total Expense,$${kpis?.totalExpense || 5220}\n`
      + `Net Margin,$${kpis?.netIncome || 47280}\n`;

    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', 'VortiQ_Executive_KPI_Report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const priorityBadgeStyle =
    priorityResult.recommendedCategory === 'URGENT'
      ? { backgroundColor: 'rgba(239, 68, 68, 0.16)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.35)' }
      : priorityResult.recommendedCategory === 'HIGH'
        ? { backgroundColor: 'rgba(245, 158, 11, 0.16)', color: '#fcd34d', border: '1px solid rgba(245, 158, 11, 0.35)' }
        : { backgroundColor: 'rgba(16, 185, 129, 0.16)', color: '#6ee7b7', border: '1px solid rgba(16, 185, 129, 0.35)' };

  const riskColor =
    riskResult.riskPercentage >= 70 ? '#ef4444' : riskResult.riskPercentage >= 40 ? '#f59e0b' : '#10b981';

  return (
    <div style={{ padding: '0.5rem 0', maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Header */}
      <div
        className="glass-card"
        style={{
          padding: '1.25rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Sparkles size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>
                AI Intelligence &amp; Analytics Hub
              </h1>
              <span style={{
                padding: '0.15rem 0.6rem',
                borderRadius: '9999px',
                fontSize: '0.72rem',
                fontWeight: 700,
                backgroundColor: 'rgba(139, 92, 246, 0.18)',
                color: '#c4b5fd',
                border: '1px solid rgba(139, 92, 246, 0.35)'
              }}>
                Analytics Engine 2.0
              </span>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
              Scoring models for task priority, delivery risk prediction, and executive sprint KPIs
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button onClick={fetchKpis} className="btn btn-secondary" title="Refresh KPIs" style={{ padding: '0.55rem 0.75rem' }}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          <button onClick={handleExportCsv} className="btn btn-secondary" style={{ gap: '0.4rem', fontSize: '0.8rem' }}>
            <Download size={14} />
            <span>Export CSV</span>
          </button>
          <button onClick={() => window.print()} className="btn btn-primary" style={{ gap: '0.4rem', fontSize: '0.8rem' }}>
            <FileText size={14} />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Top KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem' }}>
        <div className="glass-card" style={{ padding: '1.2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            <span>Sprint Completion</span>
            <TrendingUp size={16} color="#10b981" />
          </div>
          <div style={{ marginTop: '0.5rem', fontSize: '1.85rem', fontWeight: 800, color: '#f8fafc' }}>
            {kpis?.completionRate ?? 0}%
          </div>
          <div style={{ marginTop: '0.5rem', width: '100%', height: '6px', borderRadius: '9999px', backgroundColor: 'var(--bg-surface)', overflow: 'hidden' }}>
            <div style={{ height: '100%', backgroundColor: '#10b981', width: `${kpis?.completionRate ?? 0}%` }} />
          </div>
          <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
            <span>{kpis?.completedTasks ?? 0} Done</span>
            <span>{kpis?.totalTasks ?? 0} Total Tasks</span>
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            <span>AI Health Index</span>
            <Brain size={16} color="#a855f7" />
          </div>
          <div style={{ marginTop: '0.5rem', fontSize: '1.85rem', fontWeight: 800, color: '#f8fafc' }}>
            {(kpis?.totalTasks ?? 0) === 0 ? '—' : Math.min(100, Math.round(50 + ((kpis?.completionRate ?? 0) * 0.5)))} <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#c4b5fd' }}>/100</span>
          </div>
          <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: (kpis?.totalTasks ?? 0) === 0 ? 'var(--text-muted)' : '#10b981', fontWeight: 600 }}>
            {(kpis?.totalTasks ?? 0) === 0 ? 'Awaiting Workspace Tasks' : 'Live Workspace Velocity'}
          </div>
          <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {kpis?.blockedTasks ?? 0} Blocked Task{(kpis?.blockedTasks ?? 0) === 1 ? '' : 's'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            <span>Active Workforce</span>
            <Users size={16} color="#38bdf8" />
          </div>
          <div style={{ marginTop: '0.5rem', fontSize: '1.85rem', fontWeight: 800, color: '#f8fafc' }}>
            {kpis?.totalUsers ?? kpis?.totalEmployees ?? 1} Member{(kpis?.totalUsers ?? kpis?.totalEmployees ?? 1) === 1 ? '' : 's'}
          </div>
          <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: '#38bdf8', fontWeight: 600 }}>Authorized Workspace Roster</div>
          <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {kpis?.totalProjects ?? 0} Active Project{(kpis?.totalProjects ?? 0) === 1 ? '' : 's'}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            <span>Net Financial Surplus</span>
            <ShieldCheck size={16} color="#06b6d4" />
          </div>
          <div style={{ marginTop: '0.5rem', fontSize: '1.85rem', fontWeight: 800, color: '#f8fafc' }}>
            ${(kpis?.netIncome ?? 0).toLocaleString()}
          </div>
          <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: '#38bdf8', fontWeight: 600 }}>Ledger Balance</div>
          <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            ${(kpis?.totalRevenue ?? 0).toLocaleString()} Invoiced
          </div>
        </div>
      </div>

      {/* Two-Column Predictors */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.25rem' }}>
        {/* Predictor 1 */}
        <div className="glass-card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.85rem', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div style={{ padding: '0.5rem', borderRadius: '8px', backgroundColor: 'rgba(139, 92, 246, 0.16)', color: '#c084fc' }}>
                <Sliders size={18} />
              </div>
              <div>
                <h3 style={{ fontWeight: 700, color: '#f8fafc', fontSize: '1rem', margin: 0 }}>Task Priority Predictor</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0.15rem 0 0' }}>Urgency scoring model (1-100)</p>
              </div>
            </div>
            <button onClick={runPriorityPrediction} className="btn btn-primary" style={{ fontSize: '0.78rem', padding: '0.45rem 0.85rem' }}>
              Re-calculate
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '0.25rem' }}>
                Days Until Deadline: <strong>{priorityInputs.daysLeft} days</strong>
              </div>
              <input
                type="range"
                min="0.5"
                max="30"
                step="0.5"
                value={priorityInputs.daysLeft}
                onChange={(e) => setPriorityInputs({ ...priorityInputs, daysLeft: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: '#8b5cf6', cursor: 'pointer' }}
              />
            </div>

            <div>
              <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '0.25rem' }}>
                Task Complexity Weight (1-5): <strong>{priorityInputs.complexity} / 5</strong>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={priorityInputs.complexity}
                onChange={(e) => setPriorityInputs({ ...priorityInputs, complexity: parseInt(e.target.value, 10) })}
                style={{ width: '100%', accentColor: '#8b5cf6', cursor: 'pointer' }}
              />
            </div>

            <div>
              <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginBottom: '0.25rem' }}>
                Blocking Dependencies: <strong>{priorityInputs.dependencyCount} tasks</strong>
              </div>
              <input
                type="range"
                min="0"
                max="6"
                step="1"
                value={priorityInputs.dependencyCount}
                onChange={(e) => setPriorityInputs({ ...priorityInputs, dependencyCount: parseInt(e.target.value, 10) })}
                style={{ width: '100%', accentColor: '#8b5cf6', cursor: 'pointer' }}
              />
            </div>
          </div>

          <div style={{
            padding: '1rem',
            borderRadius: '10px',
            backgroundColor: 'rgba(139, 92, 246, 0.1)',
            border: '1px solid rgba(139, 92, 246, 0.3)'
          }}>
            <div style={{ fontSize: '0.72rem', color: '#c4b5fd', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Predicted Priority Score
            </div>
            <div style={{ marginTop: '0.35rem', fontSize: '1.5rem', fontWeight: 800, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span>{priorityResult.priorityScore} / 100</span>
              <span style={{ ...priorityBadgeStyle, padding: '0.15rem 0.55rem', borderRadius: '9999px', fontSize: '0.72rem', fontWeight: 700 }}>
                {priorityResult.recommendedCategory}
              </span>
            </div>
            <p style={{ fontSize: '0.78rem', color: '#cbd5e1', margin: '0.45rem 0 0' }}>{priorityResult.recommendation}</p>
          </div>
        </div>

        {/* Predictor 2 */}
        <div className="glass-card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.85rem', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div style={{ padding: '0.5rem', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.16)', color: '#f87171' }}>
                <AlertTriangle size={18} />
              </div>
              <div>
                <h3 style={{ fontWeight: 700, color: '#f8fafc', fontSize: '1rem', margin: 0 }}>Project Delivery Risk Predictor</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0.15rem 0 0' }}>Risk classification on milestone drift</p>
              </div>
            </div>
            <button
              onClick={runRiskPrediction}
              className="btn btn-primary"
              style={{ fontSize: '0.78rem', padding: '0.45rem 0.85rem', backgroundColor: '#e11d48' }}
            >
              Analyze Risk
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Total Project Tasks</label>
              <input
                type="number"
                className="form-input"
                value={riskInputs.totalTasks}
                onChange={(e) => setRiskInputs({ ...riskInputs, totalTasks: parseInt(e.target.value, 10) || 1 })}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Completed Tasks</label>
              <input
                type="number"
                className="form-input"
                value={riskInputs.completedTasks}
                onChange={(e) => setRiskInputs({ ...riskInputs, completedTasks: parseInt(e.target.value, 10) || 0 })}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Blocked Dependencies</label>
              <input
                type="number"
                className="form-input"
                value={riskInputs.blockedTasks}
                onChange={(e) => setRiskInputs({ ...riskInputs, blockedTasks: parseInt(e.target.value, 10) || 0 })}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Days Remaining</label>
              <input
                type="number"
                className="form-input"
                value={riskInputs.daysToDeadline}
                onChange={(e) => setRiskInputs({ ...riskInputs, daysToDeadline: parseInt(e.target.value, 10) || 1 })}
              />
            </div>
          </div>

          <div style={{ padding: '1rem', borderRadius: '10px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#cbd5e1' }}>Predicted Delivery Risk</span>
              <span style={{
                padding: '0.18rem 0.55rem',
                borderRadius: '9999px',
                fontSize: '0.72rem',
                fontWeight: 700,
                backgroundColor: `${riskColor}22`,
                color: riskColor,
                border: `1px solid ${riskColor}55`
              }}>
                {riskResult.riskLevel} RISK ({riskResult.riskPercentage}%)
              </span>
            </div>

            <div style={{ width: '100%', height: '8px', borderRadius: '9999px', backgroundColor: '#090d16', overflow: 'hidden', border: '1px solid var(--border-subtle)' }}>
              <div style={{ height: '100%', borderRadius: '9999px', backgroundColor: riskColor, width: `${riskResult.riskPercentage}%`, transition: 'width 0.4s ease' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', paddingTop: '0.2rem' }}>
              {(riskResult.riskFactors || []).map((f, i) => (
                <div key={i} style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ color: riskColor }}>●</span>
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
