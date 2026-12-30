const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const readSource = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const loadTs = (relativePath) => {
  const compiled = ts.transpileModule(readSource(relativePath), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const moduleBox = { exports: {} };
  vm.runInNewContext(
    `(function(exports, require, module) { ${compiled} })(module.exports, require, module);`,
    { module: moduleBox, require, Math, Number, Object, Array }
  );
  return moduleBox.exports;
};

test('locked arena lays the HUD out at phone width and scales it to the frame', () => {
  const css = readSource('components/game-stage.css');
  const stage = readSource('components/GameStage.tsx');
  assert.match(css, /\.scicon-game-stage--locked \.scicon-hud-shell \{[\s\S]*width: calc\(100% \/ var\(--scicon-hud-scale, 1\)\)[\s\S]*transform: scale\(var\(--scicon-hud-scale, 1\)\)/);
  // Viewport sm: rules must not widen the HUD inside the phone-shaped frame.
  for (const selector of ['scicon-hud-shell', 'scicon-left-actions', 'scicon-wave-progress', 'scicon-field-upgrades']) {
    assert.match(css, new RegExp(`\\.scicon-game-stage--locked \\.${selector}`));
  }
  assert.match(stage, /setProperty\('--scicon-hud-scale'/);
  assert.match(stage, /from '\.\/lockedHudScale'/);
  assert.match(stage, /new ResizeObserver\(apply\)/);
  const { getLockedHudScale, LOCKED_HUD_REFERENCE_WIDTH } = loadTs('components/lockedHudScale.ts');
  assert.equal(LOCKED_HUD_REFERENCE_WIDTH, 390);
  assert.equal(getLockedHudScale(390), 1);
  assert.ok(getLockedHudScale(333) < 0.86, 'a 1280x720 desktop arena shrinks the HUD to fit');
  // The widest fixed HUD row (status + score + pause + gaps + padding) is 342px at 390.
  assert.ok(342 * getLockedHudScale(333) <= 333);
});

test('Gatekeeper lane beams draw exactly their hitbox width', () => {
  const engine = readSource('services/gameLogic.ts');
  const renderer = readSource('services/pixi/PixiGameRenderer.ts');
  const spawn = engine.slice(engine.indexOf('private spawnGatekeeperPrimeLaneBeam('), engine.indexOf('private updateGatekeeperPrime('));
  assert.match(spawn, /beam\.beamFillRatio = 1;/);
  assert.match(spawn, /beam\.width = width;/);
  // beamFillRatio 1 => full-width collision box and a full-width white core.
  assert.match(engine, /if \(entity\.isBeam && entity\.beamFillRatio\) \{\s*const ratio = Math\.max\(0\.2, Math\.min\(1, entity\.beamFillRatio\)\);\s*insetX = entity\.width \* \(1 - ratio\) \/ 2;/);
  assert.match(renderer, /const coreWidth = entity\.beamFillRatio\s*\? width \* entity\.beamFillRatio/);
});

test('an arena-wide corner-ram boss sweeps a warned horizontal band instead of covering the whole screen', () => {
  const ram = loadTs('services/gameplay/bosses/CornerAmbushRamRuntime.ts');
  const input = {
    arenaWidth: 390,
    arenaHeight: 844,
    bossWidth: 382,
    bossHeight: 239,
    playerCenterX: 195,
    playerCenterY: 600,
    mobileProfile: true,
    bodyCenterOffsetY: -4,
    bodyWidth: 316,
    bodyHeight: 164
  };
  for (const sequence of [0, 1, 2, 3]) {
    const lock = ram.resolveCornerAmbushRamLock({ ...input, sequence });
    assert.equal(lock.sideSweep, true);
    assert.equal(lock.exitY, lock.startY, 'the sweep is horizontal');
    assert.equal(lock.laneCenterY, input.playerCenterY, 'the band is centred on the warned player position');
    assert.ok(lock.laneHeight < input.arenaHeight * 0.26, `band ${lock.laneHeight}px leaves most of the arena safe`);
    const visible = Math.min(input.arenaWidth, lock.startX + input.bossWidth) - Math.max(0, lock.startX);
    assert.ok(visible > 40 && visible < input.bossWidth * 0.4, 'the body waits mostly off-screen at the side');
    const crossed = Math.max(lock.startX, lock.exitX) - Math.min(lock.startX, lock.exitX);
    assert.ok(crossed >= input.arenaWidth + input.bossWidth, 'the charge fully crosses and exits');
    assert.ok(Math.abs(lock.bankRadians) < 0.2, 'nose only tilts into the lane');
  }
  // Escape distance (band half + ship half-height) is reachable inside a 0.9 s warning at cruise speed.
  const lock = ram.resolveCornerAmbushRamLock({ ...input, sequence: 0 });
  const escape = lock.laneHeight / 2 + 63.44 / 2;
  assert.ok(escape / 2.9 < 54 * 0.9, `escape ${escape.toFixed(0)}px`);
  // Ordinary-sized bosses keep the authored corner diagonal.
  const small = ram.resolveCornerAmbushRamLock({ ...input, bossWidth: 190, bossHeight: 170, sequence: 0 });
  assert.equal(small.sideSweep, false);
  assert.equal(small.bankRadians, small.angleRadians - Math.PI / 2);
});

test('the engine uses the side-sweep bank, re-entry and warning strip', () => {
  const engine = readSource('services/gameLogic.ts');
  const renderer = readSource('services/pixi/PixiGameRenderer.ts');
  assert.doesNotMatch(engine, /bossPresentationBankRadians = lock\.angleRadians - Math\.PI \/ 2/);
  assert.match(engine, /if \(lock\.sideSweep\) this\.spawnCornerAmbushSideSweepLane\(boss, lock, warningFrames\);/);
  assert.match(engine, /allowOffscreenReentry: lock\.sideSweep/);
  assert.match(engine, /lane\.isTelegraph = true;[\s\S]*lane\.damage = 0;[\s\S]*lane\.isDetachedBeam = true;/);
  assert.match(renderer, /entity\.isTelegraph && entity\.isCornerAmbushSideSweepLane/);
  assert.match(renderer, /if \(lock\.sideSweep\) \{[\s\S]*cornerAmbushGuide/);
});

test('M25 keeps its cannon-first pacing and Umbra sits between M45 and the finale', () => {
  const pacing = readSource('services/gameplay/bosses/campaignBossPacing.ts');
  assert.match(pacing, /'stage-prism-expanse-commander-major-boss': \{ health: 0\.64, timelineStretch: 1\.6,/);
  assert.match(pacing, /tallPhoneProjectileCount: 0\.82/);
  assert.match(pacing, /'stage-crownclaw-frontier-commander-major-boss': \{ health: 0\.61, projectileCount: 1\.26,/);
});

test('balance tool measures the live boss hitbox and can leave a side-sweep lane', () => {
  const tool = readSource('tools/simulate-campaign-boss-balance.mjs');
  // Same artwork options GameCanvas passes in live play (silhouette mask etc.).
  assert.match(tool, /resolveCampaignBossArtwork\(DEFAULT_GAME_CAMPAIGN, level\.id, wave\.id\)/);
  assert.match(tool, /previewBossCollisionMask: artwork\.collisionMask/);
  assert.match(tool, /\.\.\.bossArtworkOptions\(level, wave, viewport\)/);
  // The pilot remembers the outlined band and has rows outside it.
  assert.match(tool, /entity\.isCornerAmbushSideSweepLane/);
  assert.match(tool, /activeSweepBand\.top - clearance, activeSweepBand\.bottom \+ clearance/);
  const canvas = readSource('components/GameCanvas.tsx');
  assert.match(canvas, /previewBossCollisionMask: setupBossArtwork\?\.collisionMask/);
});
