function round2(n) {
  return Math.round(n * 100) / 100;
}

export function scoreKey(judgeId, roundId, contestantId, criterionId) {
  return `${judgeId}|${roundId}|${contestantId}|${criterionId}`;
}

export function remarkKey(judgeId, roundId, contestantId) {
  return `${judgeId}|${roundId}|${contestantId}`;
}

export function getEffectiveFinalRounds(rounds) {
  let resetIndex = -1;
  rounds.forEach((r, idx) => {
    if (r.backToZero) resetIndex = idx;
  });
  return resetIndex >= 0 ? rounds.slice(resetIndex) : rounds;
}

export function computeJudgeRoundScore(event, judge, round, contestant) {
  if (!round.criteria?.length) return null;
  let totalWeight = 0;
  let weightedSum = 0;
  let found = 0;

  for (const c of round.criteria) {
    const key = scoreKey(judge.id, round.id, contestant.id, c.id);
    const entry = event.scores[key];
    if (entry && c.maxScore > 0) {
      const pct = (entry.value / c.maxScore) * 100;
      weightedSum += pct * c.weightPercent;
      totalWeight += c.weightPercent;
      found += 1;
    }
  }
  if (found === 0 || totalWeight <= 0) return null;
  return weightedSum / totalWeight;
}

export function computeCriterionAverages(event, contestantId, rounds) {
  const breakdown = [];
  for (const round of rounds) {
    for (const c of round.criteria) {
      const vals = [];
      for (const j of event.judges) {
        const entry = event.scores[scoreKey(j.id, round.id, contestantId, c.id)];
        if (entry) vals.push(entry.value);
      }
      breakdown.push({
        roundId: round.id,
        roundName: round.name,
        criterionId: c.id,
        criterionName: c.name,
        weightPercent: c.weightPercent,
        maxScore: c.maxScore,
        average: vals.length
          ? round2(vals.reduce((a, b) => a + b, 0) / vals.length)
          : null,
        judgeCount: vals.length,
      });
    }
  }
  return breakdown;
}

