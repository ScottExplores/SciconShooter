/** Width of the reference phone the HUD is laid out for. */
export const LOCKED_HUD_REFERENCE_WIDTH = 390;

/**
 * In the locked arena the HUD is laid out once at phone size (390px wide) and
 * scaled to the actual arena width, so it is identical on every screen and can
 * never spill past the frame edge.
 */
export const getLockedHudScale = (stageWidth: number) =>
  Math.round((Math.max(1, stageWidth) / LOCKED_HUD_REFERENCE_WIDTH) * 1000) / 1000;
