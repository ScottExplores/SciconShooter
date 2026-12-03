export const CORNER_AMBUSH_RAM_MIN_WARNING_SECONDS = 0.8;
export const CORNER_AMBUSH_RAM_MAX_WARNING_SECONDS = 2.5;
export const CORNER_AMBUSH_RAM_MIN_LIVE_SECONDS = 0.45;
export const CORNER_AMBUSH_RAM_MAX_LIVE_SECONDS = 1.4;

export type CornerAmbushRamSide =
  | 'lower-left'
  | 'lower-right'
  | 'mid-left'
  | 'mid-right';

export interface CornerAmbushRamLock {
  side: CornerAmbushRamSide;
  sequence: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  exitX: number;
  exitY: number;
  angleRadians: number;
  /** Art rotation while warning and charging (nose along the lane by default). */
  bankRadians: number;
  /** True when the arena-wide body uses the narrow-arena side sweep. */
  sideSweep: boolean;
  /** Vertical centre and height of the warned sweep band (side sweep only). */
  laneCenterY: number;
  laneHeight: number;
}

/**
 * When the boss is at least this share of the arena width, a corner-to-player
 * diagonal leaves no gap anywhere (Umbra is 382 of 390 px on a phone). Those
 * bosses use a side sweep instead.
 */
export const CORNER_AMBUSH_RAM_SIDE_SWEEP_WIDTH_RATIO = 0.6;
/** Side-sweep nose tilt into the travel direction (about 3.5 degrees). */
export const CORNER_AMBUSH_RAM_SIDE_SWEEP_TILT_RADIANS = 0.06;
/**
 * The side sweep crosses a full arena plus two body widths, so its live window
 * is stretched to keep the leading edge readable as it enters.
 */
export const CORNER_AMBUSH_RAM_SIDE_SWEEP_DURATION_SCALE = 1.5;
/** Share of the body width that stays off-screen during the warning. */
export const CORNER_AMBUSH_RAM_SIDE_SWEEP_OFFSCREEN_RATIO = 0.75;

export interface CornerAmbushRamLockInput {
  sequence: number;
  arenaWidth: number;
  arenaHeight: number;
  bossWidth: number;
  bossHeight: number;
  playerCenterX: number;
  playerCenterY: number;
  mobileProfile: boolean;
  /**
   * Opaque body footprint in unrotated art space, relative to the sprite box
   * centre (from the boss collision mask). Only the side sweep uses it.
   */
  bodyCenterOffsetY?: number;
  bodyWidth?: number;
  bodyHeight?: number;
}

const clamp = (value: number, minimum: number, maximum: number) => (
  Math.max(minimum, Math.min(maximum, value))
);

export const resolveCornerAmbushRamSide = (sequence: number): CornerAmbushRamSide => (
  ([
    'lower-left',
    'lower-right',
    'mid-left',
    'mid-right'
  ] as const)[Math.abs(Math.floor(Number.isFinite(sequence) ? sequence : 0)) % 4]
);

/**
 * Resolves the entire charge lane at warning time. The boss starts in a lower
 * corner, crosses the locked player position, and exits beyond the opposite
 * upper boundary. Player movement after the warning never bends the charge.
 */
export const resolveCornerAmbushRamLock = (
  input: CornerAmbushRamLockInput
): CornerAmbushRamLock => {
  const arenaWidth = Math.max(1, Number(input.arenaWidth) || 1);
  const arenaHeight = Math.max(1, Number(input.arenaHeight) || 1);
  const bossWidth = clamp(Number(input.bossWidth) || 1, 1, arenaWidth);
  const bossHeight = clamp(Number(input.bossHeight) || 1, 1, arenaHeight);
  const sequence = Math.max(0, Math.floor(Number(input.sequence) || 0));
  const side = resolveCornerAmbushRamSide(sequence);
  const leftEntry = side === 'lower-left' || side === 'mid-left';
  if (bossWidth >= arenaWidth * CORNER_AMBUSH_RAM_SIDE_SWEEP_WIDTH_RATIO) {
    return resolveCornerAmbushSideSweep(input, {
      arenaWidth,
      arenaHeight,
      bossWidth,
      bossHeight,
      sequence,
      side,
      leftEntry
    });
  }
  const middleEntry = side === 'mid-left' || side === 'mid-right';
  const sideMargin = Math.max(input.mobileProfile ? 8 : 18, arenaWidth * 0.025);
  const startX = leftEntry
    ? sideMargin
    : Math.max(sideMargin, arenaWidth - bossWidth - sideMargin);
  const startY = middleEntry
    ? clamp(
        arenaHeight * (input.mobileProfile ? 0.48 : 0.44) - bossHeight / 2,
        sideMargin,
        Math.max(sideMargin, arenaHeight - bossHeight - sideMargin)
      )
    : clamp(
        Math.max(
          arenaHeight * 0.62,
          arenaHeight - bossHeight * (input.mobileProfile ? 0.72 : 0.78)
        ),
        0,
        Math.max(0, arenaHeight - bossHeight)
      );
  const targetMargin = Math.max(input.mobileProfile ? 28 : 42, arenaWidth * 0.045);
  const targetX = clamp(
    Number(input.playerCenterX) || arenaWidth / 2,
    Math.min(targetMargin, arenaWidth / 2),
    Math.max(arenaWidth / 2, arenaWidth - targetMargin)
  );
  const targetY = clamp(
    Number(input.playerCenterY) || arenaHeight * 0.76,
    Math.min(arenaHeight * 0.38, arenaHeight / 2),
    Math.max(arenaHeight / 2, arenaHeight - Math.max(30, targetMargin))
  );
  const startCenterX = startX + bossWidth / 2;
  const startCenterY = startY + bossHeight / 2;
  const deltaX = targetX - startCenterX;
  const deltaY = targetY - startCenterY;
  const targetDistance = Math.max(1, Math.hypot(deltaX, deltaY));
  const directionX = deltaX / targetDistance;
  const directionY = deltaY / targetDistance;
  const travelDistance = Math.hypot(arenaWidth, arenaHeight) * 1.35;
  const exitCenterX = startCenterX + directionX * travelDistance;
  const exitCenterY = startCenterY + directionY * travelDistance;

  return {
    side,
    sequence,
    startX,
    startY,
    targetX,
    targetY,
    exitX: exitCenterX - bossWidth / 2,
    exitY: exitCenterY - bossHeight / 2,
    angleRadians: Math.atan2(directionY, directionX),
    bankRadians: Math.atan2(directionY, directionX) - Math.PI / 2,
    sideSweep: false,
    laneCenterY: startCenterY,
    laneHeight: bossHeight
  };
};

