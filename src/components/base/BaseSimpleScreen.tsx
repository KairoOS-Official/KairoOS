import React, { useCallback, useEffect, useMemo } from 'react';
import { BaseSimpleHeader } from './BaseSimpleHeader';
import { ThemeUIProps } from '../../themes/types';
import { useGamepad } from '../../hooks/useGamepad';
import { useBaseSimpleStore } from '../../store/useBaseSimpleStore';
import { CategoryGrid } from './CategoryGrid';
import { CategoryScreen } from './CategoryScreen';
import { useGridColumns } from './useGridColumns';
import { useCategoryImageImport } from './useCategoryImageImport';
import { Category, Game, GamepadActions } from '../../types';

const byOrder = (a: Category, b: Category) => a.sort_order - b.sort_order || a.name.localeCompare(b.name);
const IMAGE_ACTION_ID = '__change_image__';

export const BaseSimpleScreen: React.FC<ThemeUIProps> = ({
  onSelectGame,
  onLaunchGame,
  onToggleFavorite,
  onOpenSettings,
  onOpenScanner,
  onOpenAddGame,
  isGameRunning,
  gamepadConnected,
  gamepadName,
  primaryPlayerIndex,
  gamepadMapping,
}) => {
  const {
    categories,
    games,
    view,
    activeCategoryId,
    focusedIndex,
    loading,
    error,
    loadCategories,
    openCategory,
    goHome,
    setFocus,
    moveFocus,
    setCategory,
  } = useBaseSimpleStore();
  const importImage = useCategoryImageImport(setCategory);
  const { ref: gridRef, columns } = useGridColumns<HTMLDivElement>();

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const rootCategories = useMemo(
    () => categories.filter((c) => c.visible && !c.parent_id).sort(byOrder),
    [categories]
  );
  const activeCategory = useMemo(
    () => categories.find((c) => c.id === activeCategoryId) ?? null,
    [categories, activeCategoryId]
  );
  const categoryTiles = useMemo<Category[]>(() => {
    if (!activeCategory) return [];
    const children = categories
      .filter((c) => c.visible && c.parent_id === activeCategory.id)
      .sort(byOrder);
    return [
      ...children,
      {
        id: IMAGE_ACTION_ID,
        slug: 'image',
        name: "Changer l'image",
        kind: 'custom',
        image_path: activeCategory.image_path,
        sort_order: 9999,
        visible: true,
        game_count: 0,
      },
    ];
  }, [categories, activeCategory]);
  const itemsCount =
    view === 'home' ? rootCategories.length : categoryTiles.length + games.length;

  useEffect(() => {
    if (focusedIndex >= itemsCount && itemsCount > 0) setFocus(itemsCount - 1);
  }, [focusedIndex, itemsCount, setFocus]);

  const focusedGame: Game | null =
    view === 'category' ? games[focusedIndex - categoryTiles.length] ?? null : null;

  const handleTileOpen = useCallback(
    (cat: Category) => {
      if (cat.id === IMAGE_ACTION_ID && activeCategory) {
        void importImage(activeCategory).catch((err) => console.warn('[Image]', err));
      } else {
        void openCategory(cat.id);
      }
    },
    [activeCategory, importImage, openCategory]
  );

  const cycleCategory = (delta: number) => {
    if (rootCategories.length === 0) return;
    const currentIdx = rootCategories.findIndex((c) => c.id === activeCategoryId);
    const nextIdx =
      currentIdx === -1
        ? delta > 0
          ? 0
          : rootCategories.length - 1
        : (currentIdx + delta + rootCategories.length) % rootCategories.length;
    void openCategory(rootCategories[nextIdx].id);
  };

  const actions: GamepadActions = {
    onNavigate: (dir) => moveFocus(dir, columns, itemsCount),
    onConfirm: () => {
      if (document.body.dataset.kairoModal) return;
      if (view === 'home') {
        const cat = rootCategories[focusedIndex];
        if (cat) void openCategory(cat.id);
      } else if (focusedIndex < categoryTiles.length) {
        const cat = categoryTiles[focusedIndex];
        if (cat) handleTileOpen(cat);
      } else if (focusedGame) {
        onSelectGame(focusedGame);
      }
    },
    onBack: () => {
      if (!document.body.dataset.kairoModal && view === 'category') void goHome();
    },
    onToggleFavorite: () => {
      if (!document.body.dataset.kairoModal && focusedGame) onToggleFavorite(focusedGame);
    },
    onDetails: () => {
      if (!document.body.dataset.kairoModal && focusedGame) onSelectGame(focusedGame);
    },
    onPrevSystem: () => {
      if (!document.body.dataset.kairoModal) cycleCategory(-1);
    },
    onNextSystem: () => {
      if (!document.body.dataset.kairoModal) cycleCategory(1);
    },
    onMenu: () => {
      if (!document.body.dataset.kairoModal) onOpenSettings();
    },
  };

  useGamepad(actions, !isGameRunning, primaryPlayerIndex, gamepadMapping);

  return (
    <div
      style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
      className="flex flex-col h-full w-full transition-colors duration-150"
    >
      <BaseSimpleHeader
        gamepadConnected={gamepadConnected}
        gamepadName={gamepadName}
        onOpenAddGame={onOpenAddGame}
        onOpenScanner={onOpenScanner}
        onOpenSettings={onOpenSettings}
      />

      <main ref={gridRef} className="flex-1 overflow-y-auto px-8 py-8">
        {error && (
          <p className="mb-4 text-sm text-[var(--color-danger)]" role="alert">
            {error}
          </p>
        )}
        <div className="max-w-6xl mx-auto">
          {view === 'home' ? (
            <div className="flex flex-col gap-6">
              <div>
                <h1 className="text-2xl font-bold">Catégories</h1>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  Choisissez une catégorie pour découvrir ses jeux.
                </p>
              </div>
              <CategoryGrid
                categories={rootCategories}
                focusOffset={0}
                focusedIndex={focusedIndex}
                columns={columns}
                onOpen={handleTileOpen}
                onFocus={setFocus}
                emptyLabel={
                  loading
                    ? 'Chargement des catégories…'
                    : 'Aucune catégorie. Ajoutez un jeu ou scannez un dossier pour commencer.'
                }
              />
            </div>
          ) : activeCategory ? (
            <CategoryScreen
              category={activeCategory}
              categories={categories}
              categoryTiles={categoryTiles}
              games={games}
              focusedIndex={focusedIndex}
              columns={columns}
              loading={loading}
              onFocus={setFocus}
              onOpenCategory={handleTileOpen}
              onBreadcrumb={(id) => (id ? void openCategory(id) : void goHome())}
              onSelectGame={onSelectGame}
              onLaunchGame={onLaunchGame}
              onToggleFavorite={onToggleFavorite}
            />
          ) : null}
        </div>
      </main>

      <footer
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        className="h-8 shrink-0 border-t flex items-center justify-center px-4 text-[11px] text-[var(--text-muted)]"
      >
        D-Pad naviguer · A valider · B retour · LB/RB catégories · X favori · Y détails
      </footer>
    </div>
  );
};
