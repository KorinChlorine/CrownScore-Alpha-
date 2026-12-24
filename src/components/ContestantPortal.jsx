import { useState } from 'react';
import {
  Award,
  Calendar,
  Camera,
  CheckCircle2,
  ExternalLink,
  LogOut,
  Mail,
  MapPin,
  Plus,
  Sparkles,
  User,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { computeStandings } from '../utils/tabulation';

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function ContestantPortal({
  user,
  events,
  onUpdateProfile,
  onJoinEventByCode,
  onSwitchToOrganizer,
  onLogout,
  notify,
}) {
  const [tab, setTab] = useState(user.profileComplete ? 'events' : 'profile');
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');

  // Profile form state
  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [organization, setOrganization] = useState(user.organization || '');
  const [category, setCategory] = useState(user.category || '');
  const [submissionTitle, setSubmissionTitle] = useState(user.submissionTitle || '');
  const [bio, setBio] = useState(user.bio || '');
  const [portfolioUrl, setPortfolioUrl] = useState(user.portfolioUrl || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');

  const joinedEvents = events.filter((ev) =>
    ev.contestants.some(
      (c) =>
        c.userId === user.id ||
        (c.email && user.email && c.email.toLowerCase() === user.email.toLowerCase())
    )
  );

  function handleAvatarUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleSaveProfile(e) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onUpdateProfile({
      name: name.trim(),
      email: email.trim(),
      organization: organization.trim(),
      category: category.trim(),
      submissionTitle: submissionTitle.trim(),
      bio: bio.trim(),
      portfolioUrl: portfolioUrl.trim(),
      avatarUrl,
      profileComplete: true,
    });
    notify('Contestant profile saved');
    setTab('events');
  }

  function handleJoinSubmit(e) {
    e.preventDefault();
    setJoinError('');
    const res = onJoinEventByCode(joinCode.trim());
    if (!res.ok) {
      setJoinError(res.error);
      return;
    }
    setJoinCode('');
    notify(`Joined ${res.eventName}`);
  }

  return (
    <div className="app-shell">
      <div className="frame">
        <header className="topbar">
          <BrandLogo size={32} subtitle="Contestant Portal" />

          <nav className="nav">
            <button
              className={`nav-btn ${tab === 'events' ? 'active' : ''}`}
              onClick={() => setTab('events')}
            >
              <Award size={15} /> My Competitions
            </button>
            <button
              className={`nav-btn ${tab === 'profile' ? 'active' : ''}`}
              onClick={() => setTab('profile')}
            >
              <User size={15} /> Profile
            </button>
          </nav>

          <div className="actions">
            <button className="btn btn-glass btn-sm" onClick={onSwitchToOrganizer}>
              <Sparkles size={14} color="#c084fc" /> Host Event
            </button>
            <button className="btn btn-quiet btn-sm" onClick={onLogout}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </header>

        <main className="stack">
          {!user.profileComplete && (
            <div className="glass glass-sm glass-highlight row">
              <div>
                <strong>Complete your contestant profile</strong>
                <div className="label">
                  Organizers and judges see your profile card, submission details, and
                  email for score delivery.
                </div>
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setTab('profile')}
              >
                Complete Profile
              </button>
            </div>
          )}

          {tab === 'events' && (
            <>
              <div className="glass glass-sm">
                <form onSubmit={handleJoinSubmit} className="row">
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div className="section-title" style={{ marginBottom: 4 }}>
                      Join a Competition
                    </div>
                    <div className="label">
                      Enter the organizer’s join code (try <strong>MRD-2026</strong>)
                    </div>
                  </div>
                  <div className="row-start" style={{ flex: 1, minWidth: 260 }}>
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      placeholder="Event join code..."
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary">
                      <Plus size={15} /> Join
                    </button>
                  </div>
                </form>
                {joinError && (
                  <div className="pill pill-danger" style={{ marginTop: 10 }}>
                    {joinError}
                  </div>
                )}
              </div>

              {joinedEvents.length === 0 ? (
                <div className="glass" style={{ textAlign: 'center', padding: 48 }}>
                  <Award size={36} color="#a855f7" style={{ marginBottom: 12 }} />
                  <h2 style={{ margin: '0 0 6px' }}>No competitions joined yet</h2>
                  <p className="muted" style={{ maxWidth: 420, margin: '0 auto' }}>
                    Enter a competition join code above to register automatically with
                    your contestant profile.
                  </p>
                </div>
              ) : (
                <div className="stack">
                  {joinedEvents.map((ev) => {
                    const me = ev.contestants.find(
                      (c) =>
                        c.userId === user.id ||
                        (c.email &&
                          user.email &&
                          c.email.toLowerCase() === user.email.toLowerCase())
                    );
                    const standings = computeStandings(ev);
                    const myRow = standings.find((r) => r.contestant.id === me?.id);
                    const myAwards = (ev.specialAwards || []).filter(
                      (a) => a.contestantId === me?.id
                    );
                    const myRemarks = (myRow?.remarks || []).filter(
                      (rm) => rm.shareWithContestant !== false
                    );

                    return (
                      <div key={ev.id} className="stack">
                        <div
                          className="event-banner"
                          style={{
                            background: ev.coverImage
                              ? `url(${ev.coverImage}) center / cover`
                              : ev.coverPreset,
                          }}
                        >
                          <div className="row">
                            <span className="pill pill-purple">
                              Entry #{me?.number} • {ev.category || 'Competition'}
                            </span>
                            <span
                              className={`pill ${ev.resultsPublished ? 'pill-ok' : 'pill-amber'}`}
                            >
                              {ev.resultsPublished
                                ? 'Results Published'
                                : 'Evaluation In Progress'}
                            </span>
                          </div>
                          <div>
                            <h2 className="page-title" style={{ marginBottom: 6 }}>
                              {ev.name}
                            </h2>
                            <div className="row-start muted">
                              {ev.date && (
                                <span className="row-start" style={{ gap: 5 }}>
                                  <Calendar size={14} /> {ev.date}
                                </span>
                              )}
                              {ev.venue && (
                                <span className="row-start" style={{ gap: 5 }}>
                                  <MapPin size={14} /> {ev.venue}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {ev.resultsPublished && myRow ? (
                          <div className="glass glass-highlight stack">
                            <div className="row">
                              <div>
                                <span className="pill pill-ok">
                                  <CheckCircle2 size={13} /> Official Verified Score Card
                                </span>
                                <h3 style={{ margin: '10px 0 2px', fontSize: 20 }}>
                                  Placement #{myRow.rank} of {ev.contestants.length}
                                </h3>
                                <div className="muted">
                                  Dispatched to {me?.email || user.email}
                                </div>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <div className="label">Final Score</div>
                                <div className="score-readout" style={{ fontSize: 40 }}>
                                  {myRow.finalScore.toFixed(2)}
                                </div>
                              </div>
                            </div>

                            {myAwards.length > 0 && (
                              <div className="actions">
                                {myAwards.map((aw) => (
                                  <span key={aw.id} className="pill pill-purple">
                                    <Award size={13} /> {aw.title}
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="grid-3">
                              {myRow.criterionBreakdown.map((b) => (
                                <div
                                  key={`${b.roundId}-${b.criterionId}`}
                                  className="glass-inner"
                                >
                                  <div className="label">
                                    {b.roundName} • {b.weightPercent}%
                                  </div>
                                  <div style={{ fontWeight: 700, marginTop: 4 }}>
                                    {b.criterionName}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 22,
                                      fontWeight: 800,
                                      color: '#e9d5ff',
                                      marginTop: 6,
                                    }}
                                  >
                                    {b.average !== null ? b.average.toFixed(2) : '—'}
                                  </div>
                                </div>
                              ))}
                            </div>

                            {myRemarks.length > 0 && (
                              <div className="stack-sm">
                                <div className="section-title">Panel Remarks</div>
                                {myRemarks.map((rm, idx) => (
                                  <div key={idx} className="glass-inner stack-sm">
                                    <div className="row">
                                      <strong style={{ fontSize: 13 }}>
                                        Panelist {idx + 1} • {rm.roundName}
                                      </strong>
                                      <div className="actions">
                                        {(rm.tags || []).map((t) => (
                                          <span key={t} className="pill pill-purple">
                                            {t}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                    {rm.strengths && (
                                      <div className="muted">
                                        <strong style={{ color: '#e2e8f0' }}>Strengths:</strong>{' '}
                                        {rm.strengths}
                                      </div>
                                    )}
                                    {rm.improvements && (
                                      <div className="muted">
                                        <strong style={{ color: '#e2e8f0' }}>
                                          Growth Notes:
                                        </strong>{' '}
                                        {rm.improvements}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          ev.showRubricToContestants && (
                            <div className="glass glass-sm stack-sm">
                              <div className="row">
                                <div className="section-title">Official Judging Criteria</div>
                                <span className="label">
                                  <Mail size={13} style={{ verticalAlign: -2 }} /> Score
                                  report will be sent to {me?.email || user.email}
                                </span>
                              </div>
                              <div className="grid-2">
                                {ev.rounds.map((r) => (
                                  <div key={r.id} className="glass-inner">
                                    <div className="row" style={{ marginBottom: 8 }}>
                                      <strong>{r.name}</strong>
                                      <span className="pill">{r.weightPercent}%</span>
                                    </div>
                                    <div className="list">
                                      {r.criteria.map((c) => (
                                        <div
                                          key={c.id}
                                          className="list-item"
                                          style={{ padding: '7px 0' }}
                                        >
                                          <span className="muted">{c.name}</span>
                                          <span style={{ fontWeight: 600 }}>
                                            {c.weightPercent}%
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="glass stack">
              <div className="row">
                <div className="row-start">
                  <div className="avatar avatar-lg">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={name} />
                    ) : (
                      getInitials(name || 'CS')
                    )}
                  </div>
                  <div>
                    <h2 style={{ margin: '0 0 4px' }}>Contestant Profile</h2>
                    <div className="muted">
                      Your profile appears on judges’ ballots and receives official score
                      emails.
                    </div>
                  </div>
                </div>
                <label className="btn btn-glass btn-sm">
                  <Camera size={14} /> Upload Photo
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
                  <label className="field-label">Full Name / Team Name *</label>
                  <input
                    className="input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="field-label">Email (for score delivery) *</label>
                  <input
                    className="input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="field-label">Organization / Representation</label>
                  <input
                    className="input"
                    placeholder="Studio, school, city, or team"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Category / Discipline</label>
                  <input
                    className="input"
                    placeholder="e.g. Product Design, Vocal, Pitch"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Entry / Piece Title</label>
                  <input
                    className="input"
                    placeholder="Title of your performance or project"
                    value={submissionTitle}
                    onChange={(e) => setSubmissionTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label">Portfolio / Reference Link</label>
                  <input
                    className="input"
                    placeholder="https://..."
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Short Bio / Entry Statement</label>
                <textarea
                  className="textarea"
                  placeholder="Share a brief overview for the judging panel..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>

              <div className="row">
                {portfolioUrl ? (
                  <a
                    href={portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-quiet btn-sm"
                  >
                    <ExternalLink size={14} /> Preview Link
                  </a>
                ) : (
                  <span />
                )}
                <button type="submit" className="btn btn-primary">
                  Save Profile
                </button>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
