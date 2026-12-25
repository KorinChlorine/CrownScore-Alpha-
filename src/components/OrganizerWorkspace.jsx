import { Fragment, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  History,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Plus,
  Printer,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PodiumRevealModal } from './PodiumRevealModal';
import { COVER_PRESETS } from '../data/demoEvent';
import { parseRubricPrompt } from '../utils/aiRubricParser';
import {
  buildContestantEmail,
  buildJudgeConfirmationEmail,
} from '../utils/emailTemplates';
import {
  buildCsv,
  computeJudgeProgress,
  computeStandings,
  downloadTextFile,
} from '../utils/tabulation';
import { runEventVerification } from '../utils/verification';

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function OrganizerWorkspace({
  user,
  events,
  activeEvent,
  onSelectEvent,
  onCreateEvent,
  onUpdateEvent,
  onOpenJudgeBallot,
  onSwitchToContestant,
  onLogout,
  notify,
}) {
  const [tab, setTab] = useState('results');
  const [filterRoundId, setFilterRoundId] = useState('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [showPodium, setShowPodium] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [emailPreview, setEmailPreview] = useState(null);

  // Setup inputs
  const [ruleInput, setRuleInput] = useState(
    '40% Stage Presentation, 35% Live Execution, 25% Overall Impact'
  );
  const [newRoundName, setNewRoundName] = useState('');
  const [newAwardTitle, setNewAwardTitle] = useState('');
  const [newAwardWinner, setNewAwardWinner] = useState('');

  // Entries inputs
  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candGroup, setCandGroup] = useState('');
  const [candTitle, setCandTitle] = useState('');

  // Judges inputs
  const [judgeName, setJudgeName] = useState('');
  const [judgeEmail, setJudgeEmail] = useState('');
  const [judgeRole, setJudgeRole] = useState('Panel Judge');

  // Dispatch config
  const [includeRank, setIncludeRank] = useState(true);
  const [includeBreakdown, setIncludeBreakdown] = useState(true);
  const [includeRemarks, setIncludeRemarks] = useState(true);
  const [contestantMsg, setContestantMsg] = useState(
    'Thank you for being part of our competition. Your verified placement, criterion breakdown, and panel feedback are ready below.'
  );
  const [judgeMsg, setJudgeMsg] = useState(
    'Thank you for your time and discernment on the judging panel. Below is your official ballot certification receipt.'
  );

  const standings = useMemo(
    () =>
      computeStandings(activeEvent, {
        onlyRoundId: filterRoundId === 'all' ? null : filterRoundId,
      }),
    [activeEvent, filterRoundId]
  );

  const filteredStandings = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return standings;
    return standings.filter(
      (r) =>
        r.contestant.name.toLowerCase().includes(q) ||
        (r.contestant.representation || '').toLowerCase().includes(q) ||
        (r.contestant.category || '').toLowerCase().includes(q) ||
        String(r.contestant.number).includes(q)
    );
  }, [standings, search]);

  const judgeProgress = useMemo(
    () => computeJudgeProgress(activeEvent),
    [activeEvent]
  );

  const verification = useMemo(
    () => runEventVerification(activeEvent, standings),
    [activeEvent, standings]
  );

  const doneCount = judgeProgress.filter((p) => p.isComplete).length;
  const lockedCount = activeEvent.judges.filter((j) => j.isLocked).length;
  const leader = standings[0] || null;

  function appendAudit(prev, action, detail) {
    return [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        actor: user?.name || 'Organizer',
        action,
        detail,
      },
      ...(prev.auditLogs || []),
    ];
  }

  function handleCoverUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateEvent((prev) => ({ ...prev, coverImage: reader.result }));
        notify('Cover banner updated');
      }
    };
    reader.readAsDataURL(file);
  }

  function applyQuickRules(e) {
    e.preventDefault();
    if (!ruleInput.trim()) return;
    const parsed = parseRubricPrompt(ruleInput);
    onUpdateEvent((prev) => ({
      ...prev,
      rounds: parsed,
      scores: {},
      auditLogs: appendAudit(prev, 'Rebuilt Rubric', ruleInput.trim()),
    }));
    setFilterRoundId('all');
    notify('Rubric updated');
  }

  function addRound(e) {
    e.preventDefault();
    if (!newRoundName.trim()) return;
    const round = {
      id: `r-${Date.now()}`,
      name: newRoundName.trim(),
      weightPercent: 50,
      backToZero: false,
      criteria: [
        {
          id: `cr-${Date.now()}-1`,
          name: 'Criterion 1',
          weightPercent: 50,
          maxScore: 100,
          description: '',
        },
        {
          id: `cr-${Date.now()}-2`,
          name: 'Criterion 2',
          weightPercent: 50,
          maxScore: 100,
          description: '',
        },
      ],
    };
    onUpdateEvent((prev) => ({
      ...prev,
      rounds: [...prev.rounds, round],
      auditLogs: appendAudit(prev, 'Added Round', round.name),
    }));
    setNewRoundName('');
    notify('Round added');
  }

  function updateCriterion(roundId, critId, patch) {
    onUpdateEvent((prev) => ({
      ...prev,
      rounds: prev.rounds.map((r) =>
        r.id !== roundId
          ? r
          : {
              ...r,
              criteria: r.criteria.map((c) =>
                c.id === critId ? { ...c, ...patch } : c
              ),
            }
      ),
    }));
  }

  function addCriterion(roundId) {
    onUpdateEvent((prev) => ({
      ...prev,
      rounds: prev.rounds.map((r) =>
        r.id !== roundId
          ? r
          : {
              ...r,
              criteria: [
                ...r.criteria,
                {
                  id: `cr-${Date.now()}`,
                  name: 'New Criterion',
                  weightPercent: 20,
                  maxScore: 100,
                  description: '',
                },
              ],
            }
      ),
    }));
  }

  function removeCriterion(roundId, critId) {
    onUpdateEvent((prev) => ({
      ...prev,
      rounds: prev.rounds.map((r) =>
        r.id !== roundId
          ? r
          : {
              ...r,
              criteria: r.criteria.filter((c) => c.id !== critId),
            }
      ),
    }));
  }

  function handleAddContestant(e) {
    e.preventDefault();
    if (!candName.trim()) return;
    onUpdateEvent((prev) => {
      const nextNum = prev.contestants.length
        ? Math.max(...prev.contestants.map((c) => c.number)) + 1
        : 1;
      return {
        ...prev,
        contestants: [
          ...prev.contestants,
          {
            id: `c-${Date.now()}`,
            userId: null,
            number: nextNum,
            name: candName.trim(),
            email: candEmail.trim(),
            representation: candGroup.trim() || `Entry ${String(nextNum).padStart(2, '0')}`,
            submissionTitle: candTitle.trim(),
            category: prev.category || 'Open',
            bio: '',
            avatarUrl: '',
            selfRegistered: false,
          },
        ],
        auditLogs: appendAudit(prev, 'Added Entry', `#${nextNum} ${candName.trim()}`),
      };
    });
    setCandName('');
    setCandEmail('');
    setCandGroup('');
    setCandTitle('');
    notify('Contestant added');
  }

  function handleAddJudge(e) {
    e.preventDefault();
    if (!judgeName.trim()) return;
    const code = `JDG-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    onUpdateEvent((prev) => ({
      ...prev,
      judges: [
        ...prev.judges,
        {
          id: `j-${Date.now()}`,
          name: judgeName.trim(),
          email: judgeEmail.trim(),
          title: judgeRole.trim() || 'Panel Judge',
          affiliation: '',
          expertise: '',
          accessCode: code,
          avatarUrl: '',
          signature: '',
          profileComplete: false,
          isLocked: false,
          submittedAt: null,
        },
      ],
      auditLogs: appendAudit(prev, 'Invited Judge', `${judgeName.trim()} (${code})`),
    }));
    setJudgeName('');
    setJudgeEmail('');
    notify(`Judge added • Code ${code}`);
  }

  function handleAddAward(e) {
    e.preventDefault();
    if (!newAwardTitle.trim() || !newAwardWinner) return;
    onUpdateEvent((prev) => ({
      ...prev,
      specialAwards: [
        ...(prev.specialAwards || []),
        {
          id: `aw-${Date.now()}`,
          title: newAwardTitle.trim(),
          contestantId: newAwardWinner,
        },
      ],
    }));
    setNewAwardTitle('');
    notify('Special award assigned');
  }

  function dispatchAllContestantEmails() {
    const now = new Date().toISOString();
    const records = standings.map((row) => ({
      id: `dsp-c-${row.contestant.id}-${Date.now()}`,
      type: 'contestant',
      recipientId: row.contestant.id,
      recipientName: row.contestant.name,
      email: row.contestant.email || 'No email set',
      sentAt: now,
      status: row.contestant.email ? 'Sent' : 'Missing Email',
    }));
    onUpdateEvent((prev) => ({
      ...prev,
      resultsPublished: true,
      emailDispatches: [...records, ...(prev.emailDispatches || [])],
      auditLogs: appendAudit(
        prev,
        'Dispatched Contestant Results',
        `Published & emailed ${records.filter((r) => r.status === 'Sent').length} contestants`
      ),
    }));
    notify('Official scores dispatched to contestants & published to portal');
  }

  function dispatchAllJudgeConfirmations() {
    const now = new Date().toISOString();
    const records = judgeProgress.map((p) => ({
      id: `dsp-j-${p.judge.id}-${Date.now()}`,
      type: 'judge',
      recipientId: p.judge.id,
      recipientName: p.judge.name,
      email: p.judge.email || 'No email set',
      sentAt: now,
      status: p.judge.email ? 'Sent' : 'Missing Email',
    }));
    onUpdateEvent((prev) => ({
      ...prev,
      emailDispatches: [...records, ...(prev.emailDispatches || [])],
      auditLogs: appendAudit(
        prev,
        'Dispatched Judge Receipts',
        `Sent ${records.filter((r) => r.status === 'Sent').length} judge confirmation emails`
      ),
    }));
    notify('Confirmation receipts dispatched to judges');
  }

  function copyText(text, label) {
    navigator.clipboard?.writeText(text);
    notify(label);
  }

  return (
    <div className="app-shell">
      <div className="frame">
        <header className="topbar">
          <BrandLogo size={32} subtitle={user?.organization || 'Organizer Console'} />

          <nav className="nav">
            {[
              ['results', 'Results', BarChart3],
              ['event', 'Event & Rubric', Settings],
              ['entries', 'Contestants', Users],
              ['judges', 'Judges', ShieldCheck],
              ['dispatch', 'Dispatch', Send],
            ].map(([id, label, Icon]) => (
              <button
                key={id}
                className={`nav-btn ${tab === id ? 'active' : ''}`}
                onClick={() => setTab(id)}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </nav>

          <div className="actions">
            <button className="btn btn-glass btn-sm" onClick={onCreateEvent}>
              <Plus size={14} /> Event
            </button>
            <button className="btn btn-glass btn-sm" onClick={onSwitchToContestant}>
              Contestant View
            </button>
            <button className="btn btn-quiet btn-sm" onClick={onLogout} title="Sign Out">
              <LogOut size={15} />
            </button>
          </div>
        </header>

        <main className="stack">
          {/* Rich Competition Hero Banner */}
          <div
            className="event-banner"
            style={{
              background: activeEvent.coverImage
                ? `url(${activeEvent.coverImage}) center / cover`
                : activeEvent.coverPreset,
            }}
          >
            <div className="row">
              <div className="actions">
                <span className="pill pill-purple">
                  {activeEvent.category || 'Competition'}
                </span>
                <button
                  className="pill"
                  style={{ cursor: 'pointer', border: 'none' }}
                  onClick={() =>
                    copyText(activeEvent.joinCode, `Join code copied: ${activeEvent.joinCode}`)
                  }
                >
                  <KeyRound size={12} /> Code: {activeEvent.joinCode}
                </button>
                <span
                  className={`pill ${activeEvent.resultsPublished ? 'pill-ok' : 'pill-amber'}`}
                >
                  {activeEvent.resultsPublished ? 'Published' : 'Draft / Live Scoring'}
                </span>
              </div>

              <div className="actions no-print">
                {events.length > 1 && (
                  <select
                    className="select"
                    value={activeEvent.id}
                    onChange={(e) => {
                      onSelectEvent(e.target.value);
                      setFilterRoundId('all');
                    }}
                  >
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => setShowPodium(true)}
                >
                  <Trophy size={14} /> Stage Reveal
                </button>
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <h1 className="page-title">{activeEvent.name}</h1>
              {activeEvent.tagline && (
                <div className="muted" style={{ color: '#e2e8f0', marginTop: 4 }}>
                  {activeEvent.tagline}
                </div>
              )}
              <div className="row-start muted" style={{ marginTop: 10, gap: 16 }}>
                {activeEvent.date && (
                  <span className="row-start" style={{ gap: 5 }}>
                    <Calendar size={14} /> {activeEvent.date}
                  </span>
                )}
                {activeEvent.venue && (
                  <span className="row-start" style={{ gap: 5 }}>
                    <MapPin size={14} /> {activeEvent.venue}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ============ TAB 1: RESULTS & ANALYTICS ============ */}
          {tab === 'results' && (
            <>
              <div className="grid-4">
                <div className="glass glass-sm">
                  <div className="label">Contestants</div>
                  <div className="metric">{activeEvent.contestants.length}</div>
                </div>
                <div className="glass glass-sm">
                  <div className="label">Judges Complete</div>
                  <div className="metric">
                    {doneCount}/{activeEvent.judges.length}
                  </div>
                </div>
                <div className="glass glass-sm">
                  <div className="label">Certified Ballots</div>
                  <div className="metric">
                    {lockedCount}/{activeEvent.judges.length}
                  </div>
                </div>
                <div className="glass glass-sm">
                  <div className="label">Current Leader</div>
                  <div className="metric" style={{ fontSize: 22, paddingTop: 6 }}>
                    {leader ? leader.contestant.name : '—'}
                  </div>
                </div>
              </div>

              <div className="glass stack">
                <div className="row no-print">
                  <div className="row-start" style={{ flex: 1 }}>
                    <input
                      className="input"
                      style={{ maxWidth: 260 }}
                      placeholder="Search entries, group, category..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    {activeEvent.rounds.length > 1 && (
                      <select
                        className="select"
                        value={filterRoundId}
                        onChange={(e) => setFilterRoundId(e.target.value)}
                      >
                        <option value="all">Overall Final</option>
                        {activeEvent.rounds.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="actions">
                    <button
                      className={`btn btn-sm ${
                        activeEvent.useNormalization ? 'btn-primary' : 'btn-glass'
                      }`}
                      onClick={() =>
                        onUpdateEvent((prev) => ({
                          ...prev,
                          useNormalization: !prev.useNormalization,
                          auditLogs: appendAudit(
                            prev,
                            !prev.useNormalization
                              ? 'Enabled Balanced Scaling'
                              : 'Switched to Raw Scores',
                            'Tabulation mode changed'
                          ),
                        }))
                      }
                    >
                      {activeEvent.useNormalization ? 'Balanced (Z-Score)' : 'Raw Avg'}
                    </button>
                    <button
                      className="btn btn-glass btn-sm"
                      onClick={() => setShowAuditModal(true)}
                    >
                      <History size={14} /> Audit ({activeEvent.auditLogs?.length || 0})
                    </button>
                    <button
                      className="btn btn-glass btn-sm"
                      onClick={() => {
                        downloadTextFile(
                          `${activeEvent.name.toLowerCase().replace(/\s+/g, '-')}-results.csv`,
                          buildCsv(activeEvent, standings)
                        );
                        notify('CSV exported');
                      }}
                    >
                      <Download size={14} /> CSV
                    </button>
                    <button
                      className="btn btn-glass btn-sm"
                      onClick={() => window.print()}
                    >
                      <Printer size={14} /> Print
                    </button>
                  </div>
                </div>

                {/* Expandable Judgify Score Matrix */}
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Contestant</th>
                        {activeEvent.judges.map((j) => (
                          <th key={j.id} className="num">
                            {j.name.split(' ')[0]}
                          </th>
                        ))}
                        {activeEvent.useNormalization && <th className="num">Raw</th>}
                        <th className="num">Final</th>
                        <th className="no-print" />
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStandings.map((row) => {
                        const isOpen = expandedId === row.contestant.id;
                        return (
                          <Fragment key={row.contestant.id}>
                            <tr
                              style={{ cursor: 'pointer' }}
                              onClick={() =>
                                setExpandedId(isOpen ? null : row.contestant.id)
                              }
                            >
                              <td>
                                <div className={`rank-num ${row.rank <= 3 ? 'top' : ''}`}>
                                  {row.rank}
                                </div>
                              </td>
                              <td>
                                <div className="row-start" style={{ gap: 10 }}>
                                  <div className="avatar" style={{ width: 34, height: 34 }}>
                                    {row.contestant.avatarUrl ? (
                                      <img
                                        src={row.contestant.avatarUrl}
                                        alt={row.contestant.name}
                                      />
                                    ) : (
                                      getInitials(row.contestant.name)
                                    )}
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 700 }}>
                                      {row.contestant.name}{' '}
                                      {row.isTie && (
                                        <span className="pill pill-amber">TIE</span>
                                      )}
                                      {row.shortlistCount > 0 && (
                                        <span
                                          className="pill pill-purple"
                                          style={{ marginLeft: 4 }}
                                        >
                                          ★ {row.shortlistCount}
                                        </span>
                                      )}
                                    </div>
                                    <div className="label">
                                      #{row.contestant.number} • {row.contestant.representation}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              {activeEvent.judges.map((j) => (
                                <td key={j.id} className="num muted">
                                  {row.judgeAverages[j.id] !== undefined
                                    ? row.judgeAverages[j.id].toFixed(2)
                                    : '—'}
                                </td>
                              ))}
                              {activeEvent.useNormalization && (
                                <td className="num muted">{row.rawTotal.toFixed(2)}</td>
                              )}
                              <td
                                className="num"
                                style={{
                                  fontWeight: 800,
                                  fontSize: 16,
                                  color: '#f5d0fe',
                                }}
                              >
                                {row.finalScore.toFixed(2)}
                              </td>
                              <td className="num no-print">
                                {isOpen ? (
                                  <ChevronUp size={16} color="#94a3b8" />
                                ) : (
                                  <ChevronDown size={16} color="#94a3b8" />
                                )}
                              </td>
                            </tr>

                            {isOpen && (
                              <tr key={`${row.contestant.id}-detail`}>
                                <td
                                  colSpan={
                                    activeEvent.judges.length +
                                    (activeEvent.useNormalization ? 5 : 4)
                                  }
                                  style={{ background: 'rgba(139,92,246,0.05)' }}
                                >
                                  <div className="stack-sm" style={{ padding: 6 }}>
                                    <div className="grid-3">
                                      {row.criterionBreakdown.map((b) => (
                                        <div
                                          key={`${b.roundId}-${b.criterionId}`}
                                          className="glass-inner"
                                          style={{ padding: 12 }}
                                        >
                                          <div className="label">
                                            {b.roundName} • {b.weightPercent}%
                                          </div>
                                          <div style={{ fontWeight: 600, marginTop: 2 }}>
                                            {b.criterionName}
                                          </div>
                                          <div
                                            style={{
                                              fontWeight: 800,
                                              fontSize: 18,
                                              color: '#e9d5ff',
                                              marginTop: 4,
                                            }}
                                          >
                                            {b.average !== null
                                              ? b.average.toFixed(2)
                                              : '—'}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                    {row.remarks.length > 0 && (
                                      <div className="stack-sm">
                                        <div className="label" style={{ fontWeight: 700 }}>
                                          Judge Remarks
                                        </div>
                                        {row.remarks.map((rm, idx) => (
                                          <div
                                            key={idx}
                                            className="glass-inner"
                                            style={{ padding: 12 }}
                                          >
                                            <div className="row" style={{ marginBottom: 4 }}>
                                              <strong style={{ fontSize: 13 }}>
                                                {rm.judgeName} ({rm.roundName})
                                              </strong>
                                              <span className="pill">
                                                {rm.shareWithContestant !== false
                                                  ? 'Shared on Email'
                                                  : 'Private'}
                                              </span>
                                            </div>
                                            {rm.strengths && (
                                              <div className="muted">
                                                Strengths: {rm.strengths}
                                              </div>
                                            )}
                                            {rm.improvements && (
                                              <div className="muted">
                                                Growth: {rm.improvements}
                                              </div>
                                            )}
                                            {rm.notes && (
                                              <div className="label">Note: {rm.notes}</div>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pre-Publish Verification Check */}
              <div className="glass stack-sm no-print">
                <div className="row">
                  <div className="section-title">
                    {verification.isReadyToPublish ? (
                      <ShieldCheck size={16} color="#10b981" />
                    ) : (
                      <ShieldAlert size={16} color="#f59e0b" />
                    )}
                    Tabulation Verification Check
                  </div>
                  <div className="actions">
                    <span
                      className={`pill ${
                        verification.isReadyToPublish
                          ? 'pill-ok'
                          : verification.failed > 0
                            ? 'pill-danger'
                            : 'pill-amber'
                      }`}
                    >
                      {verification.passed}/{verification.total} Checks Passed
                    </span>
                    <button
                      className="btn btn-glass btn-sm"
                      onClick={() => setTab('dispatch')}
                    >
                      <Send size={13} /> Go to Dispatch
                    </button>
                  </div>
                </div>
                <div className="grid-2" style={{ marginTop: 4 }}>
                  {verification.checks.map((chk) => (
                    <div key={chk.id} className="glass-inner row" style={{ padding: 12 }}>
                      <div style={{ flex: 1, minWidth: 160 }}>
                        <div className="row-start" style={{ gap: 7 }}>
                          {chk.status === 'pass' ? (
                            <CheckCircle2 size={14} color="#10b981" />
                          ) : (
                            <AlertTriangle
                              size={14}
                              color={chk.status === 'fail' ? '#f43f5e' : '#f59e0b'}
                            />
                          )}
                          <strong style={{ fontSize: 13 }}>{chk.label}</strong>
                        </div>
                        <div className="label" style={{ marginTop: 4 }}>
                          {chk.detail}
                        </div>
                      </div>
                      <span
                        className={`pill ${
                          chk.status === 'pass'
                            ? 'pill-ok'
                            : chk.status === 'fail'
                              ? 'pill-danger'
                              : 'pill-amber'
                        }`}
                      >
                        {chk.status === 'pass'
                          ? 'Pass'
                          : chk.status === 'fail'
                            ? 'Fix'
                            : 'Review'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Judge Calibration & Special Awards */}
              <div className="grid-2 no-print">
                <div className="glass glass-sm stack-sm">
                  <div className="section-title">Panel Calibration (Avg Given)</div>
                  {judgeProgress.map((p) => (
                    <div key={p.judge.id} className="row">
                      <span className="muted">{p.judge.name}</span>
                      <strong>
                        {p.averageGiven !== null ? p.averageGiven.toFixed(2) : '—'}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="glass glass-sm stack-sm">
                  <div className="section-title">
                    <Award size={15} color="#c084fc" /> Special Distinctions
                  </div>
                  <form onSubmit={handleAddAward} className="row">
                    <input
                      className="input"
                      style={{ flex: 1, minWidth: 130 }}
                      placeholder="Award title..."
                      value={newAwardTitle}
                      onChange={(e) => setNewAwardTitle(e.target.value)}
                    />
                    <select
                      className="select"
                      style={{ minWidth: 120 }}
                      value={newAwardWinner}
                      onChange={(e) => setNewAwardWinner(e.target.value)}
                    >
                      <option value="">Select entry</option>
                      {activeEvent.contestants.map((c) => (
                        <option key={c.id} value={c.id}>
                          #{c.number} {c.name}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="btn btn-primary btn-sm">
                      Add
                    </button>
                  </form>
                  <div className="list">
                    {(activeEvent.specialAwards || []).map((aw) => {
                      const winner = activeEvent.contestants.find(
                        (c) => c.id === aw.contestantId
                      );
                      return (
                        <div key={aw.id} className="list-item" style={{ padding: '8px 0' }}>
                          <div>
                            <strong style={{ fontSize: 13 }}>{aw.title}</strong>
                            <div className="label">{winner?.name || 'Unassigned'}</div>
                          </div>
                          <button
                            className="btn btn-quiet btn-danger btn-sm"
                            onClick={() =>
                              onUpdateEvent((prev) => ({
                                ...prev,
                                specialAwards: prev.specialAwards.filter(
                                  (x) => x.id !== aw.id
                                ),
                              }))
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ============ TAB 2: EVENT DETAILS & RUBRIC ============ */}
          {tab === 'event' && (
            <div className="stack">
              <div className="glass stack">
                <div className="row">
                  <div className="section-title">Competition Details &amp; Media</div>
                  <label className="btn btn-glass btn-sm">
                    <Camera size={14} /> Upload Cover Banner
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleCoverUpload}
                    />
                  </label>
                </div>

                <div>
                  <label className="field-label">Cover Backdrop Presets</label>
                  <div className="grid-4">
                    {COVER_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className={`swatch ${
                          !activeEvent.coverImage &&
                          activeEvent.coverPreset === preset.value
                            ? 'active'
                            : ''
                        }`}
                        style={{ background: preset.value }}
                        title={preset.name}
                        onClick={() =>
                          onUpdateEvent((prev) => ({
                            ...prev,
                            coverImage: '',
                            coverPreset: preset.value,
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className="grid-2">
                  <div>
                    <label className="field-label">Competition Name</label>
                    <input
                      className="input"
                      value={activeEvent.name}
                      onChange={(e) =>
                        onUpdateEvent((prev) => ({ ...prev, name: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">Tagline / Subtitle</label>
                    <input
                      className="input"
                      value={activeEvent.tagline || ''}
                      onChange={(e) =>
                        onUpdateEvent((prev) => ({ ...prev, tagline: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">Category / Format</label>
                    <input
                      className="input"
                      placeholder="Design, Pitch, Performing Arts, Pageant..."
                      value={activeEvent.category || ''}
                      onChange={(e) =>
                        onUpdateEvent((prev) => ({ ...prev, category: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">Event Date</label>
                    <input
                      className="input"
                      type="date"
                      value={activeEvent.date || ''}
                      onChange={(e) =>
                        onUpdateEvent((prev) => ({ ...prev, date: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">Venue / Location</label>
                    <input
                      className="input"
                      value={activeEvent.venue || ''}
                      onChange={(e) =>
                        onUpdateEvent((prev) => ({ ...prev, venue: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label">Contestant Join Code</label>
                    <input
                      className="input"
                      value={activeEvent.joinCode || ''}
                      onChange={(e) =>
                        onUpdateEvent((prev) => ({
                          ...prev,
                          joinCode: e.target.value.toUpperCase(),
                        }))
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label">Competition Overview</label>
                  <textarea
                    className="textarea"
                    value={activeEvent.description || ''}
                    onChange={(e) =>
                      onUpdateEvent((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="grid-2">
                  <div className="toggle-row glass-inner">
                    <div>
                      <strong style={{ fontSize: 13 }}>Allow Contestant Self-Join</strong>
                      <div className="label">
                        Users can register via code {activeEvent.joinCode}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`switch ${activeEvent.registrationOpen ? 'on' : ''}`}
                      onClick={() =>
                        onUpdateEvent((prev) => ({
                          ...prev,
                          registrationOpen: !prev.registrationOpen,
                        }))
                      }
                    />
                  </div>

                  <div className="toggle-row glass-inner">
                    <div>
                      <strong style={{ fontSize: 13 }}>Show Rubric to Contestants</strong>
                      <div className="label">
                        Display criteria &amp; weights in contestant portal
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`switch ${activeEvent.showRubricToContestants ? 'on' : ''}`}
                      onClick={() =>
                        onUpdateEvent((prev) => ({
                          ...prev,
                          showRubricToContestants: !prev.showRubricToContestants,
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Rounds & Criteria Builder */}
              <div className="glass stack">
                <div className="section-title">
                  <Sparkles size={16} color="#c084fc" /> Rounds &amp; Weighted Criteria
                </div>

                <form onSubmit={applyQuickRules} className="row">
                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 240 }}
                    value={ruleInput}
                    onChange={(e) => setRuleInput(e.target.value)}
                    placeholder="Quick rule builder: e.g. 50% Presentation, 30% Execution, 20% Impact, Top 5 back to zero"
                  />
                  <button type="submit" className="btn btn-primary">
                    Build from Rules
                  </button>
                </form>

                <form onSubmit={addRound} className="row">
                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 220 }}
                    value={newRoundName}
                    onChange={(e) => setNewRoundName(e.target.value)}
                    placeholder="Add new round (e.g. Semi-Finals, Technical Round)"
                  />
                  <button type="submit" className="btn btn-glass">
                    <Plus size={15} /> Add Round
                  </button>
                </form>

                <div className="stack">
                  {activeEvent.rounds.map((r) => (
                    <div key={r.id} className="glass-inner stack-sm">
                      <div className="row">
                        <div className="row-start" style={{ flex: 1 }}>
                          <input
                            className="input"
                            style={{ maxWidth: 240, fontWeight: 700 }}
                            value={r.name}
                            onChange={(e) =>
                              onUpdateEvent((prev) => ({
                                ...prev,
                                rounds: prev.rounds.map((x) =>
                                  x.id === r.id ? { ...x, name: e.target.value } : x
                                ),
                              }))
                            }
                          />
                          <span className="label">Round weight %</span>
                          <input
                            type="number"
                            className="input"
                            style={{ width: 76 }}
                            value={r.weightPercent}
                            onChange={(e) =>
                              onUpdateEvent((prev) => ({
                                ...prev,
                                rounds: prev.rounds.map((x) =>
                                  x.id === r.id
                                    ? { ...x, weightPercent: Number(e.target.value) || 0 }
                                    : x
                                ),
                              }))
                            }
                          />
                        </div>

                        <div className="actions">
                          <button
                            type="button"
                            className={`btn btn-sm ${r.backToZero ? 'btn-primary' : 'btn-glass'}`}
                            onClick={() =>
                              onUpdateEvent((prev) => ({
                                ...prev,
                                rounds: prev.rounds.map((x) =>
                                  x.id === r.id
                                    ? { ...x, backToZero: !x.backToZero }
                                    : x
                                ),
                              }))
                            }
                          >
                            {r.backToZero ? 'Back-to-Zero ON' : 'Back-to-Zero'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-glass btn-sm"
                            onClick={() => addCriterion(r.id)}
                          >
                            <Plus size={13} /> Criterion
                          </button>
                          {activeEvent.rounds.length > 1 && (
                            <button
                              type="button"
                              className="btn btn-quiet btn-danger btn-sm"
                              onClick={() =>
                                onUpdateEvent((prev) => ({
                                  ...prev,
                                  rounds: prev.rounds.filter((x) => x.id !== r.id),
                                }))
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="stack-sm" style={{ marginTop: 6 }}>
                        {r.criteria.map((c) => (
                          <div key={c.id} className="row">
                            <input
                              className="input"
                              style={{ flex: 2, minWidth: 160 }}
                              value={c.name}
                              onChange={(e) =>
                                updateCriterion(r.id, c.id, { name: e.target.value })
                              }
                            />
                            <input
                              className="input"
                              style={{ flex: 2, minWidth: 180 }}
                              placeholder="Short rubric guideline"
                              value={c.description || ''}
                              onChange={(e) =>
                                updateCriterion(r.id, c.id, {
                                  description: e.target.value,
                                })
                              }
                            />
                            <input
                              type="number"
                              className="input"
                              style={{ width: 82 }}
                              value={c.weightPercent}
                              onChange={(e) =>
                                updateCriterion(r.id, c.id, {
                                  weightPercent: Number(e.target.value) || 0,
                                })
                              }
                            />
                            <span className="label">%</span>
                            <button
                              type="button"
                              className="btn btn-quiet btn-danger btn-sm"
                              onClick={() => removeCriterion(r.id, c.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ============ TAB 3: CONTESTANTS DIRECTORY ============ */}
          {tab === 'entries' && (
            <div className="stack">
              <form onSubmit={handleAddContestant} className="glass stack-sm">
                <div className="row">
                  <div className="section-title">Add Contestant Manually</div>
                  <span className="label">
                    Or share join code <strong>{activeEvent.joinCode}</strong> for
                    self-registration
                  </span>
                </div>
                <div className="grid-4">
                  <input
                    className="input"
                    placeholder="Full name / Team *"
                    value={candName}
                    onChange={(e) => setCandName(e.target.value)}
                  />
                  <input
                    className="input"
                    type="email"
                    placeholder="Email (for score delivery)"
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                  />
                  <input
                    className="input"
                    placeholder="Organization / Group"
                    value={candGroup}
                    onChange={(e) => setCandGroup(e.target.value)}
                  />
                  <div className="row-start" style={{ gap: 8 }}>
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      placeholder="Entry title"
                      value={candTitle}
                      onChange={(e) => setCandTitle(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary">
                      Add
                    </button>
                  </div>
                </div>
              </form>

              <div className="grid-2">
                {activeEvent.contestants.map((c) => (
                  <div key={c.id} className="glass glass-sm stack-sm">
                    <div className="row">
                      <div className="row-start">
                        <div className="avatar">
                          {c.avatarUrl ? (
                            <img src={c.avatarUrl} alt={c.name} />
                          ) : (
                            getInitials(c.name)
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700 }}>
                            #{c.number} {c.name}
                          </div>
                          <div className="label">
                            {c.representation}
                            {c.email ? ` • ${c.email}` : ' • No email'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`pill ${c.selfRegistered ? 'pill-purple' : ''}`}
                      >
                        {c.selfRegistered ? 'Self-Joined' : 'Manual'}
                      </span>
                    </div>
                    {c.submissionTitle && (
                      <div className="muted">Entry: “{c.submissionTitle}”</div>
                    )}
                    {c.bio && <div className="label">{c.bio}</div>}
                    <div className="row">
                      <span className="label">{c.category || 'Open'}</span>
                      <button
                        className="btn btn-quiet btn-danger btn-sm"
                        onClick={() =>
                          onUpdateEvent((prev) => {
                            const nextScores = { ...prev.scores };
                            Object.keys(nextScores).forEach((k) => {
                              if (nextScores[k].contestantId === c.id)
                                delete nextScores[k];
                            });
                            return {
                              ...prev,
                              contestants: prev.contestants.filter((x) => x.id !== c.id),
                              scores: nextScores,
                            };
                          })
                        }
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============ TAB 4: JUDGES PANEL ============ */}
          {tab === 'judges' && (
            <div className="stack">
              <div className="glass stack-sm">
                <div className="row">
                  <div className="section-title">Invite Judge</div>
                  <div className="actions">
                    <button
                      className="btn btn-glass btn-sm"
                      onClick={() =>
                        onUpdateEvent((prev) => ({
                          ...prev,
                          judges: prev.judges.map((j) => ({ ...j, isLocked: true })),
                        }))
                      }
                    >
                      <Lock size={13} /> Lock All
                    </button>
                    <button
                      className="btn btn-quiet btn-sm"
                      onClick={() =>
                        onUpdateEvent((prev) => ({
                          ...prev,
                          judges: prev.judges.map((j) => ({ ...j, isLocked: false })),
                        }))
                      }
                    >
                      <Unlock size={13} /> Unlock All
                    </button>
                  </div>
                </div>
                <form onSubmit={handleAddJudge} className="grid-3">
                  <input
                    className="input"
                    placeholder="Judge full name *"
                    value={judgeName}
                    onChange={(e) => setJudgeName(e.target.value)}
                  />
                  <input
                    className="input"
                    type="email"
                    placeholder="Judge email (for confirmation)"
                    value={judgeEmail}
                    onChange={(e) => setJudgeEmail(e.target.value)}
                  />
                  <div className="row-start" style={{ gap: 8 }}>
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      placeholder="Role / Title"
                      value={judgeRole}
                      onChange={(e) => setJudgeRole(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary">
                      Invite
                    </button>
                  </div>
                </form>
              </div>

              <div className="grid-2">
                {judgeProgress.map(({ judge, completed, total, ratio, isComplete }) => (
                  <div key={judge.id} className="glass glass-sm stack-sm">
                    <div className="row">
                      <div className="row-start">
                        <div className="avatar">
                          {judge.avatarUrl ? (
                            <img src={judge.avatarUrl} alt={judge.name} />
                          ) : (
                            getInitials(judge.name)
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700 }}>{judge.name}</div>
                          <div className="label">
                            {judge.title} • {judge.accessCode}
                          </div>
                          {judge.email && <div className="label">{judge.email}</div>}
                        </div>
                      </div>
                      <span
                        className={`pill ${
                          judge.isLocked
                            ? 'pill-purple'
                            : isComplete
                              ? 'pill-ok'
                              : 'pill-amber'
                        }`}
                      >
                        {judge.isLocked
                          ? 'Certified'
                          : isComplete
                            ? 'Ready'
                            : `${Math.round(ratio * 100)}%`}
                      </span>
                    </div>

                    <div className="progress">
                      <div style={{ width: `${Math.round(ratio * 100)}%` }} />
                    </div>
                    <div className="row">
                      <span className="label">
                        {completed}/{total} criteria scored
                      </span>
                      <span className="label">
                        Profile: {judge.profileComplete ? 'Complete' : 'Pending'}
                      </span>
                    </div>

                    <div className="actions" style={{ marginTop: 4 }}>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => onOpenJudgeBallot(judge.id)}
                      >
                        Open Ballot
                      </button>
                      <button
                        className="btn btn-glass btn-sm"
                        onClick={() =>
                          copyText(
                            `${window.location.origin}${window.location.pathname}?judge=${judge.accessCode}`,
                            `Invite link copied (${judge.accessCode})`
                          )
                        }
                      >
                        <Copy size={13} /> Invite Link
                      </button>
                      <button
                        className="btn btn-quiet btn-sm"
                        onClick={() =>
                          onUpdateEvent((prev) => ({
                            ...prev,
                            judges: prev.judges.map((j) =>
                              j.id === judge.id ? { ...j, isLocked: !j.isLocked } : j
                            ),
                          }))
                        }
                      >
                        {judge.isLocked ? 'Unlock' : 'Lock'}
                      </button>
                      <button
                        className="btn btn-quiet btn-danger btn-sm"
                        onClick={() =>
                          onUpdateEvent((prev) => ({
                            ...prev,
                            judges: prev.judges.filter((j) => j.id !== judge.id),
                          }))
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============ TAB 5: EMAIL DISPATCH CENTER ============ */}
          {tab === 'dispatch' && (
            <div className="stack">
              <div className="grid-2">
                {/* Contestant Score Dispatch Card */}
                <div className="glass stack">
                  <div className="row">
                    <div className="section-title">
                      <Mail size={16} color="#c084fc" /> Contestant Score Reports
                    </div>
                    <span
                      className={`pill ${
                        activeEvent.resultsPublished ? 'pill-ok' : 'pill-amber'
                      }`}
                    >
                      {activeEvent.resultsPublished ? 'Published' : 'Unpublished'}
                    </span>
                  </div>
                  <p className="muted" style={{ margin: 0 }}>
                    Send every contestant their verified score, placement, criterion
                    breakdown, and shared judge remarks — and unlock their official score
                    card in the Contestant Portal.
                  </p>

                  <div className="stack-sm">
                    <div className="toggle-row" style={{ padding: '4px 0' }}>
                      <span style={{ fontSize: 13 }}>Include Official Placement</span>
                      <button
                        type="button"
                        className={`switch ${includeRank ? 'on' : ''}`}
                        onClick={() => setIncludeRank((v) => !v)}
                      />
                    </div>
                    <div className="toggle-row" style={{ padding: '4px 0' }}>
                      <span style={{ fontSize: 13 }}>Include Criterion Breakdown</span>
                      <button
                        type="button"
                        className={`switch ${includeBreakdown ? 'on' : ''}`}
                        onClick={() => setIncludeBreakdown((v) => !v)}
                      />
                    </div>
                    <div className="toggle-row" style={{ padding: '4px 0' }}>
                      <span style={{ fontSize: 13 }}>Include Shared Panel Remarks</span>
                      <button
                        type="button"
                        className={`switch ${includeRemarks ? 'on' : ''}`}
                        onClick={() => setIncludeRemarks((v) => !v)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="field-label">Organizer Note to Contestants</label>
                    <textarea
                      className="textarea"
                      value={contestantMsg}
                      onChange={(e) => setContestantMsg(e.target.value)}
                    />
                  </div>

                  <button
                    className="btn btn-primary"
                    onClick={dispatchAllContestantEmails}
                  >
                    <Send size={15} /> Publish &amp; Email All Contestants (
                    {activeEvent.contestants.length})
                  </button>

                  <div className="list">
                    {standings.map((row) => {
                      const mail = buildContestantEmail(activeEvent, row, {
                        includeRank,
                        includeBreakdown,
                        includeRemarks,
                        customMessage: contestantMsg,
                      });
                      const sentRec = (activeEvent.emailDispatches || []).find(
                        (d) =>
                          d.type === 'contestant' && d.recipientId === row.contestant.id
                      );
                      return (
                        <div key={row.contestant.id} className="list-item">
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>
                              #{row.rank} {row.contestant.name}
                            </div>
                            <div className="label">{mail.to}</div>
                          </div>
                          <div className="actions">
                            {sentRec && (
                              <span className="pill pill-ok">
                                <CheckCircle2 size={12} /> {sentRec.status}
                              </span>
                            )}
                            <button
                              className="btn btn-glass btn-sm"
                              onClick={() => setEmailPreview(mail)}
                            >
                              <Eye size={13} /> Preview
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Judge Confirmation Dispatch Card */}
                <div className="glass stack">
                  <div className="row">
                    <div className="section-title">
                      <ShieldCheck size={16} color="#c084fc" /> Judge Confirmation
                      Receipts
                    </div>
                    <span className="pill pill-purple">
                      {lockedCount}/{activeEvent.judges.length} Certified
                    </span>
                  </div>
                  <p className="muted" style={{ margin: 0 }}>
                    Send each panelist an official judging receipt with their ballot seal
                    ID, evaluation count, timestamp, and thank-you confirmation.
                  </p>

                  <div>
                    <label className="field-label">Confirmation Note to Judges</label>
                    <textarea
                      className="textarea"
                      value={judgeMsg}
                      onChange={(e) => setJudgeMsg(e.target.value)}
                    />
                  </div>

                  <button
                    className="btn btn-primary"
                    onClick={dispatchAllJudgeConfirmations}
                  >
                    <Send size={15} /> Email Judge Confirmations (
                    {activeEvent.judges.length})
                  </button>

                  <div className="list">
                    {judgeProgress.map((item) => {
                      const mail = buildJudgeConfirmationEmail(activeEvent, item, {
                        customMessage: judgeMsg,
                      });
                      const sentRec = (activeEvent.emailDispatches || []).find(
                        (d) => d.type === 'judge' && d.recipientId === item.judge.id
                      );
                      return (
                        <div key={item.judge.id} className="list-item">
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>
                              {item.judge.name}
                            </div>
                            <div className="label">{mail.to}</div>
                          </div>
                          <div className="actions">
                            {sentRec && (
                              <span className="pill pill-ok">
                                <CheckCircle2 size={12} /> {sentRec.status}
                              </span>
                            )}
                            <button
                              className="btn btn-glass btn-sm"
                              onClick={() => setEmailPreview(mail)}
                            >
                              <Eye size={13} /> Preview
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Email Preview Modal */}
      {emailPreview && (
        <div className="modal-backdrop" onClick={() => setEmailPreview(null)}>
          <div className="modal-card stack" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <div>
                <span className="pill pill-purple">Email Preview</span>
                <h2 style={{ margin: '8px 0 2px', fontSize: 18 }}>
                  {emailPreview.subject}
                </h2>
                <div className="label">
                  To: {emailPreview.recipientName} &lt;{emailPreview.to}&gt;
                </div>
              </div>
              <button
                className="btn btn-quiet btn-sm"
                onClick={() => setEmailPreview(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="email-preview">{emailPreview.body}</div>

            <div className="row">
              <button
                className="btn btn-glass btn-sm"
                onClick={() => copyText(emailPreview.body, 'Email text copied')}
              >
                <Copy size={14} /> Copy Text
              </button>
              <a href={emailPreview.mailto} className="btn btn-primary btn-sm">
                <Mail size={14} /> Open in Mail App
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Audit Log Drawer Modal */}
      {showAuditModal && (
        <div className="modal-backdrop" onClick={() => setShowAuditModal(false)}>
          <div className="modal-card stack" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <h2 style={{ margin: 0 }}>Verification &amp; Audit Log</h2>
              <button
                className="btn btn-quiet btn-sm"
                onClick={() => setShowAuditModal(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="list">
              {(activeEvent.auditLogs || []).slice(0, 20).map((log) => (
                <div key={log.id} className="list-item">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>
                      {log.action} — {log.actor}
                    </div>
                    <div className="label">{log.detail}</div>
                  </div>
                  <span className="label">
                    {new Date(log.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Stage Podium Reveal Modal */}
      {showPodium && (
        <PodiumRevealModal
          event={activeEvent}
          standings={standings}
          onClose={() => setShowPodium(false)}
        />
      )}
    </div>
  );
}
