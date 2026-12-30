// Pass/fail rules for the Campaign boss difficulty curve. Shared by
// tools/check-boss-curve.mjs (live run) and tests/bossCurveCheck.test.cjs.
// Input: the `summary` rows from tools/simulate-campaign-boss-balance.mjs.

export const EARLY_COMMANDER_MISSIONS = Object.freeze([5, 10, 15, 20, 25]);
export const EARLY_MINIMUM_CLEAR_RATE = 0.85;
// A later commander may be at most this much easier than an earlier one
// (2/18 noise allowance).
export const LATER_EASIER_ALLOWANCE = 0.12;
export const MAXIMUM_MEDIAN_CLEAR_SECONDS = 120;
// Eight shared seeds. A harder step may win at most this many more fights
// than the step below it before the curve counts as inverted.
export const CURVE_SEED_COUNT = 8;
export const MEANINGFUL_WIN_GAP = 1;
export const LATE_CAMPAIGN_MISSIONS = Object.freeze([40, 45, 50, 59, 60]);
export const CURVE_VIEWPORTS = Object.freeze(['mobile', 'desktop']);
// Archive Medium and Heroic must stay finishable. Early commanders are held
// to a higher floor because those fights are the first hard modes a pilot sees.
export const EARLY_ARCHIVE_MISSIONS = Object.freeze([5, 10, 15, 20]);
export const ARCHIVE_MEDIUM_MINIMUM_WINS = 4;
export const ARCHIVE_HEROIC_MINIMUM_WINS = 3;
export const EARLY_ARCHIVE_MEDIUM_MINIMUM_WINS = 6;
export const EARLY_ARCHIVE_HEROIC_MINIMUM_WINS = 5;
// Win rates on the late campaign are often perfect, so a later boss also
// fails when it costs meaningfully less of the ship's lives than an earlier one.
export const LATE_DAMAGE_FRACTION_ALLOWANCE = 0.08;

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
  if (m59 && m60 && m60.clears > m59.clears + MEANINGFUL_WIN_GAP) {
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

const winGap = (harder, easier) => harder.clears - easier.clears;

export const evaluateBossArchiveCurve = (summary) => {
  const failures = [];
  for (const row of summary) {
    const viewport = row.viewport ?? 'mobile';
    for (const difficulty of ['easy', 'medium', 'heroic']) {
      const result = row[difficulty];
      if (!result) {
        failures.push(`M${row.missionNumber} ${difficulty} missing from the Archive matrix on ${viewport}`);
        continue;
      }
      if (result.attempts < CURVE_SEED_COUNT) {
        failures.push(`M${row.missionNumber} ${difficulty} on ${viewport} used ${result.attempts} seeds, below ${CURVE_SEED_COUNT}`);
      }
      if (result.clears < 1) {
        failures.push(`M${row.missionNumber} ${difficulty} cleared ${result.clears}/${result.attempts} at expected power on ${viewport}`);
      }
      const early = EARLY_ARCHIVE_MISSIONS.includes(row.missionNumber);
      const mediumFloor = early ? EARLY_ARCHIVE_MEDIUM_MINIMUM_WINS : ARCHIVE_MEDIUM_MINIMUM_WINS;
      const heroicFloor = early ? EARLY_ARCHIVE_HEROIC_MINIMUM_WINS : ARCHIVE_HEROIC_MINIMUM_WINS;
      if (difficulty === 'medium' && result.clears < mediumFloor) {
        failures.push(`M${row.missionNumber} Medium cleared ${result.clears}/${result.attempts} on ${viewport}, below the ${mediumFloor}/${CURVE_SEED_COUNT} floor`);
      }
      if (difficulty === 'heroic' && result.clears < heroicFloor) {
        failures.push(`M${row.missionNumber} Heroic cleared ${result.clears}/${result.attempts} on ${viewport}, below the ${heroicFloor}/${CURVE_SEED_COUNT} floor`);
      }
    }
    if (row.medium && row.easy && winGap(row.medium, row.easy) > MEANINGFUL_WIN_GAP) {
      failures.push(`M${row.missionNumber} Medium ${row.medium.clears}/${row.medium.attempts} wins more than Easy ${row.easy.clears}/${row.easy.attempts} on ${viewport}`);
    }
    if (row.heroic && row.medium && winGap(row.heroic, row.medium) > MEANINGFUL_WIN_GAP) {
      failures.push(`M${row.missionNumber} Heroic ${row.heroic.clears}/${row.heroic.attempts} wins more than Medium ${row.medium.clears}/${row.medium.attempts} on ${viewport}`);
    }
  }
  return { passed: failures.length === 0, failures };
};

export const evaluateExpectedCampaignCurve = (summary) => {
  const failures = [];
  for (const viewport of CURVE_VIEWPORTS) {
    const rows = summary.filter((row) => row.viewport === viewport);
    const byMission = new Map(rows.map((row) => [row.missionNumber, row]));
    for (const row of rows) {
      if (row.attempts < CURVE_SEED_COUNT) {
        failures.push(`M${row.missionNumber} on ${viewport} used ${row.attempts} seeds, below ${CURVE_SEED_COUNT}`);
      }
      if (row.clears < 1) {
        failures.push(`M${row.missionNumber} cleared ${row.clears}/${row.attempts} at expected power on ${viewport}`);
      }
    }
    for (const missionNumber of LATE_CAMPAIGN_MISSIONS) {
      const row = byMission.get(missionNumber);
      if (row && !Number.isFinite(row.meanDamageFraction)) {
        failures.push(`M${missionNumber} on ${viewport} is missing damage taken`);
      }
    }
    for (const missionNumber of LATE_CAMPAIGN_MISSIONS) {
      if (!byMission.get(missionNumber)) {
        failures.push(`M${missionNumber} missing from the expected-power ${viewport} curve`);
      }
    }
    for (let earlierIndex = 0; earlierIndex < LATE_CAMPAIGN_MISSIONS.length; earlierIndex += 1) {
      for (let laterIndex = earlierIndex + 1; laterIndex < LATE_CAMPAIGN_MISSIONS.length; laterIndex += 1) {
        const earlier = byMission.get(LATE_CAMPAIGN_MISSIONS[earlierIndex]);
        const later = byMission.get(LATE_CAMPAIGN_MISSIONS[laterIndex]);
        if (!earlier || !later) continue;
        if (later.clears > earlier.clears + MEANINGFUL_WIN_GAP) {
          failures.push(`M${later.missionNumber} (${later.clears}/${later.attempts}) is meaningfully easier than M${earlier.missionNumber} (${earlier.clears}/${earlier.attempts}) on ${viewport}`);
        }
        if (
          Number.isFinite(later.meanDamageFraction)
          && Number.isFinite(earlier.meanDamageFraction)
          && later.meanDamageFraction + LATE_DAMAGE_FRACTION_ALLOWANCE < earlier.meanDamageFraction
        ) {
          failures.push(`M${later.missionNumber} damage ${later.meanDamageFraction} is meaningfully easier than M${earlier.missionNumber} damage ${earlier.meanDamageFraction} on ${viewport}`);
        }
      }
    }
  }
  return { passed: failures.length === 0, failures };
};

export const evaluateArchiveEasyMatchesCampaign = (campaignResults, archiveResults) => {
  const failures = [];
  const campaignByKey = new Map(campaignResults.map((row) => [
    `${row.missionNumber}:${row.viewport}:${row.seedIndex}`,
    row
  ]));
  for (const row of archiveResults) {
    if (row.difficulty !== 'easy') continue;
    const campaign = campaignByKey.get(`${row.missionNumber}:${row.viewport}:${row.seedIndex}`);
    if (!campaign) {
      failures.push(`Archive Easy M${row.missionNumber} ${row.viewport} seed ${row.seedIndex} has no matching campaign fight`);
      continue;
    }
    if (campaign.seed !== row.seed) {
      failures.push(`Archive Easy M${row.missionNumber} ${row.viewport} seed ${row.seedIndex} used ${row.seed}, campaign used ${campaign.seed}`);
    }
    if (campaign.outcome !== row.outcome) {
      failures.push(`Archive Easy M${row.missionNumber} ${row.viewport} seed ${row.seedIndex} ${row.outcome} differs from the campaign fight ${campaign.outcome}`);
    }
  }
  if (archiveResults.filter((row) => row.difficulty === 'easy').length === 0) {
    failures.push('Archive Easy results are missing, so the campaign fight cannot be compared');
  }
  return { passed: failures.length === 0, failures };
};
