import React, { useEffect, useMemo } from 'react';
import { Gamepad2, Plus, ScanSearch, Settings } from 'lucide-react';
import { ThemeUIProps } from '../../themes/types';
import { useGamepad } from '../../hooks/useGamepad';
import { useBaseSimpleStore } from '../../store/useBaseSimpleStore';
import { CategoryGrid } from './CategoryGrid';
import { CategoryScreen } from './CategoryScreen';
import { useGridColumns } from './useGridColumns';
import { Category, Game, GamepadActions } from '../../types';

const byOrder = (a: Category, b: Category) => a.sort_order - b.sort_order || a.name.localeCompare(b.name);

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
  } = useBaseSimpleStore();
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
  const subCategories = useMemo(
    () =>
      activeCategory
        ? categories.filter((c) => c.visible && c.parent_id === activeCategory.id).sort(byOrder)
        : [],
    [categories, activeCategory]
  );
  const itemsCount =
    view === 'home' ? rootCategories.length : subCategories.length + games.length;

  useEffect(() => {
    if (focusedIndex >= itemsCount && itemsCount > 0) setFocus(itemsCount - 1);
  }, [focusedIndex, itemsCount, setFocus]);

  const focusedGame: Game | null =
    view === 'category' ? games[focusedIndex - subCategories.length] ?? null : null;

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
      } else if (focusedIndex < subCategories.length) {
        const cat = subCategories[focusedIndex];
        if (cat) void openCategory(cat.id);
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
      <header
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        className="h-14 shrink-0 border-b flex items-center justify-between px-6 gap-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            style={{ backgroundColor: 'var(--accent-primary)' }}
            className="w-2.5 h-2.5 rounded-sm shrink-0"
          />
          <span className="font-bold tracking-[0.18em] text-sm uppercase shrink-0">Kaïro OS</span>
          {gamepadConnected && (
            <span
              title={gamepadName || 'Manette connectée'}
              className="text-[var(--text-muted)] flex items-center gap-1 text-xs truncate"
            >
              <Gamepad2 className="w-4 h-4" />
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAddGame}
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <Plus className="w-4 h-4" /> Ajouter
          </button>
          <button
            type="button"
            onClick={onOpenScanner}
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ScanSearch className="w-4 h-4" /> Scanner
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
            className="p-1.5 rounded-md border text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Paramètres"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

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
                onOpen={(cat) => void openCategory(cat.id)}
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
              subCategories={subCategories}
              games={games}
              focusedIndex={focusedIndex}
              columns={columns}
              loading={loading}
              onFocus={setFocus}
              onOpenCategory={(cat) => void openCategory(cat.id)}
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
