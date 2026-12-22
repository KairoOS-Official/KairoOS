import React from 'react';
import { ThemeUIProps } from './types';
import { Theme } from '../types';
import { KairoTheme } from './KairoTheme';

export * from './types';
export { KairoTheme } from './KairoTheme';

/**
 * Registre unique des UIs / Thèmes de KaïroOS.
 * Un seul thème est maintenu pour simplifier la maintenance.
 */
export const THEME_UI_REGISTRY: Record<string, React.FC<ThemeUIProps>> = {
  'kairo-default': KairoTheme,
};

/**
 * Récupère le composant UI associé à un identifiant ou objet de thème.
 * - 'kairo-default' -> KairoTheme (thème unique)
 * - Thèmes personnalisés en code complet (theme_type === 'custom-code' ou entry_path) -> KairoTheme fallback
 * - Sinon, retombe sur KairoTheme.
 */
export function getThemeUIComponent(themeOrId?: Theme | string): React.FC<ThemeUIProps> {
  if (!themeOrId) return KairoTheme;

  if (typeof themeOrId === 'object') {
    if (themeOrId.theme_type === 'custom-code' || themeOrId.entry_path) {
      return KairoTheme;
    }
    return THEME_UI_REGISTRY[themeOrId.id] || KairoTheme;
  }

  return THEME_UI_REGISTRY[themeOrId] || KairoTheme;
}
