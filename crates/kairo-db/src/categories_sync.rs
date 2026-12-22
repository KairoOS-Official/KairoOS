use kairo_models::Game;
use kairo_paths::AppPaths;
use rusqlite::params;
use std::path::PathBuf;

use super::{categories::slugify, categories::GAME_COLUMNS, Database, DbError};

impl Database {
    fn categories_mirror_path(&self) -> PathBuf {
        AppPaths::get_config_dir().join("categories.json")
    }

    pub(super) fn mirror_categories(&self) -> Result<(), DbError> {
        if self.is_in_memory {
            return Ok(());
        }
        let cats = self.get_categories()?;
        let path = self.categories_mirror_path();
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent).ok();
        }
        if let Ok(json) = serde_json::to_string_pretty(&cats) {
            std::fs::write(path, json).ok();
        }
        Ok(())
    }

    /// Synchronise les catégories dérivées (systèmes, genres, franchises) sans toucher aux catégories libres.
    pub fn sync_categories(&self) -> Result<(), DbError> {
        let systems = self.get_systems()?;
        let conn = self.conn.lock().unwrap();
        let mut platform_order = 0i32;
        let mut seen_platforms = std::collections::HashSet::new();

        for (idx, system) in systems.iter().enumerate() {
            let plat_slug = format!("plat-{}", slugify(&system.manufacturer));
            if seen_platforms.insert(plat_slug.clone()) {
                conn.execute(
                    "INSERT OR IGNORE INTO categories (id, slug, name, kind, parent_id, sort_order, visible)
                     VALUES (?1, ?2, ?3, 'platform', NULL, ?4, 1)",
                    params![plat_slug, plat_slug, system.manufacturer, platform_order],
                )?;
                platform_order += 1;
            }
            let sys_id = format!("sys-{}", system.id);
            conn.execute(
                "INSERT OR IGNORE INTO categories (id, slug, name, kind, parent_id, sort_order, visible)
                 VALUES (?1, ?2, ?3, 'system', ?4, ?5, 1)",
                params![sys_id, sys_id, system.short_name, plat_slug, 100 + idx as i32],
            )?;
        }
        drop(conn);

        let games: Vec<Game> = {
            let conn = self.conn.lock().unwrap();
            let mut stmt = conn.prepare(&format!("SELECT {} FROM games", GAME_COLUMNS))?;
            let rows = stmt.query_map([], Self::map_game_row)?;
            rows.collect::<Result<Vec<_>, _>>()?
        };

        let conn = self.conn.lock().unwrap();
        for game in &games {
            let sys_cat = format!("sys-{}", game.system_id);
            conn.execute(
                "INSERT OR IGNORE INTO game_categories (game_id, category_id, is_primary)
                 SELECT ?1, ?2, CASE WHEN EXISTS (SELECT 1 FROM game_categories WHERE game_id = ?1 AND is_primary = 1) THEN 0 ELSE 1 END
                 WHERE EXISTS (SELECT 1 FROM categories WHERE id = ?2)",
                params![game.id, sys_cat],
            )?;

            for (kind, prefix, value) in [
                ("genre", "genre", game.genre.as_deref()),
                ("franchise", "franchise", game.franchise.as_deref()),
            ] {
                if let Some(clean) = value.map(str::trim).filter(|s| !s.is_empty()) {
                    let cat_id = format!("{}-{}", prefix, slugify(clean));
                    conn.execute(
                        "INSERT OR IGNORE INTO categories (id, slug, name, kind, sort_order, visible)
                         VALUES (?1, ?2, ?3, ?4, 1000, 1)",
                        params![cat_id, cat_id, clean, kind],
                    )?;
                    conn.execute(
                        "INSERT OR IGNORE INTO game_categories (game_id, category_id, is_primary)
                         VALUES (?1, ?2, 0)",
                        params![game.id, cat_id],
                    )?;
                }
            }
        }
        drop(conn);
        self.mirror_categories()
    }
}
