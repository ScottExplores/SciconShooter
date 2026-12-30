const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const artifactPath = path.join(root, 'artifacts', 'campaign-balance', 'final-boss-matrix.json');
const readArtifact = () => JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
const loadDigest = () => import(pathToFileURL(path.join(root, 'tools', 'campaign-boss-balance-digest.mjs')).href);
const readSource = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

test('final-boss matrix is regenerated whenever commander balance inputs change', async () => {
  const { computeCampaignBossBalanceSourceDigest } = await loadDigest();
  assert.equal(
    readArtifact().metadata.sourceDigest,
    computeCampaignBossBalanceSourceDigest(root),
    'Boss balance inputs changed: run `node tools/simulate-campaign-boss-balance.mjs --write`.'
  );
});

test('final-boss matrix covers every Campaign commander on phone and locked desktop arenas', async () => {
  const { CAMPAIGN_BOSS_BALANCE_MISSIONS } = await loadDigest();
  const artifact = readArtifact();
  assert.deepEqual(artifact.summary.map(({ missionNumber }) => missionNumber), [...CAMPAIGN_BOSS_BALANCE_MISSIONS]);
  assert.deepEqual(
    artifact.metadata.viewports.map(({ id, width, height }) => `${id}:${width}x${height}`),
    ['mobile:390x844', 'desktop:333x720']
  );
  for (const row of artifact.summary) assert.equal(row.attempts, 18, `M${row.missionNumber} attempts`);
});

test('Campaign commander difficulty steps up instead of front-loading early bosses', () => {
  const { summary } = readArtifact();
  const byMission = new Map(summary.map((row) => [row.missionNumber, row]));
  // Early commanders are clearly beatable by the scripted pilot.
  for (const missionNumber of [5, 10, 15, 20, 25]) {
    assert.ok(
      byMission.get(missionNumber).clearRate >= 0.85,
      `M${missionNumber} clear rate ${byMission.get(missionNumber).clearRate} is too punishing for an early boss`
    );
  }
  // No later commander is notably easier than an earlier one (2/18 noise allowance).
  for (let earlier = 0; earlier < summary.length; earlier += 1) {
    for (let later = earlier + 1; later < summary.length; later += 1) {
      assert.ok(
        summary[later].clearRate <= summary[earlier].clearRate + 0.12,
        `M${summary[later].missionNumber} (${summary[later].clearRate}) is easier than M${summary[earlier].missionNumber} (${summary[earlier].clearRate})`
      );
    }
  }
  // The route-B finale is the hardest part of the curve.
  const finale = Math.min(byMission.get(59).clearRate, byMission.get(60).clearRate);
  const opening = Math.min(...[5, 10, 15, 20].map((missionNumber) => byMission.get(missionNumber).clearRate));
  assert.ok(finale < opening, 'M59/M60 should be harder than the opening commanders');
  // No commander turns into an endurance slog.
  for (const row of summary) {
    assert.equal(row.timeouts, 0, `M${row.missionNumber} timed out`);
    assert.ok(row.medianClearSeconds === null || row.medianClearSeconds <= 120, `M${row.missionNumber} median ${row.medianClearSeconds}s`);
  }
});

test('pacing layer only touches Campaign commanders, never Weekly Run bosses', () => {
  const pacing = readSource('services/gameplay/bosses/campaignBossPacing.ts');
  const ids = [...pacing.matchAll(/^\s+'([a-z0-9-]+)': \{/gm)].map((match) => match[1]);
  const campaign = JSON.parse(readSource('game-config/campaign.json'));
  const commanderIds = new Set(campaign.levels.map((level) => (
    level.waves.at(-1).events.find(({ kind }) => kind === 'boss')?.id
  )).filter(Boolean));
  assert.ok(ids.length >= 10);
  for (const id of ids) {
    assert.ok(commanderIds.has(id), `${id} is not a Campaign commander event`);
    assert.doesNotMatch(id, /^weekly-run-/);
  }
  assert.match(readSource('services/weeklyRunGenerator.ts'), /id: `weekly-run-stage-\$\{stage\.index\}-boss-event`/);
  assert.match(readSource('services/gameLogic.ts'), /if \(configured\) configured = applyCampaignBossPacing\(configured, undefined, this\.height >= 800\);/);
});

test('relaxed tempo spaces attacks out without holding damage windows longer', () => {
  const gatekeeper = readSource('services/gameplay/bosses/GatekeeperPrimeRuntime.ts');
  assert.match(gatekeeper, /const fireEndFrame = fireStartFrame \+ scaleActiveFrames\(/);
  assert.match(gatekeeper, /const signatureFireEndFrame = signatureFireStartFrame \+ scaleActiveFrames\(/);
  assert.match(readSource('services/gameplay/bosses/PaywallBossRuntime.ts'), /Math\.max\(1, tempo\),\s*42/);
});

test('route-B commanders keep their authored weapon budget like every other commander', () => {
  const engine = readSource('services/gameLogic.ts');
  assert.match(engine, /const weaponDifficultyMultiplier = isAuthoredCampaignCommanderEventId\(boss\.sourceEventId\)/);
  const pacing = readSource('services/gameplay/bosses/campaignBossPacing.ts');
  assert.match(pacing, /route-b/);
});

test('every screen plays in the same phone-shaped flight area', () => {
  const css = readSource('components/game-stage.css');
  assert.match(css, /\.scicon-game-stage-lock > \.scicon-game-stage \{[^}]*width: min\(100%, calc\(100vh \* 390 \/ 844\)\)/);
  assert.match(css, /width: min\(100%, calc\(100cqh \* 390 \/ 844\)\)/);
  assert.match(readSource('components/GameStage.tsx'), /data-testid="locked-playfield"/);
  assert.match(readSource('App.tsx'), /<GameStage\s+key=\{gameId\}\s+lockPhoneAspect/);
});
