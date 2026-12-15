use kairo_core::{LibretroCoreInfo, MameMachine, RomScanner, ScanStats};
use std::path::{Path, PathBuf};
use tauri::State;

use super::AppState;

#[tauri::command]
pub fn scan_roms_directory(
    path: String,
    calculate_hashes: Option<bool>,
    state: State<'_, AppState>,
) -> Result<ScanStats, String> {
    let resolved_path = if path.is_empty() || path == "./roms" || path == "roms" {
        kairo_core::paths::AppPaths::get_default_roms_dir()
    } else {
        std::path::PathBuf::from(&path)
    };
    let scanner =
        RomScanner::new(state.db.clone()).with_hash_calculation(calculate_hashes.unwrap_or(false));
    scanner
        .scan_directory(resolved_path)
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn organize_game_into_franchise(
    game_id: String,
    franchise_name: String,
    target_base_dir: Option<String>,
    state: State<'_, AppState>,
) -> Result<String, String> {
    let game = state
        .db
        .get_game_by_id(&game_id)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Jeu introuvable: {}", game_id))?;

    let base_dir = if let Some(dir) = target_base_dir {
        PathBuf::from(dir)
    } else {
        Path::new(&game.file_path)
            .parent()
            .unwrap_or_else(|| Path::new("."))
            .to_path_buf()
    };

    let scanner = RomScanner::new(state.db.clone());
    let new_path = scanner
        .organize_game_into_franchise(&game_id, &franchise_name, &base_dir)
        .map_err(|e| e.to_string())?;

    Ok(new_path.to_string_lossy().to_string())
}
#[tauri::command]
pub fn get_libretro_cores(
    info_dir: String,
    cores_dir: Option<String>,
) -> Result<Vec<LibretroCoreInfo>, String> {
    let cores_path = cores_dir.as_deref().map(Path::new);
    kairo_core::scanner::scan_libretro_cores(Path::new(&info_dir), cores_path)
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn parse_mame_listxml_file(path: String) -> Result<Vec<MameMachine>, String> {
    let content = std::fs::read_to_string(&path)
        .map_err(|e| format!("Impossible de lire {}: {}", path, e))?;
    kairo_core::parse_mame_listxml(&content).map_err(|e| e.to_string())
}
