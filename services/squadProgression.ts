import {
  getWeeklyBoundaryMeta,
  resolveRunAttemptPolicy,
  weekKeyOverlapsPlayableEvent
} from '../shared/weeklyCompetitionBoundary.browser';
import type { CampaignGraphDefinition } from '../game-config/types';
import { PLAYABLE_PLAYER_SHIP_IDS, type PlayerShipId } from './playerShipService';
import {
  getMiniShipDamageMultiplier,
  getMiniShipFireIntervalFrames,
  getMiniShipVolleySize
} from './miniShipCombatProgression';
import {
  FIRE_RATE_LEVELS_PER_TIER,
  FIRE_RATE_MAX_LEVEL,
  getFireRateTier,
  getFireRateTierProgress
} from './weaponTierProgression';
import {
  inferLegacyBossArchiveEventIds,
  normalizeBossArchiveEventIds
} from './bossArchive';
import {
  createBossArchiveProgress,
  mergeBossArchiveProgress,
  sanitizeBossArchiveProgress,
  type BossArchiveProgress
} from './bossArchiveProgression';
export type { BossArchiveProgress } from './bossArchiveProgression';
import {
  createCampaignProgress,
  mergeCampaignProgress,
  sanitizeCampaignProgress,
  type CampaignProgress,
  type CampaignRewardGrant
} from './campaignProgression';
export type { CampaignProgress } from './campaignProgression';
import { createCampaignGraphIndex, indexCampaignGraph, type CampaignGraphIndex } from './campaignGraph';
import { DEFAULT_GAME_CAMPAIGN } from './levelConfig';
import {
  WEEKLY_RUN_INITIAL_STAGE_COUNT,
  WEEKLY_RUN_MAX_PROOF_STAGE_COUNT,
  buildWeeklyRunGraphDefinition,
  parseWeeklyRunNodeIndex
} from '../shared/weeklyRunPlan.browser';
import {
  mergeWeeklyCampaignStreak,
  sanitizeWeeklyCampaignStreak,
  type WeeklyCampaignStreakState
} from './weeklyCampaignStreak';
import { preloadDecodedImageUrls } from './browserImagePreload';

const SQUAD_CAMPAIGN_GRAPH = createCampaignGraphIndex(DEFAULT_GAME_CAMPAIGN);
const WEEKLY_RUN_ELITE_BOSS_IDS = DEFAULT_GAME_CAMPAIGN.miniBosses
  .map((entry) => entry.bossId);
const WEEKLY_RUN_MAJOR_BOSS_IDS = DEFAULT_GAME_CAMPAIGN.sectors
  .map((sector) => sector.majorBossId);

const weeklyRunGraphForStoredStreaks = (
  weekKey: string,
  ...values: unknown[]
): CampaignGraphIndex => {
  const records = values.filter((value): value is Record<string, unknown> => (
    typeof value === 'object' && value !== null && !Array.isArray(value)
  ));
  const generated = records.some((record) => (
    typeof record.startNodeId === 'string'
    && record.startNodeId.startsWith('weekly-run-')
  ));
  if (!generated) return SQUAD_CAMPAIGN_GRAPH;

  const referencedNodeIds = records.flatMap((record) => [
    record.startNodeId,
    record.currentNodeId,
    ...(Array.isArray(record.visitedNodeIds) ? record.visitedNodeIds : []),
    ...(Array.isArray(record.scoredNodeIds) ? record.scoredNodeIds : []),
    ...(Array.isArray(record.committedRoutes)
      ? record.committedRoutes.flatMap((route) => {
          if (typeof route !== 'object' || route === null || Array.isArray(route)) return [];
          const candidate = route as Record<string, unknown>;
          return [candidate.fromNodeId, candidate.toNodeId];
        })
      : [])
  ]);
  const deepestIndex = referencedNodeIds.reduce((deepest, nodeId) => {
    const index = parseWeeklyRunNodeIndex(nodeId);
    return index === null ? deepest : Math.max(deepest, index);
  }, 0);
  const stageCount = Math.min(
    WEEKLY_RUN_MAX_PROOF_STAGE_COUNT,
    Math.max(WEEKLY_RUN_INITIAL_STAGE_COUNT, deepestIndex + 2)
  );
  return indexCampaignGraph(buildWeeklyRunGraphDefinition(weekKey, {
    eliteBossIds: WEEKLY_RUN_ELITE_BOSS_IDS,
    majorBossIds: WEEKLY_RUN_MAJOR_BOSS_IDS,
    stageCount
  }) as CampaignGraphDefinition);
};

export const SQUAD_PROFILE_VERSION = 4;
const RETIRED_WEEKLY_SQUAD_PROFILE_VERSIONS = [1, 2, 3] as const;
const PERMANENT_SQUAD_PROFILE_VERSION = 1;
export const MAIN_SHIP_UPGRADE_MAX_LEVEL = FIRE_RATE_LEVELS_PER_TIER;
export const MAIN_SHIP_FIRE_RATE_MAX_LEVEL = FIRE_RATE_MAX_LEVEL;
// Six upgrades carry the signature from Spark through Bolt and Charged while
// reducing its cooldown and growing the impact from Hit I through Hit IV.
export const MAIN_SHIP_ABILITY_MAX_LEVEL = 6;
// Campaign runs start at 3 hearts and can be permanently reinforced to the
// runtime's ten-heart ceiling. Weekly Run ignores this track and remains fixed
// at ten lives so the competitive rules stay identical for every pilot.
export const CAMPAIGN_MAX_STARTING_LIVES = 10;

/**
 * Every Mission authors three mastery objectives (complete, performance,
 * master), so three stars is a full clear.
 */
export const CAMPAIGN_MISSION_MASTERY_STARS = 3;
export const CAMPAIGN_BASE_STARTING_LIVES = 3;
export const MAIN_SHIP_STARTING_HEARTS_MAX_LEVEL =
  CAMPAIGN_MAX_STARTING_LIVES - CAMPAIGN_BASE_STARTING_LIVES;
export const MINI_SHIP_MAX_LEVEL = 5;
export const LEFT_SQUAD_SLOT_UNLOCK_COST = 50;
export const RIGHT_SQUAD_SLOT_UNLOCK_COST = 500;
export const SQUAD_SLOT_UNLOCK_COST: Readonly<Record<SquadSlotId, number>> = Object.freeze({
  left: LEFT_SQUAD_SLOT_UNLOCK_COST,
  right: RIGHT_SQUAD_SLOT_UNLOCK_COST
});
export const WEEKLY_STARTING_COINS = 0;

export type SquadSlotId = 'left' | 'right';
export type MainShipUpgradeId = 'fireRate' | 'speed' | 'startingHearts' | 'ability';
export type MainShipUpgradeLevels = Record<MainShipUpgradeId, number>;
export type MainShipUpgradesByShip = Record<PlayerShipId, MainShipUpgradeLevels>;
export type MiniShipId =
  | 'citation-dart'
  | 'helix-wasp'
  | 'photon-manta'
  | 'quorum-crab'
  | 'axiom-orbiter'
  | 'archive-beetle'
  | 'beacon-kite'
  | 'prism-skimmer'
  | 'ledger-hammer'
  | 'nebula-tern';

export type MiniShipAbilityKind =
  | 'pulse-cannon'
  | 'spread-cycle'
  | 'piercing-laser'
  | 'coin-magnet'
  | 'twin-burst'
  | 'homing-missile'
  | 'targeting-laser'
  | 'prism-fan'
  | 'heavy-cannon'
  | 'nova-volley';

export const FIRST_LEFT_WING_MINI_SHIP_ID: MiniShipId = 'citation-dart';

export type SquadDomainEventName =
  | 'pilot_profile_loaded'
  | 'weekly_state_reset'
  | 'coin_earned'
  | 'slot_unlocked'
  | 'mini_ship_awarded'
  | 'mini_ship_purchased'
  | 'mini_ship_upgraded'
  | 'squad_updated'
  | 'ship_upgraded'
  | 'run_started'
  | 'powerup_collected'
  | 'run_completed'
  | 'score_submitted'
  | 'mint_started'
  | 'mint_confirmed';

export interface MiniShipCatalogEntry {
  id: MiniShipId;
  name: string;
  role: string;
  description: string;
  ability: MiniShipAbilityKind;
  purchaseCost: number;
  maxLevel: number;
  fireIntervalFrames: number;
  projectileDamage: number;
  projectileColor: string;
  frames: [string, string, string];
}