/**
 * Narrow-arena side sweep. A body as wide as the arena cannot leave a gap on a
 * corner diagonal, so it waits mostly off-screen at the warned player's height
 * and sweeps straight across, nose tilted slightly into the lane. The band it
 * covers is a fixed horizontal strip, so leaving it vertically is always a dodge.
 */
const resolveCornerAmbushSideSweep = (
  input: CornerAmbushRamLockInput,
  resolved: {
    arenaWidth: number;
    arenaHeight: number;
    bossWidth: number;
    bossHeight: number;
    sequence: number;
    side: CornerAmbushRamSide;
    leftEntry: boolean;
  }
): CornerAmbushRamLock => {
  const { arenaWidth, arenaHeight, bossWidth, bossHeight, sequence, side, leftEntry } = resolved;
  const bank = (leftEntry ? -1 : 1) * CORNER_AMBUSH_RAM_SIDE_SWEEP_TILT_RADIANS;
  const bodyWidth = clamp(Number(input.bodyWidth) || bossWidth, 1, bossWidth);
  const bodyHeight = clamp(Number(input.bodyHeight) || bossHeight, 1, bossHeight);
  const bodyOffsetY = Number.isFinite(input.bodyCenterOffsetY) ? Number(input.bodyCenterOffsetY) : 0;
  const laneHeight = Math.abs(Math.sin(bank)) * bodyWidth + Math.abs(Math.cos(bank)) * bodyHeight;
  const targetMargin = Math.max(input.mobileProfile ? 28 : 42, arenaWidth * 0.045);
  const targetX = clamp(
    Number(input.playerCenterX) || arenaWidth / 2,
    Math.min(targetMargin, arenaWidth / 2),
    Math.max(arenaWidth / 2, arenaWidth - targetMargin)
  );
  const targetY = clamp(
    Number(input.playerCenterY) || arenaHeight * 0.76,
    Math.min(arenaHeight * 0.38, arenaHeight / 2),
    Math.max(arenaHeight / 2, arenaHeight - Math.max(30, targetMargin))
  );
  // Rotating the art moves the opaque centre; aim that centre at the lock.
  const rotatedOffsetY = bodyOffsetY * Math.cos(bank);
  const startY = targetY - rotatedOffsetY - bossHeight / 2;
  const offscreen = bossWidth * CORNER_AMBUSH_RAM_SIDE_SWEEP_OFFSCREEN_RATIO;
  const startX = leftEntry ? -offscreen : arenaWidth - bossWidth + offscreen;
  const travel = arenaWidth + bossWidth * 2;
  const exitX = leftEntry ? startX + travel : startX - travel;
  return {
    side,
    sequence,
    startX,
    startY,
    targetX,
    targetY,
    exitX,
    exitY: startY,
    angleRadians: leftEntry ? 0 : Math.PI,
    bankRadians: bank,
    sideSweep: true,
    laneCenterY: targetY,
    laneHeight
  };
};

/** Fast launch with a short readable acceleration before full speed. */
export const sampleCornerAmbushRamProgress = (progress: number) => {
  const t = clamp(Number(progress) || 0, 0, 1);
  return t < 0.28
    ? 0.5 * Math.pow(t / 0.28, 2) * 0.28
    : 0.14 + (t - 0.28) / 0.72 * 0.86;
};
