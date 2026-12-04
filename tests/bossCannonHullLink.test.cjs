const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('each boss cannon holds 20% of boss health', () => {
  assert.match(read('services/gameLogic.ts'), /const BOSS_CANNON_HEALTH_RATIO = 0\.2;/);
});

test('cannon hits also count fully against the boss hull', () => {
  const engine = read('services/gameLogic.ts');
  assert.match(engine, /options\.linkHull !== false\s*&&\s*isBossCannonComponentId\(component\.id\)[\s\S]{0,400}this\.damageBossHull\(boss, damageResult\.previousHealth - damageResult\.remainingHealth\)/);
  assert.match(engine, /destroyPreviewBossComponent[\s\S]{0,1500}\{ linkHull: false \}/);
});

test('cannon breaks no longer pop DISABLED or SEVERED words', () => {
  assert.doesNotMatch(read('services/gameLogic.ts'), /DISABLED'|SEVERED/);
  assert.doesNotMatch(read('services/pixi/PixiGameRenderer.ts'), /SEVERED/);
});

test('paywall helmet pops at the mid-fight point, 50% boss health', () => {
  assert.match(read('services/gameplay/bosses/BossComponentRuntime.ts'), /PAYWALL_HELMET_DETACH_HEALTH_RATIO = 0\.5/);
});
