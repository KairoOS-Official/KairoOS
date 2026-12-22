import { invokeCommand } from './client';
import { Category, CategoryInput } from '../types/category';
import { Game } from '../types/game';

export function getCategories(): Promise<Category[]> {
  return invokeCommand<Category[]>('get_categories');
}

export function getCategoryGames(categoryId: string): Promise<Game[]> {
  return invokeCommand<Game[]>('get_category_games', { categoryId });
}

export function getGameCategories(gameId: string): Promise<string[]> {
  return invokeCommand<string[]>('get_game_categories', { gameId });
}

export function setGameCategories(gameId: string, categoryIds: string[]): Promise<void> {
  return invokeCommand<void>('set_game_categories', { gameId, categoryIds });
}

export function createCategory(input: CategoryInput): Promise<Category> {
  return invokeCommand<Category>('create_category', { input });
}

export function updateCategory(category: Category): Promise<Category> {
  return invokeCommand<Category>('update_category', { category });
}

export function deleteCategory(categoryId: string): Promise<void> {
  return invokeCommand<void>('delete_category', { categoryId });
}

export function importCategoryImage(categoryId: string, imagePath: string): Promise<Category> {
  return invokeCommand<Category>('import_category_image', { categoryId, imagePath });
}
