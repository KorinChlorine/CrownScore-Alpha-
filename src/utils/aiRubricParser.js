export function suggestDescription(name) {
  const l = name.toLowerCase();
  if (l.includes('q&a') || l.includes('question') || l.includes('wit')) {
    return 'Relevance, clarity, confidence, and depth of answer.';
  }
  if (l.includes('gown') || l.includes('formal') || l.includes('attire')) {
    return 'Elegance, fit, poise, and stage walk.';
  }
  if (l.includes('swim') || l.includes('resort') || l.includes('physique')) {
    return 'Fitness, confidence, posture, and stage command.';
  }
  if (l.includes('talent')) {
    return 'Skill level, creativity, and overall entertainment value.';
  }
  return 'Judge evaluation based on official event guidelines.';
}

export function cleanName(input) {
  const cleaned = input
    .replace(/\b(top\s*\d+|back to zero|reset)\b/gi, '')
    .replace(/^[,\-\s:]+|[,\-\s:]+$/g, '')
    .trim();
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function defaultPageantPreset() {
  return [
    {
      id: 'round-prelim',
      name: 'Preliminaries',
      weightPercent: 40,
      backToZero: false,
      topN: null,
      criteria: [
        {
          id: 'crit-poise',
          name: 'Poise & Bearing',
          weightPercent: 40,
          maxScore: 100,
          description: 'Stage presence, confidence, and grace.',
        },
        {
          id: 'crit-beauty',
          name: 'Beauty & Appeal',
          weightPercent: 30,
          maxScore: 100,
          description: 'Overall projection and photogenic appeal.',
        },
        {
          id: 'crit-attire',
          name: 'Evening Gown / Formal',
          weightPercent: 30,
          maxScore: 100,
          description: 'Elegance, styling, and walk.',
        },
      ],
    },
    {
      id: 'round-finals',
      name: 'Top 5 Finals (Q&A)',
      weightPercent: 60,
      backToZero: true,
      topN: 5,
      criteria: [
        {
          id: 'crit-qa',
          name: 'Q&A / Wit & Content',
          weightPercent: 60,
          maxScore: 100,
          description: 'Clarity, substance, and composure.',
        },
        {
          id: 'crit-stage',
          name: 'Overall Stage Impact',
          weightPercent: 40,
          maxScore: 100,
          description: 'Audience connection and final projection.',
        },
      ],
    },
  ];
}

export function talentShowcasePreset() {
  return [
    {
      id: 'round-talent',
      name: 'Talent Showcase',
      weightPercent: 100,
      backToZero: false,
      topN: null,
      criteria: [
        {
          id: 'crit-mastery',
          name: 'Skill & Mastery',
          weightPercent: 40,
          maxScore: 100,
          description: 'Execution, technique, and polish.',
        },
        {
          id: 'crit-creativity',
          name: 'Creativity & Originality',
          weightPercent: 30,
          maxScore: 100,
          description: 'Concept uniqueness and choreography.',
        },
        {
          id: 'crit-impact',
          name: 'Stage Presence & Impact',
          weightPercent: 20,
          maxScore: 100,
          description: 'Energy and audience engagement.',
        },
        {
          id: 'crit-costume',
          name: 'Costume & Props',
          weightPercent: 10,
          maxScore: 100,
          description: 'Visual cohesion and presentation.',
        },
      ],
    },
  ];
}

export function parseRubricPrompt(prompt) {
  const trimmed = (prompt || '').trim();
  if (!trimmed) return defaultPageantPreset();

  const lower = trimmed.toLowerCase();
  const hasBackToZero = lower.includes('back to zero') || lower.includes('reset');
  const topMatch = lower.match(/top\s*(\d+)/);
  const topN = topMatch ? Number.parseInt(topMatch[1], 10) : null;

  const percentFirst = /(\d{1,3})\s*%\s*([A-Za-z&/\-\s]+?)(?=,|;|\.|\band\b|$|\d{1,3}\s*%)/g;
  const nameFirst = /([A-Za-z&/\-\s]{2,}?)\s*[:-]?\s*(\d{1,3})\s*%(?=,|;|\.|\band\b|$)/g;

  const items = [];
  for (const m of trimmed.matchAll(percentFirst)) {
    const weight = Number.parseFloat(m[1]);
    const name = cleanName(m[2] || '');
    if (weight > 0 && name) items.push({ name, weight });
  }

  if (items.length === 0) {
    for (const m of trimmed.matchAll(nameFirst)) {
      const name = cleanName(m[1] || '');
      const weight = Number.parseFloat(m[2]);
      if (weight > 0 && name) items.push({ name, weight });
    }
  }

  if (items.length === 0) return defaultPageantPreset();

  return [
    {
      id: `round-${Date.now()}`,
      name: topN ? `Top ${topN} Finals` : 'Competition Scoring',
      weightPercent: 100,
      backToZero: hasBackToZero,
      topN,
      criteria: items.map((item, idx) => ({
        id: `crit-${Date.now()}-${idx}`,
        name: item.name,
        weightPercent: item.weight,
        maxScore: 100,
        description: suggestDescription(item.name),
      })),
    },
  ];
}
