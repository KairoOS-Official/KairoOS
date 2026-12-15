use kairo_core::RemoteConfig;
use tauri::State;

use super::AppState;

#[tauri::command]
pub fn get_remote_config() -> RemoteConfig {
    // Ne jamais exposer le PIN ni son hash au frontend
    RemoteConfig::load().public_config()
}
#[tauri::command]
pub fn save_remote_config(config: RemoteConfig, state: State<'_, AppState>) -> Result<(), String> {
    RemoteConfig::save(&config).map_err(|e| e.to_string())?;
    // Redémarre tout plugin fournissant le service builtin remote_server
    state
        .plugin_manager
        .restart_by_builtin_service("remote_server");
    Ok(())
}
