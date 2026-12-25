import { computeJudgeProgress } from './tabulation';

export function runEventVerification(event, standings) {
  const checks = [];
  const progress = computeJudgeProgress(event);

  // 1. Criteria weights per round sum to 100%
  const weightIssues = [];
  for (const round of event.rounds || []) {
    const sum = (round.criteria || []).reduce(
      (acc, c) => acc + (Number(c.weightPercent) || 0),
      0
    );
    if (Math.abs(sum - 100) > 0.01) {
      weightIssues.push(`${round.name} (${sum}%)`);
    }
  }
  checks.push({
    id: 'weights',
    label: 'Rubric weights total 100%',
    status: weightIssues.length === 0 ? 'pass' : 'fail',
    detail:
      weightIssues.length === 0
        ? `All ${event.rounds.length} round(s) balanced to 100%`
        : `Check: ${weightIssues.join(', ')}`,
  });

  // 2. All judges completed scoring
  const incompleteJudges = progress.filter((p) => !p.isComplete);
  checks.push({
    id: 'completion',
    label: 'All judge ballots scored',
    status: incompleteJudges.length === 0 && progress.length > 0 ? 'pass' : 'warn',
    detail:
      progress.length === 0
        ? 'No judges assigned yet'
        : incompleteJudges.length === 0
          ? `${progress.length}/${progress.length} judges completed all criteria`
          : `Pending: ${incompleteJudges.map((p) => p.judge.name).join(', ')}`,
  });

  // 3. All judges certified & locked
  const unlockedJudges = (event.judges || []).filter((j) => !j.isLocked);
  checks.push({
    id: 'certified',
    label: 'All ballots certified & locked',
    status: unlockedJudges.length === 0 && event.judges.length > 0 ? 'pass' : 'warn',
    detail:
      event.judges.length === 0
        ? 'No judges assigned'
        : unlockedJudges.length === 0
          ? 'Every ballot is signed and sealed'
          : `${unlockedJudges.length} ballot(s) still unlocked`,
  });

  // 4. Tie detection
  const tiedRows = (standings || []).filter((r) => r.isTie);
  checks.push({
    id: 'ties',
    label: 'No unresolved ties',
    status: tiedRows.length === 0 ? 'pass' : 'warn',
    detail:
      tiedRows.length === 0
        ? 'All placements are distinct'
        : `${tiedRows.length} entry(s) tied — review before awarding`,
  });

  // 5. Contestant emails on file for dispatch
  const missingEmails = (event.contestants || []).filter(
    (c) => !c.email || !c.email.includes('@')
  );
  checks.push({
    id: 'emails',
    label: 'Contestant emails ready for dispatch',
    status: missingEmails.length === 0 && event.contestants.length > 0 ? 'pass' : 'warn',
    detail:
      event.contestants.length === 0
        ? 'No contestants added yet'
        : missingEmails.length === 0
          ? `All ${event.contestants.length} contestant(s) have valid email addresses`
          : `${missingEmails.length} missing email: ${missingEmails.map((c) => c.name).join(', ')}`,
  });

  // 6. Judge scoring calibration / outlier check
  const scoredJudges = progress.filter((p) => p.averageGiven !== null);
  let outlierDetail = 'Not enough scored judges for calibration check';
  let outlierStatus = 'pass';
  if (scoredJudges.length >= 2) {
    const panelMean =
      scoredJudges.reduce((a, p) => a + p.averageGiven, 0) / scoredJudges.length;
    const outliers = scoredJudges.filter(
      (p) => Math.abs(p.averageGiven - panelMean) >= 7
    );
    if (outliers.length > 0) {
      outlierStatus = 'warn';
      outlierDetail = `Strict/lenient spread detected (${outliers
        .map((o) => `${o.judge.name}: ${o.averageGiven.toFixed(1)}`)
        .join(', ')} vs panel avg ${panelMean.toFixed(1)}). Consider Balanced (Z-Score).`;
    } else {
      outlierDetail = `Panel spread is tight around ${panelMean.toFixed(1)} avg`;
    }
  }
  checks.push({
    id: 'calibration',
    label: 'Panel scoring calibration',
    status: outlierStatus,
    detail: outlierDetail,
  });

  const passed = checks.filter((c) => c.status === 'pass').length;
  const failed = checks.filter((c) => c.status === 'fail').length;
  const warnings = checks.filter((c) => c.status === 'warn').length;

  return {
    checks,
    passed,
    failed,
    warnings,
    total: checks.length,
    isReadyToPublish: failed === 0 && warnings === 0,
  };
}
