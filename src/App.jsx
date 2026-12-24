import { useEffect, useMemo, useState } from 'react';
import { AuthView, OnboardingView } from './components/AuthView';
import { ContestantPortal } from './components/ContestantPortal';
import { JudgePortal } from './components/JudgePortal';
import { OrganizerWorkspace } from './components/OrganizerWorkspace';
import {
  COVER_PRESETS,
  createInitialEvents,
  createInitialUsers,
} from './data/demoEvent';
import { remarkKey, scoreKey } from './utils/tabulation';

const EVENTS_KEY = 'crownscore_pro_events_v4';
const USERS_KEY = 'crownscore_pro_users_v4';
const SESSION_KEY = 'crownscore_pro_session_v4';

function loadJson(key, fallbackFn) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed) return parsed;
    }
  } catch {
    // ignore corrupted cache
  }
  return fallbackFn();
}

function resolveInitialSession(initialEvents) {
  const code = new URLSearchParams(window.location.search).get('judge');
  if (code) {
    for (const ev of initialEvents) {
      const found = ev.judges.find(
        (j) => j.accessCode.toUpperCase() === code.toUpperCase()
      );
      if (found) {
        return { type: 'judge', eventId: ev.id, judgeId: found.id };
      }
    }
  }
  return loadJson(SESSION_KEY, () => null);
}

