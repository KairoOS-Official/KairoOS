import React from 'react';
import { LaunchOverlay } from './overlay';
import { LaunchStatus } from '../types';

interface LaunchOverlayHostProps {
  isGameRunning: boolean;
  launchStatus: LaunchStatus;
  onKillGame: () => void;
}

export const LaunchOverlayHost: React.FC<LaunchOverlayHostProps> = ({
  isGameRunning,
  launchStatus,
  onKillGame,
}) => {
  if (!isGameRunning) return null;

  return <LaunchOverlay status={launchStatus} onKillGame={onKillGame} />;
};