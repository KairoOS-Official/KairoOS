import { useEffect } from 'react';

interface UseKeyboardShortcutsProps {
  toggleFullscreen: () => Promise<void>;
  handleEmergencyResetTheme: () => void;
  modals: {
    selectedGameForDetails: any;
    scannerOpen: boolean;
    settingsOpen: boolean;
    addGameOpen: boolean;
    gamepadSettingsOpen: boolean;
    kioskUnlockOpen: boolean;
    franchiseOrganizerGame: any;
  };
  closeModals: {
    setSelectedGameForDetails: (game: any) => void;
    setScannerOpen: (open: boolean) => void;
    setSettingsOpen: (open: boolean) => void;
    setAddGameOpen: (open: boolean) => void;
    setGamepadSettingsOpen: (open: boolean) => void;
    setKioskUnlockOpen: (open: boolean) => void;
    setFranchiseOrganizerGame: (game: any) => void;
  };
}

export function useKeyboardShortcuts({
  toggleFullscreen,
  handleEmergencyResetTheme,
  modals,
  closeModals,
}: UseKeyboardShortcutsProps) {
  const { selectedGameForDetails, scannerOpen, settingsOpen, addGameOpen, gamepadSettingsOpen, kioskUnlockOpen, franchiseOrganizerGame } = modals;
  const { setSelectedGameForDetails, setScannerOpen, setSettingsOpen, setAddGameOpen, setGamepadSettingsOpen, setKioskUnlockOpen, setFranchiseOrganizerGame } = closeModals;

  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault();
        await toggleFullscreen();
      } else if (e.key === 'Escape') {
        if (selectedGameForDetails) setSelectedGameForDetails(null);
        else if (scannerOpen) setScannerOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (addGameOpen) setAddGameOpen(false);
        else if (gamepadSettingsOpen) setGamepadSettingsOpen(false);
        else if (kioskUnlockOpen) setKioskUnlockOpen(false);
        else if (franchiseOrganizerGame) setFranchiseOrganizerGame(null);
      } else if (e.key === 'Delete' || e.key === 'Del') {
        const activeEl = document.activeElement;
        const isInput =
          activeEl?.tagName === 'INPUT' ||
          activeEl?.tagName === 'TEXTAREA' ||
          (activeEl as HTMLElement)?.isContentEditable;
        if (!isInput) {
          e.preventDefault();
          handleEmergencyResetTheme();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedGameForDetails,
    scannerOpen,
    settingsOpen,
    addGameOpen,
    gamepadSettingsOpen,
    kioskUnlockOpen,
    franchiseOrganizerGame,
    toggleFullscreen,
    handleEmergencyResetTheme,
    setSelectedGameForDetails,
    setScannerOpen,
    setSettingsOpen,
    setAddGameOpen,
    setGamepadSettingsOpen,
    setKioskUnlockOpen,
    setFranchiseOrganizerGame,
  ]);
}