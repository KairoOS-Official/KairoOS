use kairo_core::{LibretroCoreInfo, MameMachine, RomScanner, ScanStats, System};
use serde::Serialize;
use std::path::{Path, PathBuf};
use tauri::State;
use walkdir::WalkDir;

use super::AppState;

const PREVIEW_LIMIT: usize = 200;

#[derive(Debug, Serialize)]
pub struct ScanPreviewItem {
    pub title: String,
    pub file_name: String,
    pub system_id: String,
    pub already_imported: bool,
}

fn resolve_scan_dir(path: &str) -> Result<PathBuf, String> {
    let resolved = if path.trim().is_empty() || path == "./roms" || path == "roms" {
        kairo_core::paths::AppPaths::get_default_roms_dir()
    } else {
        if path.contains('\0') || path.contains("..") {
            return Err("Chemin de dossier invalide".into());
        }
        let p = PathBuf::from(path);
        if !p.is_absolute() {
            return Err("Chemin de dossier absolu requis".into());
        }
        p
    };
    std::fs::canonicalize(&resolved).map_err(|e| format!("Dossier introuvable: {}", e))
}

fn validate_base_dir(dir: &str) -> Result<PathBuf, String> {
    if dir.contains('\0') || dir.contains("..") {
        return Err("Chemin de destination invalide".into());
    }
    let path = PathBuf::from(dir);
    if !path.is_absolute() {
        return Err("Chemin de destination absolu requis".into());
    }
    std::fs::canonicalize(&path).map_err(|e| format!("Dossier introuvable: {}", e))
}

#[tauri::command]
pub fn scan_roms_directory(
    path: String,
    calculate_hashes: Option<bool>,
    state: State<'_, AppState>,
) -> Result<ScanStats, String> {
    let resolved_path = resolve_scan_dir(&path)?;
    let scanner =
        RomScanner::new(state.db.clone()).with_hash_calculation(calculate_hashes.unwrap_or(false));
    scanner
        .scan_directory(resolved_path)
        .map_err(|e| e.to_string())
}

/// Aperçu en lecture seule avant import (titre, système, déduplication par chemin).
#[tauri::command]
pub fn preview_roms_directory(
    path: String,
    state: State<'_, AppState>,
) -> Result<Vec<ScanPreviewItem>, String> {
    let root = resolve_scan_dir(&path)?;
    let systems: Vec<System> = state.db.get_systems().map_err(|e| e.to_string())?;
    let scanner = RomScanner::new(state.db.clone());
    let mut items = Vec::new();

    for entry in WalkDir::new(&root)
        .follow_links(true)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        if items.len() >= PREVIEW_LIMIT || !entry.file_type().is_file() {
            continue;
        }
        let file_path = entry.path();
        let Some(file_name) = file_path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        if file_name.starts_with('.') || file_name.eq_ignore_ascii_case("desktop.ini") {
            continue;
        }
        let Some(ext) = file_path.extension().and_then(|e| e.to_str()) else {
            continue;
        };
        let ext = ext.to_ascii_lowercase();
        if matches!(
            ext.as_str(),
            "" | "json" | "png" | "jpg" | "jpeg" | "webp" | "txt"
        ) {
            continue;
        }
        if let Some(system) = scanner.detect_system(file_path, &ext, &systems) {
            let path_str = file_path.to_string_lossy().to_string();
            let already_imported = state
                .db
                .get_game_by_path(&path_str)
                .map_err(|e| e.to_string())?
                .is_some();
            items.push(ScanPreviewItem {
                title: RomScanner::clean_game_title(file_name),
                file_name: file_name.to_string(),
                system_id: system.id.clone(),
                already_imported,
            });
        }
    }
    Ok(items)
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

    let base_dir = match target_base_dir {
        Some(dir) => validate_base_dir(&dir)?,
        None => Path::new(&game.file_path)
            .parent()
            .unwrap_or_else(|| Path::new("."))
            .to_path_buf(),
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
