export function buildContestantEmail(event, row, options = {}) {
  const {
    includeRank = true,
    includeBreakdown = true,
    includeRemarks = true,
    customMessage = 'Thank you for participating. Below is your official verified result summary.',
  } = options;

  const { contestant } = row;
  const awards = (event.specialAwards || []).filter(
    (a) => a.contestantId === contestant.id
  );
  const shareableRemarks = row.remarks.filter((r) => r.shareWithContestant !== false);

  const subject = `Official Results — ${event.name}`;
  const lines = [
    `Hello ${contestant.name},`,
    '',
    customMessage,
    '',
    `Competition: ${event.name}`,
    event.date ? `Date: ${event.date}` : null,
    event.venue ? `Venue: ${event.venue}` : null,
    `Entry: #${contestant.number} (${contestant.representation || 'Participant'})`,
    '',
    '--- OFFICIAL SCORE SUMMARY ---',
    includeRank ? `Official Placement: #${row.rank} of ${event.contestants.length}${row.isTie ? ' (Tie)' : ''}` : null,
    `Final Verified Score: ${row.finalScore.toFixed(2)} / 100`,
    event.useNormalization ? `Raw Weighted Average: ${row.rawTotal.toFixed(2)} / 100` : null,
    awards.length ? `Special Distinction: ${awards.map((a) => a.title).join(', ')}` : null,
  ].filter((l) => l !== null);

  if (includeBreakdown && row.criterionBreakdown?.length) {
    lines.push('', '--- CRITERION BREAKDOWN ---');
    row.criterionBreakdown.forEach((b) => {
      lines.push(
        `• ${b.criterionName} (${b.weightPercent}%): ${
          b.average !== null ? `${b.average.toFixed(2)} / ${b.maxScore}` : 'Pending'
        }`
      );
    });
  }

  if (includeRemarks && shareableRemarks.length) {
    lines.push('', '--- PANEL FEEDBACK ---');
    shareableRemarks.forEach((rm, idx) => {
      lines.push(`Panelist ${idx + 1} (${rm.roundName}):`);
      if (rm.strengths) lines.push(`  Strengths: ${rm.strengths}`);
      if (rm.improvements) lines.push(`  Growth Notes: ${rm.improvements}`);
      if (rm.notes && !rm.strengths && !rm.improvements) lines.push(`  Remark: ${rm.notes}`);
    });
  }

  lines.push(
    '',
    'Verified via CrownScore Precision Tabulation.',
    `Event Reference: ${event.joinCode}`
  );

  const body = lines.join('\n');
  const mailto = `mailto:${encodeURIComponent(contestant.email || '')}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  return {
    to: contestant.email || 'No email on file',
    recipientName: contestant.name,
    subject,
    body,
    mailto,
    awards,
    shareableRemarks,
  };
}

export function buildJudgeConfirmationEmail(event, progressItem, options = {}) {
  const { judge, completed, total, averageGiven } = progressItem;
  const {
    customMessage = 'Thank you for serving on our judging panel. Your official ballot has been verified, sealed, and recorded.',
  } = options;

  const subject = `Judging Confirmation Receipt — ${event.name}`;
  const receiptId = `CS-${event.joinCode}-${judge.accessCode}`;

  const lines = [
    `Dear ${judge.name},`,
    '',
    customMessage,
    '',
    '--- OFFICIAL BALLOT RECEIPT ---',
    `Receipt ID: ${receiptId}`,
    `Competition: ${event.name}`,
    event.date ? `Date: ${event.date}` : null,
    event.venue ? `Venue: ${event.venue}` : null,
    `Panel Role: ${judge.title || 'Official Judge'}${judge.affiliation ? ` • ${judge.affiliation}` : ''}`,
    `Criteria Evaluated: ${completed} / ${total}`,
    averageGiven !== null ? `Average Score Recorded: ${averageGiven.toFixed(2)}` : null,
    `Ballot Status: ${judge.isLocked ? 'Certified & Sealed' : 'Recorded'}`,
    judge.signature ? `Digital Signature: ${judge.signature}` : null,
    judge.submittedAt ? `Timestamp: ${new Date(judge.submittedAt).toLocaleString()}` : null,
    '',
    'We sincerely appreciate your time, expertise, and integrity.',
    'Issued via CrownScore.',
  ].filter((l) => l !== null);

  const body = lines.join('\n');
  const mailto = `mailto:${encodeURIComponent(judge.email || '')}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  return {
    to: judge.email || 'No email on file',
    recipientName: judge.name,
    subject,
    body,
    mailto,
    receiptId,
  };
}
