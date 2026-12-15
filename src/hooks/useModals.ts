import { useState, useCallback, Dispatch, SetStateAction } from 'react';
import { Game } from '../types';

export type GameDetailsTab = 'overview' | 'screenshots' | 'media' | 'history' | 'emulator';

interface ModalsState {
  selectedGameForDetails: Game | null;
  gameConfigForDetails: any;
  gameDetailsTab: GameDetailsTab;
  scannerOpen: boolean;
  settingsOpen: boolean;
  addGameOpen: boolean;
  gamepadSettingsOpen: boolean;
  kioskUnlockOpen: boolean;
  franchiseOrganizerGame: Game | null;
}

interface ModalsActions {
  setSelectedGameForDetails: Dispatch<SetStateAction<Game | null>>;
  setGameConfigForDetails: Dispatch<SetStateAction<any>>;
  setGameDetailsTab: Dispatch<SetStateAction<GameDetailsTab>>;
  setScannerOpen: Dispatch<SetStateAction<boolean>>;
  setSettingsOpen: Dispatch<SetStateAction<boolean>>;
  setAddGameOpen: Dispatch<SetStateAction<boolean>>;
  setGamepadSettingsOpen: Dispatch<SetStateAction<boolean>>;
  setKioskUnlockOpen: Dispatch<SetStateAction<boolean>>;
  setFranchiseOrganizerGame: Dispatch<SetStateAction<Game | null>>;
  
  openGameDetails: (game: Game, config?: any) => void;
  closeGameDetails: () => void;
  openScanner: () => void;
  closeScanner: () => void;
  openSettings: () => void;
  closeSettings: () => void;
  openAddGame: () => void;
  closeAddGame: () => void;
  openGamepadSettings: () => void;
  closeGamepadSettings: () => void;
  openKioskUnlock: () => void;
  closeKioskUnlock: () => void;
  openFranchiseOrganizer: (game: Game) => void;
  closeFranchiseOrganizer: () => void;
  closeAllModals: () => void;
}

export function useModals(): ModalsState & ModalsActions {
  const [selectedGameForDetails, setSelectedGameForDetails] = useState<Game | null>(null);
  const [gameConfigForDetails, setGameConfigForDetails] = useState<any>(null);
  const [gameDetailsTab, setGameDetailsTab] = useState<GameDetailsTab>('overview');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [addGameOpen, setAddGameOpen] = useState(false);
  const [gamepadSettingsOpen, setGamepadSettingsOpen] = useState(false);
  const [kioskUnlockOpen, setKioskUnlockOpen] = useState(false);
  const [franchiseOrganizerGame, setFranchiseOrganizerGame] = useState<Game | null>(null);

  const openGameDetails = useCallback((game: Game, config?: any) => {
    setSelectedGameForDetails(game);
    setGameConfigForDetails(config || null);
    setGameDetailsTab('overview');
  }, []);

  const closeGameDetails = useCallback(() => {
    setSelectedGameForDetails(null);
    setGameConfigForDetails(null);
  }, []);

  const openScanner = useCallback(() => setScannerOpen(true), []);
  const closeScanner = useCallback(() => setScannerOpen(false), []);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const openAddGame = useCallback(() => setAddGameOpen(true), []);
  const closeAddGame = useCallback(() => setAddGameOpen(false), []);
  const openGamepadSettings = useCallback(() => setGamepadSettingsOpen(true), []);
  const closeGamepadSettings = useCallback(() => setGamepadSettingsOpen(false), []);
  const openKioskUnlock = useCallback(() => setKioskUnlockOpen(true), []);
  const closeKioskUnlock = useCallback(() => setKioskUnlockOpen(false), []);
  const openFranchiseOrganizer = useCallback((game: Game) => {
    setFranchiseOrganizerGame(game);
  }, []);
  const closeFranchiseOrganizer = useCallback(() => setFranchiseOrganizerGame(null), []);

  const closeAllModals = useCallback(() => {
    setSelectedGameForDetails(null);
    setScannerOpen(false);
    setSettingsOpen(false);
    setAddGameOpen(false);
    setGamepadSettingsOpen(false);
    setKioskUnlockOpen(false);
    setFranchiseOrganizerGame(null);
  }, []);

  return {
    selectedGameForDetails,
    gameConfigForDetails,
    gameDetailsTab,
    scannerOpen,
    settingsOpen,
    addGameOpen,
    gamepadSettingsOpen,
    kioskUnlockOpen,
    franchiseOrganizerGame,
    setSelectedGameForDetails,
    setGameConfigForDetails,
    setGameDetailsTab,
    setScannerOpen,
    setSettingsOpen,
    setAddGameOpen,
    setGamepadSettingsOpen,
    setKioskUnlockOpen,
    setFranchiseOrganizerGame,
    openGameDetails,
    closeGameDetails,
    openScanner,
    closeScanner,
    openSettings,
    closeSettings,
    openAddGame,
    closeAddGame,
    openGamepadSettings,
    closeGamepadSettings,
    openKioskUnlock,
    closeKioskUnlock,
    openFranchiseOrganizer,
    closeFranchiseOrganizer,
    closeAllModals,
  };
}