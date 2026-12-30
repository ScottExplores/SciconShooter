const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const loadRules = () => import(pathToFileURL(path.join(root, 'tools', 'campaign-boss-curve-rules.mjs')).href);
const loadDigest = () => import(pathToFileURL(path.join(root, 'tools', 'campaign-boss-balance-digest.mjs')).href);

const healthyCurve = () => [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 59, 60].map((missionNumber, index) => ({
  missionNumber,
  clears: 18 - Math.floor(index / 2),
  attempts: 18,
  clearRate: Number(((18 - Math.floor(index / 2)) / 18).toFixed(3)),
  medianClearSeconds: 30,
  timeouts: 0
}));

test('the committed boss matrix passes the curve rules', async () => {
  const { evaluateCampaignBossCurve } = await loadRules();
  const { summary } = JSON.parse(read('artifacts/campaign-balance/final-boss-matrix.json'));
  assert.deepEqual(evaluateCampaignBossCurve(summary), { passed: true, failures: [] });
});

test('the curve rules fail when the curve breaks', async () => {
  const { evaluateCampaignBossCurve } = await loadRules();
  assert.equal(evaluateCampaignBossCurve(healthyCurve()).passed, true);

  const punishingOpener = healthyCurve();
  punishingOpener[0] = { ...punishingOpener[0], clears: 12, clearRate: 0.667 };
  assert.match(evaluateCampaignBossCurve(punishingOpener).failures.join('\n'), /M5 clear rate/);

  const easyFinale = healthyCurve().map((row) => (row.missionNumber >= 59 ? { ...row, clears: 18, clearRate: 1 } : row));
  assert.equal(evaluateCampaignBossCurve(easyFinale).passed, false);

  const slog = healthyCurve();
  slog[6] = { ...slog[6], timeouts: 1, medianClearSeconds: 140 };
  assert.equal(evaluateCampaignBossCurve(slog).failures.length, 2);

  const easierFinale = healthyCurve().map((row) => (
    row.missionNumber === 60 ? { ...row, clears: row.clears + 2, clearRate: Number(((row.clears + 2) / 18).toFixed(3)) } : row
  ));
  assert.match(evaluateCampaignBossCurve(easierFinale).failures.join('\n'), /M60/);
});

test('the Archive curve requires a phone win on every boss and difficulty', async () => {
  const { evaluateBossArchiveCurve } = await loadRules();
  const healthy = [5, 10, 60].flatMap((missionNumber) => ['mobile', 'desktop'].map((viewport) => ({
    missionNumber,
    viewport,
    easy: { clears: 8, attempts: 8 },
    medium: { clears: missionNumber <= 20 ? 6 : 4, attempts: 8 },
    heroic: { clears: missionNumber <= 20 ? 5 : 3, attempts: 8 }
  })));
  assert.deepEqual(evaluateBossArchiveCurve(healthy), { passed: true, failures: [] });
  const blocked = healthy.map((row) => (
    row.missionNumber === 60 && row.viewport === 'desktop' ? { ...row, heroic: { clears: 0, attempts: 8 } } : row
  ));
  assert.match(evaluateBossArchiveCurve(blocked).failures.join('\n'), /M60 heroic/);
  const inverted = healthy.map((row) => (
    row.missionNumber === 60 ? { ...row, easy: { clears: 2, attempts: 8 }, medium: { clears: 5, attempts: 8 }, heroic: { clears: 8, attempts: 8 } } : row
  ));
  assert.match(evaluateBossArchiveCurve(inverted).failures.join('\n'), /Medium/);
  const steepEarly = healthy.map((row) => (
    row.missionNumber === 10 ? { ...row, heroic: { clears: 3, attempts: 8 } } : row
  ));
  assert.match(evaluateBossArchiveCurve(steepEarly).failures.join('\n'), /M10 Heroic/);
  const steepLate = healthy.map((row) => (
    row.missionNumber === 60 ? { ...row, medium: { clears: 3, attempts: 8 }, heroic: { clears: 2, attempts: 8 } } : row
  ));
  assert.match(evaluateBossArchiveCurve(steepLate).failures.join('\n'), /M60 Medium/);
});

