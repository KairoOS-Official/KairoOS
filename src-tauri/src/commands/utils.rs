use std::fs;

/// Ouvre le dossier des journaux d'erreurs (logs) dans l'explorateur Windows
#[tauri::command]
pub fn open_logs_folder() -> Result<(), String> {
    let logs_dir = kairo_core::AppPaths::get_logs_dir();
    let _ = std::fs::create_dir_all(&logs_dir);
    #[cfg(windows)]
    {
        let _ = std::process::Command::new("explorer")
            .arg(&logs_dir)
            .spawn();
    }
    Ok(())
}
#[tauri::command]
pub fn open_emulators_folder() -> Result<(), String> {
    let dir = kairo_core::AppPaths::get_emulators_dir();
    let _ = fs::create_dir_all(&dir);
    #[cfg(windows)]
    {
        std::process::Command::new("explorer")
            .arg(&dir)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}
