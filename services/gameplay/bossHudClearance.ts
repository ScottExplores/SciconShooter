/** Phone boss-health frame sits at y=78. Keep combat hulls below its lower edge. */
export const getPhoneBossHudClearanceY = (width: number) => {
  if (width >= 520) return 0;
  const frameWidth = Math.min(
    Math.min(Math.max(width * 0.76, 210), 342),
    Math.max(180, width - 20)
  );
  const frameHeight = frameWidth * (143 / 737);
  return Math.ceil(78 + frameHeight * 0.5 + 10);
};

export const getBossCombatEntranceY = (width: number, height: number) => (
  Math.max(
    Math.max(72, Math.min(height * 0.13, 116)),
    getPhoneBossHudClearanceY(width)
  )
);