test('the late campaign curve rejects a meaningfully easier later boss', async () => {
  const { evaluateExpectedCampaignCurve } = await loadRules();
  const healthy = ['mobile', 'desktop'].flatMap((viewport) => (
    [40, 45, 50, 59, 60].map((missionNumber, index) => ({
      missionNumber,
      viewport,
      clears: 8 - index,
      attempts: 8,
      meanDamageFraction: Number((0.55 + index * 0.06).toFixed(3))
    }))
  ));
  assert.deepEqual(evaluateExpectedCampaignCurve(healthy), { passed: true, failures: [] });
  const easierLate = healthy.map((row) => (
    row.missionNumber === 50 ? { ...row, clears: 4 } : row.missionNumber === 59 ? { ...row, clears: 8 } : row
  ));
  assert.match(evaluateExpectedCampaignCurve(easierLate).failures.join('\n'), /M59/);
  const blocked = healthy.map((row) => (
    row.missionNumber === 40 && row.viewport === 'mobile' ? { ...row, clears: 0 } : row
  ));
  assert.match(evaluateExpectedCampaignCurve(blocked).failures.join('\n'), /M40 cleared 0/);
  const earlyBlocked = [
    ...healthy,
    { missionNumber: 5, viewport: 'mobile', clears: 0, attempts: 8 },
    { missionNumber: 5, viewport: 'desktop', clears: 8, attempts: 8 }
  ];
  assert.match(evaluateExpectedCampaignCurve(earlyBlocked).failures.join('\n'), /M5 cleared 0/);
  const softerLate = healthy.map((row) => (
    row.missionNumber === 50 ? { ...row, meanDamageFraction: 0.4 } : row
  ));
  assert.match(evaluateExpectedCampaignCurve(softerLate).failures.join('\n'), /M50 damage/);
});

test('Archive Easy must match the campaign fight on the same seeds', async () => {
  const { evaluateArchiveEasyMatchesCampaign } = await loadRules();
  const campaign = [{ missionNumber: 60, viewport: 'mobile', seedIndex: 1, seed: 'boss-curve:m60:s1', outcome: 'clear' }];
  const archive = [{ missionNumber: 60, viewport: 'mobile', seedIndex: 1, seed: 'boss-curve:m60:s1', difficulty: 'easy', outcome: 'clear' }];
  assert.deepEqual(evaluateArchiveEasyMatchesCampaign(campaign, archive), { passed: true, failures: [] });
  const drifted = [{ ...archive[0], outcome: 'death' }];
  assert.match(evaluateArchiveEasyMatchesCampaign(campaign, drifted).failures.join('\n'), /differs from the campaign fight/);
});

test('check script is wired up and never writes the artifact', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['check:boss-curve'], 'node tools/check-boss-curve.mjs');
  const script = read('tools/check-boss-curve.mjs');
  assert.match(script, /simulate-campaign-boss-balance\.mjs/);
  assert.match(script, /--expected-curve/);
  assert.match(script, /simulate-boss-archive-balance\.mjs/);
  assert.match(script, /evaluateExpectedCampaignCurve/);
  assert.match(script, /evaluateArchiveEasyMatchesCampaign/);
  assert.doesNotMatch(script, /--write'/);
  assert.match(script, /process\.exit\(1\)/);
  assert.ok(fs.existsSync(path.join(root, 'docs', 'BOSS_CURVE_CHECK.md')));
});

test('the balance bot hands the engine every boss-artwork option live play does', () => {
  const canvas = read('components/GameCanvas.tsx');
  const engineOptions = canvas.slice(canvas.indexOf('new GameEngine(initialStats, {'));
  const liveKeys = [...new Set([...engineOptions.slice(0, engineOptions.indexOf('});'))
    .matchAll(/^\s+(previewBoss[A-Za-z]+|previewEncounterCamera|previewDisplayViewport)\b/gm)]
    .map((match) => match[1]))];
  assert.ok(liveKeys.length >= 9, `found ${liveKeys.join(', ')}`);
  const tool = read('tools/simulate-campaign-boss-balance.mjs');
  const botOptions = tool.slice(tool.indexOf('const bossArtworkOptions'), tool.indexOf('const viewports'));
  for (const key of liveKeys) {
    assert.match(botOptions, new RegExp(`\\b${key}\\b`), `balance bot is missing ${key}, so its hitboxes differ from live play`);
  }
});

test('engine and hitbox sources are part of the matrix freshness digest', async () => {
  const { CAMPAIGN_BOSS_BALANCE_SOURCE_PATHS } = await loadDigest();
  for (const source of [
    'services/gameLogic.ts',
    'services/gameplay/bosses/BossComponentRuntime.ts',
    'services/pixi/boss-rigs/CampaignBossArtworkRegistry.ts'
  ]) {
    assert.ok(CAMPAIGN_BOSS_BALANCE_SOURCE_PATHS.includes(source), source);
  }
});
