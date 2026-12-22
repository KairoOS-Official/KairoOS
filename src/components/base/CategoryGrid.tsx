import React from 'react';
import { CategoryTile } from './CategoryTile';
import { Category } from '../../types';

interface CategoryGridProps {
  categories: Category[];
  focusOffset: number;
  focusedIndex: number;
  columns: number;
  onOpen: (category: Category) => void;
  onFocus: (index: number) => void;
  emptyLabel?: string;
}

export const CategoryGrid: React.FC<CategoryGridProps> = ({
  categories,
  focusOffset,
  focusedIndex,
  columns,
  onOpen,
  onFocus,
  emptyLabel = 'Aucune catégorie disponible.',
}) => {
  if (categories.length === 0) {
    return <p className="text-center text-sm py-12 text-[var(--text-muted)]">{emptyLabel}</p>;
  }

  return (
    <div
      className="grid gap-5 w-full"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {categories.map((category, index) => (
        <CategoryTile
          key={category.id}
          category={category}
          focused={focusedIndex === focusOffset + index}
          onOpen={onOpen}
          onFocus={() => onFocus(focusOffset + index)}
        />
      ))}
    </div>
  );
};
