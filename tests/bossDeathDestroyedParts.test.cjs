const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');

const root = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

const load = (entry) => {
  const result = esbuild.buildSync({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    logLevel: 'silent'
  });
  const module = { exports: {} };
  Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports);
  return module.exports;
};

const {
  modularBossPartHiddenByDestroyedComponents,
  selectModularBossDeathFragments,
  layeredBossDeathPartVisible
} = load('services/pixi/boss-rigs/destroyedBossPartVisibility.ts');

const components = (destroyedIds) => ([
  { id: 'left-cannon', destroyed: destroyedIds.includes('left-cannon') },
  { id: 'right-cannon', destroyed: destroyedIds.includes('right-cannon') },
  { id: 'helmet', destroyed: destroyedIds.includes('helmet') },
  { id: 'tentacle-upper-port', destroyed: destroyedIds.includes('tentacle-upper-port') }
]);

test('destroyed cannons, claws, helmet, and tentacles stay hidden for death fragments', () => {
  const broken = components(['left-cannon', 'helmet', 'tentacle-upper-port']);

  assert.equal(modularBossPartHiddenByDestroyedComponents({
    partId: 'cannon.port',
    role: 'weapon',
    components: broken
  }), true);
  assert.equal(modularBossPartHiddenByDestroyedComponents({
    partId: 'claw.port.palm',
    role: 'arm',
    components: broken
  }), true);
  assert.equal(modularBossPartHiddenByDestroyedComponents({
    partId: 'chain.port.0',
    role: 'joint',
    components: broken
  }), true);
  assert.equal(modularBossPartHiddenByDestroyedComponents({
    partId: 'claw.starboard.palm',
    role: 'arm',
    components: broken
  }), false);
  assert.equal(modularBossPartHiddenByDestroyedComponents({
    partId: 'helmet',
    role: 'armor',
    components: broken
  }), true);
  assert.equal(modularBossPartHiddenByDestroyedComponents({
    partId: 'tentacle.0.port',
    role: 'arm',
    components: broken,
    octarch: true
  }), true);
  assert.equal(modularBossPartHiddenByDestroyedComponents({
    partId: 'tentacle.0.starboard',
    role: 'arm',
    components: broken,
    octarch: true
  }), false);
  assert.equal(modularBossPartHiddenByDestroyedComponents({
    partId: 'body',
    role: 'body',
    components: broken
  }), false);
});

test('boss death fragments omit parts that were already destroyed in the fight', () => {
  const fragments = [
    { partId: 'claw.port.palm', role: 'arm' },
    { partId: 'claw.starboard.palm', role: 'arm' },
    { partId: 'helmet', role: 'armor' },
    { partId: 'body', role: 'body' },
    { partId: 'tentacle.0.port', role: 'arm' }
  ];
  const broken = components(['left-cannon', 'helmet', 'tentacle-upper-port']);
  const keptClaws = selectModularBossDeathFragments(fragments, broken).map((fragment) => fragment.partId);
  const keptTentacles = selectModularBossDeathFragments(fragments, broken, { octarch: true })
    .map((fragment) => fragment.partId);

  assert.deepEqual(keptClaws, ['claw.starboard.palm', 'body']);
  assert.equal(keptTentacles.includes('tentacle.0.port'), false);
});

test('layered Gatekeeper, Paywall, and Crownclaw death art keeps destroyed parts gone', () => {
  const broken = components(['left-cannon', 'helmet']);
  assert.equal(layeredBossDeathPartVisible('left-cannon', broken), false);
  assert.equal(layeredBossDeathPartVisible('helmet', broken), false);
  assert.equal(layeredBossDeathPartVisible('right-cannon', broken), true);
});

test('boss death presentation snapshots destroyed parts instead of redrawing the intact boss', () => {
  const renderer = read('services/pixi/PixiGameRenderer.ts');
  assert.equal(renderer.includes('selectModularBossDeathFragments'), true);
  assert.equal(renderer.includes('destroyedComponentIds'), true);
  assert.equal(renderer.includes('intactBreakMask'), true);
  assert.equal(renderer.includes('modularBossPartHiddenByDestroyedComponents'), true);
});
