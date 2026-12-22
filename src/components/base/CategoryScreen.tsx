import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CategoryGrid } from './CategoryGrid';
import { GameCard } from '../games/GameCard/GameCard';
import { Category, Game } from '../../types';

interface CategoryScreenProps {
  category: Category;
  categories: Category[];
  categoryTiles: Category[];
  games: Game[];
  focusedIndex: number;
  columns: number;
  loading: boolean;
  onFocus: (index: number) => void;
  onOpenCategory: (category: Category) => void;
  onBreadcrumb: (categoryId: string | null) => void;
  onSelectGame: (game: Game) => void;
  onLaunchGame: (game: Game) => void;
  onToggleFavorite: (game: Game) => void;
}

function breadcrumbTrail(category: Category, categories: Category[]): Category[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const trail: Category[] = [];
  let current: Category | undefined = category;
  while (current && !trail.some((c) => c.id === current!.id)) {
    trail.unshift(current);
    current = current.parent_id ? byId.get(current.parent_id) : undefined;
  }
  return trail;
}

export const CategoryScreen: React.FC<CategoryScreenProps> = ({
  category,
  categories,
  categoryTiles,
  games,
  focusedIndex,
  columns,
  loading,
  onFocus,
  onOpenCategory,
  onBreadcrumb,
  onSelectGame,
  onLaunchGame,
  onToggleFavorite,
}) => {
  const trail = breadcrumbTrail(category, categories);
  const gameOffset = categoryTiles.length;

  return (
    <div className="flex flex-col gap-6 w-full">
      <nav aria-label="Fil d'Ariane" className="flex items-center gap-2 flex-wrap text-sm">
        <button
          type="button"
          onClick={() => onBreadcrumb(null)}
          className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          Accueil
        </button>
        {trail.map((item, index) => (
          <React.Fragment key={item.id}>
            <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
            <button
              type="button"
              onClick={() => onBreadcrumb(index === trail.length - 1 ? null : item.id)}
              className={
                index === trail.length - 1
                  ? 'font-semibold text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors'
              }
            >
              {item.name}
            </button>
          </React.Fragment>
        ))}
      </nav>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onBreadcrumb(null)}
            aria-label="Retour à l'accueil"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
            className="p-2 border rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{category.name}</h1>
          <span className="text-sm text-[var(--text-muted)]">
            {games.length} {games.length > 1 ? 'jeux' : 'jeu'}
          </span>
        </div>
      </div>

      {categoryTiles.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">
            Sous-catégories & image
          </h2>
          <CategoryGrid
            categories={categoryTiles}
            focusOffset={0}
            focusedIndex={focusedIndex}
            columns={columns}
            onOpen={onOpenCategory}
            onFocus={onFocus}
          />
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-muted)]">
          Jeux
        </h2>
        {loading ? (
          <p className="text-sm text-[var(--text-muted)] py-8 text-center">Chargement…</p>
        ) : games.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-8 text-center">
            Aucun jeu dans cette catégorie.
          </p>
        ) : (
          <div
            className="grid gap-5 w-full [&>div]:w-full"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {games.map((game, index) => (
              <GameCard
                key={game.id}
                game={game}
                isFocused={focusedIndex === gameOffset + index}
                onSelect={onSelectGame}
                onLaunch={onLaunchGame}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
