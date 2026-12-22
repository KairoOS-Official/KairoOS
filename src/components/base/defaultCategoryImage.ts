import generic from '../../assets/categories/generic.svg';
import nintendo from '../../assets/categories/nintendo.svg';
import sony from '../../assets/categories/sony.svg';
import sega from '../../assets/categories/sega.svg';
import atari from '../../assets/categories/atari.svg';
import arcade from '../../assets/categories/arcade.svg';
import pc from '../../assets/categories/pc.svg';
import { Category } from '../../types';

export const GENERIC_CATEGORY_IMAGE = generic;

const BY_KEYWORD: Array<[string, string]> = [
  ['nintendo', nintendo],
  ['sony', sony],
  ['playstation', sony],
  ['sega', sega],
  ['atari', atari],
  ['arcade', arcade],
  ['pc', pc],
  ['windows', pc],
  ['steam', pc],
];

/** Image par défaut locale, choisie par le slug/nom de la catégorie (aucun réseau). */
export function defaultCategoryImage(category: Category): string {
  const haystack = `${category.slug} ${category.name}`.toLowerCase();
  for (const [keyword, url] of BY_KEYWORD) {
    if (haystack.includes(keyword)) return url;
  }
  return generic;
}
