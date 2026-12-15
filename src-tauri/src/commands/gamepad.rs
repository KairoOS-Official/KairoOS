use kairo_core::{
    detect_controllers, init_sdl, load_gamecontrollerdb, load_gamecontrollerdb_mappings,
};
use tauri::State;

use super::AppState;

#[tauri::command]
pub fn get_gamepad_mappings(
    state: State<'_, AppState>,
) -> Result<Vec<kairo_core::GamepadMapping>, String> {
    state.db.get_gamepad_mappings().map_err(|e| e.to_string())
}
#[tauri::command]
pub fn save_gamepad_mappings(
    mappings: Vec<kairo_core::GamepadMapping>,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state
        .db
        .save_gamepad_mappings(&mappings)
        .map_err(|e| e.to_string())
}
/// Detect all currently connected gamepads via SDL3.
#[tauri::command]
pub fn detect_gamepads() -> Result<Vec<kairo_core::DetectedController>, String> {
    Ok(detect_controllers())
}
/// Initialize SDL3 gamepad subsystem (called at startup).
#[tauri::command]
pub fn init_sdl_gamepad() -> Result<(), String> {
    init_sdl().map_err(|e| e.to_string())?;
    Ok(())
}
/// Load gamecontrollerdb.txt mappings into SDL3.
#[tauri::command]
pub fn load_gamepad_db(path: String) -> Result<i32, String> {
    let count =
        load_gamecontrollerdb_mappings(std::path::Path::new(&path)).map_err(|e| e.to_string())?;
    Ok(count)
}
/// Parse a gamecontrollerdb.txt file and return entries (without loading into SDL3).
#[tauri::command]
pub fn parse_gamepad_db(path: String) -> Result<Vec<kairo_core::GameControllerDbEntry>, String> {
    let entries = load_gamecontrollerdb(std::path::Path::new(&path)).map_err(|e| e.to_string())?;
    Ok(entries)
}
