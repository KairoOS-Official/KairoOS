import React from 'react';
import { getThemeUIComponent, ThemeUIProps } from '../themes';
import { PluginScreensaverHost } from '../components/PluginScreensaverHost';
import { Theme } from '../types';

interface ThemeHostProps extends ThemeUIProps {
  theme: Theme;
  isGameRunning: boolean;
  remotePort: number;
}

export const ThemeHost: React.FC<ThemeHostProps> = ({
  theme,
  isGameRunning,
  remotePort,
  ...themeUIProps
}) => {
  const ActiveThemeUI = getThemeUIComponent(theme);

  return (
    <>
      <ActiveThemeUI {...themeUIProps} theme={theme} isGameRunning={isGameRunning} />
      <PluginScreensaverHost isGameRunning={isGameRunning} remotePort={remotePort} />
    </>
  );
};

interface ThemeToastProps {
  show: boolean;
}

export const ThemeResetToast: React.FC<ThemeToastProps> = ({ show }) => {
  if (!show) return null;

  return (
    <div
      role="status"
      className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 px-5 py-3 rounded-2xl bg-slate-900/95 border border-emerald-500/50 shadow-2xl backdrop-blur-md text-white animate-in fade-in slide-in-from-top-4 duration-300 pointer-events-none"
    >
      <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-base border border-emerald-500/30">
        ✓
      </div>
      <div>
        <div className="font-semibold text-sm text-white flex items-center gap-2">
          Thème par défaut rétabli
          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono border border-slate-700">Suppr</span>
        </div>
        <div className="text-xs text-slate-400">Le thème officiel Kaïro OS a été appliqué avec succès.</div>
      </div>
    </div>
  );
};