import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Inputs that decide Campaign commander difficulty. When any of them changes,
 * re-run `node tools/simulate-campaign-boss-balance.mjs --write` so the
 * checked-in final-boss matrix (and its curve test) measures the live game.
 * Only commander events are hashed from campaign.json so unrelated content
 * edits do not stale the proof.
 */
export const CAMPAIGN_BOSS_BALANCE_SOURCE_PATHS = Object.freeze([
  'services/gameplay/bosses/campaignBossPacing.ts',
  'services/gameplay/bosses/GatekeeperPrimeRuntime.ts',
  'services/gameplay/bosses/PaywallBossRuntime.ts',
  'services/gameplay/bosses/CornerAmbushRamRuntime.ts',
  'services/gameplay/bosses/CornerAmbushBeamRuntime.ts',
  'services/gameplay/bosses/PrismMothRuntime.ts',
  'services/gameplay/bossHudClearance.ts',
  // The engine itself and the boss artwork that sets live hitboxes: an edit
  // to either can move the curve, so it must refresh the matrix too.
  'services/gameLogic.ts',
  'services/gameplay/bosses/BossComponentRuntime.ts',
  'services/pixi/boss-rigs/CampaignBossArtworkRegistry.ts'
]);

export const CAMPAIGN_BOSS_BALANCE_MISSIONS = Object.freeze([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 59, 60]);

const normalize = (text) => text.replaceAll('\r\n', '\n');

export const readCampaignCommanderEvents = (root) => {
  const campaign = JSON.parse(fs.readFileSync(path.join(root, 'game-config', 'campaign.json'), 'utf8'));
  return CAMPAIGN_BOSS_BALANCE_MISSIONS.map((missionNumber) => {
    const level = campaign.levels.find(({ order }) => order === missionNumber);
    const event = level?.waves.at(-1)?.events.find(({ kind }) => kind === 'boss') ?? null;
    return { missionNumber, event };
  });
};

export const computeCampaignBossBalanceSourceDigest = (root) => {
  const hash = crypto.createHash('sha256');
  hash.update(JSON.stringify(readCampaignCommanderEvents(root)));
  hash.update('\0');
  for (const relativePath of CAMPAIGN_BOSS_BALANCE_SOURCE_PATHS) {
    hash.update(relativePath);
    hash.update('\0');
    hash.update(normalize(fs.readFileSync(path.join(root, relativePath), 'utf8')));
    hash.update('\0');
  }
  return hash.digest('hex');
};
