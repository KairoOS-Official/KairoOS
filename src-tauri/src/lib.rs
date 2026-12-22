use std::sync::{Arc, RwLock};
use tauri::Manager;

pub mod commands;
use commands::AppState;
use kairo_core::{init_sdl, Database, Launcher};

fn init_logging_and_panic_hook() {
    let logs_dir = kairo_core::AppPaths::get_logs_dir();
    let _ = std::fs::create_dir_all(&logs_dir);
    let crash_file = logs_dir.join("crash.log");

    kairo_core::AppPaths::log("INFO", "=== Démarrage de KaïroOS ===");

    let default_hook = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |panic_info| {
        let now = chrono::Local::now().format("%Y-%m-%d %H:%M:%S").to_string();
        let payload = if let Some(s) = panic_info.payload().downcast_ref::<&str>() {
            (*s).to_string()
        } else if let Some(s) = panic_info.payload().downcast_ref::<String>() {
            s.clone()
        } else {
            "Panique inconnue".to_string()
        };
        let location = if let Some(loc) = panic_info.location() {
            format!("{}:{}:{}", loc.file(), loc.line(), loc.column())
        } else {
            "localisation inconnue".to_string()
        };

        let msg = format!("[{}] [PANIC] {} à {}", now, payload, location);
        eprintln!("{}", msg);
        kairo_core::AppPaths::log("PANIC", &format!("{} à {}", payload, location));

        use std::io::Write;
        if let Ok(mut f) = std::fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(&crash_file)
        {
            let _ = writeln!(f, "{}", msg);
        }

        default_hook(panic_info);
    }));
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    init_logging_and_panic_hook();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .setup(|app| {
            // Détection du mode CLI (--mode kiosk / --mode admin / --kiosk)
            let args: Vec<String> = std::env::args().collect();
            let mut cli_mode: Option<String> = None;

            for i in 0..args.len() {
                if args[i] == "--mode" && i + 1 < args.len() {
                    cli_mode = Some(args[i + 1].to_lowercase());
                } else if args[i] == "--kiosk" {
                    cli_mode = Some("kiosk".to_string());
                } else if args[i] == "--admin" {
                    cli_mode = Some("admin".to_string());
                }
            }

            // Initialisation des données et de la base SQLite via AppPaths (Mode Portable vs %APPDATA%)
            let db_path = kairo_core::AppPaths::get_database_path();
            let db =
                Database::open(&db_path).expect("Impossible d'initialiser la base SQLite KaïroOS");

            // Initialiser SDL3 pour la détection des manettes (gamepad subsystem)
            let _ = init_sdl();

            let launcher = Launcher::new(db.clone());

            let settings = db.get_app_settings().unwrap_or_default();
            let initial_mode = match cli_mode {
                Some(m) => m,
                None => {
                    if settings.kiosk_mode {
                        "kiosk".to_string()
                    } else {
                        "admin".to_string()
                    }
                }
            };

            let app_mode = Arc::new(RwLock::new(initial_mode));

            let plugin_manager =
                kairo_core::PluginManager::new(Some(db.clone()), Some(launcher.clone()));

            // Pont temps-réel : connecter les événements du serveur distant à l'IPC Tauri (UI Desktop)
            let app_handle_for_remote = app.handle().clone();
            let app_mode_for_event = Arc::clone(&app_mode);
            plugin_manager.set_remote_event_callback(Arc::new(move |event| {
                use tauri::Emitter;
                match event {
                    kairo_core::RemoteEvent::SettingsUpdated(settings) => {
                        if let Some(main_window) = app_handle_for_remote.get_webview_window("main")
                        {
                            let _ = main_window.set_fullscreen(settings.fullscreen);
                            let _ = main_window.set_always_on_top(settings.always_on_top);
                        }
                        let _ = app_handle_for_remote.emit("kairo://settings-updated", *settings);
                    }
                    kairo_core::RemoteEvent::ThemeChanged(theme_id) => {
                        let _ = app_handle_for_remote.emit("kairo://theme-changed", theme_id);
                    }
                    kairo_core::RemoteEvent::ThemeUpdated(theme_id) => {
                        let _ = app_handle_for_remote.emit("kairo://theme-updated", theme_id);
                    }
                    kairo_core::RemoteEvent::KioskChanged(kiosk) => {
                        if let Ok(mut mode) = app_mode_for_event.write() {
                            *mode = if kiosk {
                                "kiosk".to_string()
                            } else {
                                "admin".to_string()
                            };
                        }
                        let _ = app_handle_for_remote.emit("kairo://kiosk-changed", kiosk);
                    }
                    kairo_core::RemoteEvent::EmulatorsUpdated(emus) => {
                        let _ = app_handle_for_remote.emit("kairo://emulators-updated", emus);
                    }
                    kairo_core::RemoteEvent::PluginsUpdated => {
                        let _ = app_handle_for_remote.emit("kairo://plugins-updated", ());
                    }
                }
            }));

            // Starter du service builtin remote_server (kairo-plugins ne dépend pas de kairo-remote)
            plugin_manager.set_builtin_service_starter(kairo_core::remote_builtin_starter());

            plugin_manager.auto_start_enabled_plugins();

            // Appliquer le mode plein écran et always on top au démarrage selon les paramètres sauvegardés
            if let Some(main_window) = app.get_webview_window("main") {
                let _ = main_window.set_fullscreen(settings.fullscreen);
                let _ = main_window.set_always_on_top(settings.always_on_top);
            }

            app.manage(AppState {
                db,
                launcher,
                app_mode,
                plugin_manager,
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::settings::get_app_settings,
            commands::settings::save_app_settings,
            commands::settings::set_fullscreen,
            commands::settings::set_always_on_top,
            commands::settings::toggle_fullscreen,
            commands::categories::get_categories,
            commands::categories::get_category_games,
            commands::categories::get_game_categories,
            commands::categories::set_game_categories,
            commands::categories::create_category,
            commands::categories::update_category,
            commands::categories::delete_category,
            commands::categories::import_category_image,
            commands::systems::get_systems,
            commands::systems::get_system_by_id,
            commands::emulators::get_emulators,
            commands::emulators::update_emulator_path,
            commands::games::get_games_by_system,
            commands::games::get_all_games,
            commands::games::get_favorite_games,
            commands::games::get_recent_games,
            commands::games::get_game_details,
            commands::games::toggle_favorite,
            commands::games::update_game_config,
            commands::games::get_game_config_presets,
            commands::games::save_game_config_preset,
            commands::games::delete_game_config_preset,
            commands::games::apply_game_config_preset,
            commands::scanner::scan_roms_directory,
            commands::scanner::preview_roms_directory,
            commands::scanner::get_libretro_cores,
            commands::scanner::parse_mame_listxml_file,
            commands::scanner::organize_game_into_franchise,
            commands::games::save_local_game_metadata,
            commands::launcher::launch_game,
            commands::launcher::get_launcher_status,
            commands::launcher::kill_running_game,
            commands::gamepad::get_gamepad_mappings,
            commands::gamepad::save_gamepad_mappings,
            commands::gamepad::detect_gamepads,
            commands::gamepad::init_sdl_gamepad,
            commands::gamepad::load_gamepad_db,
            commands::gamepad::parse_gamepad_db,
            commands::mode::get_app_mode,
            commands::mode::set_app_mode,
            commands::remote::get_remote_config,
            commands::remote::save_remote_config,
            commands::games::add_manual_game,
            commands::games::delete_game,
            commands::games::purge_missing_games,
            commands::themes::get_themes,
            commands::themes::get_theme,
            commands::themes::set_theme,
            commands::themes::save_theme,
            commands::themes::create_theme,
            commands::themes::delete_theme,
            commands::themes::open_themes_folder,
            commands::utils::open_logs_folder,
            commands::emulators::test_emulator_exe,
            commands::settings::export_config,
            commands::settings::import_config,
            commands::settings::reset_settings,
            commands::themes::download_community_theme,
            commands::plugins::get_plugins,
            commands::plugins::get_plugin,
            commands::plugins::enable_plugin,
            commands::plugins::disable_plugin,
            commands::plugins::install_plugin,
            commands::plugins::install_plugin_from_url,
            commands::plugins::confirm_install_plugin,
            commands::plugins::uninstall_plugin,
            commands::plugins::update_plugin_settings,
            commands::plugins::get_plugin_commands,
            commands::plugins::run_plugin_command,
            commands::plugins::open_plugins_folder,
            commands::plugins::get_plugin_contributions,
            commands::emulators::get_emulator_catalog,
            commands::emulators::download_emulator,
            commands::emulators::scan_and_auto_detect_emulators,
            commands::utils::open_emulators_folder,
        ])
        .run(tauri::generate_context!())
        .expect("Erreur lors de l'exécution de KaïroOS");
}
