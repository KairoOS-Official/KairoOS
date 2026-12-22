import React from 'react';
import { ThemeUIProps } from '../types';
import { BaseSimpleScreen } from '../../components/base/BaseSimpleScreen';

/** Thème unique KaïroOS : accueil par catégories + écran de jeux. */
export const KairoTheme: React.FC<ThemeUIProps> = (props) => <BaseSimpleScreen {...props} />;

export default KairoTheme;
