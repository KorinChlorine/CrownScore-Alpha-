import { useState } from 'react';
import {
  Bookmark,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  History,
  Lock,
  LogOut,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Star,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { JUDGE_QUICK_TAGS } from '../data/demoEvent';
import { computeJudgeProgress, remarkKey, scoreKey } from '../utils/tabulation';

const QUICK_SCORES = [70, 75, 80, 85, 88, 90, 92, 95, 98];

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function JudgePortal({
  event,
  judgeId,
  onUpdateJudgeProfile,
  onRecordScore,
  onResetScore,
  onSaveRemark,
  onSubmitBallot,
  onRequestUnlock,
  onExit,
  notify,
}) {
  const judge = event.judges.find((j) => j.id === judgeId) || event.judges[0];
  const [view, setView] = useState(judge?.profileComplete ? 'ballot' : 'profile');
  const [selectedRoundId, setSelectedRoundId] = useState(event.rounds[0]?.id || null);
  const [entryIdx, setEntryIdx] = useState(0);
  const [editReason, setEditReason] = useState('');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showHistoryFor, setShowHistoryFor] = useState(null);
  const [signatureInput, setSignatureInput] = useState(
    judge?.signature || judge?.name || ''
  );

  // Judge profile form
  const [pName, setPName] = useState(judge?.name || '');
  const [pEmail, setPEmail] = useState(judge?.email || '');
  const [pTitle, setPTitle] = useState(judge?.title || 'Official Judge');
  const [pAffil, setPAffil] = useState(judge?.affiliation || '');
  const [pExpert, setPExpert] = useState(judge?.expertise || '');
  const [pAvatar, setPAvatar] = useState(judge?.avatarUrl || '');
  const [pSign, setPSign] = useState(judge?.signature || judge?.name || '');

  if (!judge) {
    return (
      <div className="app-shell">
        <div className="frame-narrow glass">
          Judge access code not found.{' '}
          <button className="btn btn-glass btn-sm" onClick={onExit}>
            Back
          </button>
        </div>
      </div>
    );
  }

  const progress = computeJudgeProgress(event).find((p) => p.judge.id === judge.id);
  const round =
    event.rounds.find((r) => r.id === selectedRoundId) || event.rounds[0];
  const safeIdx = Math.min(
    Math.max(entryIdx, 0),
    Math.max(0, event.contestants.length - 1)
  );
  const entry = event.contestants[safeIdx];

  const currentRemarkKey =
    round && entry ? remarkKey(judge.id, round.id, entry.id) : null;
  const currentRemark = (currentRemarkKey && event.remarks?.[currentRemarkKey]) || {
    strengths: '',
    improvements: '',
    notes: '',
    tags: [],
    shortlisted: false,
    shareWithContestant: true,
  };

  function handleAvatarUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPAvatar(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleSaveProfile(e) {
    e.preventDefault();
    if (!pName.trim() || !pEmail.trim()) return;
    onUpdateJudgeProfile(judge.id, {
      name: pName.trim(),
      email: pEmail.trim(),
      title: pTitle.trim() || 'Official Judge',
      affiliation: pAffil.trim(),
      expertise: pExpert.trim(),
      avatarUrl: pAvatar,
      signature: pSign.trim() || pName.trim(),
      profileComplete: true,
    });
    setSignatureInput(pSign.trim() || pName.trim());
    notify('Judge profile saved');
    setView('ballot');
  }

  function patchRemark(patch) {
    if (!round || !entry || judge.isLocked) return;
    onSaveRemark(judge.id, round.id, entry.id, {
      ...currentRemark,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  }

  function toggleTag(tag) {
    const existing = currentRemark.tags || [];
    const next = existing.includes(tag)
      ? existing.filter((t) => t !== tag)
      : [...existing, tag];
    patchRemark({ tags: next });
  }

  function countEntryScored(cId) {
    if (!round) return 0;
    return round.criteria.filter(
      (cr) => Boolean(event.scores[scoreKey(judge.id, round.id, cId, cr.id)])
    ).length;
  }

  return (
    <div className="app-shell">
      <div className="frame" style={{ maxWidth: 980 }}>
        <header className="topbar">
          <BrandLogo
            size={32}
            subtitle={`${event.name} • ${judge.accessCode}`}
          />

          <nav className="nav">
            <button
              className={`nav-btn ${view === 'ballot' ? 'active' : ''}`}
              onClick={() => setView('ballot')}
            >
              <ShieldCheck size={15} /> Ballot
            </button>
            <button
              className={`nav-btn ${view === 'profile' ? 'active' : ''}`}
              onClick={() => setView('profile')}
            >
              <User size={15} /> Judge Profile
            </button>
          </nav>

          <div className="actions">
            <span className={`pill ${judge.isLocked ? 'pill-purple' : 'pill-ok'}`}>
              {judge.isLocked
                ? 'Certified & Locked'
                : `${Math.round((progress?.ratio || 0) * 100)}% Done`}
            </span>
            <button className="btn btn-quiet btn-sm" onClick={onExit}>
              <LogOut size={15} /> Exit
            </button>
          </div>
        </header>

        {view === 'profile' ? (
          <form onSubmit={handleSaveProfile} className="glass stack">
            <div className="row">
              <div className="row-start">
                <div className="avatar avatar-lg">
                  {pAvatar ? (
                    <img src={pAvatar} alt={pName} />
                  ) : (
                    getInitials(pName || 'JG')
                  )}
                </div>
                <div>
                  <span className="pill pill-purple">Judge Onboarding</span>
                  <h2 style={{ margin: '6px 0 2px' }}>Complete Your Judge Profile</h2>
                  <div className="muted">
                    Required to certify your official ballot and receive your email
                    confirmation receipt.
                  </div>
                </div>
              </div>
              <label className="btn btn-glass btn-sm">
                <Camera size={14} /> Photo
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleAvatarUpload}
                />
              </label>
            </div>

            <div className="grid-2">
              <div>
                <label className="field-label">Full Name *</label>
                <input
                  className="input"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="field-label">Email (for confirmation receipt) *</label>
                <input
                  className="input"
                  type="email"
                  placeholder="judge@domain.com"
                  value={pEmail}
                  onChange={(e) => setPEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="field-label">Panel Title / Role</label>
                <input
                  className="input"
                  placeholder="e.g. Panel Chair, Creative Director"
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Affiliation / Organization</label>
                <input
                  className="input"
                  placeholder="Company, guild, or institution"
                  value={pAffil}
                  onChange={(e) => setPAffil(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Area of Expertise</label>
                <input
                  className="input"
                  placeholder="e.g. Architecture, Live Performance, UX"
                  value={pExpert}
                  onChange={(e) => setPExpert(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Digital Signature Name</label>
                <input
                  className="input"
                  placeholder="Typed signature for ballot seal"
                  value={pSign}
                  onChange={(e) => setPSign(e.target.value)}
                />
              </div>
            </div>

            <div className="row">
              <span className="label">Access Code: {judge.accessCode}</span>
              <button type="submit" className="btn btn-primary">
                Save &amp; Open Ballot
              </button>
            </div>
          </form>
        ) : !round || !entry ? (
          <div className="glass muted">
            The organizer hasn’t added rounds or entries yet.
          </div>
        ) : (
          <div className="stack">
            {/* Locked Notice */}
            {judge.isLocked && (
              <div className="glass glass-sm glass-highlight row">
                <div className="row-start">
                  <Lock size={18} color="#c084fc" />
                  <div>
                    <strong>Ballot Certified &amp; Locked</strong>
                    <div className="label">
                      Signed by {judge.signature || judge.name}
                      {judge.submittedAt
                        ? ` • ${new Date(judge.submittedAt).toLocaleString()}`
                        : ''}
                    </div>
                  </div>
                </div>
                <button
                  className="btn btn-glass btn-sm"
                  onClick={() => {
                    onRequestUnlock(judge.id);
                    notify('Unlock request logged for organizer');
                  }}
                >
                  Request Edit Unlock
                </button>
              </div>
            )}

            {/* Round Switcher + Contestant Strip */}
            <div className="glass glass-sm stack-sm">
              <div className="row">
                <div className="nav">
                  {event.rounds.map((r) => (
                    <button
                      key={r.id}
                      className={`nav-btn ${r.id === round.id ? 'active' : ''}`}
                      onClick={() => setSelectedRoundId(r.id)}
                    >
                      {r.name}
                    </button>
                  ))}
                </div>
                <div className="actions">
                  <span className="label">
                    {progress?.completed || 0}/{progress?.total || 0} criteria scored
                  </span>
                  {!judge.isLocked && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setShowReviewModal(true)}
                    >
                      <CheckCircle2 size={14} /> Review &amp; Submit
                    </button>
                  )}
                </div>
              </div>

              {/* Contestant Quick Switcher Pills */}
              <div className="actions" style={{ marginTop: 4 }}>
                {event.contestants.map((c, idx) => {
                  const scoredCount = countEntryScored(c.id);
                  const allDone =
                    round.criteria.length > 0 && scoredCount === round.criteria.length;
                  const rm = event.remarks?.[remarkKey(judge.id, round.id, c.id)];
                  return (
                    <button
                      key={c.id}
                      className={`btn btn-sm ${idx === safeIdx ? 'btn-primary' : 'btn-glass'}`}
                      onClick={() => setEntryIdx(idx)}
                    >
                      #{c.number} {c.name.split(' ')[0]}
                      {allDone && <CheckCircle2 size={13} />}
                      {rm?.shortlisted && <Star size={12} fill="currentColor" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Contestant Profile Banner */}
            <div className="glass row">
              <div className="row-start" style={{ flex: 1 }}>
                <div className="avatar avatar-lg">
                  {entry.avatarUrl ? (
                    <img src={entry.avatarUrl} alt={entry.name} />
                  ) : (
                    getInitials(entry.name)
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div className="row-start" style={{ gap: 8 }}>
                    <span className="pill pill-purple">Entry #{entry.number}</span>
                    {entry.category && <span className="pill">{entry.category}</span>}
                  </div>
                  <h2 style={{ margin: '6px 0 2px', fontSize: 22 }}>{entry.name}</h2>
                  <div className="muted">
                    {entry.representation}
                    {entry.submissionTitle ? ` • “${entry.submissionTitle}”` : ''}
                  </div>
                  {entry.bio && (
                    <p className="label" style={{ margin: '6px 0 0', maxWidth: 560 }}>
                      {entry.bio}
                    </p>
                  )}
                </div>
              </div>

              <div className="actions">
                {entry.portfolioUrl && (
                  <a
                    href={entry.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-glass btn-sm"
                  >
                    <ExternalLink size={14} /> Portfolio
                  </a>
                )}
                <button
                  type="button"
                  disabled={judge.isLocked}
                  className={`btn btn-sm ${currentRemark.shortlisted ? 'btn-primary' : 'btn-glass'}`}
                  onClick={() =>
                    patchRemark({ shortlisted: !currentRemark.shortlisted })
                  }
                >
                  <Bookmark size={14} />
                  {currentRemark.shortlisted ? 'Shortlisted' : 'Shortlist'}
                </button>
              </div>
            </div>

            {/* Criteria Scoring Cards */}
            <div className="stack">
              {round.criteria.map((c) => {
                const key = scoreKey(judge.id, round.id, entry.id, c.id);
                const saved = event.scores[key];
                const val = saved ? saved.value : 85;
                const revisions = saved?.history || [];

                return (
                  <div key={c.id} className="glass glass-sm">
                    <div className="row">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 16 }}>
                          {c.name}{' '}
                          <span className="pill" style={{ marginLeft: 6 }}>
                            {c.weightPercent}%
                          </span>
                        </div>
                        {c.description && (
                          <div className="label" style={{ marginTop: 3 }}>
                            {c.description}
                          </div>
                        )}
                      </div>

                      <div className="row-start" style={{ gap: 10 }}>
                        <input
                          type="number"
                          className="input"
                          style={{ width: 82, textAlign: 'center', fontWeight: 700 }}
                          min={0}
                          max={c.maxScore || 100}
                          disabled={judge.isLocked}
                          value={saved ? val : ''}
                          placeholder="—"
                          onChange={(e) => {
                            const num = Number(e.target.value);
                            if (!Number.isNaN(num)) {
                              const clamped = Math.max(
                                0,
                                Math.min(c.maxScore || 100, num)
                              );
                              onRecordScore(
                                judge.id,
                                round.id,
                                entry.id,
                                c.id,
                                clamped,
                                editReason
                              );
                            }
                          }}
                        />
                        <div className="score-readout">
                          {saved ? val : '—'}
                        </div>
                      </div>
                    </div>

                    <input
                      className="slider"
                      type="range"
                      min={50}
                      max={c.maxScore || 100}
                      value={val}
                      disabled={judge.isLocked}
                      onChange={(e) =>
                        onRecordScore(
                          judge.id,
                          round.id,
                          entry.id,
                          c.id,
                          Number(e.target.value),
                          editReason
                        )
                      }
                    />

                    <div className="row">
                      <div className="score-pills">
                        {QUICK_SCORES.filter((s) => s <= (c.maxScore || 100)).map((s) => (
                          <button
                            key={s}
                            type="button"
                            disabled={judge.isLocked}
                            className={`score-pill ${
                              saved && Math.abs(val - s) < 0.5 ? 'active' : ''
                            }`}
                            onClick={() =>
                              onRecordScore(
                                judge.id,
                                round.id,
                                entry.id,
                                c.id,
                                s,
                                editReason
                              )
                            }
                          >
                            {s}
                          </button>
                        ))}
                      </div>

                      {saved && (
                        <div className="actions">
                          <button
                            type="button"
                            className="btn btn-quiet btn-sm"
                            onClick={() =>
                              setShowHistoryFor(showHistoryFor === key ? null : key)
                            }
                          >
                            <History size={13} /> Edits ({revisions.length})
                          </button>
                          {!judge.isLocked && (
                            <button
                              type="button"
                              className="btn btn-quiet btn-danger btn-sm"
                              onClick={() =>
                                onResetScore(judge.id, round.id, entry.id, c.id)
                              }
                            >
                              <RotateCcw size={13} /> Clear
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {showHistoryFor === key && revisions.length > 0 && (
                      <div className="glass-inner stack-sm" style={{ marginTop: 12 }}>
                        <div className="label" style={{ fontWeight: 700 }}>
                          Score Revision History
                        </div>
                        {revisions
                          .slice()
                          .reverse()
                          .slice(0, 5)
                          .map((rev, idx) => (
                            <div key={idx} className="row" style={{ fontSize: 12 }}>
                              <span>
                                Set to <strong>{rev.value}</strong>
                                {rev.reason ? ` — ${rev.reason}` : ''}
                              </span>
                              <span className="label">
                                {new Date(rev.timestamp).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Post-Score Settings: Remarks, Tags, Edit Reason & Sharing */}
            <div className="glass stack">
              <div className="row">
                <div className="section-title">
                  <MessageSquare size={16} color="#c084fc" /> Judge Remarks &amp;
                  Post-Score Options
                </div>
                <div className="row-start" style={{ gap: 10 }}>
                  <span className="label">Share remarks with contestant</span>
                  <button
                    type="button"
                    disabled={judge.isLocked}
                    className={`switch ${currentRemark.shareWithContestant !== false ? 'on' : ''}`}
                    onClick={() =>
                      patchRemark({
                        shareWithContestant: currentRemark.shareWithContestant === false,
                      })
                    }
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Quick Impression Tags</label>
                <div className="actions">
                  {JUDGE_QUICK_TAGS.map((tag) => {
                    const active = (currentRemark.tags || []).includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        disabled={judge.isLocked}
                        className={`tag-chip ${active ? 'active' : ''}`}
                        onClick={() => toggleTag(tag)}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid-2">
                <div>
                  <label className="field-label">Key Strengths</label>
                  <textarea
                    className="textarea"
                    disabled={judge.isLocked}
                    placeholder="What stood out about this entry?"
                    value={currentRemark.strengths || ''}
                    onChange={(e) => patchRemark({ strengths: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">Growth / Improvement Notes</label>
                  <textarea
                    className="textarea"
                    disabled={judge.isLocked}
                    placeholder="Constructive guidance for the contestant..."
                    value={currentRemark.improvements || ''}
                    onChange={(e) => patchRemark({ improvements: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div>
                  <label className="field-label">Private Panel Note (Organizer Only)</label>
                  <input
                    className="input"
                    disabled={judge.isLocked}
                    placeholder="Internal deliberation note..."
                    value={currentRemark.notes || ''}
                    onChange={(e) => patchRemark({ notes: e.target.value })}
                  />
                </div>
                <div>
                  <label className="field-label">
                    Edit Reason Tag (logged on score adjustments)
                  </label>
                  <input
                    className="input"
                    disabled={judge.isLocked}
                    placeholder="e.g. Recalibrated after Q&A"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Bottom Navigation */}
            <div className="row">
              <button
                className="btn btn-glass"
                disabled={safeIdx === 0}
                onClick={() => setEntryIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={16} /> Previous Entry
              </button>
              {safeIdx < event.contestants.length - 1 ? (
                <button
                  className="btn btn-primary"
                  onClick={() => setEntryIdx((i) => i + 1)}
                >
                  Next Entry <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  disabled={judge.isLocked}
                  onClick={() => setShowReviewModal(true)}
                >
                  <CheckCircle2 size={16} /> Review &amp; Certify Ballot
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Review & Certify Ballot Modal */}
      {showReviewModal && (
        <div className="modal-backdrop" onClick={() => setShowReviewModal(false)}>
          <div className="modal-card stack" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <h2 style={{ margin: 0 }}>Certify &amp; Submit Ballot</h2>
              <button
                className="btn btn-quiet btn-sm"
                onClick={() => setShowReviewModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid-2">
              <div className="glass-inner">
                <div className="label">Criteria Completed</div>
                <div className="metric" style={{ fontSize: 24 }}>
                  {progress?.completed || 0} / {progress?.total || 0}
                </div>
              </div>
              <div className="glass-inner">
                <div className="label">Average Score Given</div>
                <div className="metric" style={{ fontSize: 24 }}>
                  {progress?.averageGiven != null
                    ? progress.averageGiven.toFixed(2)
                    : '—'}
                </div>
              </div>
            </div>

            {progress && progress.completed < progress.total && (
              <div className="pill pill-amber">
                Note: {progress.total - progress.completed} criteria are still unscored.
              </div>
            )}

            <div>
              <label className="field-label">Digital Signature Confirmation</label>
              <input
                className="input"
                value={signatureInput}
                onChange={(e) => setSignatureInput(e.target.value)}
                placeholder="Type your full name to seal ballot"
              />
            </div>

            <div className="label">
              Confirmation email receipt will be sent to{' '}
              <strong>{judge.email || 'your email on profile'}</strong> once dispatched
              by the organizer.
            </div>

            <div className="row">
              <button
                className="btn btn-glass"
                onClick={() => setShowReviewModal(false)}
              >
                Back to Editing
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  onSubmitBallot(judge.id, signatureInput.trim() || judge.name);
                  setShowReviewModal(false);
                  notify('Ballot certified & locked');
                }}
              >
                <Lock size={15} /> Certify &amp; Lock Ballot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
