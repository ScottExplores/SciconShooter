#!/usr/bin/env node
// Pass/fail check for the Campaign boss difficulty curve.
//
//   npm run check:boss-curve              # fresh run of the real GameEngine (~20 min)
//   npm run check:boss-curve -- --artifact # only re-check the committed matrix
//
// The fresh run calls tools/simulate-campaign-boss-balance.mjs --json, which
// hands the engine the same boss artwork (collision masks, weapon sockets,
// encounter camera) as components/GameCanvas.tsx, so hitboxes match live play.
// It never writes files. Exit code 0 = curve holds, 1 = curve broken,
// 2 = the simulation itself failed. See docs/BOSS_CURVE_CHECK.md.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  evaluateArchiveEasyMatchesCampaign,
  evaluateBossArchiveCurve,
  evaluateCampaignBossCurve,
  evaluateExpectedCampaignCurve
} from './campaign-boss-curve-rules.mjs';
import { computeCampaignBossBalanceSourceDigest } from './campaign-boss-balance-digest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const artifactPath = path.join(root, 'artifacts', 'campaign-balance', 'final-boss-matrix.json');
const useArtifact = process.argv.includes('--artifact');

const loadSummary = () => {
  if (useArtifact) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    if (artifact.metadata.sourceDigest !== computeCampaignBossBalanceSourceDigest(root)) {
      console.error('Committed matrix is stale: run `node tools/simulate-campaign-boss-balance.mjs --write`.');
      process.exit(1);
    }
    return artifact.summary;
  }
  const run = spawnSync(process.execPath, [path.join(root, 'tools', 'simulate-campaign-boss-balance.mjs'), '--json'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024
  });
  const start = run.stdout?.indexOf('{') ?? -1;
  if (run.status !== 0 || start < 0) {
    console.error(run.stderr || 'Boss balance simulation failed.');
    process.exit(2);
  }
  return JSON.parse(run.stdout.slice(start)).summary;
};

const summary = loadSummary();
console.log(`Campaign boss curve (${useArtifact ? 'committed matrix' : 'fresh engine run'})`);
console.log('Mission | Clears | Clear rate | Median clear');
for (const row of summary) {
  console.log(`M${row.missionNumber} | ${row.clears}/${row.attempts} | ${row.clearRate} | ${row.medianClearSeconds ?? '-'}s`);
}
const { passed, failures } = evaluateCampaignBossCurve(summary);
if (!passed) {
  console.log('FAIL: boss difficulty curve is broken:');
  for (const failure of failures) console.log(`  - ${failure}`);
  process.exit(1);
}
console.log('PASS: boss difficulty curve holds.');

if (!useArtifact) {
  const expectedRun = spawnSync(process.execPath, [path.join(root, 'tools', 'simulate-campaign-boss-balance.mjs'), '--json', '--expected-curve'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024
  });
  const expectedStart = expectedRun.stdout?.indexOf('{') ?? -1;
  if (expectedRun.status !== 0 || expectedStart < 0) {
    console.error(expectedRun.stderr || 'Expected-power campaign boss simulation failed.');
    process.exit(2);
  }
  const expectedPayload = JSON.parse(expectedRun.stdout.slice(expectedStart));
  console.log('Campaign expected-power curve, 8 shared seeds');
  console.log('Mission | Viewport | Clears | Damage');
  for (const row of expectedPayload.summary) {
    console.log(`M${row.missionNumber} | ${row.viewport} | ${row.clears}/${row.attempts} | ${row.meanDamageFraction ?? '-'}`);
  }
  const expectedVerdict = evaluateExpectedCampaignCurve(expectedPayload.summary);
  if (!expectedVerdict.passed) {
    console.log('FAIL: late campaign curve is broken:');
    for (const failure of expectedVerdict.failures) console.log(`  - ${failure}`);
    process.exit(1);
  }
  console.log('PASS: late campaign expected-power curve holds.');

  const archiveRun = spawnSync(process.execPath, [path.join(root, 'tools', 'simulate-boss-archive-balance.mjs'), '--json'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024
  });
  const archiveStart = archiveRun.stdout?.indexOf('{') ?? -1;
  if (archiveRun.status !== 0 || archiveStart < 0) {
    console.error(archiveRun.stderr || 'Boss Archive balance simulation failed.');
    process.exit(2);
  }
  const archivePayload = JSON.parse(archiveRun.stdout.slice(archiveStart));
  console.log('Boss Archive expected-power curve');
  console.log('Mission | Viewport | Easy | Medium | Heroic');
  const archiveFailures = [];
  for (const row of archivePayload.summary) {
    console.log(`M${row.missionNumber} | ${row.viewport} | ${row.easy.clears}/${row.easy.attempts} | ${row.medium.clears}/${row.medium.attempts} | ${row.heroic.clears}/${row.heroic.attempts}`);
  }
  const archiveVerdict = evaluateBossArchiveCurve(archivePayload.summary);
  archiveFailures.push(...archiveVerdict.failures);
  const easyMatch = evaluateArchiveEasyMatchesCampaign(expectedPayload.results, archivePayload.results);
  archiveFailures.push(...easyMatch.failures);
  if (archiveFailures.length > 0) {
    console.log('FAIL: Boss Archive difficulty steps are broken:');
    for (const failure of archiveFailures) console.log(`  - ${failure}`);
    process.exit(1);
  }
  console.log('PASS: Boss Archive difficulty steps hold.');
}
