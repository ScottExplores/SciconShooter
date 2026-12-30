import type { BossEvent, BossTimelineConfig } from '../../../game-config/types';

/**
 * Campaign boss pacing layer.
 *
 * Authored boss content (campaign.json) stays the source of art, weapons,
 * phases and attack vocabulary. This table only retunes *pressure* for the
 * Campaign difficulty curve: body health, attack tempo, timeline spacing,
 * projectile counts/speeds and telegraph length. It is keyed by the exact
 * Campaign event id, so Weekly Run bosses (re-identified per stage) and lab
 * previews are never affected.
 *
 * Measured by the headless bot harness (scripted dodger + PPO reference); see
 * artifacts/campaign-balance/final-boss-matrix.json and the balance tests.
 */
export interface CampaignBossPacing {
  /** Multiplies body health. */
  readonly health?: number;
  /** Multiplies destructible component health (armor, cannons). */
  readonly componentHealth?: number;
  /**
   * Multiplies the bespoke runtime cadence (Gatekeeper Prime, Paywall).
   * Below 1 spaces attacks out; minimum warning windows are kept.
   */
  readonly attackTempo?: number;
  /** Stretches every timeline clip start, duration and repeat interval. */
  readonly timelineStretch?: number;
  /** Multiplies projectile counts on timeline clips. */
  readonly projectileCount?: number;
  /** Multiplies stream shot intervals (frames) on timeline clips. */
  readonly shotInterval?: number;
  /** Multiplies weapon projectile speed and timeline attack projectile speed scale. */
  readonly projectileSpeed?: number;
  /** Multiplies telegraph warning seconds on timeline clips. */
  readonly warning?: number;
  /**
   * Extra projectile-count scale on the taller 390x844 phone, where late
   * barrages stay on screen longer than on the 333x720 arena.
   */
  readonly tallPhoneProjectileCount?: number;
}

/**
 * Campaign commanders carry their full projectile budget in campaign.json.
 * Mission 59/60 route-B commanders use `*-route-b-*` ids rather than the
 * `*-major-boss` suffix, which previously let the ambient Mission multiplier
 * (~2.5x at M59/M60) inflate their damage, projectile speed and cadence.
 */
export const isAuthoredCampaignCommanderEventId = (eventId: unknown) => {
  const id = String(eventId ?? '');
  return id.endsWith('-major-boss') || /^stage-[a-z0-9-]+-route-b-[a-z0-9-]+$/.test(id);
};

export const CAMPAIGN_BOSS_ATTACK_TEMPO_MIN = 0.4;
export const CAMPAIGN_BOSS_ATTACK_TEMPO_MAX = 1.35;

export const clampBossAttackTempo = (value: unknown) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return 1;
  return Math.min(CAMPAIGN_BOSS_ATTACK_TEMPO_MAX, Math.max(CAMPAIGN_BOSS_ATTACK_TEMPO_MIN, numeric));
};

/**
 * Dec 2026 difficulty-curve pass. Before it, early commanders were the
 * hardest fights in the Campaign (the scripted pilot lost every M5-M30 run
 * while clearing M35/M45). Values are multipliers on the authored event.
 * M45 Gloamforge Mantis is eased off the late-curve peak so M50-M60 can
 * step up behind it.
 */
