import { useMemo } from 'react';
import { Game } from '../types';

interface UseLibraryFiltersProps {
  allGames: Game[];
}

export function useLibraryFilters({ allGames }: UseLibraryFiltersProps) {
  const favoriteGames = useMemo(() => allGames.filter((g) => g.favorite), [allGames]);
  const twoPlayerGames = useMemo(() => allGames.filter((g) => (g.players || 1) >= 2), [allGames]);
  const recentGames = useMemo(() => allGames.filter((g) => (g.play_count || 0) > 0 || g.last_played), [allGames]);
  const fightGames = useMemo(() => {
    return allGames.filter((g) => {
      const t = g.title.toLowerCase();
      const desc = (g.synopsis || '').toLowerCase();
      const genre = (g.genre || '').toLowerCase();
      return (
        t.includes('street fighter') ||
        t.includes('mortal kombat') ||
        t.includes('tekken') ||
        t.includes('kof') ||
        t.includes('fight') ||
        genre.includes('combat') ||
        genre.includes('fight') ||
        desc.includes('combat') ||
        desc.includes('fighting')
      );
    });
  }, [allGames]);
  const platformGames = useMemo(() => {
    return allGames.filter((g) => {
      const t = g.title.toLowerCase();
      const desc = (g.synopsis || '').toLowerCase();
      const genre = (g.genre || '').toLowerCase();
      return (
        t.includes('mario') ||
        t.includes('sonic') ||
        t.includes('donkey kong') ||
        t.includes('megaman') ||
        t.includes('rayman') ||
        genre.includes('platform') ||
        genre.includes('plateforme') ||
        desc.includes('platform') ||
        desc.includes('plateforme')
      );
    });
  }, [allGames]);

  return {
    favoriteGames,
    twoPlayerGames,
    recentGames,
    fightGames,
    platformGames,
  };
}