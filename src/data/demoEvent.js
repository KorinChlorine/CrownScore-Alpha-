import { remarkKey, scoreKey } from '../utils/tabulation';

export const COVER_PRESETS = [
  {
    id: 'obsidian-silk',
    name: 'Obsidian Silk',
    value: 'linear-gradient(135deg, #1b1035 0%, #0a0812 52%, #3b1366 100%)',
  },
  {
    id: 'amethyst-velvet',
    name: 'Amethyst Velvet',
    value: 'linear-gradient(125deg, #2e1065 0%, #0f0a1a 55%, #581c87 100%)',
  },
  {
    id: 'midnight-prism',
    name: 'Midnight Prism',
    value: 'linear-gradient(135deg, #090910 0%, #1e1b4b 50%, #6d28d9 100%)',
  },
  {
    id: 'noir-plum',
    name: 'Noir Plum',
    value: 'linear-gradient(135deg, #181024 0%, #4c1d95 55%, #0c0a14 100%)',
  },
];

export const JUDGE_QUICK_TAGS = [
  'Standout',
  'Original Concept',
  'Strong Delivery',
  'High Polish',
  'Compelling Story',
  'Needs Refinement',
];

export function createInitialUsers() {
  return [
    {
      id: 'usr-org-1',
      name: 'Camille Navarro',
      email: 'camille@crownscore.io',
      password: 'demo',
      role: 'organizer',
      organization: 'Meridian Events Studio',
      bio: 'Executive Competition Director',
      avatarColor: '#7c3aed',
      avatarUrl: '',
      profileComplete: true,
    },
    {
      id: 'usr-cont-1',
      name: 'Maya Reyes',
      email: 'maya.reyes@studio.co',
      password: 'demo',
      role: 'contestant',
      organization: 'Atelier North',
      bio: 'Product designer & creative technologist specializing in tactile spatial interfaces.',
      category: 'Product Design',
      submissionTitle: 'Lumen Adaptive Acoustics',
      portfolioUrl: 'https://mayareyes.design',
      avatarColor: '#9333ea',
      avatarUrl: '',
      profileComplete: true,
    },
  ];
}

