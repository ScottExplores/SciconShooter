/** Orbitron bold is wide, and the renderer adds 1px of letter-spacing. Estimate high so the clamp stays inside the screen. */
const FLOATING_LABEL_EM_WIDTH = 0.92;
const FLOATING_LABEL_LETTER_SPACING = 1;

export const FLOATING_LABEL_SAFE_INSET = 8;

/** Phone side controls cover the playfield edges. Mission banners shrink until the centered text clears those buttons. */
export const missionBannerSafeInset = (viewportWidth: number) => {
  if (!Number.isFinite(viewportWidth) || viewportWidth >= 520) return FLOATING_LABEL_SAFE_INSET;
  return Math.max(FLOATING_LABEL_SAFE_INSET, Math.ceil(viewportWidth * 0.18));
};

export const estimateFloatingLabelWidth = (text: string, fontSize: number) => {
  const letters = Array.from(text).length;
  if (letters <= 0 || fontSize <= 0) return 0;
  return letters * fontSize * FLOATING_LABEL_EM_WIDTH + Math.max(0, letters - 1) * FLOATING_LABEL_LETTER_SPACING;
};

export const fitFloatingLabelFontSize = (
  text: string,
  fontSize: number,
  viewportWidth: number,
  inset = FLOATING_LABEL_SAFE_INSET
) => {
  if (!Number.isFinite(fontSize) || fontSize <= 0) return fontSize;
  let safeInset = inset === FLOATING_LABEL_SAFE_INSET ? missionBannerSafeInset(viewportWidth) : inset;
  if (!Number.isFinite(viewportWidth) || viewportWidth <= safeInset * 2) return fontSize;
  // A very long banner cannot stay readable inside the phone-control inset.
  // Keep the screen-edge inset for that case so the words stay on screen.
  if (
    inset === FLOATING_LABEL_SAFE_INSET
    && safeInset > FLOATING_LABEL_SAFE_INSET
    && estimateFloatingLabelWidth(text, 12) > viewportWidth - safeInset * 2
  ) {
    safeInset = FLOATING_LABEL_SAFE_INSET;
  }
  const available = viewportWidth - safeInset * 2;
  let fitted = fontSize;
  while (fitted > 8 && estimateFloatingLabelWidth(text, fitted) > available) fitted -= 1;
  return fitted;
};

export const clampFloatingLabelCenter = (
  centerX: number,
  text: string,
  fontSize: number,
  viewportWidth: number,
  inset = FLOATING_LABEL_SAFE_INSET
) => {
  if (!Number.isFinite(centerX)) return 0;
  if (!Number.isFinite(viewportWidth) || viewportWidth <= inset * 2) return centerX;
  const labelWidth = estimateFloatingLabelWidth(text, fontSize);
  if (labelWidth >= viewportWidth - inset * 2) return viewportWidth / 2;
  const half = labelWidth / 2;
  const minCenter = inset + half;
  const maxCenter = viewportWidth - inset - half;
  return Math.max(minCenter, Math.min(maxCenter, centerX));
};
