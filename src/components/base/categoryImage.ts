import { convertFileSrc } from '@tauri-apps/api/core';
import { Category } from '../../types';
import { defaultCategoryImage, GENERIC_CATEGORY_IMAGE } from './defaultCategoryImage';

export { GENERIC_CATEGORY_IMAGE };

/** Résout l'image d'une catégorie : import local, défaut local, puis générique. */
export function categoryImage(category: Category): string {
  const path = category.image_path;
  if (!path) return defaultCategoryImage(category);
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  return convertFileSrc(path);
}
