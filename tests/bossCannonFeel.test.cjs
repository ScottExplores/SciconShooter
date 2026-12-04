const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('damaged cannons spark and smoke below half health with the existing effect pool', () => {
  const renderer = read('services/pixi/PixiGameRenderer.ts');
  assert.match(renderer, /emitDamagedBossCannonEffects\(entity: Entity, component: BossComponentState/);
  assert.match(renderer, /component\.hp \/ component\.maxHp >= 0\.5\) return;/);
  assert.match(renderer, /emitDamagedBossCannonEffects[\s\S]{0,1400}this\.effectPool\.spawn\(\s*'spark'/);
  assert.match(renderer, /emitDamagedBossCannonEffects[\s\S]{0,2200}this\.effectPool\.spawn\(\s*'smoke'/);
  // Called from the standalone-art, Crownclaw and layered-rig paths.
  assert.equal(renderer.match(/this\.emitDamagedBossCannonEffects\(entity, component, bob, engine\)/g)?.length, 3);
});

test('a broken cannon shakes the screen and briefly slows the game', () => {
  const engine = read('services/gameLogic.ts');
  assert.match(engine, /const BOSS_CANNON_BREAK_SLOW_MOTION_FRAMES = 30;/);
  assert.match(engine, /isBossCannonComponentId\(component\.id\) && !this\.isAbyssalOctarch\(boss\)\) \{\s*this\.slowMotionFrames = Math\.max/);
  assert.match(engine, /if \(this\.slowMotionFrames > 0\) \{[\s\S]{0,400}this\.slowMotionFrames % 2 === 1[\s\S]{0,200}this\.updatePassiveEntities\(\);\s*return;/);
  assert.match(engine, /this\.addShake\(component\.id === 'helmet' \? 5 : 3\.5\)/);
});

test('cannon breaks show no pop-up words; only the helmet announces itself', () => {
  const renderer = read('services/pixi/PixiGameRenderer.ts');
  assert.doesNotMatch(renderer, /DESTROYED`/);
});

test('boss phase callouts are centred so they are not cut off on portrait screens', () => {
  assert.match(read('services/pixi/PixiGameRenderer.ts'), /this\.phaseText\.anchor\.set\(0\.5\);/);
});
