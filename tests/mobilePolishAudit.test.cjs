const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (...segments) => fs.readFileSync(path.join(root, ...segments), 'utf8');

test('home weekly title stays fully readable on a 390px phone', () => {
  const css = read('components', 'living-ui.css');
  const titleRule = css.match(/\.sci-weekly-run-entry\[data-hero='true'\] \.sci-weekly-run-entry__title \{[\s\S]*?\}/)?.[0] || '';
  assert.match(titleRule, /text-overflow:\s*clip|white-space:\s*normal|font-size:\s*0\.9/);
  assert.doesNotMatch(titleRule, /text-overflow:\s*ellipsis/);
});

test('compact ship arrows, wallet chip, and hangar plus controls meet a 44px tap target', () => {
  const html = read('index.html');
  const wallet = read('components', 'WalletControl.tsx');
  const hangar = read('components', 'SquadHangar.tsx');
  assert.match(html, /\.sci-ship-carousel--compact \.sci-ship-carousel-control \{[\s\S]*width:\s*44px;[\s\S]*height:\s*44px;/);
  assert.match(wallet, /min-h-11/);
  assert.match(hangar, /h-11 w-11/);
});

test('hangar Research Coin rail uses a short label so Connect stays readable', () => {
  const hangar = read('components', 'SquadHangar.tsx');
  assert.match(hangar, /label="RSC"/);
  assert.doesNotMatch(hangar, /label="Research Coin"/);
  assert.match(hangar, /typeof value === 'number' \? 'truncate text-base' : 'text-\[0\.72rem\]/);
});

test('disabled hangar upgrade costs stay readable', () => {
  const css = read('styles', 'tailwind.input.css');
  const disabled = css.match(/\.sci-pixel-action:disabled \{[\s\S]*?\}/)?.[0] || '';
  assert.match(disabled, /opacity:\s*0\.(8|9)\d*|opacity:\s*1/);
  assert.doesNotMatch(disabled, /brightness\(0\.56\)/);
});

test('collapsed daily-gift tab keeps a 44px tap width', () => {
  const css = read('styles', 'tailwind.input.css');
  const collapsed = css.match(/\.sci-reward-edge-trigger--collapsed \{[\s\S]*?\}/)?.[0] || '';
  assert.match(collapsed, /width:\s*2\.75rem/);
});

test('hangar locked ship cards keep a single readable lock label', () => {
  const hangar = read('components', 'SquadHangar.tsx');
  assert.match(hangar, />Locked</);
  assert.doesNotMatch(hangar, /View access/);
});

test('hangar upgrade and token-exchange controls meet a 44px tap target', () => {
  const hangar = read('components', 'SquadHangar.tsx');
  assert.match(hangar, /className="mt-3 min-h-11 w-full px-2 text-\[0\.58rem\] font-black uppercase"/);
  assert.match(hangar, /aria-label="Close Token exchange"/);
  assert.match(hangar, /h-11 w-11 border border-cyan-200\/30/);
  assert.match(hangar, /<main className="relative z-10 pb-8">/);
});

test('a failed leaderboard fetch is not presented as an empty board', () => {
  const app = read('App.tsx');
  const start = read('components', 'StartScreen.tsx');
  assert.match(app, /leaderboardLoadError/);
  assert.match(app, /onRetryLeaderboard=/);
  assert.match(start, /leaderboardLoadError/);
  assert.match(start, /Leaderboard did not load/);
  assert.match(start, /onRetryLeaderboard/);
});

test('empty weekly champion row keeps a short readable subtitle', () => {
  const start = read('components', 'StartScreen.tsx');
  assert.match(start, /'Open slot'/);
  assert.doesNotMatch(start, /Be the first pilot on the board/);
});

test('story transmission copy stays inside the clipped vault panel', () => {
  const css = read('styles', 'funding-vault-unseal.css');
  const panel = css.match(/\.sci-funding-vault__transmission \{[\s\S]*?\}/)?.[0] || '';
  assert.match(panel, /padding:\s*0\.85rem 1\.1rem/);
});

test('defeat record keeps mission stats in the scroll region', () => {
  const app = read('App.tsx');
  const css = read('components', 'game-over-presentation.css');
  assert.match(app, /sci-mission-record/);
  assert.match(app, />Targets</);
  assert.match(css, /\.sci-gameover-result-scroll \.sci-mission-record/);
  assert.match(css, /\.sci-mission-record > \.relative:first-of-type \{[\s\S]*padding-top:\s*0\.45rem/);
});

test('defeat ranked hook keeps Would\'ve placed and Play Ranked fully readable', () => {
  const css = read('components', 'game-over-presentation.css');
  assert.match(css, /\.sci-ranked-hook__place small \{[\s\S]*letter-spacing:\s*\.04em/);
  assert.match(css, /\.sci-ranked-hook__row \{[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(css, /\.sci-ranked-hook__play \{[\s\S]*width:\s*100%/);
});

test('leaderboard champion name has room on a phone-width podium', () => {
  const html = read('index.html');
  assert.match(html, /left: 15\.5%;/);
  assert.match(html, /font-size: clamp\(0\.68rem, 2\.8vw, 1\.2rem\);/);
  assert.match(html, /@media \(max-width: 380px\) \{[\s\S]*?\.sci-first-place-row__identity strong \{[\s\S]*?font-size:\s*0\.62rem/);
});

test('campaign map branch labels wrap instead of clipping mid-word', () => {
  const css = read('components', 'campaign-map.css');
  const label = css.match(/\.campaign-map-branch-node-label \{[\s\S]*?\}/)?.[0] || '';
  assert.match(label, /white-space:\s*normal/);
  assert.doesNotMatch(label, /text-overflow:\s*ellipsis/);
});

test('phone campaign map hides route clutter and keeps star goals readable', () => {
  const css = read('components', 'campaign-map.css');
  const start = css.indexOf('@media (max-width: 430px)');
  const end = css.indexOf('@media (max-width: 350px)');
  const phone = start >= 0 && end > start ? css.slice(start, end) : '';
  assert.match(phone, /\.campaign-map-heading span \{[\s\S]*?display:\s*none/);
  assert.match(phone, /\.campaign-map-node-role \{[\s\S]*?display:\s*none/);
  assert.match(phone, /\.campaign-map-records--personal/);
  assert.match(phone, /\.campaign-map-node-stars \{[\s\S]*?font-size:\s*0\.92rem/);
  assert.match(css, /\.campaign-map-objective__label/);
});

test('phone boss holds stay below the health frame', () => {
  const clearance = read('services', 'gameplay', 'bossHudClearance.ts');
  const engine = read('services', 'gameLogic.ts');
  const gatekeeper = read('services', 'gameplay', 'bosses', 'GatekeeperPrimeRuntime.ts');
  assert.match(clearance, /export const getPhoneBossHudClearanceY/);
  assert.match(engine, /resolveBossCombatEntranceY\(this\.width, this\.height\)/);
  assert.match(engine, /Math\.max\(78, this\.getPhoneBossHudClearanceY\(\)\)/);
  assert.match(gatekeeper, /getPhoneBossHudClearanceY\(viewportWidth\)/);
});

test('campaign map node role labels wrap instead of clipping Formation Remix', () => {
  const css = read('components', 'campaign-map.css');
  const role = css.match(/\.campaign-map-node-role \{[\s\S]*?\}/)?.[0] || '';
  assert.match(role, /white-space:\s*normal/);
  assert.doesNotMatch(role, /text-overflow:\s*ellipsis/);
  assert.doesNotMatch(role, /overflow:\s*hidden/);
  const mobile = css.match(/@media \(max-width: 430px\) \{[\s\S]*?\.campaign-map-node-role \{[\s\S]*?\}/)?.[0] || '';
  assert.match(mobile, /max-width:\s*5\.[4-9]rem/);
});

test('campaign victory cannot continue when the clear was not saved', () => {
  const app = read('App.tsx');
  const overlay = read('components', 'WaveVictoryOverlay.tsx');
  assert.match(app, /campaignSaveFailed/);
  assert.match(app, /if \(isCompetitiveCampaignRun && campaignSaveFailed\) \{\s*retryGame\(\);/);
  assert.doesNotMatch(app, /const campaignSaveFailed = Boolean\(\s*isCampaignRun/);
  assert.match(overlay, /campaignSaveFailed/);
  assert.match(overlay, /prefix: 'Retry', target: 'Mission'/);
});

test('phone mission feedback stays clear of the mission record', () => {
  const css = read('components', 'mission-feedback.css');
  const card = read('components', 'MissionFeedbackCard.tsx');
  assert.match(css, /@media \(max-width: 430px\) \{[\s\S]*\.wave-victory-stage:has\(\.mission-feedback-card\) \.wave-record-shell/);
  assert.match(css, /\.mission-feedback-comment\.is-collapsed \{\s*display:\s*none;/);
  assert.match(card, /mission-feedback-comment\$\{rating \? '' : ' is-collapsed'\}/);
  assert.match(card, /mission-feedback-card\$\{rating \? '' : ' is-unrated'\}/);
  assert.match(css, /\.mission-feedback-card\.is-unrated \.mission-feedback-actions \{\s*display:\s*none;/);
});

test('archive and optional-route defeat screens keep their exit actions reachable', () => {
  const app = read('App.tsx');
  const archive = app.match(/\{isBossArchiveRun \? \([\s\S]*?\) : isCampaignBranchRun \?/)?.[0] || '';
  const branch = app.match(/\) : isCampaignBranchRun \? \([\s\S]*?\) : \(/)?.[0] || '';
  assert.match(archive, /sci-gameover-result-scroll/);
  assert.match(archive, /sci-gameover-actions/);
  assert.match(archive, /MAIN MENU/);
  assert.match(branch, /sci-gameover-result-scroll/);
  assert.match(branch, /sci-gameover-actions/);
  assert.match(branch, /Return to Campaign Map/);
});
