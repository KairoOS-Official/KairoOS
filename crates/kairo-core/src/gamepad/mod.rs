// ─────────────────────────────────────────────────────────────
// FlowCreativeStudio · Flow (Florian)
// sig: FCS-SIG-2026:e2848c38514d22829359a8cedb77c1df2960c7ae3e946d90803516a68b87bd67
// ─────────────────────────────────────────────────────────────

pub mod db;
pub mod mapping;
pub mod sdl;

pub use db::{load_gamecontrollerdb, GameControllerDbEntry};
pub use mapping::{
    generate_retroarch_config, generate_retroarch_config_from_sdl, sdl_mapping_to_retroarch_lines,
};
pub use sdl::{
    add_mapping, detect_controllers, init_sdl, load_gamecontrollerdb_mappings, SdlContext,
};

use serde::{Deserialize, Serialize};
use thiserror::Error;

/// Information about a detected SDL3 gamepad device
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DetectedController {
    pub id: i32,
    pub name: String,
    pub guid: String,
    pub mapping: Option<String>,
    pub connected: bool,
}

/// Errors from the gamepad subsystem
#[derive(Error, Debug)]
pub enum GamepadError {
    #[error("SDL initialization failed: {0}")]
    SdlInit(String),
    #[error("Gamepad subsystem unavailable: {0}")]
    SubsystemUnavailable(String),
    #[error("Failed to open gamepad {0}: {1}")]
    OpenFailed(i32, String),
    #[error("No gamepads detected")]
    NoGamepads,
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
    #[error("SDL error: {0}")]
    Sdl(String),
}
