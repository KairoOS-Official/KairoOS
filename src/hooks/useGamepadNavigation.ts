import { useMemo, Dispatch, SetStateAction } from 'react';
import { Game } from '../types';

type TabType = 'overview' | 'screenshots' | 'media' | 'history' | 'emulator';
const TABS: TabType[] = ['overview', 'screenshots', 'media', 'history', 'emulator'];

interface UseGamepadNavigationProps {
  filteredAndSortedGames: Game[];
  focusedIndex: number;
  setFocusedIndex: Dispatch<SetStateAction<number>>;
  selectedGameForDetails: Game | null;
  setSelectedGameForDetails: Dispatch<SetStateAction<Game | null>>;
  setGameDetailsTab: Dispatch<SetStateAction<TabType>>;
  scannerOpen: boolean;
  settingsOpen: boolean;
  addGameOpen: boolean;
  gamepadSettingsOpen: boolean;
  kioskUnlockOpen: boolean;
  franchiseOrganizerGame: Game | null;
  setFranchiseOrganizerGame: Dispatch<SetStateAction<Game | null>>;
  isGameRunning: boolean;
  isKiosk: boolean;
  gameSelectAction: string;
  categoryList: string[];
  setSelectedCategory: Dispatch<SetStateAction<string>>;
  launch: (game: Game) => void;
  kill: () => void;
  toggleFavorite: (game: Game) => void;
  onOpenDetails: (game: Game) => void;
  setScannerOpen: Dispatch<SetStateAction<boolean>>;
  setSettingsOpen: Dispatch<SetStateAction<boolean>>;
  setAddGameOpen: Dispatch<SetStateAction<boolean>>;
  setGamepadSettingsOpen: Dispatch<SetStateAction<boolean>>;
  setKioskUnlockOpen: Dispatch<SetStateAction<boolean>>;
}