export interface WeeklySquadStats {
  runs: number;
  /** Weekly Run entries consumed this competition week. Resuming is free. */
  weeklyRunAttempts: number;
  /**
   * Attempt scope (event bucket or week key) the count above belongs to. The
   * first weekly round shares its week key with the event's last hours, so the
   * scope, not the week key, decides when the free attempts refill.
   */
  weeklyRunAttemptScopeId?: string;
  score: number;
  enemiesDefeated: number;
  coinsEarned: number;
}

export interface WeeklySquadState {
  version: number;
  profileId: string;
  weekKey: string;
  coins: number;
  /**
   * Unspent coins originating from one-time Campaign rewards. This is a
   * protected subset of `coins`: seasonal earnings are spent first and this
   * remainder survives the Sunday competition rollover.
   */
  durableCampaignCoins: number;
  unlockedSlots: Record<SquadSlotId, boolean>;
  ownedMiniShips: Partial<Record<MiniShipId, number>>;
  equipped: Record<SquadSlotId, MiniShipId | null>;
  shipUpgrades: MainShipUpgradesByShip;
  /** Durable idempotency receipts for Campaign bonuses; intentionally survive weekly coin rollover. */
  creditedCampaignRewardIds: string[];
  /** Current repeatable weekly Campaign run. It resets at the competition boundary. */
  weeklyCampaignStreak: WeeklyCampaignStreakState | null;
  weeklyStats: WeeklySquadStats;
  updatedAt: string;
}

export interface PermanentSquadState {
  version: number;
  profileId: string;
  mintedMiniShips: MiniShipId[];
  cosmetics: string[];
  weeklyArchive: string[];
  dailyGifts: DailyGiftProgress;
  lifetimeStats: PermanentLifetimeStats;
  achievementTiers: Record<string, number>;
  unlockedPlayerShips: PlayerShipId[];
  bossArchive: BossArchiveProgress;
  campaignProgress: CampaignProgress;
  updatedAt: string;
}

export interface DailyGiftProgress {
  currentDay: number;
  lastClaimDate: string | null;
}

export interface PermanentLifetimeStats {
  runs: number;
  highestWave: number;
  enemiesDefeated: number;
  bossesDefeated: number;
  coinsCollected: number;
  bestScore: number;
  /**
   * The six stats above are all arcade-run metrics, so every achievement was
   * scored on the arcade loop. These track the systems the game actually grew:
   * the Campaign graph, the Weekly Run gauntlet, Elite Enemies, and the Hangar.
   */
  campaignMissionsCleared: number;
  campaignMissionsMastered: number;
  eliteBossesDefeated: number;
  weeklyRunsCompleted: number;
  weeklyBestSector: number;
  hangarUpgradesPurchased: number;
}

export interface RuntimeSquadCompanion {
  slot: SquadSlotId;
  id: MiniShipId;
  level: number;
  ability: MiniShipAbilityKind;
  frames: [string, string, string];
  fireIntervalFrames: number;
  projectileDamage: number;
  projectileColor: string;
  volleySize: number;
}

export interface RuntimeSquadLoadout {
  profileId: string;
  weekKey: string;
  mainShipId: PlayerShipId;
  upgrades: MainShipUpgradeLevels;
  companions: RuntimeSquadCompanion[];
}

export interface SquadRunResult {
  score: number;
  enemiesDefeated: number;
  coinsCollected: number;
}

const MINI_ROOT = '/game-art/generated/ships/scicon-mini-squadron-pack-v1';

const miniFrames = (id: MiniShipId): [string, string, string] => [
  `${MINI_ROOT}/${id}/frames/${id}-01-neutral.png`,
  `${MINI_ROOT}/${id}/frames/${id}-02-flex-in.png`,
  `${MINI_ROOT}/${id}/frames/${id}-03-flex-out.png`
];

export const MINI_SHIP_CATALOG: readonly MiniShipCatalogEntry[] = [
  {
    id: 'citation-dart',
    name: 'Citation Dart',
    role: 'Pulse gunner',
    description: 'A steady pulse cannon that gains twin and triple tight volleys as it levels.',
    ability: 'pulse-cannon',
    purchaseCost: 0,
    maxLevel: MINI_SHIP_MAX_LEVEL,
    fireIntervalFrames: 32,
    projectileDamage: 1.28,
    projectileColor: '#67e8f9',
    frames: miniFrames('citation-dart')
  },
  {
    id: 'helix-wasp',
    name: 'Helix Wasp',
    role: 'Angle repeater',
    description: 'Repeats left 14°, center, then right 14° and adds paired repeaters as it levels.',
    ability: 'spread-cycle',
    purchaseCost: 90,
    maxLevel: MINI_SHIP_MAX_LEVEL,
    fireIntervalFrames: 28,
    projectileDamage: 0.98,
    projectileColor: '#a7f3d0',
    frames: miniFrames('helix-wasp')
  },
  {
    id: 'photon-manta',
    name: 'Photon Manta',
    role: 'Piercing laser',
    description: 'Fires piercing photon lances that multiply and pass through more targets as it levels.',
    ability: 'piercing-laser',
    purchaseCost: 140,
    maxLevel: MINI_SHIP_MAX_LEVEL,
    fireIntervalFrames: 34,
    projectileDamage: 1.42,
    projectileColor: '#c4b5fd',
    frames: miniFrames('photon-manta')
  },
  {
    id: 'quorum-crab',
    name: 'Quorum Crab',
    role: 'Salvage collector',
    description: 'Leaves formation to retrieve nearby Tokens, then returns to cover fire. Each level extends its reach.',
    ability: 'coin-magnet',
    purchaseCost: 200,
    maxLevel: MINI_SHIP_MAX_LEVEL,
    fireIntervalFrames: 36,
    projectileDamage: 1.68,
    projectileColor: '#fb7185',
    frames: miniFrames('quorum-crab')
  },
  {
    id: 'axiom-orbiter',
    name: 'Axiom Orbiter',
    role: 'Orbital interceptor',
    description: 'Patrols ahead of your hull and intercepts one nearby hostile bullet per recharge. Keeps its twin burst; upgrades recharge faster.',
    ability: 'twin-burst',
    purchaseCost: 260,
    maxLevel: MINI_SHIP_MAX_LEVEL,
    fireIntervalFrames: 40,
    projectileDamage: 1,
    projectileColor: '#fde68a',
    frames: miniFrames('axiom-orbiter')
  },
  {
    id: 'archive-beetle',
    name: 'Archive Beetle',
    role: 'Homing missile',
    description: 'Launches heat-seeking missiles, then unlocks a twin piercing salvo.',
    ability: 'homing-missile',
    purchaseCost: 330,
    maxLevel: MINI_SHIP_MAX_LEVEL,
    fireIntervalFrames: 56,
    projectileDamage: 1.12,
    projectileColor: '#fbbf24',
    frames: miniFrames('archive-beetle')
  },
  {
    id: 'beacon-kite',
    name: 'Beacon Kite',
    role: 'Targeting laser',
    description: 'Tracks the nearest threat and grows into a three-beam targeting array.',
    ability: 'targeting-laser',
    purchaseCost: 410,
    maxLevel: MINI_SHIP_MAX_LEVEL,
    fireIntervalFrames: 30,
    projectileDamage: 0.78,
    projectileColor: '#5eead4',
    frames: miniFrames('beacon-kite')
  },
  {
    id: 'prism-skimmer',
    name: 'Prism Skimmer',
    role: 'Prism fan',
    description: 'Expands from a three-ray prism fan to seven formation-clearing rays.',
    ability: 'prism-fan',
    purchaseCost: 500,
    maxLevel: MINI_SHIP_MAX_LEVEL,
    fireIntervalFrames: 36,
    projectileDamage: 1.05,
    projectileColor: '#f0abfc',
    frames: miniFrames('prism-skimmer')
  },
  {
    id: 'ledger-hammer',
    name: 'Ledger Hammer',
    role: 'Siege cannon',
    description: 'Powerful oversized rounds gain armor pierce and a twin capstone shot.',
    ability: 'heavy-cannon',
    purchaseCost: 620,
    maxLevel: MINI_SHIP_MAX_LEVEL,
    fireIntervalFrames: 48,
    projectileDamage: 1.72,
    projectileColor: '#fca5a5',
    frames: miniFrames('ledger-hammer')
  },
  {
    id: 'nebula-tern',
    name: 'Nebula Tern',
    role: 'Nova volley',
    description: 'An elite volley platform that grows from five lanes to a nine-lane nova.',
    ability: 'nova-volley',
    purchaseCost: 760,
    maxLevel: MINI_SHIP_MAX_LEVEL,
    fireIntervalFrames: 34,
    projectileDamage: 1.32,
    projectileColor: '#93c5fd',
    frames: miniFrames('nebula-tern')
  }
] as const;

