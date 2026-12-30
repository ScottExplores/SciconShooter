const clampMiniShipLevel = (level: number) => Math.max(1, Math.min(5, Math.floor(Number(level) || 1)));

/** Every level improves damage, with an extra capstone bump at level five. */
export const getMiniShipDamageMultiplier = (level: number) => {
  const safeLevel = clampMiniShipLevel(level);
  // Level 4 is the usual Campaign spend around the first fire-rate tier step.
  // The extra bump keeps that support choice close to the same coins spent on
  // the main gun, without changing pickup power-ups.
  return 1 + ((safeLevel - 1) * 0.30) + (safeLevel >= 4 ? 0.22 : 0) + (safeLevel >= 5 ? 0.12 : 0);
};

/**
 * Boss and mini-boss hulls take extra support damage. Level 4 is the usual
 * Campaign spend, so that step is the one that makes a support a real upgrade
 * over the same ship flying alone. Wave enemies keep the ordinary curve.
 */
export const getMiniShipBossDamageMultiplier = (level: number) => {
  const safeLevel = clampMiniShipLevel(level);
  return safeLevel >= 4 ? 1.32 : 1.1;
};

/**
 * Level-4 M25 Helios fights were slower with a support than solo, except
 * Nebula Tern. These scales sit on top of the shared boss multiplier so each
 * level-4 support lands in a tight band at or under the solo clear time.
 */
const LEVEL4_BOSS_ABILITY_SCALE: Readonly<Record<string, number>> = Object.freeze({
  'pulse-cannon': 1.36,
  'spread-cycle': 1.48,
  'piercing-laser': 1.48,
  'coin-magnet': 1.16,
  'twin-burst': 1.64,
  'homing-missile': 1.68,
  'targeting-laser': 1.5,
  'prism-fan': 1.12,
  'heavy-cannon': 1.4,
  'nova-volley': 0.84
});

/**
 * Level 5 adds its own volley and damage step, so it cannot reuse the
 * level-4 boss scales. These values keep the M60 support clear times in one
 * band, each still faster than the same fight flown solo.
 */
const LEVEL5_BOSS_ABILITY_SCALE: Readonly<Record<string, number>> = Object.freeze({
  'pulse-cannon': 1.22,
  'spread-cycle': 1.42,
  'piercing-laser': 1.28,
  'coin-magnet': 1.24,
  'twin-burst': 1.58,
  'homing-missile': 2.12,
  'targeting-laser': 1.46,
  'prism-fan': 1.24,
  'heavy-cannon': 1.26,
  'nova-volley': 0.98
});

export const getMiniShipBossAbilityScale = (level: number, ability: string | undefined) => {
  const safeLevel = clampMiniShipLevel(level);
  if (safeLevel < 4 || !ability) return 1;
  if (safeLevel >= 5) return LEVEL5_BOSS_ABILITY_SCALE[ability] ?? 1;
  return LEVEL4_BOSS_ABILITY_SCALE[ability] ?? 1;
};

/** Archive Beetle keeps its reduced wave missiles and hits single targets harder. */
export const ARCHIVE_BEETLE_BOSS_DAMAGE_MULTIPLIER = 1.24;

/** Cadence improves at every level while retaining a safe mobile-friendly floor. */
export const getMiniShipFireIntervalFrames = (baseIntervalFrames: number, level: number) => {
  const safeLevel = clampMiniShipLevel(level);
  const capstoneCadenceBonus = safeLevel >= 5 ? 2 : 0;
  return Math.max(18, Math.round(baseIntervalFrames) - ((safeLevel - 1) * 3) - capstoneCadenceBonus);
};

/**
 * Role-specific projectile milestones make levels three and five immediately
 * visible without replacing each mini ship's combat identity.
 */
export const getMiniShipVolleySize = (ability: string, level: number) => {
  const safeLevel = clampMiniShipLevel(level);
  switch (ability) {
    case 'prism-fan':
      return safeLevel >= 5 ? 7 : safeLevel >= 3 ? 5 : 3;
    case 'nova-volley':
      return safeLevel >= 5 ? 9 : safeLevel >= 3 ? 7 : 5;
    case 'twin-burst':
      return safeLevel >= 5 ? 4 : safeLevel >= 3 ? 3 : 2;
    case 'coin-magnet':
    case 'homing-missile':
      return safeLevel >= 4 ? 2 : 1;
    case 'heavy-cannon':
      return safeLevel >= 5 ? 2 : 1;
    case 'pulse-cannon':
    case 'spread-cycle':
    case 'piercing-laser':
    case 'targeting-laser':
      return safeLevel >= 5 ? 3 : safeLevel >= 3 ? 2 : 1;
    default:
      return 1;
  }
};