export function useGamepadNavigation({
  filteredAndSortedGames,
  focusedIndex,
  setFocusedIndex,
  selectedGameForDetails,
  setSelectedGameForDetails,
  setGameDetailsTab,
  scannerOpen,
  settingsOpen,
  addGameOpen,
  gamepadSettingsOpen,
  kioskUnlockOpen,
  franchiseOrganizerGame,
  setFranchiseOrganizerGame,
  isGameRunning,
  isKiosk,
  gameSelectAction,
  categoryList,
  setSelectedCategory,
  launch,
  kill,
  toggleFavorite,
  onOpenDetails,
  setScannerOpen,
  setSettingsOpen,
  setAddGameOpen,
  setGamepadSettingsOpen,
  setKioskUnlockOpen,
}: UseGamepadNavigationProps) {
  const gamepadActions = useMemo(
    () => ({
      onNavigate: (dir: 'up' | 'down' | 'left' | 'right') => {
        if (selectedGameForDetails) {
          if (dir === 'right') {
            setGameDetailsTab((curr) => {
              const idx = TABS.indexOf(curr);
              return TABS[(idx + 1) % TABS.length];
            });
          } else if (dir === 'left') {
            setGameDetailsTab((curr) => {
              const idx = TABS.indexOf(curr);
              return TABS[(idx - 1 + TABS.length) % TABS.length];
            });
          }
          return;
        }

        if (
          scannerOpen ||
          settingsOpen ||
          addGameOpen ||
          gamepadSettingsOpen ||
          kioskUnlockOpen ||
          franchiseOrganizerGame ||
          isGameRunning
        )
          return;

        setFocusedIndex((prev) => {
          if (filteredAndSortedGames.length === 0) return 0;
          let next = prev;
          if (dir === 'right') next = Math.min(prev + 1, filteredAndSortedGames.length - 1);
          if (dir === 'left') next = Math.max(prev - 1, 0);
          if (dir === 'down') next = Math.min(prev + 4, filteredAndSortedGames.length - 1);
          if (dir === 'up') next = Math.max(prev - 4, 0);
          return next;
        });
      },
      onConfirm: () => {
        if (selectedGameForDetails) {
          launch(selectedGameForDetails);
          setSelectedGameForDetails(null);
        } else if (
          !scannerOpen &&
          !settingsOpen &&
          !addGameOpen &&
          !gamepadSettingsOpen &&
          !kioskUnlockOpen &&
          !franchiseOrganizerGame &&
          !isGameRunning &&
          filteredAndSortedGames[focusedIndex]
        ) {
          const game = filteredAndSortedGames[focusedIndex];
          if (gameSelectAction === 'launch') {
            launch(game);
          } else {
            onOpenDetails(game);
          }
        }
      },
      onBack: () => {
        if (selectedGameForDetails) setSelectedGameForDetails(null);
        else if (scannerOpen) setScannerOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (addGameOpen) setAddGameOpen(false);
        else if (gamepadSettingsOpen) setGamepadSettingsOpen(false);
        else if (kioskUnlockOpen) setKioskUnlockOpen(false);
        else if (franchiseOrganizerGame) setFranchiseOrganizerGame(null);
      },
      onToggleFavorite: () => {
        if (isKiosk) return;
        const target = selectedGameForDetails || filteredAndSortedGames[focusedIndex];
        if (target) toggleFavorite(target);
      },
      onDetails: () => {
        if (selectedGameForDetails) {
          setGameDetailsTab((curr) => (curr === 'emulator' ? 'overview' : 'emulator'));
          return;
        }
        if (
          !scannerOpen &&
          !settingsOpen &&
          !addGameOpen &&
          !gamepadSettingsOpen &&
          !kioskUnlockOpen &&
          filteredAndSortedGames[focusedIndex]
        ) {
          onOpenDetails(filteredAndSortedGames[focusedIndex]);
        }
      },
      onPrevSystem: () => {
        if (selectedGameForDetails) {
          setGameDetailsTab((curr) => {
            const idx = TABS.indexOf(curr);
            return TABS[(idx - 1 + TABS.length) % TABS.length];
          });
          return;
        }
        if (settingsOpen || addGameOpen || scannerOpen || isGameRunning) return;
        setSelectedCategory((curr) => {
          const idx = categoryList.indexOf(curr);
          const prevIdx = idx <= 0 ? categoryList.length - 1 : idx - 1;
          setFocusedIndex(0);
          return categoryList[prevIdx];
        });
      },
      onNextSystem: () => {
        if (selectedGameForDetails) {
          setGameDetailsTab((curr) => {
            const idx = TABS.indexOf(curr);
            return TABS[(idx + 1) % TABS.length];
          });
          return;
        }
        if (settingsOpen || addGameOpen || scannerOpen || isGameRunning) return;
        setSelectedCategory((curr) => {
          const idx = categoryList.indexOf(curr);
          const nextIdx = idx === -1 || idx >= categoryList.length - 1 ? 0 : idx + 1;
          setFocusedIndex(0);
          return categoryList[nextIdx];
        });
      },
      onCoinStartExit: () => {
        if (isGameRunning) {
          kill();
        }
      },
      onMenu: () => {
        if (isKiosk) {
          setKioskUnlockOpen(true);
        } else {
          setSettingsOpen((prev) => !prev);
        }
      },
      onKioskUnlockCombo: () => {
        setKioskUnlockOpen(true);
      },
    }),
    [
      filteredAndSortedGames,
      focusedIndex,
      selectedGameForDetails,
      scannerOpen,
      settingsOpen,
      addGameOpen,
      gamepadSettingsOpen,
      kioskUnlockOpen,
      franchiseOrganizerGame,
      isGameRunning,
      isKiosk,
      gameSelectAction,
      categoryList,
      launch,
      kill,
      toggleFavorite,
      onOpenDetails,
      setFocusedIndex,
      setSelectedCategory,
      setGameDetailsTab,
      setScannerOpen,
      setSettingsOpen,
      setAddGameOpen,
      setGamepadSettingsOpen,
      setKioskUnlockOpen,
      setFranchiseOrganizerGame,
    ]
  );

  return { gamepadActions };
}