export const MINI_SHIP_BY_ID = Object.fromEntries(
  MINI_SHIP_CATALOG.map((entry) => [entry.id, entry])
) as Record<MiniShipId, MiniShipCatalogEntry>;

export const MAIN_SHIP_UPGRADES: ReadonlyArray<{
  id: MainShipUpgradeId;
  name: string;
  description: string;
  costs: readonly number[];
}> = [
  {
    id: 'fireRate',
    name: 'Fire Rate',
    description: 'Shortens the firing cycle; every seven levels adds another tightly grouped shot.',
    costs: [
      60, 90, 130, 190, 270, 360, 480,
      630, 810, 1020, 1260, 1530, 1830, 2190,
      2600, 3050, 3550, 4100, 4700, 5350, 6050,
      6800, 7300, 7800, 8400, 9000, 9700, 10400,
      11200, 12000, 12800, 13600, 14500, 15400, 16400,
      17400, 18400, 19500, 20600, 21800, 23000, 24300,
      25600, 27000, 28500, 30000, 31600, 33200, 34900
    ]
  },
  {
    id: 'speed',
    name: 'Movement Speed',
    description: 'Improves horizontal response and maximum movement.',
    costs: [55, 85, 130, 200, 300, 440, 625]
  },
  {
    id: 'ability',
    name: 'Signature Move',
    description: 'Evolves Spark into Bolt and Charged, shortens recharge time, and scales impact up to Hit IV.',
    // The most expensive non-Fire-Rate track. It is the reason to commit to one
    // hull rather than spreading coins across every ship.
    costs: [220, 480, 900, 1600, 2600, 4000]
  },
  {
    id: 'startingHearts',
    name: 'Starting Hearts',
    description: 'Adds one starting heart to Campaign Missions, up to ten. Weekly Run always starts at ten.',
    // Survivability is intentionally a premium track. Early fire-rate and
    // movement choices stay accessible while later hearts require deliberate
    // saving instead of becoming the automatic cheapest upgrade.
    costs: [180, 320, 560, 900, 1400, 2100, 3000]
  }
];

export const MINI_SHIP_UPGRADE_COST_CURVE = [0, 160, 360, 650, 1050] as const;

const normalizeProfileId = (profileId?: string | null) => profileId?.trim().toLowerCase() || 'guest';
const weeklyStorageKey = (profileId: string) => `scicon_weekly_squad_v${SQUAD_PROFILE_VERSION}:${profileId}`;
const retiredWeeklyStorageKeys = (profileId: string) => (
  RETIRED_WEEKLY_SQUAD_PROFILE_VERSIONS.map((version) => `scicon_weekly_squad_v${version}:${profileId}`)
);
const permanentStorageKey = (profileId: string) => `scicon_permanent_squad_v${PERMANENT_SQUAD_PROFILE_VERSION}:${profileId}`;
const CAMPAIGN_SETTLEMENT_JOURNAL_VERSION = 1;
const campaignSettlementJournalKey = (profileId: string) => `scicon_campaign_settlement_v${CAMPAIGN_SETTLEMENT_JOURNAL_VERSION}:${profileId}`;
const nowIso = () => new Date().toISOString();
const clampLevel = (value: unknown, max = MAIN_SHIP_UPGRADE_MAX_LEVEL) => (
  Math.max(0, Math.min(max, Math.floor(Number(value) || 0)))
);
const createMainShipUpgradeLevels = (): MainShipUpgradeLevels => ({
  ability: 0,
  fireRate: 0,
  speed: 0,
  startingHearts: 0
});

const createWeeklySquadStats = (): WeeklySquadStats => ({
  runs: 0,
  weeklyRunAttempts: 0,
  score: 0,
  enemiesDefeated: 0,
  coinsEarned: 0
});

/**
 * Free Weekly Run entries granted at each competition reset. Paid entries are
 * server-owned wallet credits and deliberately do not expand this local
 * presentation counter; the run-admission API reports that larger quota.
 */
export const WEEKLY_RUN_ATTEMPT_LIMIT = 5;

const attemptLimitFor = (now?: Date | string | number) => (
  resolveRunAttemptPolicy(now ?? new Date()).freeAttempts
);

const attemptScopeFor = (now?: Date | string | number) => (
  resolveRunAttemptPolicy(now ?? new Date()).scopeId
);

/** Attempts used in the current scope; a count from another scope is stale. */
const attemptsUsedInScope = (state: WeeklySquadState, now?: Date | string | number) => {
  const recordedScope = state.weeklyStats.weeklyRunAttemptScopeId;
  if (recordedScope && recordedScope !== attemptScopeFor(now)) return 0;
  return Math.max(0, Math.floor(state.weeklyStats.weeklyRunAttempts || 0));
};

export const getWeeklyRunAttemptsRemaining = (
  state: WeeklySquadState,
  now?: Date | string | number
): number => (
  Math.max(0, attemptLimitFor(now) - attemptsUsedInScope(state, now))
);

export const consumeWeeklyRunAttempt = (
  state: WeeklySquadState,
  now?: Date | string | number
): WeeklySquadState => {
  if (getWeeklyRunAttemptsRemaining(state, now) <= 0) return state;
  return {
    ...state,
    weeklyStats: {
      ...state.weeklyStats,
      weeklyRunAttempts: attemptsUsedInScope(state, now) + 1,
      weeklyRunAttemptScopeId: attemptScopeFor(now)
    },
    updatedAt: nowIso()
  };
};

export const reconcileWeeklyRunAttempts = (
  state: WeeklySquadState,
  attemptsUsed: number,
  now?: Date | string | number
): WeeklySquadState => {
  const authoritativeAttempts = Math.max(
    0,
    Math.min(attemptLimitFor(now), Math.floor(Number(attemptsUsed) || 0))
  );
  const scopeId = attemptScopeFor(now);
  if (
    state.weeklyStats.weeklyRunAttempts === authoritativeAttempts
    && state.weeklyStats.weeklyRunAttemptScopeId === scopeId
  ) return state;
  return {
    ...state,
    weeklyStats: {
      ...state.weeklyStats,
      weeklyRunAttempts: authoritativeAttempts,
      weeklyRunAttemptScopeId: scopeId
    },
    updatedAt: nowIso()
  };
};
export const createMainShipUpgradesByShip = (): MainShipUpgradesByShip => (
  Object.fromEntries(PLAYABLE_PLAYER_SHIP_IDS.map((shipId) => [shipId, createMainShipUpgradeLevels()])) as MainShipUpgradesByShip
);
const sanitizeMainShipUpgradeLevels = (
  value?: Partial<Record<MainShipUpgradeId, number>> | null
): MainShipUpgradeLevels => ({
  fireRate: clampLevel(value?.fireRate, MAIN_SHIP_FIRE_RATE_MAX_LEVEL),
  speed: clampLevel(value?.speed),
  ability: clampLevel(value?.ability, MAIN_SHIP_ABILITY_MAX_LEVEL),
  startingHearts: clampLevel(value?.startingHearts, MAIN_SHIP_STARTING_HEARTS_MAX_LEVEL)
});

export const getMainShipUpgradeMaxLevel = (id: MainShipUpgradeId) => (
  id === 'fireRate'
    ? MAIN_SHIP_FIRE_RATE_MAX_LEVEL
    : id === 'ability'
        ? MAIN_SHIP_ABILITY_MAX_LEVEL
      : id === 'startingHearts'
        ? MAIN_SHIP_STARTING_HEARTS_MAX_LEVEL
        : MAIN_SHIP_UPGRADE_MAX_LEVEL
);

export const getMainShipFireRateTier = (level: number) => getFireRateTier(level);
export const getMainShipFireRateTierProgress = (level: number) => getFireRateTierProgress(level);

export const emitSquadDomainEvent = (
  type: SquadDomainEventName,
  payload: Record<string, unknown> = {}
) => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('scicon:domain-event', {
    detail: { type, at: nowIso(), ...payload }
  }));
};

export const createWeeklySquadState = (
  profileId?: string | null,
  weekKey = getWeeklyBoundaryMeta(new Date()).weekKey
): WeeklySquadState => ({
  version: SQUAD_PROFILE_VERSION,
  profileId: normalizeProfileId(profileId),
  weekKey,
  coins: WEEKLY_STARTING_COINS,
  durableCampaignCoins: 0,
  unlockedSlots: { left: false, right: false },
  ownedMiniShips: {},
  equipped: { left: null, right: null },
  shipUpgrades: createMainShipUpgradesByShip(),
  creditedCampaignRewardIds: [],
  weeklyCampaignStreak: null,
  weeklyStats: createWeeklySquadStats(),
  updatedAt: nowIso()
});

