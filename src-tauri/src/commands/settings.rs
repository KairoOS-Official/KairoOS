use kairo_core::AppSettings;
use tauri::{State, Window};

use super::AppState;

#[tauri::command]
pub fn get_app_settings(state: State<'_, AppState>) -> Result<AppSettings, String> {
    state.db.get_app_settings().map_err(|e| e.to_string())
}
#[tauri::command]
pub fn save_app_settings(
    settings: AppSettings,
    window: Window,
    state: State<'_, AppState>,
) -> Result<(), String> {
    use tauri::Emitter;
    let _ = window.set_fullscreen(settings.fullscreen);
    let _ = window.set_always_on_top(settings.always_on_top);
    state
        .db
        .save_app_settings(&settings)
        .map_err(|e| e.to_string())?;
    let _ = window.emit("kairo://settings-updated", &settings);
    Ok(())
}
#[tauri::command]
pub fn set_fullscreen(fullscreen: bool, window: Window) -> Result<(), String> {
    window.set_fullscreen(fullscreen).map_err(|e| e.to_string())
}
#[tauri::command]
pub fn set_always_on_top(
    always_on_top: bool,
    window: Window,
    state: State<'_, AppState>,
) -> Result<(), String> {
    window
        .set_always_on_top(always_on_top)
        .map_err(|e| e.to_string())?;
    if let Ok(mut settings) = state.db.get_app_settings() {
        settings.always_on_top = always_on_top;
        let _ = state.db.save_app_settings(&settings);
    }
    Ok(())
}
#[tauri::command]
pub fn toggle_fullscreen(window: Window) -> Result<bool, String> {
    let current = window.is_fullscreen().map_err(|e| e.to_string())?;
    let next = !current;
    window.set_fullscreen(next).map_err(|e| e.to_string())?;
    Ok(next)
}
/// Exporte les fichiers de configuration vers un fichier zip
#[tauri::command]
pub fn export_config(dest_zip_path: String) -> Result<(), String> {
    let config_dir = kairo_core::paths::AppPaths::get_config_dir();
    if !config_dir.exists() {
        return Err("Le dossier config n'existe pas".into());
    }
    #[cfg(windows)]
    {
        let cmd = format!(
            "Compress-Archive -Path '{}' -DestinationPath '{}' -Force",
            config_dir.join("*").display(),
            dest_zip_path
        );
        let status = std::process::Command::new("powershell")
            .args(["-Command", &cmd])
            .status()
            .map_err(|e| e.to_string())?;
        if !status.success() {
            return Err("Échec de la compression de la configuration".into());
        }
    }
    Ok(())
}
/// Restaure les fichiers de configuration depuis un fichier zip
#[tauri::command]
pub fn import_config(src_zip_path: String) -> Result<(), String> {
    if !std::path::Path::new(&src_zip_path).exists() {
        return Err("Fichier zip introuvable".into());
    }
    let config_dir = kairo_core::paths::AppPaths::get_config_dir();
    let _ = std::fs::create_dir_all(&config_dir);
    #[cfg(windows)]
    {
        let cmd = format!(
            "Expand-Archive -Path '{}' -DestinationPath '{}' -Force",
            src_zip_path,
            config_dir.display()
        );
        let status = std::process::Command::new("powershell")
            .args(["-Command", &cmd])
            .status()
            .map_err(|e| e.to_string())?;
        if !status.success() {
            return Err("Échec de l'extraction de la configuration".into());
        }
    }
    Ok(())
}
/// Réinitialise tous les paramètres de KaïroOS à leurs valeurs par défaut
#[tauri::command]
pub fn reset_settings(state: State<'_, AppState>) -> Result<kairo_core::AppSettings, String> {
    let defaults = kairo_core::AppSettings::default();
    state
        .db
        .save_app_settings(&defaults)
        .map_err(|e| e.to_string())?;
    let config_path = kairo_core::paths::AppPaths::get_config_dir().join("settings.json");
    if let Ok(json_str) = serde_json::to_string_pretty(&defaults) {
        let _ = std::fs::write(config_path, json_str);
    }
    Ok(defaults)
}
