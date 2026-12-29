const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('support shots play the existing weapon-fx launch frames instead of holding frame 4', () => {
  const visuals = read('services/playerWeaponVisuals.ts');
  const renderer = read('services/pixi/PixiGameRenderer.ts');
  assert.match(visuals, /export const getSupportShotFrames/);
  assert.match(visuals, /getPlayerWeaponLaunchFrameIndex/);
  assert.match(visuals, /SUPPORT_SHOT_FRAME_URLS = Object\.freeze\([\s\S]*getSupportShotFrames/);
  for (const family of ['bio', 'eth', 'btc']) {
    for (let row = 0; row <= 7; row += 1) {
      for (let frame = 1; frame <= 4; frame += 1) {
        const file = path.join(root, 'public/game-art/generated/scicon-player-weapon-fx-v1', family, `level-${row}`, `frame-${frame}.png`);
        assert.equal(fs.existsSync(file), true, file);
      }
    }
  }
  assert.match(renderer, /getSupportShotFrames\(look\)/);
  assert.match(renderer, /engineFrame - entity\.weaponVisualStartFrame/);
  assert.match(renderer, /getPlayerWeaponFrameAnchor\(family, supportFrame\)/);
  assert.doesNotMatch(renderer, /this\.setTexture\(view, getSupportShotFrame\(look\)\);/);
});

test('combat support hulls use the same three-frame flex cycle as the hangar', () => {
  const engine = read('services/gameLogic.ts');
  const hangar = read('components/SquadHangar.tsx');
  assert.match(hangar, /MINI_ANIMATION_SEQUENCE = \[0, 1, 2, 1\]/);
  assert.match(engine, /private squadCompanionFrame\([\s\S]*?\[0, 1, 2, 1\]/);
  assert.doesNotMatch(engine, /if \(\(companion\.muzzleFlash \?\? 0\) > 0\) return 1;/);
});

test('a neutral combat ship plays its existing selection idle frames', () => {
  const renderer = read('services/pixi/PixiGameRenderer.ts');
  assert.match(renderer, /\.\.\.PLAYER_SHIP_SELECTION_FRAME_URLS,/);
  assert.match(renderer, /motion\.selectionIdleFrames/);
  assert.match(renderer, /if \(state === 'neutral'\)/);
  assert.match(renderer, /this\.reducedMotion[\s\S]{0,220}idleFrames\[0\]/);
});

test('enemy deaths use a larger existing explosion sprite', () => {
  const renderer = read('services/pixi/PixiGameRenderer.ts');
  assert.match(renderer, /spawnEnemyExplosion\(impact\.x, impact\.y, 58, impact\.color\)/);
});

test('regular hits stay local but read larger on a phone', () => {
  const pool = read('services/pixi/ArcadeEffectPool.ts');
  const engine = read('services/gameLogic.ts');
  const impact = pool.slice(pool.indexOf('  spawnProjectileHit('), pool.indexOf('  spawnBossDamageSprite('));
  assert.match(impact, /Math\.min\(34, size \+ 8\)/);
  assert.match(impact, /this\.spawn\('spark', x, y, 2\.6/);
  assert.doesNotMatch(impact, /spawnLightPulse|spawn\('(?:ring|shockwave)'/);
  assert.match(engine, /flashDamageTarget\(entity: Entity, regularFrames: number = 8\)/);
});

test('Quorum Crab salvage ticks stay readable without changing the magnet radius', () => {
  const renderer = read('services/pixi/PixiGameRenderer.ts');
  const engine = read('services/gameLogic.ts');
  assert.match(renderer, /companion\.id === 'axiom-orbiter'/);
  assert.match(renderer, /roundRect\(companion\.x - 3, companion\.y \+ 14 \+ offset, 6, 7, 2\)/);
  assert.match(renderer, /alpha: 0\.88 - offset \/ 36/);
  assert.match(engine, /pickupRadius = Math\.round\(\(24 \+ companion\.level \* 2\) \* SQUAD_COMPANION_DISPLAY_SCALE\)/);
});
