import { useEffect } from 'react';
import { AppSettings } from '../types/app';

interface UseThemeSyncProps {
  settings: AppSettings;
  sortBy: string;
  setSortBy: (sort: string) => void;
  appMode: string;
  lockKiosk: () => void;
  autoKiosk: boolean;
}

export function useThemeSync({
  settings,
  sortBy,
  setSortBy,
  appMode,
  lockKiosk,
  autoKiosk,
}: UseThemeSyncProps) {
  useEffect(() => {
    if (settings.default_sort && settings.default_sort !== sortBy) {
      setSortBy(settings.default_sort);
    }
  }, [settings.default_sort, setSortBy, sortBy]);

  useEffect(() => {
    if (autoKiosk && appMode !== 'kiosk') {
      lockKiosk();
    }
  }, [autoKiosk, appMode, lockKiosk]);
}