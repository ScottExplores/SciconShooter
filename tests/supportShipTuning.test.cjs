const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const catalog = read('services/squadProgression.ts');
const damageOf = (id) => Number(catalog.slice(catalog.indexOf(`id: '${id}'`)).match(/projectileDamage: ([0-9.]+),/)[1]);

test('SS-7 support tuning: base damage lifts for the weak ships', () => {
  assert.equal(damageOf('citation-dart'), 1.28);
  assert.equal(damageOf('helix-wasp'), 0.98);
  assert.equal(damageOf('photon-manta'), 1.42);
  assert.equal(damageOf('quorum-crab'), 1.68);
  assert.equal(damageOf('archive-beetle'), 1.12);
  assert.equal(damageOf('ledger-hammer'), 1.72);
});

test('SS-7 support tuning: volley shapes', () => {
  const engine = read('services/gameLogic.ts');
  assert.match(engine, /const sideAngle = 14 \* Math\.PI \/ 180;/);
  assert.match(engine, /damageScale: companion\.volleySize >= 3 \? 0\.72 : companion\.volleySize === 2 \? 0\.78 : 1/);
  assert.match(engine, /const damageScale = companion\.volleySize >= 9 \? 0\.30 :/);
});

test('SS-7 support tuning: utility reach and recharge', () => {
  const utility = read('services/supportUtility.ts');
  assert.match(utility, /getSalvageLeash = \(level: number\) => 195 \+ Math\.max\(1, Math\.min\(5, level\)\) \* 30;/);
  assert.match(utility, /getInterceptorCooldown = \(level: number\) => \(5 - Math\.max\(1, Math\.min\(5, level\)\) \* 0\.5\) \* 60;/);
});

test('SS-7 support tuning: a slightly steeper per-level support damage curve', () => {
  assert.match(read('services/miniShipCombatProgression.ts'), /safeLevel >= 4 \? 0\.22 : 0/);
});

test('level-4 supports hit bosses harder, and Archive Beetle keeps its wave missiles', () => {
  const progression = read('services/miniShipCombatProgression.ts');
  assert.match(progression, /safeLevel >= 4 \? 1\.32 : 1\.1/);
  assert.match(progression, /getMiniShipBossAbilityScale/);
  assert.match(progression, /LEVEL5_BOSS_ABILITY_SCALE/);
  assert.match(progression, /safeLevel >= 5\) return LEVEL5_BOSS_ABILITY_SCALE/);
  assert.match(read('services/gameLogic.ts'), /getMiniShipBossAbilityScale\(shot\.squadCompanionLevel \?\? 1, shot\.squadAbilityKind\)/);
  assert.match(progression, /ARCHIVE_BEETLE_BOSS_DAMAGE_MULTIPLIER = 1\.24/);
  assert.equal(damageOf('archive-beetle'), 1.12);
  const engine = read('services/gameLogic.ts');
  assert.match(engine, /getMiniShipBossDamageMultiplier\(shot\.squadCompanionLevel \?\? 1\)/);
  assert.match(engine, /shot\.squadAbilityKind === 'homing-missile' \? ARCHIVE_BEETLE_BOSS_DAMAGE_MULTIPLIER : 1/);
});