/**
 * Starts a new competition week without erasing earned Hangar progression.
 * Coins and weekly run statistics remain seasonal; slot unlocks, mini ships,
 * equipment, and main-ship upgrades are durable Pilot-profile progression.
 */
export const rollWeeklySquadStateForward = (
  state: WeeklySquadState,
  weekKey = getWeeklyBoundaryMeta(new Date()).weekKey
): WeeklySquadState => {
  const preserveEventTries = weekKeyOverlapsPlayableEvent(state.weekKey)
    && weekKeyOverlapsPlayableEvent(weekKey);
  return {
    ...state,
    version: SQUAD_PROFILE_VERSION,
    profileId: normalizeProfileId(state.profileId),
    weekKey,
    coins: WEEKLY_STARTING_COINS + Math.max(0, Math.floor(state.durableCampaignCoins || 0)),
    durableCampaignCoins: Math.max(0, Math.floor(state.durableCampaignCoins || 0)),
    weeklyCampaignStreak: null,
    weeklyStats: preserveEventTries
      ? {
        ...createWeeklySquadStats(),
        weeklyRunAttempts: Math.max(0, Math.floor(state.weeklyStats.weeklyRunAttempts || 0)),
        ...(state.weeklyStats.weeklyRunAttemptScopeId
          ? { weeklyRunAttemptScopeId: state.weeklyStats.weeklyRunAttemptScopeId }
          : {})
      }
      : createWeeklySquadStats(),
    updatedAt: nowIso()
  };
};

export const createPermanentSquadState = (profileId?: string | null): PermanentSquadState => ({
  version: PERMANENT_SQUAD_PROFILE_VERSION,
  profileId: normalizeProfileId(profileId),
  mintedMiniShips: [],
  cosmetics: [],
  weeklyArchive: [],
  dailyGifts: { currentDay: 0, lastClaimDate: null },
  lifetimeStats: {
    runs: 0,
    highestWave: 0,
    enemiesDefeated: 0,
    bossesDefeated: 0,
    coinsCollected: 0,
    bestScore: 0,
    campaignMissionsCleared: 0,
    campaignMissionsMastered: 0,
    eliteBossesDefeated: 0,
    weeklyRunsCompleted: 0,
    weeklyBestSector: 0,
    hangarUpgradesPurchased: 0
  },
  achievementTiers: {},
  unlockedPlayerShips: [],
  bossArchive: createBossArchiveProgress(),
  campaignProgress: createCampaignProgress(),
  updatedAt: nowIso()
});

type StoredPermanentSquadState = Omit<Partial<PermanentSquadState>, 'bossArchive'> & {
  bossArchive?: Partial<BossArchiveProgress> & {
    unlockedEncounterIds?: unknown;
    viewedEncounterIds?: unknown;
    viewedEventIds?: unknown;
  };
};

type StoredWeeklySquadState = Omit<Partial<WeeklySquadState>, 'shipUpgrades'> & {
  shipUpgrades?: Partial<Record<PlayerShipId, Partial<Record<MainShipUpgradeId, number>>>>;
  upgrades?: Partial<Record<MainShipUpgradeId, number>>;
};

const sanitizeWeeklyState = (
  value: StoredWeeklySquadState,
  profileId?: string | null
): WeeklySquadState => {
  const fallback = createWeeklySquadState(profileId);
  const { upgrades: legacyUpgrades, ...currentValue } = value;
  const owned = { ...fallback.ownedMiniShips };
  Object.entries(value.ownedMiniShips || {}).forEach(([id, level]) => {
    if (id in MINI_SHIP_BY_ID) owned[id as MiniShipId] = Math.max(1, clampLevel(level, MINI_SHIP_MAX_LEVEL));
  });
  const equipped = { ...fallback.equipped };
  (['left', 'right'] as SquadSlotId[]).forEach((slot) => {
    const id = value.equipped?.[slot];
    equipped[slot] = id && id in MINI_SHIP_BY_ID && owned[id] ? id : null;
  });
  const shipUpgrades = createMainShipUpgradesByShip();
  PLAYABLE_PLAYER_SHIP_IDS.forEach((shipId) => {
    shipUpgrades[shipId] = sanitizeMainShipUpgradeLevels(value.shipUpgrades?.[shipId]);
  });
  if (!value.shipUpgrades && legacyUpgrades) {
    shipUpgrades.researchhub = sanitizeMainShipUpgradeLevels(legacyUpgrades);
  }
  const coins = Math.max(0, Math.floor(Number(value.coins) || 0));
  const durableCampaignCoins = Math.min(
    coins,
    Math.max(0, Math.floor(Number(value.durableCampaignCoins) || 0))
  );
  const boundary = getWeeklyBoundaryMeta(new Date());
  const streakGraph = weeklyRunGraphForStoredStreaks(boundary.weekKey, value.weeklyCampaignStreak);
  const weeklyCampaignStreak = sanitizeWeeklyCampaignStreak(
    value.weeklyCampaignStreak,
    streakGraph,
    { weeklyId: boundary.weekKey, resetAtMs: boundary.endsAt.getTime() },
    Date.now()
  );
  return {
    ...fallback,
    ...currentValue,
    version: SQUAD_PROFILE_VERSION,
    profileId: normalizeProfileId(profileId),
    coins,
    durableCampaignCoins,
    unlockedSlots: {
      left: Boolean(value.unlockedSlots?.left),
      right: Boolean(value.unlockedSlots?.right)
    },
    ownedMiniShips: owned,
    equipped,
    shipUpgrades,
    creditedCampaignRewardIds: Array.from(new Set(
      (Array.isArray(value.creditedCampaignRewardIds) ? value.creditedCampaignRewardIds : [])
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
    )).slice(-1024),
    weeklyCampaignStreak,
    weeklyStats: {
      runs: Math.max(0, Math.floor(Number(value.weeklyStats?.runs) || 0)),
      weeklyRunAttempts: Math.max(0, Math.min(
        // Upper bound only: an event count (10 tries) must survive load so
        // its scope stamp can retire it instead of clamping it to 5.
        Math.max(resolveRunAttemptPolicy(new Date()).freeAttempts, 10),
        Math.floor(Number(value.weeklyStats?.weeklyRunAttempts) || 0)
      )),
      // Saves from before scope stamping carry the scope active when written.
      weeklyRunAttemptScopeId: typeof value.weeklyStats?.weeklyRunAttemptScopeId === 'string'
        && value.weeklyStats.weeklyRunAttemptScopeId.length > 0
        && value.weeklyStats.weeklyRunAttemptScopeId.length <= 64
        ? value.weeklyStats.weeklyRunAttemptScopeId
        : resolveRunAttemptPolicy(
          Number.isFinite(Date.parse(String(value.updatedAt))) ? String(value.updatedAt) : new Date()
        ).scopeId,
      score: Math.max(0, Math.floor(Number(value.weeklyStats?.score) || 0)),
      enemiesDefeated: Math.max(0, Math.floor(Number(value.weeklyStats?.enemiesDefeated) || 0)),
      coinsEarned: Math.max(0, Math.floor(Number(value.weeklyStats?.coinsEarned) || 0))
    },
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : nowIso()
  };
};

interface CampaignSettlementJournalRecord {
  version: typeof CAMPAIGN_SETTLEMENT_JOURNAL_VERSION;
  profileId: string;
  resultId: string;
  weeklyState: WeeklySquadState;
  permanentState: PermanentSquadState;
  createdAt: string;
}

const writeStoredSquadPair = (
  weeklyState: WeeklySquadState,
  permanentState: PermanentSquadState
) => {
  if (typeof window === 'undefined') return;
  const savedAt = nowIso();
  window.localStorage.setItem(weeklyStorageKey(weeklyState.profileId), JSON.stringify({
    ...weeklyState,
    updatedAt: savedAt
  }));
  window.localStorage.setItem(permanentStorageKey(permanentState.profileId), JSON.stringify({
    ...permanentState,
    updatedAt: savedAt
  }));
};

