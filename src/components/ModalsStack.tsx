import React from 'react';
import {
  GameDetailsModal,
  SettingsModal,
  GamepadSettingsModal,
  ScannerModal,
  FranchiseOrganizerModal,
  KioskUnlockModal,
  AddGameModal,
} from './modals';
import { System, Emulator, Game, GameConfig, LocalGameMetadata, AppSettings, RemoteConfig, Theme, GamepadMapping, FranchiseCollection } from '../types';
import { scanRomsDirectory, addManualGame, organizeGameIntoFranchise } from '../api';

interface ModalsStackProps {
  selectedGameForDetails: Game | null;
  gameConfigForDetails: GameConfig | null;
  gameDetailsTab: 'overview' | 'screenshots' | 'media' | 'history' | 'emulator';
  onTabChange: (tab: 'overview' | 'screenshots' | 'media' | 'history' | 'emulator') => void;
  scannerOpen: boolean;
  settingsOpen: boolean;
  addGameOpen: boolean;
  gamepadSettingsOpen: boolean;
  kioskUnlockOpen: boolean;
  franchiseOrganizerGame: Game | null;
  isKiosk: boolean;
  systems: System[];
  emulators: Emulator[];
  allFranchises: FranchiseCollection[];
  settings: AppSettings;
  remoteConfig: RemoteConfig;
  theme: Theme;
  themeManager: any;
  primaryPlayerIndex: number;
  onSetPrimaryPlayer: (index: number) => void;
  gamepadMapping: GamepadMapping;
  gamepadMappings: GamepadMapping[];
  launch: (game: Game) => void;
  toggleFavorite: (game: Game) => void;
  saveSettings: (settings: AppSettings) => Promise<void>;
  toggleFullscreen: () => Promise<void>;
  lockKiosk: () => void;
  unlockKiosk: (pin: string) => Promise<boolean>;
  saveRemoteConfig: (config: RemoteConfig) => Promise<void>;
  saveGamepadMappings: (mappings: GamepadMapping[]) => Promise<void>;
  loadData: () => Promise<void>;
  updateGameConfig: (config: GameConfig) => Promise<void>;
  saveLocalGameMetadata: (gameId: string, metadata: LocalGameMetadata) => Promise<void>;
  updateLocalGame: (gameId: string, metadata: LocalGameMetadata) => void;
  isFullScreenTheme: boolean;
  onCloseGameDetails: () => void;
  onCloseScanner: () => void;
  onCloseSettings: () => void;
  onCloseAddGame: () => void;
  onCloseGamepadSettings: () => void;
  onCloseKioskUnlock: () => void;
  onCloseFranchiseOrganizer: () => void;
  onPrevGame: () => void;
  onNextGame: () => void;
  onOpenFranchiseOrganizer: (game: Game) => void;
}

