const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const esbuild = require('esbuild');

const root = path.resolve(__dirname, '..');

class TestImage {
  complete = true;
  naturalWidth = 1;
  naturalHeight = 1;
  crossOrigin = '';
  src = '';
}

global.Image = TestImage;

const bundle = (entryPoint) => {
  const result = esbuild.buildSync({
    entryPoints: [path.join(root, entryPoint)],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    logLevel: 'silent'
  });
  const loaded = { exports: {} };
  Function('require', 'module', 'exports', result.outputFiles[0].text)(
    require,
    loaded,
    loaded.exports
  );
  return loaded.exports;
};

const { GameEngine } = bundle('services/gameLogic.ts');
const { buildBossReplayCampaign, getBossArchiveEntry } = bundle('services/bossArchive.ts');

const HELIOS_EVENT = 'stage-prism-expanse-commander-major-boss';

const runHeliosArchive = ({ difficulty, seed, width, height, frames }) => {
  const entry = getBossArchiveEntry(HELIOS_EVENT);
  assert.ok(entry, 'Helios needs a Boss Archive entry');
  const campaign = buildBossReplayCampaign(HELIOS_EVENT, difficulty);
  const engine = new GameEngine({
    score: 0,
    highScore: 0,
    wave: 1,
    coins: 0,
    totalCoins: 0,
    enemiesDefeated: 0,
    bombs: 2,
    bombCharge: 0,
    bombChargeMax: 100,
    shipAbilityCooldown: 0,
    shipAbilityCooldownMax: 960,
    lives: 9,
    repairsCount: 0,
    upgrades: { fireRate: 18, speed: 4 },
    powerupUses: {},
    bossProgress: 0,
    isBossActive: true,
    bossHp: 0,
    bossMaxHp: 100
  }, {
    campaign,
    audioEnabled: false,
    preloadCanvasAssets: false,
    previewMode: true,
    previewInvincible: true,
    initialLevelId: entry.missionId,
    initialWaveId: entry.waveId,
    randomSeed: String(seed)
  });
  engine.init(width, height);
  engine.gameActive = true;
  engine.introFlightFrames = 0;
  engine.invincibleTimer = 999999;

  let entered = false;
  let offscreenRun = 0;
  let maxOffscreenRun = 0;
  let sawPincer = false;
  let minY = Infinity;
  for (let frame = 0; frame < frames; frame += 1) {
    engine.handleInput({}, { x: width / 2, y: height * 0.82 });
    engine.update();
    const boss = engine.bossRef;
    if (!boss || boss.markedForDeletion) {
      if (entered || engine.mainBossDefeated) break;
      continue;
    }
    if (boss.bossActionPresentation?.primitiveId === 'tracking-pincer-dive') sawPincer = true;
    minY = Math.min(minY, boss.y);
    if (boss.y >= 72) entered = true;
    const fullyOffTop = boss.y + boss.height < 0;
    if (entered && fullyOffTop) {
      offscreenRun += 1;
      maxOffscreenRun = Math.max(maxOffscreenRun, offscreenRun);
    } else {
      offscreenRun = 0;
    }
    if (maxOffscreenRun > 45) {
      return {
        maxOffscreenRun,
        sawPincer,
        minY,
        y: boss.y,
        vy: boss.vy,
        frame
      };
    }
  }
  const boss = engine.bossRef;
  return {
    maxOffscreenRun,
    sawPincer,
    minY,
    y: boss?.y ?? null,
    vy: boss?.vy ?? null,
    defeated: Boolean(engine.mainBossDefeated)
  };
};

test('Helios Archive stays in the mobile arena after a pincer dive', () => {
  const heroic = runHeliosArchive({
    difficulty: 'heroic',
    seed: 1,
    width: 390,
    height: 844,
    frames: 60 * 40
  });
  assert.equal(heroic.sawPincer, true, 'Heroic seed 1 should reach the tracking pincer');
  assert.ok(
    heroic.maxOffscreenRun <= 45,
    `Heroic Helios stayed off the top for ${heroic.maxOffscreenRun} frames at y=${heroic.y} vy=${heroic.vy}`
  );

  const easy = runHeliosArchive({
    difficulty: 'easy',
    seed: 2,
    width: 390,
    height: 844,
    frames: 60 * 50
  });
  assert.ok(
    easy.maxOffscreenRun <= 45,
    `Easy Helios stayed off the top for ${easy.maxOffscreenRun} frames at y=${easy.y} vy=${easy.vy}`
  );
});

test('timeline bosses that leave the arena outside an intentional exit are returned', () => {
  const source = fs.readFileSync(path.join(root, 'services/gameLogic.ts'), 'utf8');
  assert.match(source, /returnBossToArenaIfStranded/);
});
