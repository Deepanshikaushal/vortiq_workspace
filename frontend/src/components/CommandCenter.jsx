import React, { useState, useEffect, useMemo } from 'react';
import {
  Zap,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  TrendingUp,
  MessageSquare,
  Users,
  ShieldAlert,
  Flame,
  ChevronRight,
  ExternalLink,
  Volume2,
  VolumeX,
  Sparkles,
  Layers,
  Calendar,
  Folder,
  Activity,
  Check,
  MoreVertical,
  X,
  Target,
  BarChart3,
  Sliders,
  BellRing
} from 'lucide-react';
import {
  playTaskCompleteSound,
  playClickSound,
  playFocusBellSound,
  isSoundEnabled,
  setSoundEnabled
} from '../utils/audioEffects';

export default function CommandCenter({
  tasks = [],
  projects = [],
  currentUser,
  activeWorkspace,
  onOpenCreateTask,
  onCreateProject,
  onOpenEditTask,
  onStatusChange,
  onDeleteTask,
  onNavigate,
  onAddToast,
  onOpenFlowIntelligence,
  demoMode = false
}) {
  // Audio state
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [snoozedTaskIds, setSnoozedTaskIds] = useState([]);
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [inlineProjectName, setInlineProjectName] = useState('');

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playClickSound();
    onAddToast?.(next ? 'Command Center audio feedback enabled' : 'Command Center audio muted', 'info');
  };

  // Focus Now Timer Engine
  const [isFocusActive, setIsFocusActive] = useState(false);
  const [focusTimeLeft, setFocusTimeLeft] = useState(45 * 60); // 45 min focus block

  // Attention Required filter
  const [attentionFilter, setAttentionFilter] = useState('ALL'); // 'ALL' | 'OVERDUE' | 'BLOCKED' | 'COMMENTS'

  // Focus Timer interval
  useEffect(() => {
    let timer = null;
    if (isFocusActive && focusTimeLeft > 0) {
      timer = setInterval(() => {
        setFocusTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (focusTimeLeft === 0 && isFocusActive) {
      setIsFocusActive(false);
      playFocusBellSound();
      onAddToast?.('Focus block completed! Peak efficiency achieved.', 'success');
    }
    return () => clearInterval(timer);
  }, [isFocusActive, focusTimeLeft, onAddToast]);

  const toggleFocusSession = () => {
    playClickSound();
    setIsFocusActive(!isFocusActive);
    onAddToast?.(
      isFocusActive ? 'Focus session paused' : 'Deep focus session active (45m target)',
      isFocusActive ? 'info' : 'success'
    );
  };

  const handleSnoozeFocus = () => {
    if (!focusNowTask?.id) return;
    playClickSound();
    setSnoozedTaskIds((prev) => [...prev, String(focusNowTask.id)]);
    setIsFocusActive(false);
    onAddToast?.('Task snoozed. Selecting next priority item if available.', 'info');
  };

  const handleInlineProjectSubmit = async (e) => {
    e.preventDefault();
    if (!inlineProjectName.trim() || !onCreateProject) return;
    await onCreateProject(inlineProjectName.trim());
    setInlineProjectName('');
    setIsAddingProject(false);
  };

  const formatTimer = (totalSeconds) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Dynamic user name and universal greeting
  const rawName = (currentUser?.name || '').trim();
  const rawFirst = rawName ? rawName.split(' ')[0] : '';
  const userName = !rawFirst
    || /deepanshi|kaushal/i.test(rawName)
    || /deepanshi|kaushal/i.test(currentUser?.username || '')
    || /^standard$/i.test(rawFirst)
    || /^workspace$/i.test(rawFirst)
    ? 'User'
    : /^backend$/i.test(rawFirst)
    ? 'Admin'
    : rawFirst;

  // 1. FOCUS NOW Task Intelligence (exclusively derived from real workspace tasks)
  const focusNowTask = useMemo(() => {
    const priorityRank = { URGENT: 1, HIGH: 2, MEDIUM: 3, LOW: 4 };
    const openTasks = (Array.isArray(tasks) ? tasks : [])
      .filter((t) => t.status !== 'COMPLETED')
      .filter((t) => !snoozedTaskIds.includes(String(t.id)))
      .sort((a, b) => (priorityRank[a.priority] || 5) - (priorityRank[b.priority] || 5));

    const chosen = openTasks[0] || (Array.isArray(tasks) ? tasks.find((t) => t.status !== 'COMPLETED') : null);
    if (!chosen) return null;

    const proj = projects.find((p) => String(p.id) === String(chosen.projectId));
    return {
      id: chosen.id,
      rawTask: chosen,
      title: chosen.title,
      project: proj?.name || activeWorkspace?.name || 'Personal Workspace',
      projectColor: proj?.colorCode || '#6366f1',
      deadline: chosen.dueDate ? `Due ${chosen.dueDate}` : 'No deadline set',
      estimatedTime: chosen.estimatedTime || '45m',
      priority: chosen.priority || 'MEDIUM',
      whyItMatters: chosen.description && chosen.description.trim()
        ? chosen.description.trim()
        : `Status: ${(chosen.status || 'TODO').replace('_', ' ')}${chosen.category ? ` · Category: ${chosen.category}` : ''}`
    };
  }, [tasks, projects, activeWorkspace, snoozedTaskIds]);

  // 2. UP NEXT: Timeline of Upcoming Open Work from Real Tasks
  const upNextTimeline = useMemo(() => {
    const priorityRank = { URGENT: 1, HIGH: 2, MEDIUM: 3, LOW: 4 };
    const openTasks = (Array.isArray(tasks) ? tasks : [])
      .filter((t) => t.status !== 'COMPLETED')
      .sort((a, b) => (priorityRank[a.priority] || 5) - (priorityRank[b.priority] || 5))
      .slice(0, 4);

    return openTasks.map((t, idx) => {
      const proj = projects.find((p) => String(p.id) === String(t.projectId));
      const isFirstActive = idx === 0 && isFocusActive;
      return {
        id: t.id,
        rawTask: t,
        timeRange: t.dueDate || 'Scheduled',
        status: isFirstActive ? 'ACTIVE_NOW' : t.status === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'UPCOMING',
        title: t.title,
        project: proj?.name || activeWorkspace?.name || 'Workspace',
        tag: t.priority || t.category || 'TASK',
        assignee: t.assignee || null
      };
    });
  }, [tasks, projects, activeWorkspace, isFocusActive]);

  // 3. PROJECT PULSE: Visual Health Indicators from Real Projects & Real Tasks
  const projectPulseList = useMemo(() => {
    return (Array.isArray(projects) ? projects : []).map((p) => {
      const pTasks = tasks.filter((t) => String(t.projectId) === String(p.id));
      const completedCount = pTasks.filter((t) => t.status === 'COMPLETED').length;
      const total = pTasks.length;
      const progressPercent = total > 0 ? Math.min(100, Math.round((completedCount / total) * 100)) : 0;
      const blockedCount = pTasks.filter((t) => t.status === 'BLOCKED').length;
      const healthStatus = total === 0
        ? 'NO_TASKS'
        : blockedCount > 0
          ? 'AT_RISK'
          : progressPercent >= 70
            ? 'HEALTHY'
            : 'ON_TRACK';

      const upcomingDates = pTasks
        .filter((t) => t.status !== 'COMPLETED' && t.dueDate)
        .map((t) => t.dueDate)
        .sort();

      return {
        id: p.id,
        name: p.name,
        color: p.colorCode || '#6366f1',
        progress: progressPercent,
        completedCount,
        totalCount: total,
        blockedTasks: blockedCount,
        deadlineStatus: upcomingDates.length > 0 ? `Next due ${upcomingDates[0]}` : (total === 0 ? 'No tasks yet' : 'No due date'),
        recentActivity: p.description ? p.description : `${total} task${total === 1 ? '' : 's'} tracked`,
        healthStatus
      };
    });
  }, [projects, tasks]);

  // 4. ATTENTION REQUIRED: Real Blocked, Overdue & Urgent Exceptions Only
  const attentionItems = useMemo(() => {
    const todayIso = new Date().toISOString().split('T')[0];
    const alerts = [];

    (Array.isArray(tasks) ? tasks : []).forEach((t) => {
      if (t.status === 'COMPLETED') return;
      const proj = projects.find((p) => String(p.id) === String(t.projectId));
      const projName = proj?.name || activeWorkspace?.name || 'Workspace';

      if (t.status === 'BLOCKED') {
        alerts.push({
          id: `blocked-${t.id}`,
          rawTask: t,
          type: 'BLOCKED',
          severity: 'HIGH',
          title: t.title,
          project: projName,
          reason: t.description || 'Marked as BLOCKED in task workflow',
          timeDelta: t.dueDate ? `Due ${t.dueDate}` : 'Needs unblocking',
          actionLabel: 'Open Task'
        });
      } else if (t.dueDate && t.dueDate < todayIso) {
        alerts.push({
          id: `overdue-${t.id}`,
          rawTask: t,
          type: 'OVERDUE',
          severity: 'CRITICAL',
          title: t.title,
          project: projName,
          reason: `Due date (${t.dueDate}) has passed`,
          timeDelta: 'Overdue',
          actionLabel: 'Open Task'
        });
      } else if (t.priority === 'URGENT') {
        alerts.push({
          id: `urgent-${t.id}`,
          rawTask: t,
          type: 'URGENT',
          severity: 'HIGH',
          title: t.title,
          project: projName,
          reason: t.description || 'Marked URGENT priority',
          timeDelta: t.dueDate ? `Due ${t.dueDate}` : 'High priority',
          actionLabel: 'Open Task'
        });
      }
    });

    return alerts;
  }, [tasks, projects, activeWorkspace]);

  const filteredAttention = useMemo(() => {
    if (attentionFilter === 'ALL') return attentionItems;
    return attentionItems.filter((i) => i.type === attentionFilter);
  }, [attentionItems, attentionFilter]);

  // 5. FLOW SCORE: Real Productivity Telemetry Computed From Actual Tasks
  const flowScoreData = useMemo(() => {
    const total = tasks.length;
    if (total === 0) {
      return {
        score: 0,
        statusText: 'Clean Slate',
        subText: 'Create your first tasks and projects to generate live telemetry',
        metrics: [
          { label: 'Completed Work', value: '0 of 0 tasks', percent: 0, tone: '#10b981' },
          { label: 'Active In Progress', value: '0 tasks', percent: 0, tone: '#6366f1' },
          { label: 'Clear Runway (Unblocked)', value: '100% clear', percent: 0, tone: '#38bdf8' },
          { label: 'Overdue Tasks', value: '0 overdue', percent: 0, tone: '#f59e0b' }
        ]
      };
    }

    const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
    const inProgress = tasks.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'IN_REVIEW').length;
    const blocked = tasks.filter((t) => t.status === 'BLOCKED').length;
    const todayIso = new Date().toISOString().split('T')[0];
    const overdue = tasks.filter((t) => t.status !== 'COMPLETED' && t.dueDate && t.dueDate < todayIso).length;

    const completionPct = Math.round((completed / total) * 100);
    const activePct = Math.round(((completed + inProgress) / total) * 100);
    const unblockedPct = Math.round(((total - blocked) / total) * 100);
    const onTimePct = Math.round(((total - overdue) / total) * 100);
    const score = Math.max(0, Math.min(100, Math.round((completionPct * 0.45) + (activePct * 0.2) + (unblockedPct * 0.2) + (onTimePct * 0.15))));

    return {
      score,
      statusText: score >= 75 ? 'Optimal Flow State' : score >= 45 ? 'Steady Execution' : 'Building Momentum',
      subText: `${completed} completed out of ${total} tracked task${total === 1 ? '' : 's'}`,
      metrics: [
        { label: 'Completed Work', value: `${completed} of ${total} tasks`, percent: completionPct, tone: '#10b981' },
        { label: 'Active Sprint Engagement', value: `${inProgress} in progress`, percent: activePct, tone: '#6366f1' },
        { label: 'Unblocked Execution', value: `${blocked} blocked`, percent: unblockedPct, tone: '#38bdf8' },
        { label: 'Schedule Adherence', value: `${overdue} overdue`, percent: onTimePct, tone: '#f59e0b' }
      ]
    };
  }, [tasks]);

  const handleResolveAttentionItem = (item) => {
    playClickSound();
    if (item.rawTask && onOpenEditTask) {
      onOpenEditTask(item.rawTask);
    } else {
      onNavigate?.('tasks');
    }
  };

  const priorityTaskCount = tasks.filter((t) => t.status !== 'COMPLETED' && (t.priority === 'URGENT' || t.priority === 'HIGH')).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
      
      {/* =========================================================================
          DYNAMIC "NOW" SECTION AT THE TOP
      {/* =========================================================================
          COMMAND CENTER HEADER & OPERATIONAL BAR
          ========================================================================= */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '14px 16px',
        backgroundColor: '#0e1422',
        borderRadius: '6px',
        border: '1px solid #1a2336'
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', minWidth: 0, flex: '1 1 260px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '4px',
            backgroundColor: '#131b2e',
            border: '1px solid #1a2336',
            color: '#818cf8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginTop: '2px'
          }}>
            <Target size={17} />
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h1 style={{
                fontSize: '1.125rem',
                fontWeight: 700,
                color: '#f8fafc',
                margin: 0,
                letterSpacing: '-0.01em',
                fontFamily: 'var(--font-main)'
              }}>
                Hello, {userName}
              </h1>
              <span style={{
                fontSize: '0.625rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#818cf8',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                border: '1px solid rgba(99, 102, 241, 0.25)',
                padding: '2px 7px',
                borderRadius: '3px',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}>
                Command Center
              </span>
            </div>
            <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '4px 0 0', lineHeight: 1.45 }}>
              {tasks.length === 0
                ? 'Your workspace is empty and ready. Create your first task or project to get started.'
                : `${priorityTaskCount} high-priority item${priorityTaskCount === 1 ? '' : 's'} · ${tasks.length} total task${tasks.length === 1 ? '' : 's'} in ${activeWorkspace?.name || 'Workspace'}`}
            </p>
          </div>
        </div>

        {/* Real-time Status Telemetry Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* Sound FX Toggle */}
          <button
            onClick={handleToggleSound}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              backgroundColor: '#090d16',
              color: soundOn ? '#818cf8' : '#64748b',
              border: '1px solid #1a2336',
              height: '30px',
              padding: '0 10px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.75rem',
              fontWeight: 600
            }}
            title={soundOn ? 'Mute audio feedback' : 'Enable audio feedback'}
          >
            {soundOn ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span className="desktop-only">{soundOn ? 'Audio Live' : 'Muted'}</span>
          </button>

          {/* Embedded Flow Intelligence Trigger */}
          <button
            onClick={onOpenFlowIntelligence}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              backgroundColor: '#090d16',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              height: '30px',
              padding: '0 10px',
              borderRadius: '4px',
              color: '#818cf8',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.12s ease'
            }}
            title="Open Flow Intelligence Panel (I)"
          >
            <Sparkles size={12} color="#818cf8" />
            <span>Flow Intelligence</span>
            <span style={{
              fontSize: '0.625rem',
              backgroundColor: 'rgba(99, 102, 241, 0.2)',
              color: '#c7d2fe',
              padding: '1px 5px',
              borderRadius: '2px'
            }}>
              {attentionItems.length}
            </span>
          </button>

          {/* Quick Flow Pulse Indicator */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#090d16',
            height: '30px',
            padding: '0 10px',
            borderRadius: '4px',
            border: '1px solid #1a2336'
          }}>
            <Activity size={13} color="#10b981" />
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#f1f5f9', fontFamily: 'var(--font-mono)' }}>
              Flow {flowScoreData.score}%
            </span>
          </div>

          <button
            onClick={() => onOpenCreateTask?.()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              backgroundColor: '#6366f1',
              color: '#ffffff',
              border: '1px solid #4f46e5',
              borderRadius: '4px',
              height: '30px',
              padding: '0 12px',
              fontSize: '0.785rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <span>+ Quick Create</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          PRIORITY INTELLIGENCE: "FOCUS NOW"
          ========================================================================= */}
      <div style={{
        backgroundColor: '#0e1422',
        borderRadius: '6px',
        border: '1px solid #1f2b42',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {/* Top Tag & Recommendation Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.6875rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#818cf8',
              backgroundColor: 'rgba(99, 102, 241, 0.1)',
              border: '1px solid rgba(99, 102, 241, 0.25)',
              padding: '2px 7px',
              borderRadius: '3px',
              maxWidth: '100%'
            }}>
              <Zap size={12} style={{ flexShrink: 0 }} />
              <span>FOCUS NOW · TOP RECOMMENDATION</span>
            </div>

            <span style={{
              fontSize: '0.6875rem',
              fontWeight: 700,
              padding: '2px 6px',
              borderRadius: '3px',
              backgroundColor: focusNowTask ? 'rgba(239, 68, 68, 0.12)' : 'rgba(100, 116, 139, 0.12)',
              color: focusNowTask ? '#fca5a5' : '#94a3b8',
              border: focusNowTask ? '1px solid rgba(239, 68, 68, 0.25)' : '1px solid rgba(100, 116, 139, 0.25)'
            }}>
              {focusNowTask ? focusNowTask.priority : 'READY'}
            </span>
          </div>

          {/* Active countdown pill if timer running */}
          {isFocusActive && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#090d16',
              border: '1px solid #10b981',
              padding: '2px 8px',
              borderRadius: '4px',
              color: '#86efac',
              fontSize: '0.75rem',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)'
            }}>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981' }} />
              <span>Active Focus: {formatTimer(focusTimeLeft)}</span>
            </div>
          )}
        </div>

        {focusNowTask ? (
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '16px',
            flexWrap: 'wrap'
          }}>
            <div style={{ flex: '1 1 260px', minWidth: 0, width: '100%' }}>
              <h2 style={{
                fontSize: '1.05rem',
                fontWeight: 700,
                color: '#f8fafc',
                margin: '0 0 8px',
                lineHeight: 1.35,
                letterSpacing: '-0.01em'
              }}>
                {focusNowTask.title}
              </h2>

              {/* Context Metadata Row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px 14px', flexWrap: 'wrap', fontSize: '0.75rem', color: '#94a3b8' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ color: '#64748b' }}>Project:</span>
                  <span style={{ color: '#f1f5f9', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: focusNowTask.projectColor }} />
                    {focusNowTask.project}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} color="#f59e0b" />
                  <span style={{ color: '#cbd5e1' }}>{focusNowTask.deadline}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ color: '#64748b' }}>Estimated:</span>
                  <span style={{ color: '#818cf8', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{focusNowTask.estimatedTime}</span>
                </div>
              </div>

              {/* Details Callout */}
              <div style={{
                marginTop: '10px',
                padding: '8px 12px',
                backgroundColor: '#090d16',
                borderRadius: '4px',
                border: '1px solid #1a2336',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '6px',
                fontSize: '0.75rem',
                color: '#cbd5e1',
                lineHeight: 1.45
              }}>
                <Sparkles size={13} color="#818cf8" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <span style={{ color: '#818cf8', fontWeight: 700 }}>Task Summary: </span>
                  {focusNowTask.whyItMatters}
                </div>
              </div>
            </div>

            {/* Action Cockpit Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={toggleFocusSession}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: isFocusActive ? '#d97706' : '#6366f1',
                  color: '#ffffff',
                  border: `1px solid ${isFocusActive ? '#b45309' : '#4f46e5'}`,
                  borderRadius: '4px',
                  height: '32px',
                  padding: '0 14px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {isFocusActive ? <Pause size={13} /> : <Play size={13} />}
                <span>{isFocusActive ? 'Pause Session' : 'Start Focus (45m)'}</span>
              </button>

              <button
                onClick={() => {
                  playClickSound();
                  if (focusNowTask.rawTask && onOpenEditTask) {
                    onOpenEditTask(focusNowTask.rawTask);
                  } else {
                    onOpenCreateTask?.();
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#131b2e',
                  color: '#e2e8f0',
                  border: '1px solid #1a2336',
                  borderRadius: '4px',
                  height: '32px',
                  padding: '0 12px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <ExternalLink size={13} />
                <span>Open Task</span>
              </button>

              <button
                onClick={handleSnoozeFocus}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: 'transparent',
                  color: '#94a3b8',
                  border: '1px solid #1a2336',
                  borderRadius: '4px',
                  height: '32px',
                  padding: '0 10px',
                  fontSize: '0.8125rem',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
                title="Skip to next task"
              >
                <Clock size={13} />
                <span>Next Task</span>
              </button>
            </div>
          </div>
        ) : (
          <div style={{
            padding: '1.25rem',
            backgroundColor: '#090d16',
            borderRadius: '6px',
            border: '1px dashed #263552',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem'
          }}>
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc', marginBottom: '4px' }}>
                No active tasks to focus on yet
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                Create your first task to track priorities, deadlines, and deep-focus sessions from real workspace records.
              </div>
            </div>
            <button
              onClick={() => onOpenCreateTask?.()}
              className="btn btn-primary"
              style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
            >
              + Create First Task
            </button>
          </div>
        )}
      </div>

      {/* =========================================================================
          TWO-COLUMN INTELLIGENCE SECTION
          Left: UP NEXT + PROJECT PULSE
          Right: ATTENTION REQUIRED + FLOW SCORE
          ========================================================================= */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1.45fr) minmax(0, 1fr)',
        gap: '12px',
        alignItems: 'start'
      }} className="workspace-main-grid">

        {/* LEFT COLUMN: UP NEXT TIMELINE & PROJECT PULSE */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 }}>

          {/* 1. UP NEXT - Chronological Timeline of Upcoming Work */}
          <div style={{
            backgroundColor: '#0e1422',
            borderRadius: '6px',
            border: '1px solid #1a2336',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            minWidth: 0
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', minWidth: 0 }}>
                <Clock size={15} color="#818cf8" style={{ flexShrink: 0 }} />
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                  UP NEXT
                </h3>
                <span style={{ fontSize: '0.6875rem', color: '#64748b' }}>
                  Execution Timeline Today
                </span>
              </div>

              <span style={{
                fontSize: '0.6875rem',
                fontWeight: 600,
                color: '#818cf8',
                backgroundColor: '#090d16',
                border: '1px solid #1a2336',
                padding: '2px 6px',
                borderRadius: '3px',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}>
                {upNextTimeline.length} Scheduled
              </span>
            </div>

            {/* Timeline Stream */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {upNextTimeline.length === 0 ? (
                <div style={{ padding: '1.25rem', textAlign: 'center', backgroundColor: '#090d16', borderRadius: '4px', border: '1px dashed #1f2b42', color: '#64748b', fontSize: '0.78rem' }}>
                  No upcoming tasks scheduled. New tasks you create will appear here ordered by priority and due date.
                </div>
              ) : upNextTimeline.map((item) => {
                const isActive = item.status === 'ACTIVE_NOW';
                return (
                  <div
                    key={item.id}
                    className="up-next-row"
                    onClick={() => {
                      playClickSound();
                      if (item.rawTask && onOpenEditTask) onOpenEditTask(item.rawTask);
                      else onNavigate?.('calendar');
                    }}
                    style={{
                      backgroundColor: isActive ? '#131b2e' : '#0c101a',
                      border: isActive ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid #1a2336'
                    }}
                  >
                    <div className="up-next-left">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                        <div
                          className="up-next-time"
                          style={{ color: isActive ? '#818cf8' : '#94a3b8' }}
                        >
                          {item.timeRange}
                        </div>

                        <div style={{
                          width: '6px',
                          height: '6px',
                          borderRadius: '50%',
                          backgroundColor: isActive ? '#10b981' : '#6366f1',
                          flexShrink: 0
                        }} />
                      </div>

                      <div style={{ minWidth: 0, flex: 1, width: '100%' }}>
                        <div
                          className="up-next-title"
                          style={{ color: isActive ? '#f8fafc' : '#e2e8f0' }}
                        >
                          {item.title}
                        </div>
                        <div style={{ fontSize: '0.6875rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px 8px', flexWrap: 'wrap', marginTop: '2px' }}>
                          <span>{item.project}</span>
                          {item.assignee && (
                            <span style={{ color: '#94a3b8' }}>Assigned: {item.assignee}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="up-next-tag" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{
                        fontSize: '0.625rem',
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: '3px',
                        backgroundColor: '#090d16',
                        color: isActive ? '#818cf8' : '#94a3b8',
                        border: '1px solid #1a2336',
                        whiteSpace: 'nowrap'
                      }}>
                        {item.tag}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. PROJECT PULSE - Visual Project Health Indicators */}
          <div style={{
            backgroundColor: '#0e1422',
            borderRadius: '6px',
            border: '1px solid #1a2336',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', minWidth: 0 }}>
                <Activity size={15} color="#10b981" style={{ flexShrink: 0 }} />
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                  PROJECT PULSE
                </h3>
                <span style={{ fontSize: '0.6875rem', color: '#64748b' }}>
                  Progress, blockers & team velocity
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {onCreateProject && (
                  <button
                    onClick={() => setIsAddingProject((prev) => !prev)}
                    style={{
                      background: '#131b2e',
                      border: '1px solid #1f2b42',
                      color: '#cbd5e1',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      borderRadius: '4px',
                      padding: '3px 8px',
                      cursor: 'pointer'
                    }}
                  >
                    + New Project
                  </button>
                )}
                <button
                  onClick={() => onNavigate?.('kanban')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#818cf8',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '2px'
                  }}
                >
                  <span>View Board</span>
                  <ChevronRight size={12} />
                </button>
              </div>
            </div>

            {isAddingProject && (
              <form onSubmit={handleInlineProjectSubmit} style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  required
                  value={inlineProjectName}
                  onChange={(e) => setInlineProjectName(e.target.value)}
                  placeholder="Enter new project name..."
                  className="form-input"
                  style={{ fontSize: '0.8rem', padding: '0.4rem 0.65rem' }}
                  autoFocus
                />
                <button type="submit" className="btn btn-primary" style={{ padding: '0.4rem 0.85rem', fontSize: '0.78rem' }}>
                  Create
                </button>
              </form>
            )}

            {/* Project Health Cards Grid */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {projectPulseList.length === 0 ? (
                <div style={{ padding: '1.25rem', textAlign: 'center', backgroundColor: '#090d16', borderRadius: '4px', border: '1px dashed #1f2b42', color: '#64748b', fontSize: '0.78rem' }}>
                  No projects created yet. Click <strong>+ New Project</strong> above or in the sidebar to organize tasks by project.
                </div>
              ) : projectPulseList.map((proj) => {
                const isAtRisk = proj.healthStatus === 'AT_RISK';
                return (
                  <div
                    key={proj.id}
                    onClick={() => { playClickSound(); onNavigate?.('kanban'); }}
                    style={{
                      padding: '10px 12px',
                      backgroundColor: '#0c101a',
                      borderRadius: '4px',
                      border: isAtRisk ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid #1a2336',
                      cursor: 'pointer',
                      transition: 'border-color 0.12s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', flexWrap: 'wrap', gap: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                        <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: proj.color, flexShrink: 0 }} />
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f1f5f9' }}>
                          {proj.name}
                        </span>
                      </div>

                      <span style={{
                        fontSize: '0.625rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        padding: '2px 5px',
                        borderRadius: '3px',
                        backgroundColor: isAtRisk ? 'rgba(245, 158, 11, 0.12)' : proj.totalCount === 0 ? 'rgba(100, 116, 139, 0.12)' : 'rgba(16, 185, 129, 0.12)',
                        color: isAtRisk ? '#fcd34d' : proj.totalCount === 0 ? '#94a3b8' : '#86efac',
                        border: isAtRisk ? '1px solid rgba(245, 158, 11, 0.25)' : proj.totalCount === 0 ? '1px solid rgba(100, 116, 139, 0.25)' : '1px solid rgba(16, 185, 129, 0.25)'
                      }}>
                        {isAtRisk ? `▲ At Risk (${proj.blockedTasks} Blocked)` : proj.totalCount === 0 ? 'No Tasks Yet' : '● Healthy'}
                      </span>
                    </div>

                    <div style={{
                      width: '100%',
                      height: '4px',
                      backgroundColor: '#131b2e',
                      borderRadius: '2px',
                      overflow: 'hidden',
                      margin: '6px 0'
                    }}>
                      <div style={{
                        width: `${proj.progress}%`,
                        height: '100%',
                        backgroundColor: isAtRisk ? '#f59e0b' : proj.color,
                        borderRadius: '2px',
                        transition: 'width 0.3s ease'
                      }} />
                    </div>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '0.6875rem',
                      color: '#64748b',
                      flexWrap: 'wrap',
                      gap: '4px 12px'
                    }}>
                      <span>{proj.completedCount}/{proj.totalCount} tasks ({proj.progress}%)</span>
                      <span style={{ color: isAtRisk ? '#f59e0b' : '#94a3b8' }}>{proj.deadlineStatus}</span>
                      <span>{proj.recentActivity}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: ATTENTION REQUIRED + FLOW SCORE */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 }}>

          {/* 3. ATTENTION REQUIRED: Critical Exceptions Engine */}
          <div style={{
            backgroundColor: '#0e1422',
            borderRadius: '6px',
            border: '1px solid #1a2336',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            minWidth: 0
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldAlert size={15} color="#ef4444" />
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                  ATTENTION REQUIRED
                </h3>
                <span style={{
                  fontSize: '0.625rem',
                  fontWeight: 700,
                  backgroundColor: 'rgba(239, 68, 68, 0.12)',
                  color: '#fca5a5',
                  padding: '1px 5px',
                  borderRadius: '3px'
                }}>
                  {attentionItems.length}
                </span>
              </div>

              {/* Exception Category Filters */}
              <div style={{ display: 'flex', backgroundColor: '#090d16', padding: '2px', borderRadius: '4px', border: '1px solid #1a2336' }}>
                {['ALL', 'BLOCKED', 'OVERDUE'].map((f) => (
                  <button
                    key={f}
                    onClick={() => { playClickSound(); setAttentionFilter(f); }}
                    style={{
                      padding: '2px 6px',
                      fontSize: '0.625rem',
                      fontWeight: 700,
                      borderRadius: '3px',
                      border: 'none',
                      cursor: 'pointer',
                      backgroundColor: attentionFilter === f ? '#6366f1' : 'transparent',
                      color: attentionFilter === f ? '#ffffff' : '#64748b'
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Exceptions Items List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {filteredAttention.length === 0 ? (
                <div style={{ padding: '1.25rem', textAlign: 'center', backgroundColor: '#090d16', borderRadius: '4px', border: '1px dashed #1f2b42', color: '#64748b', fontSize: '0.78rem' }}>
                  All clear — no blocked, overdue, or urgent tasks need attention right now.
                </div>
              ) : filteredAttention.map((item) => {
                const isCritical = item.severity === 'CRITICAL';
                return (
                  <div
                    key={item.id}
                    style={{
                      padding: '8px 10px',
                      backgroundColor: '#0c101a',
                      borderRadius: '4px',
                      border: isCritical ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid #1a2336',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' }}>
                      <span style={{
                        fontSize: '0.625rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: item.type === 'BLOCKED' ? '#f87171' : item.type === 'OVERDUE' ? '#fb923c' : '#38bdf8'
                      }}>
                        {item.type}
                      </span>
                      <span style={{ fontSize: '0.6875rem', color: '#64748b' }}>
                        {item.timeDelta}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.785rem', fontWeight: 600, color: '#f1f5f9', lineHeight: 1.35 }}>
                      {item.title}
                    </div>

                    <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                      {item.reason}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px' }}>
                      <span style={{ fontSize: '0.6875rem', color: '#64748b' }}>
                        {item.project}
                      </span>

                      <button
                        onClick={() => handleResolveAttentionItem(item)}
                        style={{
                          background: '#131b2e',
                          border: '1px solid #1a2336',
                          color: '#818cf8',
                          borderRadius: '3px',
                          padding: '2px 7px',
                          fontSize: '0.6875rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {item.actionLabel}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. FLOW SCORE: Operational Productivity Index */}
          <div style={{
            backgroundColor: '#0e1422',
            borderRadius: '6px',
            border: '1px solid #1a2336',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <TrendingUp size={15} color="#38bdf8" />
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                  FLOW SCORE
                </h3>
              </div>

              <span style={{ fontSize: '0.6875rem', color: '#10b981', fontWeight: 700 }}>
                {flowScoreData.statusText}
              </span>
            </div>

            {/* Composite Score Circle & Status */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '8px 12px',
              backgroundColor: '#090d16',
              borderRadius: '4px',
              border: '1px solid #1a2336'
            }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                border: '2px solid #6366f1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <span style={{
                  fontSize: '1.15rem',
                  fontWeight: 800,
                  color: '#f8fafc',
                  fontFamily: 'var(--font-mono)'
                }}>
                  {flowScoreData.score}
                </span>
              </div>

              <div>
                <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#f8fafc' }}>
                  {flowScoreData.statusText}
                </div>
                <div style={{ fontSize: '0.6875rem', color: '#64748b', marginTop: '1px' }}>
                  {flowScoreData.subText}
                </div>
              </div>
            </div>

            {/* 4 Core Breakdown Bars (Solid Flat Colors) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {flowScoreData.metrics.map((m, idx) => (
                <div key={idx}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.6875rem', marginBottom: '2px' }}>
                    <span style={{ color: '#cbd5e1', fontWeight: 500 }}>{m.label}</span>
                    <span style={{ color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>{m.value}</span>
                  </div>
                  <div style={{
                    width: '100%',
                    height: '3px',
                    backgroundColor: '#131b2e',
                    borderRadius: '2px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${m.percent}%`,
                      height: '100%',
                      backgroundColor: m.tone,
                      borderRadius: '2px',
                      transition: 'width 0.3s ease'
                    }} />
                  </div>
                </div>
              ))}
            </div>

            <p style={{ fontSize: '0.6875rem', color: '#64748b', margin: '2px 0 0', lineHeight: 1.4 }}>
              Flow Score aggregates time-on-task, completion ratio, and low friction context switching across current sprint.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}
