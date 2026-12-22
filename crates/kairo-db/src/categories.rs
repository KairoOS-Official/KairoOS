use rusqlite::{params, OptionalExtension};

use kairo_models::{Category, CategoryInput, CategoryKind, Game};

use super::{Database, DbError};

pub(super) const GAME_COLUMNS: &str =
    "id, system_id, title, original_title, file_path, file_name, file_size,
    file_hash, franchise, cover_url, backdrop_url, logo_url, release_date, publisher,
    developer, genre, players, rating, synopsis, favorite, hidden,
    play_count, play_time_seconds, last_played, created_at, updated_at";

pub fn slugify(value: &str) -> String {
    let mut out = String::new();
    let mut last_dash = false;
    for ch in value.to_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch);
            last_dash = false;
        } else if !last_dash && !out.is_empty() {
            out.push('-');
            last_dash = true;
        }
    }
    out.trim_matches('-').to_string()
}

fn map_category(row: &rusqlite::Row<'_>) -> rusqlite::Result<Category> {
    let kind: String = row.get(3)?;
    let visible: i32 = row.get(7)?;
    Ok(Category {
        id: row.get(0)?,
        slug: row.get(1)?,
        name: row.get(2)?,
        kind: CategoryKind::from_str(&kind).unwrap_or(CategoryKind::Custom),
        parent_id: row.get(4)?,
        image_path: row.get(5)?,
        sort_order: row.get(6)?,
        visible: visible != 0,
        game_count: row.get::<_, i64>(8).unwrap_or(0) as usize,
    })
}

impl Database {
    pub fn get_categories(&self) -> Result<Vec<Category>, DbError> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT c.id, c.slug, c.name, c.kind, c.parent_id, c.image_path, c.sort_order, c.visible,
                (SELECT COUNT(*) FROM game_categories gc WHERE gc.category_id = c.id)
                + CASE WHEN c.kind = 'system' THEN
                    (SELECT COUNT(*) FROM games g WHERE 'sys-' || g.system_id = c.id AND g.hidden = 0
                     AND NOT EXISTS (SELECT 1 FROM game_categories gc2 WHERE gc2.game_id = g.id AND gc2.category_id = c.id))
                    ELSE 0 END
             FROM categories c ORDER BY c.sort_order ASC, c.name COLLATE NOCASE ASC",
        )?;
        let rows = stmt.query_map([], map_category)?;
        rows.collect::<Result<Vec<_>, _>>().map_err(Into::into)
    }

    pub fn get_category(&self, id: &str) -> Result<Option<Category>, DbError> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT c.id, c.slug, c.name, c.kind, c.parent_id, c.image_path, c.sort_order, c.visible,
                (SELECT COUNT(*) FROM game_categories gc WHERE gc.category_id = c.id)
             FROM categories c WHERE c.id = ?1",
        )?;
        stmt.query_row(params![id], map_category)
            .optional()
            .map_err(Into::into)
    }

    pub fn create_category(&self, input: CategoryInput) -> Result<Category, DbError> {
        let name = input.name.trim();
        if name.is_empty() {
            return Err(DbError::InvalidInput("Nom de catégorie vide".into()));
        }
        let slug = slugify(name);
        if slug.is_empty() {
            return Err(DbError::InvalidInput("Slug de catégorie vide".into()));
        }
        let short = uuid::Uuid::new_v4().to_string().replace('-', "");
        let id = format!("{}-{}-{}", input.kind.as_str(), slug, &short[..6]);
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO categories (id, slug, name, kind, parent_id, image_path, sort_order, visible)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 2000, 1)",
            params![
                id,
                slug,
                name,
                input.kind.as_str(),
                input.parent_id,
                input.image_path
            ],
        )?;
        drop(conn);
        self.mirror_categories()?;
        Ok(self.get_category(&id)?.unwrap())
    }

    pub fn update_category(&self, category: &Category) -> Result<Category, DbError> {
        let name = category.name.trim();
        if name.is_empty() {
            return Err(DbError::InvalidInput("Nom de catégorie vide".into()));
        }
        self.conn.lock().unwrap().execute(
            "UPDATE categories SET name = ?1, parent_id = ?2, image_path = ?3,
                sort_order = ?4, visible = ?5 WHERE id = ?6",
            params![
                name,
                category.parent_id,
                category.image_path,
                category.sort_order,
                category.visible as i32,
                category.id
            ],
        )?;
        self.mirror_categories()?;
        Ok(self.get_category(&category.id)?.unwrap())
    }

    /// Les catégories issues du système sont masquées plutôt que supprimées (résynchronisées au démarrage).
    pub fn delete_category(&self, id: &str) -> Result<(), DbError> {
        let existing = self
            .get_category(id)?
            .ok_or_else(|| DbError::NotFound(id.into()))?;
        if existing.kind.is_hierarchical() {
            self.update_category(&Category {
                visible: false,
                ..existing
            })?;
            return Ok(());
        }
        self.conn
            .lock()
            .unwrap()
            .execute("DELETE FROM categories WHERE id = ?1", params![id])?;
        self.mirror_categories()
    }

    pub fn get_game_categories(&self, game_id: &str) -> Result<Vec<String>, DbError> {
        let conn = self.conn.lock().unwrap();
        let mut stmt =
            conn.prepare("SELECT category_id FROM game_categories WHERE game_id = ?1")?;
        let rows = stmt.query_map(params![game_id], |row| row.get::<_, String>(0))?;
        rows.collect::<Result<Vec<_>, _>>().map_err(Into::into)
    }

    pub fn set_game_categories(
        &self,
        game_id: &str,
        category_ids: &[String],
    ) -> Result<(), DbError> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "DELETE FROM game_categories WHERE game_id = ?1",
            params![game_id],
        )?;
        for (idx, cat_id) in category_ids.iter().enumerate() {
            conn.execute(
                "INSERT INTO game_categories (game_id, category_id, is_primary)
                 SELECT ?1, id, ?2 FROM categories WHERE id = ?3",
                params![game_id, if idx == 0 { 1 } else { 0 }, cat_id],
            )?;
        }
        Ok(())
    }

    pub fn get_games_by_category(&self, category_id: &str) -> Result<Vec<Game>, DbError> {
        let conn = self.conn.lock().unwrap();
        let sql = format!(
            "WITH RECURSIVE tree(id) AS (
                SELECT id FROM categories WHERE id = ?1
                UNION ALL
                SELECT c.id FROM categories c JOIN tree t ON c.parent_id = t.id
             )
             SELECT DISTINCT {} FROM games g
             LEFT JOIN game_categories gc ON gc.game_id = g.id
             WHERE g.hidden = 0 AND (
                gc.category_id IN (SELECT id FROM tree)
                OR EXISTS (SELECT 1 FROM categories c JOIN tree t ON t.id = c.id
                           WHERE c.kind = 'system' AND c.id = 'sys-' || g.system_id)
             ) ORDER BY g.title COLLATE NOCASE ASC",
            GAME_COLUMNS
        );
        let mut stmt = conn.prepare(&sql)?;
        let rows = stmt.query_map(params![category_id], Self::map_game_row)?;
        rows.collect::<Result<Vec<_>, _>>().map_err(Into::into)
    }
}