export function computeStandings(event, options = {}) {
  const { useNormalization = event.useNormalization, onlyRoundId = null } = options;
  const activeRounds = onlyRoundId
    ? event.rounds.filter((r) => r.id === onlyRoundId)
    : getEffectiveFinalRounds(event.rounds);

  if (!event.contestants.length || !activeRounds.length) return [];

  const rawMatrix = {};
  for (const round of activeRounds) {
    const byJudge = {};
    for (const judge of event.judges) {
      const byContestant = {};
      for (const contestant of event.contestants) {
        const s = computeJudgeRoundScore(event, judge, round, contestant);
        if (s !== null) byContestant[contestant.id] = s;
      }
      if (Object.keys(byContestant).length > 0) byJudge[judge.id] = byContestant;
    }
    rawMatrix[round.id] = byJudge;
  }

  const normMatrix = {};
  if (useNormalization) {
    for (const round of activeRounds) {
      const byJudge = rawMatrix[round.id] || {};
      const byJudgeNorm = {};
      for (const [judgeId, scoreMap] of Object.entries(byJudge)) {
        const values = Object.values(scoreMap);
        if (values.length < 2) {
          byJudgeNorm[judgeId] = { ...scoreMap };
          continue;
        }
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const variance =
          values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
        const stdDev = Math.sqrt(variance);
        byJudgeNorm[judgeId] = {};
        for (const [cid, val] of Object.entries(scoreMap)) {
          if (stdDev === 0) {
            byJudgeNorm[judgeId][cid] = 85;
          } else {
            const z = (val - mean) / stdDev;
            byJudgeNorm[judgeId][cid] = Math.max(0, Math.min(100, 85 + z * 6));
          }
        }
      }
      normMatrix[round.id] = byJudgeNorm;
    }
  }

  const roundWeightSum = activeRounds.reduce(
    (sum, r) => sum + (r.weightPercent > 0 ? r.weightPercent : 0),
    0
  );

  const rows = event.contestants.map((contestant) => {
    const rawRoundScores = {};
    const activeRoundScores = {};
    const judgeBuckets = {};

    for (const round of activeRounds) {
      const rawJudges = rawMatrix[round.id] || {};
      const activeJudges = useNormalization ? normMatrix[round.id] || {} : rawJudges;

      const rawVals = [];
      for (const [jId, map] of Object.entries(rawJudges)) {
        if (map[contestant.id] !== undefined) {
          rawVals.push(map[contestant.id]);
          if (!useNormalization) {
            judgeBuckets[jId] = judgeBuckets[jId] || [];
            judgeBuckets[jId].push(map[contestant.id]);
          }
        }
      }
      if (rawVals.length) {
        rawRoundScores[round.id] = rawVals.reduce((a, b) => a + b, 0) / rawVals.length;
      }

      const actVals = [];
      for (const [jId, map] of Object.entries(activeJudges)) {
        if (map[contestant.id] !== undefined) {
          actVals.push(map[contestant.id]);
          if (useNormalization) {
            judgeBuckets[jId] = judgeBuckets[jId] || [];
            judgeBuckets[jId].push(map[contestant.id]);
          }
        }
      }
      if (actVals.length) {
        activeRoundScores[round.id] =
          actVals.reduce((a, b) => a + b, 0) / actVals.length;
      }
    }

    let rawTotal = 0;
    let finalScore = 0;
    if (onlyRoundId) {
      rawTotal = rawRoundScores[onlyRoundId] || 0;
      finalScore = activeRoundScores[onlyRoundId] || 0;
    } else if (roundWeightSum > 0) {
      for (const round of activeRounds) {
        const w = round.weightPercent / roundWeightSum;
        rawTotal += (rawRoundScores[round.id] || 0) * w;
        finalScore += (activeRoundScores[round.id] || 0) * w;
      }
    }

    const judgeAverages = {};
    for (const [jId, vals] of Object.entries(judgeBuckets)) {
      judgeAverages[jId] = round2(vals.reduce((a, b) => a + b, 0) / vals.length);
    }

    // Gather shared judge remarks & shortlist counts for this contestant
    const remarks = [];
    let shortlistCount = 0;
    const tagCounts = {};
    for (const round of activeRounds) {
      for (const judge of event.judges) {
        const rm = event.remarks?.[remarkKey(judge.id, round.id, contestant.id)];
        if (rm) {
          if (rm.shortlisted) shortlistCount += 1;
          (rm.tags || []).forEach((t) => {
            tagCounts[t] = (tagCounts[t] || 0) + 1;
          });
          if (rm.strengths || rm.improvements || rm.notes) {
            remarks.push({
              judgeId: judge.id,
              judgeName: judge.name,
              roundName: round.name,
              ...rm,
            });
          }
        }
      }
    }

    return {
      contestant,
      rank: 0,
      rawTotal: round2(rawTotal),
      finalScore: round2(finalScore),
      judgeAverages,
      criterionBreakdown: computeCriterionAverages(event, contestant.id, activeRounds),
      remarks,
      shortlistCount,
      topTags: Object.entries(tagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([tag]) => tag),
      isTie: false,
    };
  });

  rows.sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    return a.contestant.number - b.contestant.number;
  });

  let currentRank = 1;
  return rows.map((row, idx, arr) => {
    const prev = idx > 0 ? arr[idx - 1] : null;
    const next = idx + 1 < arr.length ? arr[idx + 1] : null;
    const tiePrev = prev && Math.abs(prev.finalScore - row.finalScore) < 0.005;
    const tieNext = next && Math.abs(next.finalScore - row.finalScore) < 0.005;
    if (idx > 0 && !tiePrev) currentRank = idx + 1;
    return {
      ...row,
      rank: currentRank,
      isTie: Boolean(tiePrev || tieNext),
    };
  });
}

export function computeJudgeProgress(event) {
  const totalPerJudge = event.rounds.reduce(
    (sum, r) => sum + r.criteria.length * event.contestants.length,
    0
  );
  return event.judges.map((judge) => {
    const judgeScores = Object.values(event.scores).filter(
      (s) => s.judgeId === judge.id
    );
    const completed = judgeScores.length;
    const averageGiven = completed
      ? round2(judgeScores.reduce((sum, s) => sum + s.value, 0) / completed)
      : null;
    return {
      judge,
      completed,
      total: totalPerJudge,
      ratio: totalPerJudge > 0 ? Math.min(1, completed / totalPerJudge) : 0,
      isComplete: totalPerJudge > 0 && completed >= totalPerJudge,
      averageGiven,
    };
  });
}

function csvEscape(val) {
  const s = String(val ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildCsv(event, standings) {
  const header = [
    'Rank',
    'Entry #',
    'Name',
    'Affiliation',
    'Email',
    ...event.judges.map((j) => csvEscape(j.name)),
    'Raw Average',
    event.useNormalization ? 'Normalized Final' : 'Final Score',
    'Shortlists',
    'Tie Flag',
  ];
  const lines = [header.join(',')];
  for (const row of standings) {
    lines.push(
      [
        row.rank,
        row.contestant.number,
        csvEscape(row.contestant.name),
        csvEscape(row.contestant.representation),
        csvEscape(row.contestant.email || ''),
        ...event.judges.map((j) =>
          row.judgeAverages[j.id] !== undefined
            ? row.judgeAverages[j.id].toFixed(2)
            : ''
        ),
        row.rawTotal.toFixed(2),
        row.finalScore.toFixed(2),
        row.shortlistCount,
        row.isTie ? 'TIE' : '',
      ].join(',')
    );
  }
  return lines.join('\n');
}

export function downloadTextFile(filename, content, mimeType = 'text/csv') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
