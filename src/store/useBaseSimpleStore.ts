import { create } from 'zustand';
import { getCategories, getCategoryGames } from '../api';
import { Category, Game } from '../types';

export type BaseView = 'home' | 'category';
export type NavDirection = 'up' | 'down' | 'left' | 'right';

interface BaseSimpleState {
  categories: Category[];
  games: Game[];
  view: BaseView;
  activeCategoryId: string | null;
  focusedIndex: number;
  loading: boolean;
  error: string | null;
  loadCategories: () => Promise<void>;
  openCategory: (categoryId: string) => Promise<void>;
  goHome: () => Promise<void>;
  setFocus: (index: number) => void;
  moveFocus: (dir: NavDirection, columns: number, count: number) => void;
  setCategory: (category: Category) => void;
}

export const useBaseSimpleStore = create<BaseSimpleState>((set, get) => ({
  categories: [],
  games: [],
  view: 'home',
  activeCategoryId: null,
  focusedIndex: 0,
  loading: false,
  error: null,

  loadCategories: async () => {
    set({ loading: true, error: null });
    try {
      const categories = await getCategories();
      set({ categories, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  openCategory: async (categoryId: string) => {
    set({ activeCategoryId: categoryId, view: 'category', focusedIndex: 0, loading: true, error: null });
    try {
      const games = await getCategoryGames(categoryId);
      if (get().activeCategoryId === categoryId) set({ games, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  goHome: async () => {
    set({ view: 'home', activeCategoryId: null, games: [], focusedIndex: 0, error: null });
    await get().loadCategories();
  },

  setFocus: (index: number) => set({ focusedIndex: Math.max(0, index) }),

  moveFocus: (dir, columns, count) => {
    if (count <= 0) return;
    const step = dir === 'left' ? -1 : dir === 'right' ? 1 : dir === 'up' ? -columns : columns;
    const current = get().focusedIndex;
    const next = Math.min(count - 1, Math.max(0, current + step));
    if (next !== current) set({ focusedIndex: next });
  },

  setCategory: (category) =>
    set((state) => ({
      categories: state.categories.map((c) => (c.id === category.id ? category : c)),
    })),
}));
