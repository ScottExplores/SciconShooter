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
