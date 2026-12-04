const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const campaign = JSON.parse(read('game-config/campaign.json'));

const bossEventIdForMission = (order) => campaign.levels
  .find((level) => level.order === order)
  .waves.flatMap((wave) => wave.events)
  .find((event) => event.kind === 'boss').id;

test('orb readability applies to exactly the M45, M59 and M60 bosses', () => {
  const renderer = read('services/pixi/PixiGameRenderer.ts');
  const block = renderer.match(/const ORB_WAVE_READABILITY_EVENT_IDS[^;]*;/)?.[0] ?? '';
  const ids = [...block.matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual(ids.sort(), [45, 59, 60].map(bossEventIdForMission).sort());
});

test('orbs get an outline and spawn warnings draw brighter, presentation only', () => {
  const renderer = read('services/pixi/PixiGameRenderer.ts');
  assert.match(renderer, /else if \(orbReadable\) \{[\s\S]{0,200}view\.aura\.circle\(0, 0, radius\)[\s\S]{0,120}\.stroke\(\{ color: entity\.color/);
  assert.match(renderer, /view\.sprite\.alpha = Math\.min\(view\.sprite\.alpha, orbReadable \? 0\.62 : 0\.38\)/);
  assert.match(renderer, /if \(this\.isOrbWaveReadabilityFight\(engine\)\) \{[\s\S]{0,200}width: Math\.max\(1\.5, 5 \* \(1 - progress\)\)/);
  // The engine is untouched: no readability flag in gameplay code.
  assert.doesNotMatch(read('services/gameLogic.ts'), /ORB_WAVE_READABILITY/);
});