export const ModalsStack: React.FC<ModalsStackProps> = ({
  selectedGameForDetails,
  gameConfigForDetails,
  gameDetailsTab,
  onTabChange,
  scannerOpen,
  settingsOpen,
  addGameOpen,
  gamepadSettingsOpen,
  kioskUnlockOpen,
  franchiseOrganizerGame,
  isKiosk,
  systems,
  emulators,
  settings,
  remoteConfig,
  themeManager,
  primaryPlayerIndex,
  onSetPrimaryPlayer,
  gamepadMapping,
  gamepadMappings,
  launch,
  toggleFavorite,
  saveSettings,
  toggleFullscreen,
  lockKiosk,
  unlockKiosk,
  saveRemoteConfig,
  saveGamepadMappings,
  loadData,
  updateGameConfig,
  saveLocalGameMetadata,
  isFullScreenTheme,
  onCloseGameDetails,
  onCloseScanner,
  onCloseSettings,
  onCloseAddGame,
  onCloseGamepadSettings,
  onCloseKioskUnlock,
  onCloseFranchiseOrganizer,
  onPrevGame,
  onNextGame,
  onOpenFranchiseOrganizer,
}) => {
  React.useEffect(() => {
    const open = Boolean(
      selectedGameForDetails ||
        scannerOpen ||
        settingsOpen ||
        addGameOpen ||
        gamepadSettingsOpen ||
        kioskUnlockOpen ||
        franchiseOrganizerGame
    );
    if (open) document.body.dataset.kairoModal = '1';
    else delete document.body.dataset.kairoModal;
    return () => {
      delete document.body.dataset.kairoModal;
    };
  }, [
    selectedGameForDetails,
    scannerOpen,
    settingsOpen,
    addGameOpen,
    gamepadSettingsOpen,
    kioskUnlockOpen,
    franchiseOrganizerGame,
  ]);

  return (
    <>
      {selectedGameForDetails && (
        <GameDetailsModal
          game={selectedGameForDetails}
          system={systems.find((s) => s.id === selectedGameForDetails.system_id) || null}
          config={gameConfigForDetails}
          emulators={emulators}
          activeTab={gameDetailsTab}
          onTabChange={onTabChange}
          onClose={onCloseGameDetails}
          onLaunch={(g: Game) => {
            launch(g);
            onCloseGameDetails();
          }}
          onToggleFavorite={toggleFavorite}
          onSaveConfig={updateGameConfig}
          onSaveMetadata={saveLocalGameMetadata}
          onOpenFranchiseOrganizer={onOpenFranchiseOrganizer}
          isFullScreen={isFullScreenTheme}
          onPrevGame={onPrevGame}
          onNextGame={onNextGame}
          primaryPlayerIndex={primaryPlayerIndex}
          gamepadMapping={gamepadMapping}
        />
      )}

      {addGameOpen && !isKiosk && (
        <AddGameModal
          systems={systems}
          onClose={onCloseAddGame}
          onAddGame={async (gameData) => {
            await addManualGame(gameData);
          }}
          defaultSystemId={settings.roms_path || 'arcade'}
        />
      )}

      {scannerOpen && !isKiosk && (
        <ScannerModal
          onClose={onCloseScanner}
          onScan={scanRomsDirectory}
          onScanComplete={loadData}
          defaultPath={settings.roms_path || './roms'}
        />
      )}

      {settingsOpen && !isKiosk && (
        <SettingsModal
          settings={settings}
          systems={systems}
          emulators={emulators}
          themeManager={themeManager}
          onClose={onCloseSettings}
          onSave={saveSettings}
          onToggleFullscreen={toggleFullscreen}
          onOpenGamepadSettings={() => {
            onCloseSettings();
          }}
          remoteConfig={remoteConfig}
          onSaveRemoteConfig={saveRemoteConfig}
          onLockKioskNow={() => {
            onCloseSettings();
            lockKiosk();
          }}
          onScanComplete={loadData}
          primaryPlayerIndex={primaryPlayerIndex}
          gamepadMapping={gamepadMapping}
        />
      )}

      {gamepadSettingsOpen && (
        <GamepadSettingsModal
          initialMappings={gamepadMappings}
          primaryPlayerIndex={primaryPlayerIndex}
          onSetPrimaryPlayer={onSetPrimaryPlayer}
          onClose={onCloseGamepadSettings}
          onSaveMappings={saveGamepadMappings}
        />
      )}

      {kioskUnlockOpen && (
        <KioskUnlockModal
          onClose={onCloseKioskUnlock}
          onUnlock={unlockKiosk}
        />
      )}

      {franchiseOrganizerGame && !isKiosk && (
        <FranchiseOrganizerModal
          game={franchiseOrganizerGame}
          onClose={onCloseFranchiseOrganizer}
          onOrganize={(id: string, name: string) =>
            organizeGameIntoFranchise(id, name, settings.roms_path)
          }
          onComplete={loadData}
        />
      )}
    </>
  );
};