/** Replays an interrupted two-key Campaign commit before either state is read. */
export const recoverPendingCampaignSquadSettlement = (requestedProfileId?: string | null) => {
  if (typeof window === 'undefined') return false;
  const profileId = normalizeProfileId(requestedProfileId);
  const key = campaignSettlementJournalKey(profileId);
  const saved = window.localStorage.getItem(key);
  if (!saved) return false;
  try {
    const record = JSON.parse(saved) as Partial<CampaignSettlementJournalRecord>;
    if (
      record.version !== CAMPAIGN_SETTLEMENT_JOURNAL_VERSION
      || normalizeProfileId(record.profileId) !== profileId
      || !record.weeklyState
      || !record.permanentState
      || normalizeProfileId(record.weeklyState.profileId) !== profileId
      || normalizeProfileId(record.permanentState.profileId) !== profileId
    ) {
      window.localStorage.removeItem(key);
      return false;
    }
    writeStoredSquadPair(record.weeklyState, record.permanentState);
    window.localStorage.removeItem(key);
    return true;
  } catch {
    // Keep a valid interrupted record for a later retry. Malformed JSON cannot
    // be recovered and is removed to avoid retrying forever.
    try {
      JSON.parse(saved);
    } catch {
      window.localStorage.removeItem(key);
    }
    return false;
  }
};

export const loadWeeklySquadState = (requestedProfileId?: string | null): WeeklySquadState => {
  const profileId = normalizeProfileId(requestedProfileId);
  recoverPendingCampaignSquadSettlement(profileId);
  if (typeof window !== 'undefined' && window.localStorage.getItem(campaignSettlementJournalKey(profileId))) {
    throw new Error('Device storage could not finish recovering your saved progress. Please free up storage and retry.');
  }
  const currentWeek = getWeeklyBoundaryMeta(new Date()).weekKey;
  let state = createWeeklySquadState(profileId, currentWeek);
  let needsSave = false;
  const currentKey = weeklyStorageKey(profileId);
  // Read the newest schema first, then migrate an older save for this same
  // identity. Never delete the only copy of a device-only player's upgrades.
  const candidateKeys = [currentKey, ...retiredWeeklyStorageKeys(profileId).reverse()];
  try {
    if (typeof window !== 'undefined') {
      for (const key of candidateKeys) {
        const saved = window.localStorage.getItem(key);
        if (!saved) continue;
        const parsed = JSON.parse(saved) as StoredWeeklySquadState;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)
          || (parsed.profileId && normalizeProfileId(parsed.profileId) !== profileId)) {
          throw new Error('Invalid saved Hangar profile.');
        }
        state = sanitizeWeeklyState(parsed, profileId);
        needsSave = key !== currentKey;
        break;
      }
    }
  } catch {
    // Leave the original bytes intact for recovery, not a new empty profile.
    throw new Error('Your device save could not be read. It has not been erased. Please retry or report this problem.');
  }

  if (state.weekKey !== currentWeek) {
    state = rollWeeklySquadStateForward(state, currentWeek);
    needsSave = true;
    emitSquadDomainEvent('weekly_state_reset', { profileId, weekKey: currentWeek });
  }

  if (needsSave) saveWeeklySquadState(state);
  emitSquadDomainEvent('pilot_profile_loaded', { profileId, weekKey: state.weekKey });
  return state;
};

export const saveWeeklySquadState = (state: WeeklySquadState) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(weeklyStorageKey(state.profileId), JSON.stringify({
    ...state,
    updatedAt: nowIso()
  }));
};

export const createFounderSquadSandboxState = (state: WeeklySquadState): WeeklySquadState => ({
  ...state,
  unlockedSlots: { left: true, right: true },
  ownedMiniShips: Object.fromEntries(
    MINI_SHIP_CATALOG.map((entry) => [entry.id, MINI_SHIP_MAX_LEVEL])
  ) as Record<MiniShipId, number>,
  shipUpgrades: Object.fromEntries(
    PLAYABLE_PLAYER_SHIP_IDS.map((shipId) => [shipId, {
      fireRate: MAIN_SHIP_FIRE_RATE_MAX_LEVEL,
      speed: MAIN_SHIP_UPGRADE_MAX_LEVEL,
      ability: MAIN_SHIP_ABILITY_MAX_LEVEL,
      startingHearts: MAIN_SHIP_STARTING_HEARTS_MAX_LEVEL
    }])
  ) as MainShipUpgradesByShip,
  updatedAt: nowIso()
});

export const adjustFounderMiniShipLevel = (
  state: WeeklySquadState,
  id: MiniShipId,
  delta: number
): WeeklySquadState => {
  const currentLevel = Math.max(1, state.ownedMiniShips[id] || 1);
  const nextLevel = Math.max(1, Math.min(
    MINI_SHIP_MAX_LEVEL,
    currentLevel + Math.trunc(delta)
  ));
  if (nextLevel === currentLevel) return state;
  return {
    ...state,
    ownedMiniShips: { ...state.ownedMiniShips, [id]: nextLevel },
    updatedAt: nowIso()
  };
};

export const adjustFounderMainShipUpgrade = (
  state: WeeklySquadState,
  shipId: PlayerShipId,
  id: MainShipUpgradeId,
  delta: number
): WeeklySquadState => {
  const currentUpgrades = state.shipUpgrades[shipId] ?? createMainShipUpgradeLevels();
  const currentLevel = currentUpgrades[id];
  const maxLevel = getMainShipUpgradeMaxLevel(id);
  const nextLevel = Math.max(0, Math.min(
    maxLevel,
    currentLevel + Math.trunc(delta)
  ));
  if (nextLevel === currentLevel) return state;
  return {
    ...state,
    shipUpgrades: {
      ...state.shipUpgrades,
      [shipId]: { ...currentUpgrades, [id]: nextLevel }
    },
    updatedAt: nowIso()
  };
};

export const loadPermanentSquadState = (requestedProfileId?: string | null): PermanentSquadState => {
  const fallback = createPermanentSquadState(requestedProfileId);
  if (typeof window === 'undefined') return fallback;
  recoverPendingCampaignSquadSettlement(fallback.profileId);
  try {
    const saved = window.localStorage.getItem(permanentStorageKey(fallback.profileId));
    if (!saved) return fallback;
    const parsed = JSON.parse(saved) as StoredPermanentSquadState;
    const parsedStats = parsed.lifetimeStats;
    const hasStoredBossArchive = Boolean(
      parsed.bossArchive
      && typeof parsed.bossArchive === 'object'
      && !Array.isArray(parsed.bossArchive)
    );
    const unlockedEventIds = normalizeBossArchiveEventIds(
      hasStoredBossArchive
        ? parsed.bossArchive?.unlockedEventIds ?? parsed.bossArchive?.unlockedEncounterIds
        : inferLegacyBossArchiveEventIds({
            highestWave: parsedStats?.highestWave,
            bossesDefeated: parsedStats?.bossesDefeated
          })
    );
    const unlockedEventIdSet = new Set(unlockedEventIds);
    const seenEventIds = normalizeBossArchiveEventIds(
      parsed.bossArchive?.seenEventIds
        ?? parsed.bossArchive?.viewedEventIds
        ?? parsed.bossArchive?.viewedEncounterIds
    ).filter((eventId) => unlockedEventIdSet.has(eventId));
    return {
      ...fallback,
      ...parsed,
      version: PERMANENT_SQUAD_PROFILE_VERSION,
      profileId: fallback.profileId,
      mintedMiniShips: (parsed.mintedMiniShips || []).filter((id): id is MiniShipId => id in MINI_SHIP_BY_ID),
      cosmetics: Array.isArray(parsed.cosmetics) ? parsed.cosmetics.filter((item): item is string => typeof item === 'string') : [],
      weeklyArchive: Array.isArray(parsed.weeklyArchive) ? parsed.weeklyArchive.filter((item): item is string => typeof item === 'string') : [],
      dailyGifts: {
        currentDay: Math.max(0, Math.min(30, Math.floor(Number(parsed.dailyGifts?.currentDay) || 0))),
        lastClaimDate: typeof parsed.dailyGifts?.lastClaimDate === 'string'
          ? parsed.dailyGifts.lastClaimDate
          : null
      },
      lifetimeStats: {
        runs: Math.max(0, Math.floor(Number(parsedStats?.runs) || 0)),
        highestWave: Math.max(0, Math.floor(Number(parsedStats?.highestWave) || 0)),
        enemiesDefeated: Math.max(0, Math.floor(Number(parsedStats?.enemiesDefeated) || 0)),
        bossesDefeated: Math.max(0, Math.floor(Number(parsedStats?.bossesDefeated) || 0)),
        coinsCollected: Math.max(0, Math.floor(Number(parsedStats?.coinsCollected) || 0)),
        bestScore: Math.max(0, Math.floor(Number(parsedStats?.bestScore) || 0)),
        // Saves written before these were tracked simply start at zero rather
        // than being inferred, so no player is credited for what was not logged.
        campaignMissionsCleared: Math.max(0, Math.floor(Number(parsedStats?.campaignMissionsCleared) || 0)),
        campaignMissionsMastered: Math.max(0, Math.floor(Number(parsedStats?.campaignMissionsMastered) || 0)),
        eliteBossesDefeated: Math.max(0, Math.floor(Number(parsedStats?.eliteBossesDefeated) || 0)),
        weeklyRunsCompleted: Math.max(0, Math.floor(Number(parsedStats?.weeklyRunsCompleted) || 0)),
        weeklyBestSector: Math.max(0, Math.floor(Number(parsedStats?.weeklyBestSector) || 0)),
        hangarUpgradesPurchased: Math.max(0, Math.floor(Number(parsedStats?.hangarUpgradesPurchased) || 0))
      },
      achievementTiers: Object.fromEntries(
        Object.entries(parsed.achievementTiers || {})
          .filter(([, tier]) => Number.isFinite(Number(tier)))
          .map(([id, tier]) => [id, Math.max(0, Math.floor(Number(tier)))])
      ),
      unlockedPlayerShips: (parsed.unlockedPlayerShips || [])
        .filter((id): id is PlayerShipId => (PLAYABLE_PLAYER_SHIP_IDS as readonly PlayerShipId[]).includes(id as PlayerShipId)),
      bossArchive: sanitizeBossArchiveProgress(parsed.bossArchive, {
        unlockedEventIds,
        seenEventIds
      }),
      campaignProgress: sanitizeCampaignProgress(parsed.campaignProgress, {
        legacyHighestMission: parsedStats?.highestWave
      })
    };
  } catch {
    return fallback;
  }
};

