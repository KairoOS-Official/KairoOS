import { convertFileSrc } from '@tauri-apps/api/core';

/** Image générique locale (aucun appel réseau). */
export const GENERIC_CATEGORY_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">' +
      '<rect width="256" height="256" fill="#111827"/>' +
      '<rect x="64" y="64" width="128" height="128" rx="20" fill="none" stroke="#334155" stroke-width="6"/>' +
      '<rect x="100" y="100" width="56" height="56" rx="10" fill="#1e293b" stroke="#475569" stroke-width="4"/>' +
      '</svg>'
  );

export function categoryImageUrl(path?: string): string {
  if (!path) return GENERIC_CATEGORY_IMAGE;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  return convertFileSrc(path);
}
