import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { ThemeHost, ThemeResetToast } from './components/ThemeHost';
import { ModalsStack } from './components/ModalsStack';
import { LaunchOverlayHost } from './components/LaunchOverlayHost';
import {
  useLibrary,
  useLauncher,
  useAppSettings,
  useGamepad,
  useTheme,
  useModals,
  useKeyboardShortcuts,
  useThemeSync,
  useLibraryFilters,
  useGamepadNavigation,
} from './hooks';
import { Game, GameConfig, LocalGameMetadata } from './types';
import {
  getGameDetails,
  updateGameConfig,
  saveLocalGameMetadata,
  scanRomsDirectory,
} from './api';

export const App: React.FC = () => {
  const themeManager = useTheme();

  const {
    settings,
    saveSettings,
    toggleFullscreen,
    gamepadMappings,
    saveGamepadMappings,
    primaryPlayerIndex,
    setPrimaryPlayerIndex,
    appMode,
    lockKiosk,
    unlockKiosk,
    remoteConfig,
    saveRemoteConfig,
  } = useAppSettings();

  const {
    systems,
    emulators,
    allGames,
    loadData,
    toggleFavorite,
    updateLocalGame,
    selectedCategory,
    setSelectedCategory,
    sortBy,
    setSortBy,
    focusedIndex,
    setFocusedIndex,
    allFranchises,
    gamesCountBySystem,
    gamesCountByFranchise,
    totalFavorites,
    totalRecent,
    total2Players,
    totalFightGames,
    totalPlatformGames,
    filteredAndSortedGames,
  } = useLibrary({ customFranchises: settings.custom_franchises });

  const { launchStatus, isGameRunning, launch, kill } = useLauncher(loadData);

  const { favoriteGames, twoPlayerGames, recentGames, fightGames, platformGames } = useLibraryFilters({ allGames });

  const modals = useModals();
  const {
    selectedGameForDetails,
    gameConfigForDetails,
    gameDetailsTab,
    scannerOpen,
    settingsOpen,
    addGameOpen,
    gamepadSettingsOpen,
    kioskUnlockOpen,
    franchiseOrganizerGame,
    setGameDetailsTab,
    setSelectedGameForDetails,
    setGameConfigForDetails,
    setScannerOpen,
    setSettingsOpen,
    setAddGameOpen,
    setGamepadSettingsOpen,
    setKioskUnlockOpen,
    setFranchiseOrganizerGame,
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
  } = modals;

  const isKiosk = appMode === 'kiosk';

  const [themeResetToast, setThemeResetToast] = useState(false);
  const themeResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleEmergencyResetTheme = useCallback(async () => {
    try {
      await themeManager.resetThemeToDefault();
      setThemeResetToast(true);
      if (themeResetTimeoutRef.current) clearTimeout(themeResetTimeoutRef.current);
      themeResetTimeoutRef.current = setTimeout(() => {
        setThemeResetToast(false);
      }, 3500);
    } catch (err) {
      console.error('[App] Erreur réinitialisation thème d\'urgence:', err);
    }
  }, [themeManager]);

  const hasInitializedRef = useRef(false);
  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    const initApp = async () => {
      await loadData();
      try {
        const romPath = settings.roms_path || './roms';
        const stats = await scanRomsDirectory(romPath);
        if (stats.games_added > 0 || stats.games_updated > 0) {
          await loadData();
        }
      } catch (err) {
        console.warn('[App] Auto-scan background:', err);
      }
    };
    initApp();
  }, [loadData, settings.roms_path]);

  useThemeSync({
    settings,
    sortBy,
    setSortBy: setSortBy as (sort: string) => void,
    appMode,
    lockKiosk,
    autoKiosk: settings.auto_kiosk ?? false,
  });

  useKeyboardShortcuts({
    toggleFullscreen,
    handleEmergencyResetTheme,
    modals: {
      selectedGameForDetails,
      scannerOpen,
      settingsOpen,
      addGameOpen,
      gamepadSettingsOpen,
      kioskUnlockOpen,
      franchiseOrganizerGame,
    },
    closeModals: {
      setSelectedGameForDetails,
      setScannerOpen,
      setSettingsOpen,
      setAddGameOpen,
      setGamepadSettingsOpen,
      setKioskUnlockOpen,
      setFranchiseOrganizerGame,
    },
  });

  const handleOpenDetails = async (game: Game) => {
    try {
      const [g, cfg] = await getGameDetails(game.id);
      setSelectedGameForDetails(g || game);
      setGameConfigForDetails(cfg);
      setGameDetailsTab('overview');
    } catch {
      setSelectedGameForDetails(game);
      setGameConfigForDetails(null);
      setGameDetailsTab('overview');
    }
  };

  const lastSelectTimeRef = useRef<number>(0);
  const handleGameCardSelect = (game: Game) => {
    const now = Date.now();
    if (now - lastSelectTimeRef.current < 400) return;
    lastSelectTimeRef.current = now;

    if (settings.game_select_action === 'launch') {
      launch(game);
    } else {
      handleOpenDetails(game);
    }
  };

  const handleSaveConfig = async (config: GameConfig) => {
    if (isKiosk) return;
    try {
      await updateGameConfig(config);
    } catch (err) {
      console.warn('[App] Config save fallback:', err);
    }
    setGameConfigForDetails(config);
  };

  const handleSaveMetadata = async (gameId: string, metadata: LocalGameMetadata) => {
    if (isKiosk) return;
    try {
      await saveLocalGameMetadata(gameId, metadata);
      await loadData();
    } catch (err) {
      console.warn('[App] Save metadata fallback:', err);
      updateLocalGame(gameId, metadata);
    }
  };

  const categoryList = useMemo(() => {
    const list = ['all', 'favorites', 'recent'];
    const activeModes = ['2-players', 'genre:fight', 'genre:platform'].filter((m) => {
      if (settings.enabled_modes === undefined) return true;
      return settings.enabled_modes.includes(m);
    });
    activeModes.forEach((m) => list.push(m));

    const visibleSystems = systems.filter((s) => {
      if (settings.enabled_systems === undefined) return true;
      return settings.enabled_systems.includes(s.id);
    });
    visibleSystems.forEach((s) => list.push(s.id));

    const visibleFranchises = allFranchises.filter((f) => {
      if (settings.enabled_franchises === undefined) return true;
      return settings.enabled_franchises.includes(f.id);
    });
    visibleFranchises.forEach((f) => list.push(`franchise:${f.id}`));
    return list;
  }, [systems, allFranchises, settings.enabled_systems, settings.enabled_modes, settings.enabled_franchises]);

  const currentCategoryTitle = useMemo(() => {
    if (selectedCategory === 'all') return 'TOUS LES JEUX';
    if (selectedCategory === 'favorites') return 'VOS JEUX FAVORIS';
    if (selectedCategory === 'recent') return 'RÉCEMMENT JOUÉS';
    if (selectedCategory === '2-players') return 'JEUX À 2 JOUEURS (VERSUS & CO-OP)';
    if (selectedCategory === 'genre:fight') return 'JEUX DE COMBAT (VERSUS FIGHTING)';
    if (selectedCategory === 'genre:platform') return 'JEUX DE PLATEFORME';
    const sys = systems.find((s) => s.id === selectedCategory || `system:${s.id}` === selectedCategory);
    if (sys) return sys.name.toUpperCase();
    const fr = allFranchises.find((f) => f.id === selectedCategory || `franchise:${f.id}` === selectedCategory);
    if (fr) return `FRANCHISE : ${fr.name.toUpperCase()}`;
    return selectedCategory.toUpperCase();
  }, [selectedCategory, systems, allFranchises]);

  const { gamepadActions } = useGamepadNavigation({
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
    gameSelectAction: settings.game_select_action ?? '',
    categoryList,
    setSelectedCategory,
    launch,
    kill,
    toggleFavorite,
    onOpenDetails: handleOpenDetails,
    setScannerOpen,
    setSettingsOpen,
    setAddGameOpen,
    setGamepadSettingsOpen,
    setKioskUnlockOpen,
  });

  const isHubTheme = themeManager.activeTheme.id === 'kairo-hub';
  const isCustomCodeTheme =
    themeManager.activeTheme.theme_type === 'custom-code' ||
    Boolean(themeManager.activeTheme.entry_path);
  const isFullScreenTheme = isHubTheme || isCustomCodeTheme;

  const handlePrevGame = useCallback(() => {
    if (filteredAndSortedGames.length === 0) return;
    const currentIdx = filteredAndSortedGames.findIndex((g) => g.id === selectedGameForDetails?.id);
    const nextIdx = currentIdx <= 0 ? filteredAndSortedGames.length - 1 : currentIdx - 1;
    setSelectedGameForDetails(filteredAndSortedGames[nextIdx]);
  }, [filteredAndSortedGames, selectedGameForDetails]);

  const handleNextGame = useCallback(() => {
    if (filteredAndSortedGames.length === 0) return;
    const currentIdx = filteredAndSortedGames.findIndex((g) => g.id === selectedGameForDetails?.id);
    const nextIdx = currentIdx === -1 || currentIdx >= filteredAndSortedGames.length - 1 ? 0 : currentIdx + 1;
    setSelectedGameForDetails(filteredAndSortedGames[nextIdx]);
  }, [filteredAndSortedGames, selectedGameForDetails]);

  const { isConnected: gamepadConnected, gamepadName } = useGamepad(
    gamepadActions,
    !gamepadSettingsOpen && !settingsOpen && !selectedGameForDetails && !isFullScreenTheme,
    primaryPlayerIndex,
    gamepadMappings[primaryPlayerIndex]
  );

  const focusedGame = filteredAndSortedGames[focusedIndex] || null;

  const arcadeScaleClass = settings.arcade_ui_scale === 'large'
    ? 'arcade-scale-large'
    : settings.arcade_ui_scale === 'xl'
    ? 'arcade-scale-xl'
    : 'arcade-scale-normal';

  const themeUIProps = {
    systems,
    allGames,
    filteredAndSortedGames,
    allFranchises,
    customFranchises: Array.isArray(settings.custom_franchises) ? settings.custom_franchises : [],
    selectedCategory,
    onSelectCategory: (cat: string) => {
      setSelectedCategory(cat);
      setFocusedIndex(0);
    },
    categoryTitle: currentCategoryTitle,
    categoryList,
    enabledSystems: Array.isArray(settings.enabled_systems) ? settings.enabled_systems : undefined,
    enabledModes: Array.isArray(settings.enabled_modes) ? settings.enabled_modes : undefined,
    enabledFranchises: Array.isArray(settings.enabled_franchises) ? settings.enabled_franchises : ['mario', 'zelda', 'pokemon', 'sonic', 'versus', 'rpg'],
    favoriteGames,
    twoPlayerGames,
    recentGames,
    fightGames,
    platformGames,
    gamesCountBySystem,
    gamesCountByFranchise,
    totalAllGames: allGames.length,
    totalFavorites,
    totalRecent,
    total2Players,
    totalFightGames,
    totalPlatformGames,
    focusedGame,
    focusedIndex,
    setFocusedIndex,
    onSelectGame: handleGameCardSelect,
    onLaunchGame: launch,
    onToggleFavorite: toggleFavorite,
    onOpenSettings: openSettings,
    onOpenGamepadSettings: openGamepadSettings,
    onOpenScanner: openScanner,
    onOpenAddGame: openAddGame,
    onOpenKioskUnlock: openKioskUnlock,
    gamepadConnected,
    gamepadName,
    appMode,
    settings,
    primaryPlayerIndex,
    gamepadMapping: gamepadMappings[primaryPlayerIndex],
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
      className={`flex h-screen w-screen overflow-hidden font-sans antialiased select-none ${arcadeScaleClass}`}
    >
      <ThemeHost theme={themeManager.activeTheme} isGameRunning={isGameRunning} remotePort={remoteConfig.port} {...themeUIProps} />
      <ThemeResetToast show={themeResetToast} />

      <ModalsStack
        selectedGameForDetails={selectedGameForDetails}
        gameConfigForDetails={gameConfigForDetails}
        gameDetailsTab={gameDetailsTab}
        onTabChange={setGameDetailsTab}
        scannerOpen={scannerOpen}
        settingsOpen={settingsOpen}
        addGameOpen={addGameOpen}
        gamepadSettingsOpen={gamepadSettingsOpen}
        kioskUnlockOpen={kioskUnlockOpen}
        franchiseOrganizerGame={franchiseOrganizerGame}
        isKiosk={isKiosk}
        systems={systems}
        emulators={emulators}
        allFranchises={allFranchises}
        settings={settings}
        remoteConfig={remoteConfig}
        theme={themeManager.activeTheme}
        themeManager={themeManager}
        primaryPlayerIndex={primaryPlayerIndex}
        onSetPrimaryPlayer={setPrimaryPlayerIndex}
        gamepadMapping={gamepadMappings[primaryPlayerIndex]}
        gamepadMappings={gamepadMappings}
        launch={launch}
        toggleFavorite={toggleFavorite}
        saveSettings={saveSettings}
        toggleFullscreen={toggleFullscreen}
        lockKiosk={lockKiosk}
        unlockKiosk={unlockKiosk}
        saveRemoteConfig={saveRemoteConfig}
        saveGamepadMappings={saveGamepadMappings}
        loadData={loadData}
        updateGameConfig={handleSaveConfig}
        saveLocalGameMetadata={handleSaveMetadata}
        updateLocalGame={updateLocalGame}
        isFullScreenTheme={isFullScreenTheme}
        onCloseGameDetails={closeGameDetails}
        onCloseScanner={closeScanner}
        onCloseSettings={closeSettings}
        onCloseAddGame={closeAddGame}
        onCloseGamepadSettings={closeGamepadSettings}
        onCloseKioskUnlock={closeKioskUnlock}
        onCloseFranchiseOrganizer={closeFranchiseOrganizer}
        onPrevGame={handlePrevGame}
        onNextGame={handleNextGame}
        onOpenFranchiseOrganizer={openFranchiseOrganizer}
      />

      <LaunchOverlayHost isGameRunning={isGameRunning} launchStatus={launchStatus} onKillGame={kill} />
    </div>
  );
};
export default App;