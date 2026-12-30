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
  const healthy = [5, 10, 60].map((missionNumber) => ({
    missionNumber,
    easy: { clears: 2, attempts: 8 },
    medium: { clears: 1, attempts: 8 },
    heroic: { clears: 1, attempts: 8 }
  }));
  assert.deepEqual(evaluateBossArchiveCurve(healthy), { passed: true, failures: [] });
  const blocked = healthy.map((row) => (
    row.missionNumber === 60 ? { ...row, heroic: { clears: 0, attempts: 8 } } : row
  ));
  assert.match(evaluateBossArchiveCurve(blocked).failures.join('\n'), /M60 heroic/);
});

test('check script is wired up and never writes the artifact', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['check:boss-curve'], 'node tools/check-boss-curve.mjs');
  const script = read('tools/check-boss-curve.mjs');
  assert.match(script, /simulate-campaign-boss-balance\.mjs'\), '--json'\]/);
  assert.match(script, /simulate-boss-archive-balance\.mjs/);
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
