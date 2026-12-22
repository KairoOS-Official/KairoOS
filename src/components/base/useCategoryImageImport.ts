import { useCallback } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { importCategoryImage } from '../../api';
import { Category } from '../../types';

/** Import manuel d'une image locale (aucun réseau), via le plugin Tauri dialog. */
export function useCategoryImageImport(onUpdated: (category: Category) => void) {
  return useCallback(
    async (category: Category) => {
      const picked = await open({
        multiple: false,
        filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] }],
      });
      if (!picked || Array.isArray(picked)) return;
      const updated = await importCategoryImage(category.id, picked);
      onUpdated(updated);
    },
    [onUpdated]
  );
}
