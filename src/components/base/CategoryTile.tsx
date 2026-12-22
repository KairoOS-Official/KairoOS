import React, { useEffect, useRef, useState } from 'react';
import { categoryImageUrl, GENERIC_CATEGORY_IMAGE } from './categoryImage';
import { Category } from '../../types';

interface CategoryTileProps {
  category: Category;
  focused: boolean;
  onOpen: (category: Category) => void;
  onFocus: () => void;
}

export const CategoryTile: React.FC<CategoryTileProps> = ({
  category,
  focused,
  onOpen,
  onFocus,
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [src, setSrc] = useState(() => categoryImageUrl(category.image_path));

  useEffect(() => {
    setSrc(categoryImageUrl(category.image_path));
  }, [category.image_path]);

  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }, [focused]);

  return (
    <button
      ref={ref}
      type="button"
      onMouseEnter={onFocus}
      onFocus={onFocus}
      onClick={() => onOpen(category)}
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: focused ? 'var(--accent-primary)' : 'var(--border-color)',
        borderRadius: 'var(--card-radius, 12px)',
      }}
      className={`group relative aspect-square w-full overflow-hidden border-2 text-left transition-colors duration-150 focus:outline-none ${
        focused ? 'ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--bg-primary)]' : ''
      }`}
    >
      <img
        src={src}
        alt=""
        onError={() => setSrc(GENERIC_CATEGORY_IMAGE)}
        className="absolute inset-0 w-full h-full object-cover"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
        <span className="text-base font-semibold text-white leading-tight line-clamp-2 drop-shadow">
          {category.name}
        </span>
        {category.game_count > 0 && (
          <span
            style={{ backgroundColor: 'var(--accent-primary)' }}
            className="shrink-0 px-2 py-0.5 text-xs font-bold text-white rounded-full"
          >
            {category.game_count}
          </span>
        )}
      </div>
    </button>
  );
};