export const CAMPAIGN_BOSS_PACING: Readonly<Record<string, CampaignBossPacing>> = Object.freeze({
  // M5/M10/M20/M25 carry cannons. Every cannon hit also comes off the boss
  // bar (20% of boss health per cannon), so their hulls were raised to keep
  // fight length. M5 and M10 run about 25-35s with a half-health change
  // (Gatekeeper's sweep phase, Paywall's helmet pop), so their attacks are
  // spaced out to keep the same difficulty over the longer fight.
  // M5 GATEKEEPER PRIME
  'stage-bastion-protocol-major-boss': { health: 0.39, attackTempo: 0.4, projectileCount: 0.75, projectileSpeed: 0.9 },
  // M10 Paywall Decimator
  'stage-null-sector-major-boss': { health: 0.25, attackTempo: 0.4, projectileSpeed: 0.62 },
  // M15 Prism Moth Broodkeeper
  'stage-ion-citadel-major-boss': { health: 0.5, timelineStretch: 1.25, projectileCount: 0.9 },
  // M20 Frontier Crownclaw
  'stage-terminus-ascendant-major-boss': { health: 0.33, timelineStretch: 1.8, warning: 1.5, projectileCount: 0.5, projectileSpeed: 0.85 },
  // M25 Helios Clawcarrier. Cannon hits also count against the boss bar, so
  // the hull carries more health and the cannons fire a little more often to
  // keep the fight as long and as hard as before.
  'stage-prism-expanse-commander-major-boss': { health: 0.64, timelineStretch: 1.6, projectileCount: 0.7, shotInterval: 1.3, tallPhoneProjectileCount: 0.82 },
  // M30 Nullwake Revenant
  'stage-rail-meridian-commander-major-boss': { health: 0.33 },
  // M35 Meridian Harrower
  'stage-singularity-reach-commander-major-boss': { health: 0.8 },
  // M40 Aurora Oculus. The gap-ring finale is spaced and warned so a Heroic
  // hull does not die on the same late beat at 333x720.
  'stage-gyroscope-array-commander-major-boss': { health: 0.74, timelineStretch: 1.24, projectileCount: 0.9, warning: 1.18, tallPhoneProjectileCount: 0.86 },
  // M45 Gloamforge Mantis. Eased off the damage peak so later bosses can step up.
  'stage-hammerhead-line-commander-major-boss': { health: 0.96, timelineStretch: 1.04, projectileCount: 1.12, warning: 1.06, tallPhoneProjectileCount: 0.8 },
  // M50 Umbra Needlewing
  // Umbra keeps its authored rhythm (its blackout/charge beats must not idle),
  // so it is paced by body health and shard density only. With the corner ram
  // a telegraphed, dodgeable side sweep on phone-width arenas, the fight's
  // pressure comes from a longer body and denser shards so it sits between
  // M45 and the route-B finale. Shard density saturates near 1.4-1.6.
  'stage-crownclaw-frontier-commander-major-boss': { health: 0.61, projectileCount: 1.26, tallPhoneProjectileCount: 1.16 },
  // M59 Cinderjaw Siege Beetle. A little more hull and shot density than the
  // previous phone pass, without closing the desktop fight.
  'stage-hammerhead-line-route-b-cinderjaw': { health: 0.49, projectileCount: 0.92, shotInterval: 1.06, tallPhoneProjectileCount: 0.86 },
  // M60 Vesperglass Mothmother. The tall phone keeps the finale thin enough
  // for Medium and Heroic; the shorter arena carries a denser authored volley.
  'stage-crownclaw-frontier-route-b-vesperglass': { health: 0.45, timelineStretch: 1.12, projectileCount: 0.92, shotInterval: 1.12, projectileSpeed: 0.92, tallPhoneProjectileCount: 0.73 }
});

let activePacingTable: Readonly<Record<string, CampaignBossPacing>> = CAMPAIGN_BOSS_PACING;

/**
 * Balance-tooling hook: lets the headless harness evaluate candidate tables
 * through the real engine. Gameplay code never calls this.
 */
export const setCampaignBossPacingTableForTools = (
  table?: Readonly<Record<string, CampaignBossPacing>>
) => {
  activePacingTable = table ?? CAMPAIGN_BOSS_PACING;
};

export const getCampaignBossPacing = (eventId: string) => activePacingTable[eventId];

const NON_ATTACK_PRIMITIVES = new Set(['telegraph', 'effect-cue', 'camera-cue']);
const round3 = (value: number) => Math.round(value * 1000) / 1000;

