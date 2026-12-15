use kairo_core::{Game, GameConfig, GameConfigPreset, LocalGameMetadata, RomScanner};
use std::fs;
use std::path::Path;
use tauri::State;

use super::AppState;

#[tauri::command]
pub fn get_games_by_system(
    system_id: String,
    state: State<'_, AppState>,
) -> Result<Vec<Game>, String> {
    state
        .db
        .get_games_by_system(&system_id)
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn get_all_games(state: State<'_, AppState>) -> Result<Vec<Game>, String> {
    state.db.get_all_games().map_err(|e| e.to_string())
}
#[tauri::command]
pub fn get_favorite_games(state: State<'_, AppState>) -> Result<Vec<Game>, String> {
    state.db.get_favorite_games().map_err(|e| e.to_string())
}
#[tauri::command]
pub fn get_recent_games(
    limit: Option<usize>,
    state: State<'_, AppState>,
) -> Result<Vec<Game>, String> {
    state
        .db
        .get_recently_played_games(limit.unwrap_or(20))
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn get_game_details(
    game_id: String,
    state: State<'_, AppState>,
) -> Result<(Option<Game>, Option<GameConfig>), String> {
    let game = state
        .db
        .get_game_by_id(&game_id)
        .map_err(|e| e.to_string())?;
    let config = state
        .db
        .get_game_config(&game_id)
        .map_err(|e| e.to_string())?;
    Ok((game, config))
}
#[tauri::command]
pub fn toggle_favorite(game_id: String, state: State<'_, AppState>) -> Result<bool, String> {
    state
        .db
        .toggle_favorite(&game_id)
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn update_game_config(config: GameConfig, state: State<'_, AppState>) -> Result<(), String> {
    state
        .db
        .upsert_game_config(&config)
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn get_game_config_presets(
    state: State<'_, AppState>,
) -> Result<Vec<GameConfigPreset>, String> {
    state
        .db
        .get_game_config_presets()
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn save_game_config_preset(
    preset: GameConfigPreset,
    state: State<'_, AppState>,
) -> Result<(), String> {
    if preset.id.trim().is_empty() || preset.name.trim().is_empty() {
        return Err("Preset invalide : id et name requis".into());
    }
    state
        .db
        .upsert_game_config_preset(&preset)
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn delete_game_config_preset(
    preset_id: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state
        .db
        .delete_game_config_preset(&preset_id)
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn apply_game_config_preset(
    game_id: String,
    preset_id: String,
    state: State<'_, AppState>,
) -> Result<GameConfig, String> {
    if state
        .db
        .get_game_by_id(&game_id)
        .map_err(|e| e.to_string())?
        .is_none()
    {
        return Err(format!("Jeu introuvable: {}", game_id));
    }
    state
        .db
        .apply_game_config_preset(&game_id, &preset_id)
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn save_local_game_metadata(
    game_id: String,
    metadata: LocalGameMetadata,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let mut game = state
        .db
        .get_game_by_id(&game_id)
        .map_err(|e| e.to_string())?
        .ok_or_else(|| format!("Jeu introuvable: {}", game_id))?;

    // 1. Mettre à jour en base SQLite
    game.title = metadata.title.clone();
    if metadata.franchise.is_some() {
        game.franchise = metadata.franchise.clone();
    }
    if metadata.genre.is_some() {
        game.genre = metadata.genre.clone();
    }
    if metadata.developer.is_some() {
        game.developer = metadata.developer.clone();
    }
    if metadata.publisher.is_some() {
        game.publisher = metadata.publisher.clone();
    }
    if metadata.release_date.is_some() {
        game.release_date = metadata.release_date.clone();
    }
    if metadata.synopsis.is_some() {
        game.synopsis = metadata.synopsis.clone();
    }
    if metadata.rating.is_some() {
        game.rating = metadata.rating;
    }
    if metadata.players.is_some() {
        game.players = metadata.players;
    }
    if metadata.cover_url.is_some() {
        game.cover_url = metadata.cover_url.clone();
    }
    if metadata.backdrop_url.is_some() {
        game.backdrop_url = metadata.backdrop_url.clone();
    }
    // Note: Since DB game struct doesn't have screenshots or video_url, we just store them in metadata.json if we want.

    state.db.update_game(&game).map_err(|e| e.to_string())?;

    // 2. Écrire le fichier JSON adjacent à la ROM
    let rom_path = Path::new(&game.file_path);
    if let Some(parent) = rom_path.parent() {
        let json_path = parent.join("metadata.json");
        if let Ok(json_str) = serde_json::to_string_pretty(&metadata) {
            let _ = fs::write(json_path, json_str);
        }
    }

    Ok(())
}
#[tauri::command]
#[allow(clippy::too_many_arguments)]
pub fn add_manual_game(
    file_path: String,
    system_id: String,
    title: Option<String>,
    cover_url: Option<String>,
    franchise: Option<String>,
    genre: Option<String>,
    developer: Option<String>,
    release_date: Option<String>,
    synopsis: Option<String>,
    rating: Option<f32>,
    players: Option<u32>,
    state: State<'_, AppState>,
) -> Result<Game, String> {
    let path = Path::new(&file_path);
    let file_name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("unknown")
        .to_string();

    let file_size = if path.exists() {
        path.metadata().map(|m| m.len()).unwrap_or(0)
    } else {
        0
    };

    let clean_title = title.unwrap_or_else(|| RomScanner::clean_game_title(&file_name));

    let short_id = uuid::Uuid::new_v4().to_string().replace('-', "");
    let id = format!("{}-{}", system_id, &short_id[..8]);
    let now = chrono::Utc::now();

    let game = Game {
        id: id.clone(),
        system_id,
        title: clean_title,
        original_title: None,
        file_path: file_path.clone(),
        file_name,
        file_size,
        file_hash: None,
        franchise,
        cover_url,
        backdrop_url: None,
        logo_url: None,
        release_date,
        publisher: None,
        developer,
        genre,
        players: players.or(Some(1)),
        rating: rating.or(Some(4.5)),
        synopsis,
        favorite: false,
        hidden: false,
        play_count: 0,
        play_time_seconds: 0,
        last_played: None,
        created_at: now,
        updated_at: now,
    };

    state.db.insert_game(&game).map_err(|e| e.to_string())?;

    let config = GameConfig {
        id: format!("cfg-{}", id),
        game_id: id,
        emulator_id_override: None,
        custom_cli_args: None,
        custom_core: None,
        screen_ratio: None,
        shader: None,
        auto_save_state: true,
        forced_fullscreen: None,
    };
    let _ = state.db.upsert_game_config(&config);

    Ok(game)
}
/// Supprime un jeu de la base de données (ne supprime PAS les fichiers du disque)
#[tauri::command]
pub fn delete_game(game_id: String, state: State<'_, AppState>) -> Result<(), String> {
    state.db.delete_game(&game_id).map_err(|e| e.to_string())
}
/// Supprime de la base de données tous les jeux dont le fichier ROM n'existe plus sur le disque.
/// Retourne le nombre d'entrées supprimées.
#[tauri::command]
pub fn purge_missing_games(state: State<'_, AppState>) -> Result<usize, String> {
    let games = state.db.get_all_games().map_err(|e| e.to_string())?;
    let mut removed = 0usize;

    for game in games {
        if !std::path::Path::new(&game.file_path).exists() {
            if let Ok(()) = state.db.delete_game(&game.id) {
                removed += 1;
            }
        }
    }

    Ok(removed)
}