export const savePermanentSquadState = (state: PermanentSquadState) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(permanentStorageKey(state.profileId), JSON.stringify({
    ...state,
    updatedAt: nowIso()
  }));
};

/**
 * Crash-consistent Campaign commit across the existing weekly/permanent keys.
 * The journal is the commit point; load paths replay it until both mirrors land.
 */
export const commitCampaignSquadSettlement = ({
  resultId,
  weeklyState,
  permanentState
}: {
  resultId: string;
  weeklyState: WeeklySquadState;
  permanentState: PermanentSquadState;
}) => {
  if (typeof window === 'undefined') return;
  const profileId = normalizeProfileId(weeklyState.profileId);
  if (normalizeProfileId(permanentState.profileId) !== profileId) {
    throw new Error('Campaign settlement states must belong to the same Pilot profile.');
  }
  const key = campaignSettlementJournalKey(profileId);
  const record: CampaignSettlementJournalRecord = {
    version: CAMPAIGN_SETTLEMENT_JOURNAL_VERSION,
    profileId,
    resultId,
    weeklyState,
    permanentState,
    createdAt: nowIso()
  };
  window.localStorage.setItem(key, JSON.stringify(record));
  writeStoredSquadPair(weeklyState, permanentState);
  window.localStorage.removeItem(key);
};

export type LocalHangarChange =
  | { kind: 'upgrade-main-ship'; shipId: PlayerShipId; upgradeId: MainShipUpgradeId }
  | { kind: 'unlock-slot'; slot: SquadSlotId }
  | { kind: 'purchase-mini-ship'; miniShipId: MiniShipId }
  | { kind: 'upgrade-mini-ship'; miniShipId: MiniShipId }
  | { kind: 'equip-mini-ship'; slot: SquadSlotId; miniShipId: MiniShipId | null };

/** Commit a device purchase before publishing it to React. No wallet/network required. */
export const commitLocalHangarChange = (profileId: string, change: LocalHangarChange) => {
  if (!normalizeProfileId(profileId).startsWith('pilot:') || typeof window === 'undefined') {
    throw new Error('Local Hangar changes require a device Pilot profile.');
  }
  // Recover any interrupted mission first; otherwise its journal could replay
  // after this purchase and replace the new upgrade with the pre-purchase save.
  // Reading the latest snapshot also avoids spending from a stale open Hangar.
  const current = loadWeeklySquadState(profileId);
  const permanent = loadPermanentSquadState(profileId);
  const next = change.kind === 'upgrade-main-ship'
    ? upgradeMainShip(current, change.shipId, change.upgradeId)
    : change.kind === 'unlock-slot'
      ? unlockSquadSlot(current, change.slot)
      : change.kind === 'purchase-mini-ship'
        ? purchaseMiniShip(current, change.miniShipId)
        : change.kind === 'upgrade-mini-ship'
          ? upgradeMiniShip(current, change.miniShipId)
          : equipMiniShip(current, change.slot, change.miniShipId);
  const nextPermanent = next !== current && change.kind === 'upgrade-main-ship'
    ? {
        ...permanent,
        lifetimeStats: {
          ...permanent.lifetimeStats,
          hangarUpgradesPurchased: permanent.lifetimeStats.hangarUpgradesPurchased + 1
        },
        updatedAt: nowIso()
      }
    : permanent;
  if (next !== current) {
    try {
      commitCampaignSquadSettlement({
        resultId: `local-hangar:${nowIso()}`,
        weeklyState: next,
        permanentState: nextPermanent
      });
    } catch (error) {
      // Once the journal is written the transaction is committed. Finish its
      // mirrors if possible instead of asking the player to buy it twice.
      if (!recoverPendingCampaignSquadSettlement(profileId)) throw error;
    }
  }
  return { weeklyState: next, permanentState: nextPermanent };
};

export interface SquadProfileMigrationResult {
  weekly: boolean;
  permanent: boolean;
  sourceFound: boolean;
  success: boolean;
}

const verifyStoredProfile = (key: string, profileId: string) => {
  if (typeof window === 'undefined') return false;
  const stored = window.localStorage.getItem(key);
  if (!stored) return false;
  try {
    return normalizeProfileId(JSON.parse(stored)?.profileId) === profileId;
  } catch {
    return false;
  }
};

const mergeWeeklySquadProfiles = (
  target: WeeklySquadState,
  source: WeeklySquadState
): WeeklySquadState => {
  const ownedMiniShips = { ...target.ownedMiniShips };
  Object.entries(source.ownedMiniShips).forEach(([id, level]) => {
    const miniShipId = id as MiniShipId;
    ownedMiniShips[miniShipId] = Math.max(
      Number(ownedMiniShips[miniShipId]) || 0,
      Number(level) || 0
    );
  });

  const shipUpgrades = Object.fromEntries(
    PLAYABLE_PLAYER_SHIP_IDS.map((shipId) => {
      const targetUpgrades = target.shipUpgrades[shipId] ?? createMainShipUpgradeLevels();
      const sourceUpgrades = source.shipUpgrades[shipId] ?? createMainShipUpgradeLevels();
      return [shipId, {
        fireRate: Math.max(targetUpgrades.fireRate, sourceUpgrades.fireRate),
        speed: Math.max(targetUpgrades.speed, sourceUpgrades.speed),
        ability: Math.max(targetUpgrades.ability, sourceUpgrades.ability),
        startingHearts: Math.max(targetUpgrades.startingHearts, sourceUpgrades.startingHearts)
      }];
    })
  ) as MainShipUpgradesByShip;

  const unlockedSlots = {
    left: target.unlockedSlots.left || source.unlockedSlots.left,
    right: target.unlockedSlots.right || source.unlockedSlots.right
  };
  const equipped = { ...target.equipped };
  (['left', 'right'] as const).forEach((slot) => {
    if (
      !equipped[slot]
      && unlockedSlots[slot]
      && source.equipped[slot]
      && ownedMiniShips[source.equipped[slot] as MiniShipId]
    ) {
      equipped[slot] = source.equipped[slot];
    }
  });

  return {
    ...target,
    coins: Math.max(target.coins, source.coins),
    durableCampaignCoins: Math.min(
      Math.max(target.coins, source.coins),
      Math.max(target.durableCampaignCoins, source.durableCampaignCoins)
    ),
    unlockedSlots,
    ownedMiniShips,
    equipped,
    shipUpgrades,
    creditedCampaignRewardIds: Array.from(new Set([
      ...target.creditedCampaignRewardIds,
      ...source.creditedCampaignRewardIds
    ])).slice(-1024),
    weeklyCampaignStreak: (() => {
      const boundary = getWeeklyBoundaryMeta(new Date());
      const streakGraph = weeklyRunGraphForStoredStreaks(
        boundary.weekKey,
        target.weeklyCampaignStreak,
        source.weeklyCampaignStreak
      );
      return mergeWeeklyCampaignStreak(
        target.weeklyCampaignStreak,
        source.weeklyCampaignStreak,
        streakGraph,
        { weeklyId: boundary.weekKey, resetAtMs: boundary.endsAt.getTime() },
        Date.now()
      );
    })(),
    weeklyStats: {
      runs: Math.max(target.weeklyStats.runs, source.weeklyStats.runs),
      ...(() => {
        // Only counts from the live attempt scope compete; stale ones read 0.
        const targetUsed = attemptsUsedInScope(target);
        const sourceUsed = attemptsUsedInScope(source);
        return {
          weeklyRunAttempts: Math.max(targetUsed, sourceUsed),
          weeklyRunAttemptScopeId: attemptScopeFor()
        };
      })(),
      score: Math.max(target.weeklyStats.score, source.weeklyStats.score),
      enemiesDefeated: Math.max(
        target.weeklyStats.enemiesDefeated,
        source.weeklyStats.enemiesDefeated
      ),
      coinsEarned: Math.max(
        target.weeklyStats.coinsEarned,
        source.weeklyStats.coinsEarned
      )
    },
    updatedAt: nowIso()
  };
};

