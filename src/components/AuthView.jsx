import { useState } from 'react';
import {
  ArrowRight,
  Award,
  KeyRound,
  LogIn,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function AuthView({
  events,
  onSignIn,
  onSignUp,
  onJudgeCodeLogin,
  onDemoLogin,
}) {
  const [mode, setMode] = useState('signin'); // signin | signup | judge
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [judgeCode, setJudgeCode] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (mode === 'judge') {
      const res = onJudgeCodeLogin(judgeCode.trim());
      if (!res.ok) setError(res.error);
      return;
    }

    if (mode === 'signup') {
      if (!name.trim() || !email.trim() || !password.trim()) {
        setError('Please complete your name, email, and password.');
        return;
      }
      const res = onSignUp({ name: name.trim(), email: email.trim(), password });
      if (!res.ok) setError(res.error);
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError('Enter your email and password.');
      return;
    }
    const res = onSignIn({ email: email.trim(), password });
    if (!res.ok) setError(res.error);
  }

  const sampleEvent = events[0];

  return (
    <div className="auth-shell">
      <div className="auth-grid">
        {/* Left Editorial Brand Panel */}
        <div className="stack" style={{ paddingRight: 8 }}>
          <BrandLogo size={44} subtitle="Precision Judging & Tabulation" />

          <h1 className="hero-headline">
            Judging built for <span>every stage.</span>
          </h1>
          <p className="muted" style={{ fontSize: 15, maxWidth: 460, margin: 0 }}>
            Host multi-round competitions, onboard judges with isolated ballots,
            let contestants manage their own profiles, and dispatch verified score
            reports in one click.
          </p>

          <div className="grid-2" style={{ marginTop: 10 }}>
            <div className="glass glass-sm">
              <div className="row-start" style={{ gap: 9 }}>
                <ShieldCheck size={18} color="#c084fc" />
                <strong style={{ fontSize: 13 }}>Isolated Judge Ballots</strong>
              </div>
              <p className="label" style={{ margin: '6px 0 0' }}>
                Private scoring, remarks, edit history, and digital certification.
              </p>
            </div>
            <div className="glass glass-sm">
              <div className="row-start" style={{ gap: 9 }}>
                <Award size={18} color="#c084fc" />
                <strong style={{ fontSize: 13 }}>Universal Formats</strong>
              </div>
              <p className="label" style={{ margin: '6px 0 0' }}>
                Design awards, hackathons, pageants, pitches, and live showcases.
              </p>
            </div>
          </div>

          {/* Instant Demo Access */}
          <div className="glass glass-sm" style={{ marginTop: 4 }}>
            <div className="label" style={{ marginBottom: 10, fontWeight: 600 }}>
              Instant Preview Access
            </div>
            <div className="actions">
              <button
                type="button"
                className="btn btn-glass btn-sm"
                onClick={() => onDemoLogin('organizer')}
              >
                <Sparkles size={14} color="#c084fc" />
                Organizer Console
              </button>
              <button
                type="button"
                className="btn btn-glass btn-sm"
                onClick={() => onDemoLogin('judge')}
              >
                <KeyRound size={14} color="#c084fc" />
                Judge ({sampleEvent?.judges?.[1]?.accessCode || 'JDG-204'})
              </button>
              <button
                type="button"
                className="btn btn-glass btn-sm"
                onClick={() => onDemoLogin('contestant')}
              >
                <Users size={14} color="#c084fc" />
                Contestant Portal
              </button>
            </div>
          </div>
        </div>

        {/* Right Frosted Auth Card */}
        <div className="glass" style={{ padding: 28 }}>
          <div className="nav" style={{ marginBottom: 22, width: '100%' }}>
            <button
              type="button"
              className={`nav-btn ${mode === 'signin' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => {
                setMode('signin');
                setError('');
              }}
            >
              <LogIn size={14} /> Sign In
            </button>
            <button
              type="button"
              className={`nav-btn ${mode === 'signup' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => {
                setMode('signup');
                setError('');
              }}
            >
              <UserPlus size={14} /> Sign Up
            </button>
            <button
              type="button"
              className={`nav-btn ${mode === 'judge' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => {
                setMode('judge');
                setError('');
              }}
            >
              <KeyRound size={14} /> Judge
            </button>
          </div>

          <form onSubmit={handleSubmit} className="stack">
            {mode === 'judge' ? (
              <>
                <div>
                  <h2 style={{ margin: '0 0 6px', fontSize: 20 }}>Judge Sign In</h2>
                  <p className="muted" style={{ margin: 0 }}>
                    Enter the private access code provided by your competition organizer.
                  </p>
                </div>
                <div>
                  <label className="field-label">Judge Access Code</label>
                  <input
                    className="input"
                    placeholder="e.g. JDG-204 or JDG-309"
                    value={judgeCode}
                    onChange={(e) => setJudgeCode(e.target.value)}
                    autoFocus
                  />
                  <div className="label" style={{ marginTop: 6 }}>
                    Try demo codes: <strong>JDG-101</strong> (completed),{' '}
                    <strong>JDG-204</strong> (active), or <strong>JDG-309</strong> (new profile)
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h2 style={{ margin: '0 0 6px', fontSize: 20 }}>
                    {mode === 'signup' ? 'Create your account' : 'Welcome back'}
                  </h2>
                  <p className="muted" style={{ margin: 0 }}>
                    {mode === 'signup'
                      ? 'Start as a standard account — host competitions or join one with a code.'
                      : 'Sign in to manage events or check your contestant profile.'}
                  </p>
                </div>

                {mode === 'signup' && (
                  <div>
                    <label className="field-label">Full Name</label>
                    <input
                      className="input"
                      placeholder="Alex Rivera"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                )}

                <div>
                  <label className="field-label">Email Address</label>
                  <input
                    className="input"
                    type="email"
                    placeholder="you@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="field-label">Password</label>
                  <input
                    className="input"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </>
            )}

            {error && <div className="pill pill-danger">{error}</div>}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', minHeight: 44 }}
            >
              {mode === 'judge'
                ? 'Continue to Judge Ballot'
                : mode === 'signup'
                  ? 'Create Account'
                  : 'Sign In'}
              <ArrowRight size={16} />
            </button>

            {mode === 'signin' && (
              <div className="label" style={{ textAlign: 'center' }}>
                Demo accounts: <strong>camille@crownscore.io</strong> or{' '}
                <strong>maya.reyes@studio.co</strong> (password: <strong>demo</strong>)
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

export function OnboardingView({ user, onChooseHost, onJoinWithCode, onLogout }) {
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  function submitJoin(e) {
    e.preventDefault();
    setError('');
    const res = onJoinWithCode(joinCode.trim());
    if (!res.ok) setError(res.error);
  }

  return (
    <div className="auth-shell">
      <div className="frame-narrow" style={{ width: '100%' }}>
        <div className="row" style={{ marginBottom: 24 }}>
          <BrandLogo size={36} />
          <button className="btn btn-quiet" onClick={onLogout}>
            Sign Out
          </button>
        </div>

        <div className="glass" style={{ padding: 30 }}>
          <span className="pill pill-purple">Account Created</span>
          <h1 className="page-title" style={{ marginTop: 12 }}>
            Welcome, {user.name.split(' ')[0]}
          </h1>
          <p className="muted" style={{ marginTop: 6, marginBottom: 24 }}>
            Choose how you want to start. You can always switch roles later from your
            account menu.
          </p>

          <div className="grid-2">
            <button type="button" className="choice-card" onClick={onChooseHost}>
              <div className="rank-num top" style={{ width: 42, height: 42, marginBottom: 14 }}>
                <Sparkles size={20} />
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>
                Host a Competition
              </div>
              <div className="muted">
                Create an event, set custom rubrics &amp; rounds, invite judges, and
                publish results.
              </div>
            </button>

            <button
              type="button"
              className="choice-card"
              onClick={() => setJoining(true)}
            >
              <div className="rank-num top" style={{ width: 42, height: 42, marginBottom: 14 }}>
                <UserCheck size={20} />
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>
                Join as Contestant
              </div>
              <div className="muted">
                Enter an organizer’s event code, complete your participant profile, and
                receive your official score card.
              </div>
            </button>
          </div>

          {joining && (
            <form
              onSubmit={submitJoin}
              className="glass-inner stack-sm"
              style={{ marginTop: 18 }}
            >
              <label className="field-label">Competition Join Code</label>
              <div className="row">
                <input
                  className="input"
                  style={{ flex: 1 }}
                  placeholder="Enter code (try MRD-2026)"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="btn btn-primary">
                  Join Event <ArrowRight size={15} />
                </button>
              </div>
              {error && <div className="pill pill-danger">{error}</div>}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
