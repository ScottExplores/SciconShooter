import React from 'react';
import GameCanvas, { type GameCanvasProps } from './GameCanvas';
import UIOverlay, { type UIOverlayProps } from './UIOverlay';
import './game-stage.css';
import { getLockedHudScale } from './lockedHudScale';

export { preloadGameplayAssets } from './GameCanvas';

export interface GameStageProps {
  canvas: GameCanvasProps;
  hud?: false | Omit<UIOverlayProps, 'stats'>;
  resumeCountdown?: number | null;
  className?: string;
  /**
   * Keep the flight area phone-shaped on every screen. Wide windows get dark
   * side bars instead of a wider arena, so desktop and landscape players never
   * see more of the field (or sit beside oversized bosses) than phone players.
   */
  lockPhoneAspect?: boolean;
}

const GameStage: React.FC<GameStageProps> = ({
  canvas,
  hud = false,
  resumeCountdown = null,
  className = '',
  lockPhoneAspect = false
}) => {
  const stageRef = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const node = stageRef.current;
    if (!lockPhoneAspect || !node) return undefined;
    const apply = () => {
      const width = node.clientWidth;
      if (width > 0) node.style.setProperty('--scicon-hud-scale', String(getLockedHudScale(width)));
    };
    apply();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(apply);
    observer.observe(node);
    return () => observer.disconnect();
  }, [lockPhoneAspect]);
  const stageClassName = `scicon-game-stage${lockPhoneAspect ? ' scicon-game-stage--locked' : ''} ${className}`.trim();
  const stage = (
  <div ref={stageRef} className={stageClassName}>
    <GameCanvas {...canvas} />
    {hud ? <UIOverlay {...hud} stats={canvas.stats} /> : null}
    {resumeCountdown !== null ? (
      <div
        className="scicon-resume-countdown"
        role="status"
        aria-live="assertive"
        aria-atomic="true"
        aria-label={`Mission resumes in ${resumeCountdown}`}
      >
        <span className="scicon-resume-countdown__label" aria-hidden="true">Resuming in</span>
        <strong
          key={resumeCountdown}
          className="scicon-resume-countdown__number arcade-font"
          aria-hidden="true"
        >
          {resumeCountdown}
        </strong>
      </div>
    ) : null}
  </div>
  );
  return lockPhoneAspect
    ? <div className="scicon-game-stage-lock" data-testid="locked-playfield">{stage}</div>
    : stage;
};

export default GameStage;