export function createInitialEvents() {
  const now = new Date().toISOString();
  const rounds = [
    {
      id: 'round-prelim',
      name: 'Preliminary Review',
      weightPercent: 40,
      backToZero: false,
      topN: null,
      criteria: [
        {
          id: 'crit-concept',
          name: 'Originality & Concept',
          weightPercent: 50,
          maxScore: 100,
          description: 'Clarity of vision, novelty, and depth of idea.',
        },
        {
          id: 'crit-craft',
          name: 'Craft & Execution',
          weightPercent: 50,
          maxScore: 100,
          description: 'Technical polish, precision, and attention to detail.',
        },
      ],
    },
    {
      id: 'round-finals',
      name: 'Grand Finals',
      weightPercent: 60,
      backToZero: false,
      topN: 5,
      criteria: [
        {
          id: 'crit-pres',
          name: 'Stage Presentation',
          weightPercent: 40,
          maxScore: 100,
          description: 'Poise, storytelling, and command of the room.',
        },
        {
          id: 'crit-exec',
          name: 'Live Execution',
          weightPercent: 35,
          maxScore: 100,
          description: 'Consistency, mastery, and composure under pressure.',
        },
        {
          id: 'crit-impact',
          name: 'Overall Impact',
          weightPercent: 25,
          maxScore: 100,
          description: 'Memorable resonance and distinction.',
        },
      ],
    },
  ];

  const contestants = [
    {
      id: 'c1',
      userId: 'usr-cont-1',
      number: 1,
      name: 'Maya Reyes',
      email: 'maya.reyes@studio.co',
      representation: 'Atelier North',
      category: 'Product Design',
      submissionTitle: 'Lumen Adaptive Acoustics',
      bio: 'Product designer & creative technologist specializing in tactile spatial interfaces.',
      portfolioUrl: 'https://mayareyes.design',
      avatarUrl: '',
      selfRegistered: true,
    },
    {
      id: 'c2',
      userId: null,
      number: 2,
      name: 'Daniel Cruz',
      email: 'daniel.cruz@vanguard.io',
      representation: 'Vanguard Collective',
      category: 'Interactive Media',
      submissionTitle: 'Kinetic Glass Instruments',
      bio: 'Multidisciplinary composer and interactive installation artist.',
      portfolioUrl: '',
      avatarUrl: '',
      selfRegistered: false,
    },
    {
      id: 'c3',
      userId: null,
      number: 3,
      name: 'Sofia Lim',
      email: 'sofia@solstice.studio',
      representation: 'Solstice Lab',
      category: 'Architecture',
      submissionTitle: 'Velvet Pavilion',
      bio: 'Spatial architect exploring lightweight acoustic structures.',
      portfolioUrl: '',
      avatarUrl: '',
      selfRegistered: true,
    },
    {
      id: 'c4',
      userId: null,
      number: 4,
      name: 'Lucas Tan',
      email: 'lucas.tan@formworks.co',
      representation: 'FormWorks',
      category: 'Industrial Design',
      submissionTitle: 'Monolith Chrono',
      bio: 'Industrial designer focused on precision horology and materials.',
      portfolioUrl: '',
      avatarUrl: '',
      selfRegistered: false,
    },
  ];

  const judges = [
    {
      id: 'j1',
      name: 'Dr. Elena Bautista',
      email: 'elena.bautista@meridian.org',
      title: 'Panel Chair',
      affiliation: 'National Design Council',
      expertise: 'Design Strategy & Systems',
      accessCode: 'JDG-101',
      avatarUrl: '',
      signature: 'Dr. Elena Bautista',
      profileComplete: true,
      isLocked: true,
      submittedAt: now,
    },
    {
      id: 'j2',
      name: 'Marco Santos',
      email: 'marco@santospartners.com',
      title: 'Executive Judge',
      affiliation: 'Santos & Partners',
      expertise: 'Creative Direction',
      accessCode: 'JDG-204',
      avatarUrl: '',
      signature: '',
      profileComplete: true,
      isLocked: false,
      submittedAt: null,
    },
    {
      id: 'j3',
      name: 'Clara Mendoza',
      email: 'clara.mendoza@artsforum.co',
      title: 'Guest Juror',
      affiliation: 'Asia Arts Forum',
      expertise: 'Curation & Performance',
      accessCode: 'JDG-309',
      avatarUrl: '',
      signature: '',
      profileComplete: false,
      isLocked: false,
      submittedAt: null,
    },
  ];

  const scores = {};
  const put = (j, r, c, cr, v) => {
    const key = scoreKey(j, r, c, cr);
    scores[key] = {
      judgeId: j,
      roundId: r,
      contestantId: c,
      criterionId: cr,
      value: v,
      updatedAt: now,
      history: [{ value: v, timestamp: now, reason: 'Initial score' }],
    };
  };

  // Judge 1 complete across both rounds
  put('j1', 'round-prelim', 'c1', 'crit-concept', 93);
  put('j1', 'round-prelim', 'c1', 'crit-craft', 91);
  put('j1', 'round-prelim', 'c2', 'crit-concept', 88);
  put('j1', 'round-prelim', 'c2', 'crit-craft', 87);
  put('j1', 'round-prelim', 'c3', 'crit-concept', 96);
  put('j1', 'round-prelim', 'c3', 'crit-craft', 95);
  put('j1', 'round-prelim', 'c4', 'crit-concept', 85);
  put('j1', 'round-prelim', 'c4', 'crit-craft', 88);

  put('j1', 'round-finals', 'c1', 'crit-pres', 94);
  put('j1', 'round-finals', 'c1', 'crit-exec', 92);
  put('j1', 'round-finals', 'c1', 'crit-impact', 93);
  put('j1', 'round-finals', 'c2', 'crit-pres', 89);
  put('j1', 'round-finals', 'c2', 'crit-exec', 88);
  put('j1', 'round-finals', 'c2', 'crit-impact', 90);
  put('j1', 'round-finals', 'c3', 'crit-pres', 96);
  put('j1', 'round-finals', 'c3', 'crit-exec', 95);
  put('j1', 'round-finals', 'c3', 'crit-impact', 97);
  put('j1', 'round-finals', 'c4', 'crit-pres', 86);
  put('j1', 'round-finals', 'c4', 'crit-exec', 89);
  put('j1', 'round-finals', 'c4', 'crit-impact', 85);

  // Judge 2 partial (strict grader)
  put('j2', 'round-prelim', 'c1', 'crit-concept', 85);
  put('j2', 'round-prelim', 'c1', 'crit-craft', 84);
  put('j2', 'round-prelim', 'c2', 'crit-concept', 81);
  put('j2', 'round-prelim', 'c2', 'crit-craft', 80);
  put('j2', 'round-prelim', 'c3', 'crit-concept', 89);
  put('j2', 'round-prelim', 'c3', 'crit-craft', 88);

  put('j2', 'round-finals', 'c1', 'crit-pres', 86);
  put('j2', 'round-finals', 'c1', 'crit-exec', 85);
  put('j2', 'round-finals', 'c1', 'crit-impact', 87);
  put('j2', 'round-finals', 'c3', 'crit-pres', 90);
  put('j2', 'round-finals', 'c3', 'crit-exec', 89);
  put('j2', 'round-finals', 'c3', 'crit-impact', 91);

  const remarks = {
    [remarkKey('j1', 'round-finals', 'c1')]: {
      strengths: 'Exceptional clarity in storytelling and cohesive visual restraint.',
      improvements: 'Could allocate a few more seconds to the live demo transition.',
      notes: 'Strong contender for Best Presentation.',
      tags: ['Standout', 'Strong Delivery'],
      shortlisted: true,
      shareWithContestant: true,
      updatedAt: now,
    },
    [remarkKey('j1', 'round-finals', 'c3')]: {
      strengths: 'Commanding presence, original architecture, and flawless execution.',
      improvements: 'Minimal — ready for international showcase.',
      notes: 'Unanimous top mark in finals.',
      tags: ['Standout', 'Original Concept', 'High Polish'],
      shortlisted: true,
      shareWithContestant: true,
      updatedAt: now,
    },
  };

  return [
    {
      id: 'evt-meridian-2026',
      ownerId: 'usr-org-1',
      name: 'Meridian Design & Innovation Awards',
      tagline: 'Annual International Juried Showcase',
      description:
        'A multi-discipline competition celebrating excellence in design, interactive media, architecture, and live presentation.',
      category: 'Design & Innovation',
      date: '2026-04-18',
      venue: 'Grand Pavilion Hall, Makati',
      joinCode: 'MRD-2026',
      registrationOpen: true,
      showRubricToContestants: true,
      resultsPublished: false,
      coverPreset: COVER_PRESETS[0].value,
      coverImage: '',
      useNormalization: false,
      rounds,
      contestants,
      judges,
      scores,
      remarks,
      specialAwards: [
        { id: 'aw-1', title: 'Best Presentation', contestantId: 'c1' },
        { id: 'aw-2', title: 'Grand Jury Distinction', contestantId: 'c3' },
      ],
      emailDispatches: [],
      auditLogs: [
        {
          id: 'log-1',
          timestamp: now,
          actor: 'Dr. Elena Bautista',
          action: 'Certified & Locked Ballot',
          detail: 'All 20 criteria evaluated and signed',
        },
        {
          id: 'log-2',
          timestamp: now,
          actor: 'Camille Navarro',
          action: 'Opened Contestant Registration',
          detail: 'Join Code: MRD-2026',
        },
      ],
    },
  ];
}