const mergePermanentSquadProfiles = (
  target: PermanentSquadState,
  source: PermanentSquadState
): PermanentSquadState => {
  const achievementIds = new Set([
    ...Object.keys(target.achievementTiers),
    ...Object.keys(source.achievementTiers)
  ]);
  const lastClaimDate = [target.dailyGifts.lastClaimDate, source.dailyGifts.lastClaimDate]
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1) ?? null;
  const bossArchive = mergeBossArchiveProgress(
    target.bossArchive,
    source.bossArchive
  );
  const campaignProgress = mergeCampaignProgress(
    target.campaignProgress,
    source.campaignProgress
  );

  return {
    ...target,
    // Minted ownership always follows the currently connected wallet. It is
    // deliberately excluded from the device Pilot import.
    mintedMiniShips: target.mintedMiniShips,
    cosmetics: Array.from(new Set([...target.cosmetics, ...source.cosmetics])),
    weeklyArchive: Array.from(new Set([...target.weeklyArchive, ...source.weeklyArchive])),
    dailyGifts: {
      currentDay: Math.max(target.dailyGifts.currentDay, source.dailyGifts.currentDay),
      lastClaimDate
    },
    lifetimeStats: {
      runs: Math.max(target.lifetimeStats.runs, source.lifetimeStats.runs),
      highestWave: Math.max(target.lifetimeStats.highestWave, source.lifetimeStats.highestWave),
      enemiesDefeated: Math.max(
        target.lifetimeStats.enemiesDefeated,
        source.lifetimeStats.enemiesDefeated
      ),
      bossesDefeated: Math.max(
        target.lifetimeStats.bossesDefeated,
        source.lifetimeStats.bossesDefeated
      ),
      coinsCollected: Math.max(
        target.lifetimeStats.coinsCollected,
        source.lifetimeStats.coinsCollected
      ),
      bestScore: Math.max(target.lifetimeStats.bestScore, source.lifetimeStats.bestScore),
      campaignMissionsCleared: Math.max(
        target.lifetimeStats.campaignMissionsCleared,
        source.lifetimeStats.campaignMissionsCleared
      ),
      campaignMissionsMastered: Math.max(
        target.lifetimeStats.campaignMissionsMastered,
        source.lifetimeStats.campaignMissionsMastered
      ),
      eliteBossesDefeated: Math.max(
        target.lifetimeStats.eliteBossesDefeated,
        source.lifetimeStats.eliteBossesDefeated
      ),
      weeklyRunsCompleted: Math.max(
        target.lifetimeStats.weeklyRunsCompleted,
        source.lifetimeStats.weeklyRunsCompleted
      ),
      weeklyBestSector: Math.max(
        target.lifetimeStats.weeklyBestSector,
        source.lifetimeStats.weeklyBestSector
      ),
      hangarUpgradesPurchased: Math.max(
        target.lifetimeStats.hangarUpgradesPurchased,
        source.lifetimeStats.hangarUpgradesPurchased
      )
    },
    achievementTiers: Object.fromEntries(
      Array.from(achievementIds).map((id) => [
        id,
        Math.max(target.achievementTiers[id] || 0, source.achievementTiers[id] || 0)
      ])
    ),
    unlockedPlayerShips: Array.from(new Set([
      ...target.unlockedPlayerShips,
      ...source.unlockedPlayerShips
    ])),
    bossArchive,
    campaignProgress,
    updatedAt: nowIso()
  };
};

export const migrateLegacySquadProfile = (
  sourceProfileId?: string | null,
  targetProfileId?: string | null
): SquadProfileMigrationResult => {
  const sourceId = normalizeProfileId(sourceProfileId);
  const targetId = normalizeProfileId(targetProfileId);
  const result: SquadProfileMigrationResult = {
    weekly: false,
    permanent: false,
    sourceFound: false,
    success: true
  };
  if (
    typeof window === 'undefined'
    || sourceId === 'guest'
    || targetId === 'guest'
    || sourceId === targetId
  ) return result;

  const targetWeeklyKey = weeklyStorageKey(targetId);
  const sourceWeekly = [
    weeklyStorageKey(sourceId),
    ...retiredWeeklyStorageKeys(sourceId)
  ].map((key) => window.localStorage.getItem(key)).find(Boolean);
  if (sourceWeekly) {
    result.sourceFound = true;
    try {
      const sourceState = sanitizeWeeklyState(
        JSON.parse(sourceWeekly) as StoredWeeklySquadState,
        sourceId
      );
      const targetState = loadWeeklySquadState(targetId);
      const sourceForCurrentWeek = sourceState.weekKey === targetState.weekKey
        ? sourceState
        : rollWeeklySquadStateForward(sourceState, targetState.weekKey);
      saveWeeklySquadState(mergeWeeklySquadProfiles(targetState, sourceForCurrentWeek));
      if (!verifyStoredProfile(targetWeeklyKey, targetId)) {
        result.success = false;
      } else {
        result.weekly = true;
      }
    } catch {
      result.success = false;
    }
  }

  const targetPermanentKey = permanentStorageKey(targetId);
  const sourcePermanentKey = permanentStorageKey(sourceId);
  const sourcePermanentRaw = window.localStorage.getItem(sourcePermanentKey);
  if (sourcePermanentRaw) {
    result.sourceFound = true;
    try {
      JSON.parse(sourcePermanentRaw);
      const sourcePermanent = loadPermanentSquadState(sourceId);
      const targetPermanent = loadPermanentSquadState(targetId);
      savePermanentSquadState(
        mergePermanentSquadProfiles(targetPermanent, sourcePermanent)
      );
      if (!verifyStoredProfile(targetPermanentKey, targetId)) {
        result.success = false;
      } else {
        result.permanent = true;
      }
    } catch {
      result.success = false;
    }
  }

  return result;
};

const spendCoins = (state: WeeklySquadState, cost: number) => {
  const normalizedCost = Math.max(0, Math.floor(Number(cost) || 0));
  const coins = Math.max(0, Math.floor(Number(state.coins) || 0));
  const durableCampaignCoins = Math.min(
    coins,
    Math.max(0, Math.floor(Number(state.durableCampaignCoins) || 0))
  );
  const seasonalCoins = coins - durableCampaignCoins;
  const durableCoinsSpent = Math.max(0, normalizedCost - seasonalCoins);
  return {
    ...state,
    coins: Math.max(0, coins - normalizedCost),
    durableCampaignCoins: Math.max(0, durableCampaignCoins - durableCoinsSpent),
    updatedAt: nowIso()
  };
};

export const unlockSquadSlot = (state: WeeklySquadState, slot: SquadSlotId): WeeklySquadState => {
  if (state.unlockedSlots[slot]) return state;
  // The right wing is an RSC entitlement. It may only be granted by the
  // server-verified wallet purchase settlement, never by spending gameplay
  // Tokens through this off-chain progression helper.
  if (slot === 'right') return state;
  const cost = SQUAD_SLOT_UNLOCK_COST[slot];
  if (state.coins < cost) return state;
  const next = spendCoins(state, cost);
  next.unlockedSlots = { ...next.unlockedSlots, [slot]: true };
  if (slot === 'left') {
    next.ownedMiniShips = {
      ...next.ownedMiniShips,
      [FIRST_LEFT_WING_MINI_SHIP_ID]: next.ownedMiniShips[FIRST_LEFT_WING_MINI_SHIP_ID] || 1
    };
    next.equipped = { ...next.equipped, left: FIRST_LEFT_WING_MINI_SHIP_ID };
    emitSquadDomainEvent('mini_ship_awarded', {
      profileId: state.profileId,
      miniShipId: FIRST_LEFT_WING_MINI_SHIP_ID,
      source: 'left-wing-unlock'
    });
  }
  emitSquadDomainEvent('slot_unlocked', { profileId: state.profileId, slot, cost });
  return next;
};

