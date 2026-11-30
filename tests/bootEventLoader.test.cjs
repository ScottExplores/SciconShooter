const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');

test('the 25K boot splash is gone from the static boot HTML after the event', () => {
  assert.doesNotMatch(html, /boot-event-loader:start|sci-event-loader|id="sci-boot-event"|data-event-loading/);
  assert.doesNotMatch(html, /umbra-needlewing|25,000 RSC|25K High Score/);
  assert.match(html, /id="sci-boot-standard"\s+hidden/);
  assert.match(html, /serviceWorker\?\.getRegistrations/);
});

test('React loaders still pick the presentation from the shared event phase', () => {
  assert.doesNotMatch(app, /eventLoadingScreen && eventSplashReady/);
  assert.equal((app.match(/presentation=\{eventLoadingScreen \? 'event' : 'standard'\}/g) || []).length, 2);
});
