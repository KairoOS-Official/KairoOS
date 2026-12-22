use std::sync::{Arc, RwLock};

use kairo_core::{Database, Launcher};

pub mod categories;
pub mod emulators;
pub mod gamepad;
pub mod games;
pub mod launcher;
pub mod mode;
pub mod plugins;
pub mod remote;
pub mod scanner;
pub mod settings;
pub mod systems;
pub mod themes;
pub mod utils;

pub use categories::*;
pub use emulators::*;
pub use gamepad::*;
pub use games::*;
pub use launcher::*;
pub use mode::*;
pub use plugins::*;
pub use remote::*;
pub use scanner::*;
pub use settings::*;
pub use systems::*;
pub use themes::*;
pub use utils::*;

pub struct AppState {
    pub db: Database,
    pub launcher: Launcher,
    pub app_mode: Arc<RwLock<String>>,
    pub plugin_manager: kairo_core::PluginManager,
}