export const purchaseMiniShip = (state: WeeklySquadState, id: MiniShipId): WeeklySquadState => {
  const entry = MINI_SHIP_BY_ID[id];
  if (!entry || state.ownedMiniShips[id] || state.coins < entry.purchaseCost) return state;
  const next = spendCoins(state, entry.purchaseCost);
  next.ownedMiniShips = { ...next.ownedMiniShips, [id]: 1 };
  emitSquadDomainEvent('mini_ship_purchased', { profileId: state.profileId, miniShipId: id, cost: entry.purchaseCost });
  return next;
};

export const getMiniShipUpgradeCost = (id: MiniShipId, level: number) => {
  const entry = MINI_SHIP_BY_ID[id];
  const currentLevel = Math.max(1, Math.min(MINI_SHIP_MAX_LEVEL - 1, Math.floor(level) || 1));
  const curveCost = MINI_SHIP_UPGRADE_COST_CURVE[currentLevel];
  const shipPremium = entry.purchaseCost * (0.55 + currentLevel * 0.15);
  return Math.round(curveCost + shipPremium);
};

export const upgradeMiniShip = (state: WeeklySquadState, id: MiniShipId): WeeklySquadState => {
  const level = state.ownedMiniShips[id] || 0;
  if (level <= 0 || level >= MINI_SHIP_MAX_LEVEL) return state;
  const cost = getMiniShipUpgradeCost(id, level);
  if (state.coins < cost) return state;
  const next = spendCoins(state, cost);
  next.ownedMiniShips = { ...next.ownedMiniShips, [id]: level + 1 };
  emitSquadDomainEvent('mini_ship_upgraded', { profileId: state.profileId, miniShipId: id, level: level + 1, cost });
  return next;
};

export const equipMiniShip = (
  state: WeeklySquadState,
  slot: SquadSlotId,
  id: MiniShipId | null
): WeeklySquadState => {
  if (!state.unlockedSlots[slot]) return state;
  if (id && !state.ownedMiniShips[id]) return state;
  const equipped = { ...state.equipped };
  if (id) {
    const otherSlot: SquadSlotId = slot === 'left' ? 'right' : 'left';
    if (equipped[otherSlot] === id) equipped[otherSlot] = null;
  }
  equipped[slot] = id;
  emitSquadDomainEvent('squad_updated', { profileId: state.profileId, slot, miniShipId: id });
  return { ...state, equipped, updatedAt: nowIso() };
};

export const getMainShipUpgradeCost = (id: MainShipUpgradeId, level: number) => (
  MAIN_SHIP_UPGRADES.find((upgrade) => upgrade.id === id)?.costs[level] ?? Number.POSITIVE_INFINITY
);

export const upgradeMainShip = (
  state: WeeklySquadState,
  shipId: PlayerShipId,
  id: MainShipUpgradeId
): WeeklySquadState => {
  const currentUpgrades = state.shipUpgrades[shipId] ?? createMainShipUpgradeLevels();
  const level = currentUpgrades[id];
  if (level >= getMainShipUpgradeMaxLevel(id)) return state;
  const cost = getMainShipUpgradeCost(id, level);
  if (!Number.isFinite(cost) || state.coins < cost) return state;
  const next = spendCoins(state, cost);
  next.shipUpgrades = {
    ...next.shipUpgrades,
    [shipId]: { ...currentUpgrades, [id]: level + 1 }
  };
  emitSquadDomainEvent('ship_upgraded', { profileId: state.profileId, shipId, upgrade: id, level: level + 1, cost });
  return next;
};

export const applySquadRunResult = (
  state: WeeklySquadState,
  result: SquadRunResult
): WeeklySquadState => {
  const earned = Math.max(0, Math.floor(result.coinsCollected || 0));
  if (earned > 0) {
    emitSquadDomainEvent('coin_earned', { profileId: state.profileId, amount: earned, source: 'run' });
  }
  emitSquadDomainEvent('run_completed', {
    profileId: state.profileId,
    score: result.score,
    enemiesDefeated: result.enemiesDefeated,
    coinsCollected: earned
  });
  return {
    ...state,
    coins: state.coins + earned,
    weeklyStats: {
      ...state.weeklyStats,
      runs: state.weeklyStats.runs + 1,
      score: Math.max(state.weeklyStats.score, Math.max(0, Math.floor(result.score || 0))),
      enemiesDefeated: state.weeklyStats.enemiesDefeated + Math.max(0, Math.floor(result.enemiesDefeated || 0)),
      coinsEarned: state.weeklyStats.coinsEarned + earned
    },
    updatedAt: nowIso()
  };
};

export const awardWeeklySquadCoins = (
  state: WeeklySquadState,
  amount: number,
  source = 'reward'
): WeeklySquadState => {
  const earned = Math.max(0, Math.floor(Number(amount) || 0));
  if (earned <= 0) return state;
  emitSquadDomainEvent('coin_earned', {
    profileId: state.profileId,
    amount: earned,
    source
  });
  return {
    ...state,
    coins: state.coins + earned,
    weeklyStats: {
      ...state.weeklyStats,
      coinsEarned: state.weeklyStats.coinsEarned + earned
    },
    updatedAt: nowIso()
  };
};

export interface CampaignRewardCreditResult {
  state: WeeklySquadState;
  creditedAmount: number;
  creditedRewardIds: string[];
}

/**
 * Credits Campaign grants exactly once for this Pilot profile. The receipt IDs
 * survive weekly rollover so a refresh between the weekly and permanent writes
 * can be reconciled without paying the same result again.
 */
export const creditCampaignRewardGrants = (
  state: WeeklySquadState,
  grants: readonly CampaignRewardGrant[]
): CampaignRewardCreditResult => {
  const credited = new Set(state.creditedCampaignRewardIds);
  const accepted = grants.filter((grant) => {
    if (!grant.id || grant.amount <= 0 || credited.has(grant.id)) return false;
    credited.add(grant.id);
    return true;
  });
  const creditedAmount = accepted.reduce((total, grant) => (
    total + Math.max(0, Math.floor(Number(grant.amount) || 0))
  ), 0);
  const durableCreditedAmount = accepted.reduce((total, grant) => (
    total + (grant.oneTime ? Math.max(0, Math.floor(Number(grant.amount) || 0)) : 0)
  ), 0);
  if (accepted.length === 0) {
    return { state, creditedAmount: 0, creditedRewardIds: [] };
  }
  emitSquadDomainEvent('coin_earned', {
    profileId: state.profileId,
    amount: creditedAmount,
    source: 'campaign',
    rewardIds: accepted.map((grant) => grant.id)
  });
  return {
    state: {
      ...state,
      coins: state.coins + creditedAmount,
      durableCampaignCoins: state.durableCampaignCoins + durableCreditedAmount,
      creditedCampaignRewardIds: Array.from(credited).slice(-1024),
      updatedAt: nowIso()
    },
    creditedAmount,
    creditedRewardIds: accepted.map((grant) => grant.id)
  };
};

export const buildRuntimeSquadLoadout = (
  state: WeeklySquadState,
  mainShipId: PlayerShipId
): RuntimeSquadLoadout => ({
  profileId: state.profileId,
  weekKey: state.weekKey,
  mainShipId,
  upgrades: { ...(state.shipUpgrades[mainShipId] ?? createMainShipUpgradeLevels()) },
  companions: (['left', 'right'] as SquadSlotId[]).flatMap((slot) => {
    const id = state.equipped[slot];
    if (!id || !state.unlockedSlots[slot]) return [];
    const entry = MINI_SHIP_BY_ID[id];
    const level = state.ownedMiniShips[id] || 1;
    return [{
      slot,
      id,
      level,
      ability: entry.ability,
      frames: entry.frames,
      fireIntervalFrames: getMiniShipFireIntervalFrames(entry.fireIntervalFrames, level),
      projectileDamage: entry.projectileDamage * getMiniShipDamageMultiplier(level),
      projectileColor: entry.projectileColor,
      volleySize: getMiniShipVolleySize(entry.ability, level)
    }];
  })
});

let miniShipTexturePreload: Promise<void> | null = null;

export const preloadMiniShipTextures = () => {
  if (!miniShipTexturePreload) {
    miniShipTexturePreload = preloadDecodedImageUrls(
      MINI_SHIP_CATALOG.flatMap((entry) => entry.frames)
    ).then(() => undefined).catch(() => {
      miniShipTexturePreload = null;
    });
  }
  return miniShipTexturePreload;
};