export default function App() {
  const [events, setEvents] = useState(() => loadJson(EVENTS_KEY, createInitialEvents));
  const [users, setUsers] = useState(() => loadJson(USERS_KEY, createInitialUsers));
  const [session, setSession] = useState(() =>
    resolveInitialSession(loadJson(EVENTS_KEY, createInitialEvents))
  );
  const [activeEventId, setActiveEventId] = useState(
    () => session?.eventId || events[0]?.id || null
  );
  const [toast, setToast] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
    } catch {
      // ignore
    }
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch {
      // ignore
    }
  }, [users]);

  useEffect(() => {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }, [session]);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }

  const currentUser = useMemo(() => {
    if (!session || session.type === 'judge') return null;
    return users.find((u) => u.id === session.userId) || null;
  }, [session, users]);

  const activeEvent = useMemo(() => {
    if (session?.type === 'judge') {
      return events.find((e) => e.id === session.eventId) || events[0];
    }
    return events.find((e) => e.id === activeEventId) || events[0];
  }, [events, activeEventId, session]);

  function updateEventById(eventId, updater) {
    setEvents((prev) => prev.map((e) => (e.id === eventId ? updater(e) : e)));
  }

  // ---- AUTH HANDLERS ----
  function handleSignIn({ email, password }) {
    const found = users.find(
      (u) =>
        u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (!found) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    setSession({
      type: found.role === 'onboarding' ? 'onboarding' : found.role,
      userId: found.id,
    });
    notify(`Signed in as ${found.name}`);
    return { ok: true };
  }

  function handleSignUp({ name, email, password }) {
    const exists = users.some(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
    if (exists) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newUser = {
      id: `usr-${Date.now()}`,
      name,
      email,
      password,
      role: 'onboarding',
      organization: '',
      bio: '',
      category: '',
      submissionTitle: '',
      portfolioUrl: '',
      avatarUrl: '',
      profileComplete: false,
    };
    setUsers((prev) => [...prev, newUser]);
    setSession({ type: 'onboarding', userId: newUser.id });
    notify('Account created');
    return { ok: true };
  }

  function handleJudgeCodeLogin(code) {
    if (!code) return { ok: false, error: 'Enter a judge access code.' };
    for (const ev of events) {
      const found = ev.judges.find(
        (j) => j.accessCode.toUpperCase() === code.toUpperCase()
      );
      if (found) {
        setActiveEventId(ev.id);
        setSession({ type: 'judge', eventId: ev.id, judgeId: found.id });
        notify(`Welcome, ${found.name}`);
        return { ok: true };
      }
    }
    return {
      ok: false,
      error: 'Code not recognized. Try JDG-101, JDG-204, or JDG-309.',
    };
  }

  function handleDemoLogin(role) {
    if (role === 'organizer') {
      setSession({ type: 'organizer', userId: users[0].id });
      notify('Opened Organizer Console');
    } else if (role === 'contestant') {
      const cont = users.find((u) => u.role === 'contestant') || users[1] || users[0];
      setSession({ type: 'contestant', userId: cont.id });
      notify('Opened Contestant Portal');
    } else if (role === 'judge') {
      const ev = events[0];
      const targetJudge = ev?.judges?.[1] || ev?.judges?.[0];
      if (ev && targetJudge) {
        setSession({ type: 'judge', eventId: ev.id, judgeId: targetJudge.id });
        notify(`Opened Judge Portal (${targetJudge.name})`);
      }
    }
  }

  function handleLogout() {
    setSession(null);
    if (window.location.search.includes('judge=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }

  // ---- CONTESTANT PROFILE & JOIN BY CODE ----
  function handleUpdateUserProfile(patch) {
    if (!currentUser) return;
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, ...patch } : u))
    );
    // Sync contestant profile edits across every event they joined
    setEvents((prev) =>
      prev.map((ev) => ({
        ...ev,
        contestants: ev.contestants.map((c) =>
          c.userId === currentUser.id
            ? {
                ...c,
                name: patch.name ?? c.name,
                email: patch.email ?? c.email,
                representation: patch.organization || c.representation,
                category: patch.category || c.category,
                submissionTitle: patch.submissionTitle ?? c.submissionTitle,
                bio: patch.bio ?? c.bio,
                portfolioUrl: patch.portfolioUrl ?? c.portfolioUrl,
                avatarUrl: patch.avatarUrl ?? c.avatarUrl,
              }
            : c
        ),
      }))
    );
  }

  function handleJoinEventByCode(code) {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    if (!code) return { ok: false, error: 'Enter a competition join code.' };
    const target = events.find(
      (e) => e.joinCode && e.joinCode.toUpperCase() === code.toUpperCase()
    );
    if (!target) {
      return { ok: false, error: 'No competition found with that code (try MRD-2026).' };
    }
    if (!target.registrationOpen) {
      return { ok: false, error: 'Registration for this competition is currently closed.' };
    }

    const alreadyJoined = target.contestants.some(
      (c) =>
        c.userId === currentUser.id ||
        (c.email && c.email.toLowerCase() === currentUser.email.toLowerCase())
    );

    if (!alreadyJoined) {
      updateEventById(target.id, (prev) => {
        const nextNum = prev.contestants.length
          ? Math.max(...prev.contestants.map((c) => c.number)) + 1
          : 1;
        return {
          ...prev,
          contestants: [
            ...prev.contestants,
            {
              id: `c-${Date.now()}`,
              userId: currentUser.id,
              number: nextNum,
              name: currentUser.name,
              email: currentUser.email,
              representation: currentUser.organization || 'Independent',
              category: currentUser.category || prev.category || 'Open',
              submissionTitle: currentUser.submissionTitle || '',
              bio: currentUser.bio || '',
              portfolioUrl: currentUser.portfolioUrl || '',
              avatarUrl: currentUser.avatarUrl || '',
              selfRegistered: true,
            },
          ],
          auditLogs: [
            {
              id: `log-${Date.now()}`,
              timestamp: new Date().toISOString(),
              actor: currentUser.name,
              action: 'Contestant Joined via Code',
              detail: `Entry #${nextNum} registered using ${target.joinCode}`,
            },
            ...(prev.auditLogs || []),
          ],
        };
      });
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, role: 'contestant' } : u))
    );
    setSession({ type: 'contestant', userId: currentUser.id });
    return { ok: true, eventName: target.name };
  }

  // ---- ORGANIZER CREATE EVENT ----
  function handleCreateEvent() {
    const name = window.prompt('New competition name:', 'Global Pitch Finals 2026');
    if (!name || !name.trim()) return;
    const id = `evt-${Date.now()}`;
    const code = `CS-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const next = {
      id,
      ownerId: currentUser?.id || 'usr-org-1',
      name: name.trim(),
      tagline: 'Official Juried Competition',
      description: '',
      category: 'General Competition',
      date: new Date().toISOString().slice(0, 10),
      venue: '',
      joinCode: code,
      registrationOpen: true,
      showRubricToContestants: true,
      resultsPublished: false,
      coverPreset: COVER_PRESETS[1].value,
      coverImage: '',
      useNormalization: false,
      rounds: [
        {
          id: `r-${Date.now()}`,
          name: 'Finals',
          weightPercent: 100,
          backToZero: false,
          criteria: [
            { id: 'cr-1', name: 'Presentation', weightPercent: 40, maxScore: 100, description: '' },
            { id: 'cr-2', name: 'Execution', weightPercent: 35, maxScore: 100, description: '' },
            { id: 'cr-3', name: 'Impact', weightPercent: 25, maxScore: 100, description: '' },
          ],
        },
      ],
      contestants: [],
      judges: [],
      scores: {},
      remarks: {},
      specialAwards: [],
      emailDispatches: [],
      auditLogs: [
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: currentUser?.name || 'Organizer',
          action: 'Competition Created',
          detail: `${name.trim()} (Join Code: ${code})`,
        },
      ],
    };
    setEvents((prev) => [next, ...prev]);
    setActiveEventId(id);
    notify(`Created • Join Code ${code}`);
  }

  // ---- JUDGE BALLOT HANDLERS ----
  function handleUpdateJudgeProfile(judgeId, patch) {
    if (!activeEvent) return;
    updateEventById(activeEvent.id, (prev) => ({
      ...prev,
      judges: prev.judges.map((j) => (j.id === judgeId ? { ...j, ...patch } : j)),
      auditLogs: [
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: patch.name || 'Judge',
          action: 'Updated Judge Profile',
          detail: patch.email || '',
        },
        ...(prev.auditLogs || []),
      ],
    }));
  }

  function handleRecordScore(judgeId, roundId, contestantId, criterionId, value, reason) {
    if (!activeEvent) return;
    updateEventById(activeEvent.id, (prev) => {
      const judge = prev.judges.find((j) => j.id === judgeId);
      if (!judge || judge.isLocked) return prev;
      const key = scoreKey(judgeId, roundId, contestantId, criterionId);
      const existing = prev.scores[key];
      const now = new Date().toISOString();
      const prevHistory = existing?.history || [];
      const shouldAppend = !existing || existing.value !== value;
      const nextHistory = shouldAppend
        ? [
            ...prevHistory,
            {
              value,
              timestamp: now,
              reason: reason?.trim() || (existing ? 'Score adjusted' : 'Initial score'),
            },
          ]
        : prevHistory;

      return {
        ...prev,
        scores: {
          ...prev.scores,
          [key]: {
            judgeId,
            roundId,
            contestantId,
            criterionId,
            value,
            updatedAt: now,
            history: nextHistory,
          },
        },
      };
    });
  }

  function handleResetScore(judgeId, roundId, contestantId, criterionId) {
    if (!activeEvent) return;
    updateEventById(activeEvent.id, (prev) => {
      const nextScores = { ...prev.scores };
      delete nextScores[scoreKey(judgeId, roundId, contestantId, criterionId)];
      return { ...prev, scores: nextScores };
    });
  }

  function handleSaveRemark(judgeId, roundId, contestantId, remarkObj) {
    if (!activeEvent) return;
    updateEventById(activeEvent.id, (prev) => ({
      ...prev,
      remarks: {
        ...(prev.remarks || {}),
        [remarkKey(judgeId, roundId, contestantId)]: remarkObj,
      },
    }));
  }

  function handleSubmitBallot(judgeId, signature) {
    if (!activeEvent) return;
    const now = new Date().toISOString();
    updateEventById(activeEvent.id, (prev) => {
      const judge = prev.judges.find((j) => j.id === judgeId);
      return {
        ...prev,
        judges: prev.judges.map((j) =>
          j.id === judgeId
            ? { ...j, isLocked: true, signature, submittedAt: now }
            : j
        ),
        auditLogs: [
          {
            id: `log-${Date.now()}`,
            timestamp: now,
            actor: judge?.name || 'Judge',
            action: 'Certified & Locked Ballot',
            detail: `Signed: ${signature}`,
          },
          ...(prev.auditLogs || []),
        ],
      };
    });
  }

  function handleRequestUnlock(judgeId) {
    if (!activeEvent) return;
    updateEventById(activeEvent.id, (prev) => {
      const judge = prev.judges.find((j) => j.id === judgeId);
      return {
        ...prev,
        auditLogs: [
          {
            id: `log-${Date.now()}`,
            timestamp: new Date().toISOString(),
            actor: judge?.name || 'Judge',
            action: 'Requested Ballot Unlock',
            detail: 'Awaiting organizer unlock approval',
          },
          ...(prev.auditLogs || []),
        ],
      };
    });
  }

  // ---- ROUTE BY SESSION ----
  let content = null;

  if (!session) {
    content = (
      <AuthView
        events={events}
        onSignIn={handleSignIn}
        onSignUp={handleSignUp}
        onJudgeCodeLogin={handleJudgeCodeLogin}
        onDemoLogin={handleDemoLogin}
      />
    );
  } else if (session.type === 'onboarding' && currentUser) {
    content = (
      <OnboardingView
        user={currentUser}
        onChooseHost={() => {
          setUsers((prev) =>
            prev.map((u) =>
              u.id === currentUser.id ? { ...u, role: 'organizer' } : u
            )
          );
          setSession({ type: 'organizer', userId: currentUser.id });
          notify('Switched to Organizer Console');
        }}
        onJoinWithCode={handleJoinEventByCode}
        onLogout={handleLogout}
      />
    );
  } else if (session.type === 'judge' && activeEvent) {
    content = (
      <JudgePortal
        event={activeEvent}
        judgeId={session.judgeId}
        onUpdateJudgeProfile={handleUpdateJudgeProfile}
        onRecordScore={handleRecordScore}
        onResetScore={handleResetScore}
        onSaveRemark={handleSaveRemark}
        onSubmitBallot={handleSubmitBallot}
        onRequestUnlock={handleRequestUnlock}
        onExit={() => {
          if (session.returnToOrganizerUserId) {
            setSession({
              type: 'organizer',
              userId: session.returnToOrganizerUserId,
            });
          } else {
            handleLogout();
          }
        }}
        notify={notify}
      />
    );
  } else if (session.type === 'contestant' && currentUser) {
    content = (
      <ContestantPortal
        user={currentUser}
        events={events}
        onUpdateProfile={handleUpdateUserProfile}
        onJoinEventByCode={handleJoinEventByCode}
        onSwitchToOrganizer={() =>
          setSession({ type: 'organizer', userId: currentUser.id })
        }
        onLogout={handleLogout}
        notify={notify}
      />
    );
  } else if (activeEvent) {
    content = (
      <OrganizerWorkspace
        user={currentUser}
        events={events}
        activeEvent={activeEvent}
        onSelectEvent={(id) => setActiveEventId(id)}
        onCreateEvent={handleCreateEvent}
        onUpdateEvent={(updater) => updateEventById(activeEvent.id, updater)}
        onOpenJudgeBallot={(judgeId) =>
          setSession({
            type: 'judge',
            eventId: activeEvent.id,
            judgeId,
            returnToOrganizerUserId: currentUser?.id,
          })
        }
        onSwitchToContestant={() => {
          if (currentUser) {
            setSession({ type: 'contestant', userId: currentUser.id });
          }
        }}
        onLogout={handleLogout}
        notify={notify}
      />
    );
  }

  return (
    <>
      {content}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
