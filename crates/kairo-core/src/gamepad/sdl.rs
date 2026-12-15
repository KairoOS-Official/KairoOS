// ─────────────────────────────────────────────────────────────
// FlowCreativeStudio · Flow (Florian)
// sig: FCS-SIG-2026:e2848c38514d22829359a8cedb77c1df2960c7ae3e946d90803516a68b87bd67
// ─────────────────────────────────────────────────────────────

use crate::gamepad::{DetectedController, GamepadError};
use sdl3::{GamepadSubsystem, Sdl};
use std::path::Path;
use std::sync::OnceLock;

static SDL_CTX: OnceLock<usize> = OnceLock::new();

/// Marker type proving SDL3 has been initialized.
/// The actual SDL guard is leaked (Box::into_raw) so SDL_Quit is never called
/// during the application lifetime.
pub struct SdlContext {
    _private: (),
}

impl Default for SdlContext {
    fn default() -> Self {
        Self::new()
    }
}

impl SdlContext {
    pub fn new() -> Self {
        Self { _private: () }
    }
}

/// Initialize SDL3 with the gamepad subsystem.
/// Must be called on the main thread before any other gamepad functions.
pub fn init_sdl() -> Result<SdlContext, GamepadError> {
    let sdl = sdl3::init().map_err(|e| GamepadError::SdlInit(e.to_string()))?;
    let ptr = Box::into_raw(Box::new(sdl)) as usize;
    SDL_CTX
        .set(ptr)
        .map_err(|_| GamepadError::Sdl("SDL already initialized".into()))?;
    Ok(SdlContext { _private: () })
}

fn get_sdl() -> Option<&'static Sdl> {
    SDL_CTX.get().map(|&ptr| unsafe { &*(ptr as *const Sdl) })
}

fn gamepad_subsystem() -> Result<GamepadSubsystem, GamepadError> {
    let sdl = get_sdl()
        .ok_or_else(|| GamepadError::SubsystemUnavailable("SDL not initialized".into()))?;
    sdl.gamepad()
        .map_err(|e| GamepadError::SubsystemUnavailable(e.to_string()))
}

/// Detect all currently connected gamepads via SDL3.
pub fn detect_controllers() -> Vec<DetectedController> {
    let gamepad = match gamepad_subsystem() {
        Ok(g) => g,
        Err(_) => return Vec::new(),
    };

    let mut controllers = Vec::new();
    if let Ok(ids) = gamepad.gamepads() {
        for id in ids {
            if !gamepad.is_gamepad(id) {
                continue;
            }

            let name = gamepad
                .name_for_id(id)
                .unwrap_or_else(|_| "Unknown Controller".to_string());
            let guid = gamepad.guid_for_id(id);
            let guid_str = guid.string();
            let mapping = gamepad.mapping_for_guid(guid).ok();

            let connected = gamepad.open(id).is_ok();

            controllers.push(DetectedController {
                id: id.raw() as i32,
                name,
                guid: guid_str,
                mapping,
                connected,
            });
        }
    }

    controllers
}

/// Load gamecontrollerdb.txt mappings into the SDL3 gamepad subsystem.
/// Returns the number of mappings loaded.
pub fn load_gamecontrollerdb_mappings(path: &Path) -> Result<i32, GamepadError> {
    let gamepad = gamepad_subsystem()?;
    let count = gamepad
        .load_mappings(path)
        .map_err(|e| GamepadError::Io(std::io::Error::other(e.to_string())))?;
    Ok(count)
}

/// Add a single SDL gamecontrollerdb mapping string.
pub fn add_mapping(mapping: &str) -> Result<(), GamepadError> {
    let gamepad = gamepad_subsystem()?;
    gamepad
        .add_mapping(mapping)
        .map_err(|e| GamepadError::Sdl(format!("Failed to add mapping: {:?}", e)))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_detected_controller_serialization() {
        let ctrl = DetectedController {
            id: 0,
            name: "Test Controller".to_string(),
            guid: "030000004c050000cc09000011010000".to_string(),
            mapping: Some("a:b0,b:b1".to_string()),
            connected: true,
        };
        let json = serde_json::to_string(&ctrl).unwrap();
        assert!(json.contains("Test Controller"));
        assert!(json.contains("030000004c050000cc09000011010000"));
    }
}
