const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('M5 Gatekeeper changes phase at half health with a visible beat', () => {
  assert.match(read('services/gameplay/bosses/GatekeeperPrimeRuntime.ts'), /if \(health <= 0\.5\) \{\s*return Object\.freeze\(\{\s*id: 'prime-pressure'/);
  assert.match(read('services/gameLogic.ts'), /if \(sample\.phase\.index === 1\) \{[\s\S]{0,300}this\.spawnBurst\([\s\S]{0,200}this\.addShake\(4\.5\);\s*this\.addHitStop\(8\);/);
});

test('M10 Paywall helmet pops at half health', () => {
  assert.match(read('services/gameplay/bosses/BossComponentRuntime.ts'), /PAYWALL_HELMET_DETACH_HEALTH_RATIO = 0\.5/);
});

test('M5 and M10 pacing carries the longer-fight hulls', () => {
  const pacing = read('services/gameplay/bosses/campaignBossPacing.ts');
  assert.match(pacing, /'stage-bastion-protocol-major-boss': \{ health: 0\.39, attackTempo: 0\.4,/);
  assert.match(pacing, /'stage-null-sector-major-boss': \{ health: 0\.25, attackTempo: 0\.4,/);
});
