const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const visuals = read('services/playerWeaponVisuals.ts');
const renderer = read('services/pixi/PixiGameRenderer.ts');
const catalog = read('services/squadProgression.ts');

const looks = () => {
  const block = visuals.match(/SUPPORT_SHOT_LOOKS[^=]*= Object\.freeze\(\{([\s\S]*?)\}\);/)[1];
  return [...block.matchAll(/'([a-z-]+)': \{ family: '([a-z]+)', row: (\d)(?:, tint: '([^']+)')?/g)]
    .map(([, ability, family, row, tint]) => ({ ability, key: `${family}:${row}`, family, row: Number(row), tint }));
};

test('every support ability has its own weapon-fx frame, never the main research family', () => {
  const abilities = [...catalog.matchAll(/\bability: '([^']+)'/g)].map((m) => m[1]);
  const all = looks();
  assert.deepEqual(all.map((l) => l.ability).sort(), [...new Set(abilities)].sort());
  assert.equal(new Set(all.map((l) => l.key)).size, all.length, 'no two supports share a frame');
  for (const look of all) {
    assert.notEqual(look.family, 'research');
    assert.ok(fs.existsSync(path.join(root, "public/game-art/generated/scicon-player-weapon-fx-v1", look.family, `level-${look.row}`, "frame-4.png")));
  }
});

test('the renderer uses the support looks, preloads them, and keeps them readable', () => {
  assert.match(renderer, /getSupportShotFrames\(look\)/);
  assert.match(renderer, /getSupportShotFrameIndex\(supportAge, this\.reducedMotion\)/);
  assert.match(renderer, /\.\.\.SUPPORT_SHOT_FRAME_URLS,/);
  assert.match(renderer, /const lateScale = 1 \+ Math\.min\(0\.4, Math\.max\(0, mainTier - 3\) \* 0\.1\);/);
  assert.match(renderer, /if \(family === 'btc'\) \{[\s\S]{0,300}\.fill\(\{ color: '#0b1020', alpha: 0\.5 \}\);/);
  assert.match(renderer, /kind === 'targeting-laser'/);
});

test('the Axiom Orbiter ring matches its real guard radius and catches flash an impact', () => {
  const engine = read('services/gameLogic.ts');
  assert.match(engine, /utilityRadius: companion\.id === 'axiom-orbiter' \? getInterceptorRadius\(companion\.level\) : undefined/);
  assert.match(engine, /this\.spawnRingEffect\(companion\.x, companion\.y, '#93c5fd'\);[\s\S]{0,300}this\.combatImpacts\.record\(/);
  assert.match(renderer, /this\.gunPodUtility\.circle\(companion\.x, companion\.y, companion\.utilityRadius\)/);
});
