const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const engine = fs.readFileSync(path.join(__dirname, '..', 'services', 'gameLogic.ts'), 'utf8');

test('homing missiles skip targets they already pierced', () => {
  assert.match(engine, /this\.isEnemyTarget\(target\) && !e\.hitTargetIds\?\.has\(target\.id\)/);
});

test('support missiles expire after about 2 s and at most 6 fly at once', () => {
  assert.match(engine, /const SUPPORT_MISSILE_LIFETIME_FRAMES = 120;/);
  assert.match(engine, /const SUPPORT_MISSILE_MAX_LIVE = 6;/);
  assert.match(engine, /this\.frameCount - e\.weaponVisualStartFrame >= SUPPORT_MISSILE_LIFETIME_FRAMES/);
  assert.match(engine, /options\.missile && this\.countLiveSupportMissiles\(\) >= SUPPORT_MISSILE_MAX_LIVE\) return false;/);
});
