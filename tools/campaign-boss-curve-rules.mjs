// Pass/fail rules for the Campaign boss difficulty curve. Shared by
// tools/check-boss-curve.mjs (live run) and tests/bossCurveCheck.test.cjs.
// Input: the `summary` rows from tools/simulate-campaign-boss-balance.mjs.

export const EARLY_COMMANDER_MISSIONS = Object.freeze([5, 10, 15, 20, 25]);
export const EARLY_MINIMUM_CLEAR_RATE = 0.85;
// A later commander may be at most this much easier than an earlier one
// (2/18 noise allowance).
export const LATER_EASIER_ALLOWANCE = 0.12;
export const MAXIMUM_MEDIAN_CLEAR_SECONDS = 120;

export const evaluateCampaignBossCurve = (summary) => {
  const failures = [];
  const byMission = new Map(summary.map((row) => [row.missionNumber, row]));
  for (const missionNumber of EARLY_COMMANDER_MISSIONS) {
    const row = byMission.get(missionNumber);
    if (!row) failures.push(`M${missionNumber} missing from the matrix`);
    else if (row.clearRate < EARLY_MINIMUM_CLEAR_RATE) {
      failures.push(`M${missionNumber} clear rate ${row.clearRate} is below ${EARLY_MINIMUM_CLEAR_RATE} for an early boss`);
    }
  }
  for (let earlier = 0; earlier < summary.length; earlier += 1) {
    for (let later = earlier + 1; later < summary.length; later += 1) {
      if (summary[later].clearRate > summary[earlier].clearRate + LATER_EASIER_ALLOWANCE) {
        failures.push(`M${summary[later].missionNumber} (${summary[later].clearRate}) is easier than M${summary[earlier].missionNumber} (${summary[earlier].clearRate})`);
      }
    }
  }
  const m59 = byMission.get(59);
  const m60 = byMission.get(60);
  if (m59 && m60 && m60.clearRate > m59.clearRate) {
    failures.push(`M60 (${m60.clearRate}) should not be easier than M59 (${m59.clearRate})`);
  }
  const finaleRows = [59, 60].map((missionNumber) => byMission.get(missionNumber)).filter(Boolean);
  const openingRows = [5, 10, 15, 20].map((missionNumber) => byMission.get(missionNumber)).filter(Boolean);
  if (finaleRows.length === 2 && openingRows.length === 4) {
    const finale = Math.min(...finaleRows.map((row) => row.clearRate));
    const opening = Math.min(...openingRows.map((row) => row.clearRate));
    if (!(finale < opening)) failures.push(`M59/M60 (${finale}) should be harder than the opening commanders (${opening})`);
  } else {
    failures.push('M5-M20 and M59/M60 must all be in the matrix');
  }
  for (const row of summary) {
    if (row.timeouts !== 0) failures.push(`M${row.missionNumber} timed out ${row.timeouts}x`);
    if (row.medianClearSeconds !== null && row.medianClearSeconds > MAXIMUM_MEDIAN_CLEAR_SECONDS) {
      failures.push(`M${row.missionNumber} median clear ${row.medianClearSeconds}s exceeds ${MAXIMUM_MEDIAN_CLEAR_SECONDS}s`);
    }
  }
  return { passed: failures.length === 0, failures };
};

export const evaluateBossArchiveCurve = (summary) => {
  const failures = [];
  for (const row of summary) {
    for (const difficulty of ['easy', 'medium', 'heroic']) {
      const result = row[difficulty];
      if (!result) {
        failures.push(`M${row.missionNumber} ${difficulty} missing from the Archive matrix`);
        continue;
      }
      if (result.clears < 1) {
        failures.push(`M${row.missionNumber} ${difficulty} cleared ${result.clears}/${result.attempts} at expected power on the phone viewport`);
      }
    }
  }
  return { passed: failures.length === 0, failures };
};
