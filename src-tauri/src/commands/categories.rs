use kairo_core::{AppPaths, Category, CategoryInput, Game};
use std::path::PathBuf;
use tauri::State;

use super::AppState;

const IMAGE_EXTENSIONS: &[&str] = &["png", "jpg", "jpeg", "webp", "gif", "svg"];

fn validate_image_path(raw: &str) -> Result<PathBuf, String> {
    if raw.trim().is_empty() || raw.contains('\0') {
        return Err("Chemin d'image invalide".into());
    }
    let path = PathBuf::from(raw);
    if !path.is_absolute() {
        return Err("Chemin d'image absolu requis".into());
    }
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if !IMAGE_EXTENSIONS.contains(&ext.as_str()) {
        return Err(format!("Extension d'image non supportée: .{}", ext));
    }
    std::fs::canonicalize(&path).map_err(|e| format!("Image introuvable: {}", e))
}

fn clean_path(path: PathBuf) -> String {
    let s = path.to_string_lossy().to_string();
    s.strip_prefix(r"\\?\").unwrap_or(&s).to_string()
}

#[tauri::command]
pub fn get_categories(state: State<'_, AppState>) -> Result<Vec<Category>, String> {
    state.db.get_categories().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_category_games(
    category_id: String,
    state: State<'_, AppState>,
) -> Result<Vec<Game>, String> {
    state
        .db
        .get_games_by_category(&category_id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_game_categories(
    game_id: String,
    state: State<'_, AppState>,
) -> Result<Vec<String>, String> {
    state
        .db
        .get_game_categories(&game_id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn set_game_categories(
    game_id: String,
    category_ids: Vec<String>,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state
        .db
        .set_game_categories(&game_id, &category_ids)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn create_category(
    input: CategoryInput,
    state: State<'_, AppState>,
) -> Result<Category, String> {
    if let Some(ref image) = input.image_path {
        validate_image_path(image)?;
    }
    state.db.create_category(input).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_category(category: Category, state: State<'_, AppState>) -> Result<Category, String> {
    if let Some(ref image) = category.image_path {
        validate_image_path(image)?;
    }
    state
        .db
        .update_category(&category)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_category(category_id: String, state: State<'_, AppState>) -> Result<(), String> {
    state
        .db
        .delete_category(&category_id)
        .map_err(|e| e.to_string())
}

/// Importe une image locale pour une catégorie (copie dans config/images/categories/).
#[tauri::command]
pub fn import_category_image(
    category_id: String,
    image_path: String,
    state: State<'_, AppState>,
) -> Result<Category, String> {
    let mut category = state
        .db
        .get_category(&category_id)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Catégorie introuvable: {}", category_id))?;

    let source = validate_image_path(&image_path)?;
    let ext = source
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("png")
        .to_ascii_lowercase();
    let safe_id = kairo_core::db::categories::slugify(&category_id);
    let dest_dir = AppPaths::get_config_dir().join("images").join("categories");
    std::fs::create_dir_all(&dest_dir).map_err(|e| e.to_string())?;
    let dest = dest_dir.join(format!("{}.{}", safe_id, ext));
    std::fs::copy(&source, &dest).map_err(|e| format!("Copie image impossible: {}", e))?;

    category.image_path = Some(clean_path(dest));
    state
        .db
        .update_category(&category)
        .map_err(|e| e.to_string())
}
