use kairo_core::LaunchStatus;
use tauri::State;

use super::AppState;

#[tauri::command]
pub fn launch_game(game_id: String, state: State<'_, AppState>) -> Result<LaunchStatus, String> {
    state
        .launcher
        .launch_game_by_id(&game_id)
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn get_launcher_status(state: State<'_, AppState>) -> LaunchStatus {
    state.launcher.get_status()
}
#[tauri::command]
pub fn kill_running_game(state: State<'_, AppState>) -> Result<(), String> {
    state
        .launcher
        .kill_current_game()
        .map_err(|e| e.to_string())
}
