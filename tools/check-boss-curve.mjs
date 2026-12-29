#!/usr/bin/env node
// Pass/fail check for the Campaign boss difficulty curve.
//
//   npm run check:boss-curve              # fresh run of the real GameEngine (~1 min)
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
import { evaluateCampaignBossCurve } from './campaign-boss-curve-rules.mjs';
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
  const archiveSummary = JSON.parse(archiveRun.stdout.slice(archiveStart)).summary;
  console.log('Boss Archive expected-power mobile curve');
  console.log('Mission | Easy | Medium | Heroic');
  const archiveFailures = [];
  for (const row of archiveSummary) {
    console.log(`M${row.missionNumber} | ${row.easy.clears}/${row.easy.attempts} | ${row.medium.clears}/${row.medium.attempts} | ${row.heroic.clears}/${row.heroic.attempts}`);
    if (row.easy.clears >= 3 && row.heroic.clears < 1) {
      archiveFailures.push(`M${row.missionNumber} Heroic cleared ${row.heroic.clears}/${row.heroic.attempts} at expected power`);
    }
    if (row.missionNumber === 5 && row.heroic.clears < 1) {
      archiveFailures.push('M5 Heroic must be winnable at expected power');
    }
    if (row.easy.clears >= 3 && row.medium.clears < 1) {
      archiveFailures.push(`M${row.missionNumber} Medium cleared ${row.medium.clears}/${row.medium.attempts} at expected power`);
    }
  }
  if (archiveFailures.length > 0) {
    console.log('FAIL: Boss Archive difficulty steps are broken:');
    for (const failure of archiveFailures) console.log(`  - ${failure}`);
    process.exit(1);
  }
  console.log('PASS: Boss Archive difficulty steps hold.');
}
