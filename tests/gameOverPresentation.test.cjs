const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

test('game over uses the animated defeat banner and a tall gray-red mission frame', () => {
  const component = fs.readFileSync(path.join(root, 'components', 'GameOverPresentation.tsx'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'components', 'game-over-presentation.css'), 'utf8');

  assert.match(component, /animations\/defeated-banner\/parts/);
  assert.match(component, /scicon-defeated-plaque\.png/);
  assert.match(component, /scicon-defeated-wing-left\.png/);
  assert.match(component, /scicon-defeated-warning-rotor\.png/);
  assert.match(component, /scicon-game-over-panel-v1\/scicon-game-over-panel-tall\.png/);
  assert.match(component, /footer\?: React\.ReactNode/);
  assert.match(component, /sci-gameover-footer/);
  assert.match(component, /campaignComplete \? 'Complete' : 'Defeated'/);
  assert.match(component, /campaignComplete \? 'Campaign complete' : 'Mission defeated'/);
  assert.match(styles, /sciDefeatedBannerDrop/);
  assert.match(styles, /sciGameOverWindowDeploy/);
  assert.match(styles, /aspect-ratio: 543 \/ 724/);
  assert.match(styles, /calc\(\(100dvh - 190px\) \* 0\.75\)/);
  assert.match(styles, /sci-gameover-overlay--complete/);
  assert.doesNotMatch(component, /\.gif/);

  const framePath = path.join(root, 'public', 'game-art', 'generated', 'ui', 'scicon-game-over-panel-v1', 'scicon-game-over-panel-tall.png');
  const frame = fs.readFileSync(framePath);
  assert.equal(frame.readUInt32BE(16), 768);
  assert.equal(frame.readUInt32BE(20), 1024);
  assert.equal(frame[25], 6);
});

test('the canonical game-over flow keeps all existing actions inside the new presentation', () => {
  const app = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'components', 'game-over-presentation.css'), 'utf8');

  assert.match(app, /gameState === GameState\.GAMEOVER/);
  assert.match(app, /<GameOverPresentation footer=\{gameOverContinueControls\} campaignComplete=\{campaignCompletedRun\}>/);
  assert.match(app, /handleContinueWithRsc/);
  assert.match(app, /onSubmit=\{submitScore\}/);
  assert.match(app, /onClick=\{skipScoreSubmission\}/);
  assert.match(app, /onClick=\{retryGame\}/);
  assert.match(app, /setShowMissionRecordPreview\(true\)/);
  assert.match(app, /onRetryRun=\{retryGame\}/);
  assert.match(app, /onHangar=\{openSquadHangar\}/);
  assert.match(app, /onMainMenu=\{\(\) => \{/);
  // Campaign is progression and stays off the weekly board, so the score
  // prompt follows leaderboard eligibility rather than isNonCompetitiveRun.
  assert.match(app, /setShowNameInput\(isWeeklyLeaderboardRun && hasScorableWeeklyResult\)/);
  assert.match(app, /isSubmittingScore \? 'Saving\.\.\.' : 'Submit'/);
  assert.match(app, /sci-gameover-result-content/);
  assert.match(app, /sci-gameover-skip-score/);
  assert.match(app, /sci-gameover-actions/);
  assert.match(app, /sci-gameover-action--retry/);
  assert.match(app, /sci-gameover-action--hangar/);
  assert.match(app, /sci-gameover-action--home/);
  assert.match(styles, /inset: 11% 14% 10%/);
  assert.match(styles, /\.sci-gameover-result-content input,[\s\S]*max-width: 100%/);
  assert.match(styles, /\.sci-gameover-action--retry[\s\S]*rgba\(127, 29, 29/);
  assert.match(styles, /\.sci-gameover-action--hangar[\s\S]*rgba\(7, 49, 76/);
  assert.match(styles, /\.sci-gameover-action--home[\s\S]*rgba\(15, 23, 42/);
  assert.match(styles, /@media \(max-height: 920px\)/);
  assert.doesNotMatch(app, /Prepare record/);
  assert.doesNotMatch(app, /id="pilot-score-name"[\s\S]{0,500}autoFocus/);
  // MAIN MENU was clipped under the result frame on 390x844 phones, so a
  // defeat left the player with no tappable way home unless they discovered
  // an inner scroll. Keep the three exit actions pinned in view.
  assert.match(app, /sci-gameover-result-scroll/);
  assert.match(styles, /\.sci-gameover-result-scroll/);
  assert.match(styles, /\.sci-gameover-actions[\s\S]*flex:\s*none/);
  assert.match(styles, /\.sci-ranked-hook__play[\s\S]*min-height:\s*2\.75rem/);
  assert.match(styles, /@media \(max-height: 920px\)[\s\S]*\.sci-ranked-hook__banner[\s\S]*display:\s*none/);
});

test('Weekly Run results use compact, non-wrapping metrics instead of mission copy', () => {
  const app = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const styles = fs.readFileSync(path.join(root, 'styles', 'tailwind.input.css'), 'utf8');
  const weeklyStyles = styles.match(/\.sci-weekly-run-result \{[\s\S]*?\.sci-campaign-mode-strip \{/u)?.[0] || '';

  assert.match(app, /<p className="sci-weekly-run-result__eyebrow">Weekly Run<\/p>/);
  assert.match(app, /<span>Wave<\/span>/);
  assert.match(app, /<span>Bosses<\/span>/);
  assert.match(app, /<span>Score<\/span>/);
  assert.match(app, /weeklyRunResultSummary \? null : missionResultBanner/);
  assert.doesNotMatch(app, /<span>depth reached<\/span>/i);
  assert.doesNotMatch(app, /<span>bosses down<\/span>/i);
  assert.doesNotMatch(app, /<span>weekly points<\/span>/i);
  assert.doesNotMatch(app, /weeklyRunResultSummary\.completed \? 'Gauntlet Cleared'/);
  assert.match(weeklyStyles, /\.sci-weekly-run-result__grid > div \+ div \{[\s\S]*?border-left:/);
  assert.match(weeklyStyles, /white-space: nowrap/);
  assert.doesNotMatch(weeklyStyles, /font:\s*[^;]*\binherit\s*;/);
  assert.doesNotMatch(weeklyStyles, /overflow-wrap:\s*anywhere/);
});

test('saved mission records open above the defeat layer and provide illustrated run actions', () => {
  const preview = fs.readFileSync(path.join(root, 'components', 'MissionRecordPreview.tsx'), 'utf8');

  assert.match(preview, /fixed inset-0 z-\[80\]/);
  assert.match(preview, /mission-results\/retry-button\.png/);
  assert.match(preview, /mission-results\/main-menu-button\.png/);
  assert.match(preview, />Retry run</);
  assert.match(preview, />\s*Hangar\s*</);
  assert.match(preview, />Main menu</);
  assert.match(preview, /mt-3 grid gap-2/);
});
