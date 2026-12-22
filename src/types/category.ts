export type CategoryKind =
  | 'platform'
  | 'console'
  | 'system'
  | 'genre'
  | 'franchise'
  | 'custom';

export interface Category {
  id: string;
  slug: string;
  name: string;
  kind: CategoryKind;
  parent_id?: string;
  image_path?: string;
  sort_order: number;
  visible: boolean;
  game_count: number;
}

export interface CategoryInput {
  name: string;
  kind: CategoryKind;
  parent_id?: string;
  image_path?: string;
}