const scaleTimeline = (
  timeline: BossTimelineConfig,
  pacing: CampaignBossPacing
): BossTimelineConfig => {
  const stretch = pacing.timelineStretch ?? 1;
  const clips = timeline.clips.map((clip) => {
    // Spacing stretches; damaging windows keep their authored length so a
    // slower boss never holds a beam or stream on screen longer.
    const presentation = NON_ATTACK_PRIMITIVES.has(clip.primitiveId);
    let durationSeconds = clip.durationSeconds * (presentation ? stretch : 1);
    let startSeconds = clip.startSeconds * stretch;
    const parameters = clip.parameters ? { ...clip.parameters } : undefined;
    if (parameters) {
      if (parameters.warningSeconds !== undefined) {
        const stretched = parameters.warningSeconds * (presentation ? stretch : 1);
        const warned = stretched * (pacing.warning ?? 1);
        // Longer warnings open earlier so they still end as the attack lands.
        const added = Math.min(warned - stretched, presentation ? startSeconds : 0);
        durationSeconds += added;
        if (presentation) startSeconds -= added;
        parameters.warningSeconds = round3(stretched + added);
      }
      if (pacing.projectileCount !== undefined && parameters.projectileCount !== undefined) {
        parameters.projectileCount = Math.max(1, Math.round(parameters.projectileCount * pacing.projectileCount));
      }
      if (pacing.shotInterval !== undefined && parameters.shotIntervalFrames !== undefined) {
        parameters.shotIntervalFrames = Math.max(1, Math.round(parameters.shotIntervalFrames * pacing.shotInterval));
      }
      if (pacing.projectileSpeed !== undefined && !NON_ATTACK_PRIMITIVES.has(clip.primitiveId)) {
        parameters.projectileSpeedScale = round3((parameters.projectileSpeedScale ?? 1) * pacing.projectileSpeed);
      }
    }
    return {
      ...clip,
      startSeconds: round3(startSeconds),
      durationSeconds: round3(durationSeconds),
      ...(clip.repeat ? {
        repeat: { ...clip.repeat, intervalSeconds: round3(clip.repeat.intervalSeconds * stretch) }
      } : {}),
      ...(parameters ? { parameters } : {})
    };
  });
  return {
    ...timeline,
    durationSeconds: round3(timeline.durationSeconds * stretch),
    clips
  };
};

/** Pure: returns a paced copy of a boss event (or the same event when untuned). */
export const applyCampaignBossPacing = <T extends BossEvent>(
  event: T,
  pacing: CampaignBossPacing | undefined = getCampaignBossPacing(event.id),
  tallPhone = false
): T => {
  if (!pacing) return event;
  const health = pacing.health ?? 1;
  const resolved = tallPhone && pacing.tallPhoneProjectileCount !== undefined
    ? {
      ...pacing,
      projectileCount: (pacing.projectileCount ?? 1) * pacing.tallPhoneProjectileCount
    }
    : pacing;
  pacing = resolved;
  const componentScale = pacing.componentHealth ?? health;
  const tempo = (event as { attackTempoMultiplier?: number }).attackTempoMultiplier;
  return {
    ...event,
    health: Math.max(1, Math.round(event.health * health)),
    ...(event.componentHealth ? {
      componentHealth: Object.fromEntries(Object.entries(event.componentHealth).map(
        ([componentId, value]) => [componentId, Math.max(1, Math.round(Number(value) * componentScale))]
      )) as T['componentHealth']
    } : {}),
    ...(pacing.attackTempo !== undefined ? {
      attackTempoMultiplier: clampBossAttackTempo((Number(tempo) || 1) * pacing.attackTempo)
    } : {}),
    ...(pacing.projectileSpeed !== undefined && event.weapons ? {
      weapons: event.weapons.map((weapon) => ({
        ...weapon,
        projectileSpeed: round3(weapon.projectileSpeed * (pacing.projectileSpeed ?? 1))
      }))
    } : {}),
    ...(event.timeline ? { timeline: scaleTimeline(event.timeline, pacing) } : {})
  };
};
