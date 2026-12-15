// ─────────────────────────────────────────────────────────────
// FlowCreativeStudio · Flow (Florian)
// sig: FCS-SIG-2026:e2848c38514d22829359a8cedb77c1df2960c7ae3e946d90803516a68b87bd67
// ─────────────────────────────────────────────────────────────

use crate::models::GamepadMapping;

/// SDL3 button name → RetroArch config key (without player index)
const SDL_TO_RA_BUTTONS: &[(&str, &str)] = &[
    ("a", "a_btn"),
    ("b", "b_btn"),
    ("x", "x_btn"),
    ("y", "y_btn"),
    ("leftshoulder", "l_btn"),
    ("rightshoulder", "r_btn"),
    ("lefttrigger", "l2_btn"),
    ("righttrigger", "r2_btn"),
    ("start", "start_btn"),
    ("back", "select_btn"),
    ("guide", "hotkey_btn"),
    ("dpup", "up_btn"),
    ("dpdown", "down_btn"),
    ("dpleft", "left_btn"),
    ("dpright", "right_btn"),
    ("leftstick", "l3_btn"),
    ("rightstick", "r3_btn"),
];

/// SDL3 axis name → RetroArch axis config keys (positive, negative)
const SDL_TO_RA_AXES: &[(&str, (&str, &str))] = &[
    ("leftx", ("l_x_plus_axis", "l_x_minus_axis")),
    ("lefty", ("l_y_plus_axis", "l_y_minus_axis")),
    ("rightx", ("r_x_plus_axis", "r_x_minus_axis")),
    ("righty", ("r_y_plus_axis", "r_y_minus_axis")),
];

/// Parse an SDL3 gamecontrollerdb mapping string into a list of (sdl_name, value) pairs.
/// Example: "a:b0,b:b1,leftx:+a0,leftx:-a1,dpup:h0u"
fn parse_sdl_mapping(mapping: &str) -> Vec<(&str, String)> {
    let mut result = Vec::new();
    for part in mapping.split(',') {
        if let Some((name, value)) = part.split_once(':') {
            result.push((name.trim(), value.trim().to_string()));
        }
    }
    result
}

/// Convert an SDL3 gamecontrollerdb mapping value to a RetroArch value string.
/// Examples:
///   "b0" → "0"
///   "+a0" → "+0"
///   "-a1" → "-1"
///   "h0u" → "h0up"
fn sdl_mapping_value_to_ra(value: &str) -> Option<String> {
    let value = value.trim();

    // Button: bN → N
    if let Some(rest) = value.strip_prefix('b') {
        return rest.parse::<usize>().ok().map(|n| n.to_string());
    }

    // Axis: +aN → +N, -aN → -N
    if let Some(rest) = value.strip_prefix("+a") {
        return rest.parse::<usize>().ok().map(|n| format!("+{}", n));
    }
    if let Some(rest) = value.strip_prefix("-a") {
        return rest.parse::<usize>().ok().map(|n| format!("-{}", n));
    }

    // Hat: hNu → h0up, hNd → h0down, etc.
    if let Some(rest) = value.strip_prefix('h') {
        if rest.len() >= 2 {
            let hat_idx = &rest[0..1];
            let dir = &rest[1..];
            let ra_dir = match dir {
                "u" => "up",
                "d" => "down",
                "l" => "left",
                "r" => "right",
                "ul" => "up-left",
                "ur" => "up-right",
                "dl" => "down-left",
                "dr" => "down-right",
                _ => return None,
            };
            return Some(format!("h{}{}", hat_idx, ra_dir));
        }
    }

    None
}

/// Convert an SDL3 gamecontrollerdb mapping string to RetroArch config lines for a player.
/// Returns a vector of "key = \"value\"" lines (without the player index prefix).
pub fn sdl_mapping_to_retroarch_lines(sdl_mapping: &str, player_index: usize) -> Vec<String> {
    let player = player_index + 1;
    let mut lines = Vec::new();
    let pairs = parse_sdl_mapping(sdl_mapping);

    for (sdl_name, value) in &pairs {
        // Button mappings
        for &(sdl_btn, ra_btn) in SDL_TO_RA_BUTTONS {
            if *sdl_name == sdl_btn {
                if let Some(ra_value) = sdl_mapping_value_to_ra(value) {
                    lines.push(format!(
                        "input_player{}_{} = \"{}\"",
                        player, ra_btn, ra_value
                    ));
                }
                break;
            }
        }

        // Axis mappings
        for &(sdl_axis, (ra_pos, ra_neg)) in SDL_TO_RA_AXES {
            if *sdl_name == sdl_axis {
                if let Some(ra_value) = sdl_mapping_value_to_ra(value) {
                    let key = if ra_value.starts_with('-') {
                        ra_neg
                    } else {
                        ra_pos
                    };
                    lines.push(format!("input_player{}_{} = \"{}\"", player, key, ra_value));
                }
                break;
            }
        }
    }

    lines
}

/// Generate RetroArch config from SDL3-detected controller mappings.
/// Each detected controller with an SDL mapping is converted to RetroArch format.
pub fn generate_retroarch_config_from_sdl(
    controllers: &[crate::gamepad::DetectedController],
) -> String {
    let mut lines = Vec::new();

    lines.push("# KaïroOS Arcade Station — Gamepad Mappings (SDL3 Auto-Detected)".to_string());
    lines.push("input_autodetect_enable = \"false\"".into());
    lines.push("input_joypad_driver = \"sdl\"".into());

    let p1 = controllers.iter().find(|c| c.id == 0);
    let coin_btn = p1
        .and_then(|c| c.mapping.as_deref())
        .and_then(|m| {
            let pairs = parse_sdl_mapping(m);
            pairs
                .iter()
                .find(|(n, _)| *n == "back")
                .and_then(|(_, v)| sdl_mapping_value_to_ra(v))
        })
        .unwrap_or_else(|| "1".to_string());
    let exit_btn = p1
        .and_then(|c| c.mapping.as_deref())
        .and_then(|m| {
            let pairs = parse_sdl_mapping(m);
            pairs
                .iter()
                .find(|(n, _)| *n == "start")
                .and_then(|(_, v)| sdl_mapping_value_to_ra(v))
        })
        .unwrap_or_else(|| "2".to_string());
    let menu_btn = p1
        .and_then(|c| c.mapping.as_deref())
        .and_then(|m| {
            let pairs = parse_sdl_mapping(m);
            pairs
                .iter()
                .find(|(n, _)| *n == "guide")
                .and_then(|(_, v)| sdl_mapping_value_to_ra(v))
        })
        .unwrap_or_else(|| "9".to_string());

    lines.push(format!("input_enable_hotkey_btn = \"{}\"", coin_btn));
    lines.push(format!("input_exit_emulator_btn = \"{}\"", exit_btn));
    lines.push(format!("input_menu_toggle_btn = \"{}\"", menu_btn));
    lines.push("input_menu_toggle_gamepad_combo = \"5\"".into());
    lines.push("all_users_control_menu = \"true\"".into());
    lines.push("input_exit_emulator = \"escape\"".into());

    for (idx, ctrl) in controllers.iter().enumerate() {
        if let Some(ref mapping) = ctrl.mapping {
            let player_lines = sdl_mapping_to_retroarch_lines(mapping, idx);
            lines.extend(player_lines);
        }
    }

    lines.join("\n")
}

/// Generate RetroArch config from GamepadMapping structs (manual configuration).
/// This preserves the existing behavior while using SDL3 for device detection.
pub fn generate_retroarch_config(mappings: &[GamepadMapping]) -> String {
    let mut lines = Vec::new();

    lines.push("# KaïroOS Arcade Station — Gamepad Mappings (Auto-Generated)".to_string());
    lines.push("input_autodetect_enable = \"false\"".into());
    lines.push("input_joypad_driver = \"sdl\"".into());

    let p1_opt = mappings.iter().find(|m| m.player_index == 0);
    let coin_btn = p1_opt
        .and_then(|m| m.btn_select.as_ref())
        .cloned()
        .unwrap_or_else(|| "1".to_string());
    let exit_btn = p1_opt
        .and_then(|m| m.btn_start.as_ref())
        .cloned()
        .unwrap_or_else(|| "2".to_string());
    let menu_btn = p1_opt
        .and_then(|m| m.btn_x.as_ref().or(m.btn_hotkey.as_ref()))
        .cloned()
        .unwrap_or_else(|| "9".to_string());

    lines.push(format!("input_enable_hotkey_btn = \"{}\"", coin_btn));
    lines.push(format!("input_exit_emulator_btn = \"{}\"", exit_btn));
    lines.push(format!("input_menu_toggle_btn = \"{}\"", menu_btn));
    lines.push("input_menu_toggle_gamepad_combo = \"5\"".into());
    lines.push("all_users_control_menu = \"true\"".into());
    lines.push("input_exit_emulator = \"escape\"".into());

    for m in mappings {
        let p = m.player_index + 1;

        let joy_idx = m.physical_joypad_index.unwrap_or(m.player_index);
        lines.push(format!("input_player{}_joypad_index = \"{}\"", p, joy_idx));
        lines.push(format!("input_player{}_analog_dpad_mode = \"1\"", p));

        if let Some(ref v) = m.btn_a {
            lines.push(format!("input_player{}_a_btn = \"{}\"", p, v));
        }
        if let Some(ref v) = m.btn_b {
            lines.push(format!("input_player{}_b_btn = \"{}\"", p, v));
        }
        if let Some(ref v) = m.btn_x {
            lines.push(format!("input_player{}_x_btn = \"{}\"", p, v));
        }
        if let Some(ref v) = m.btn_y {
            lines.push(format!("input_player{}_y_btn = \"{}\"", p, v));
        }
        if let Some(ref v) = m.btn_start {
            lines.push(format!("input_player{}_start_btn = \"{}\"", p, v));
        }
        if let Some(ref v) = m.btn_select {
            lines.push(format!("input_player{}_select_btn = \"{}\"", p, v));
        }
        if let Some(ref v) = m.btn_l1 {
            lines.push(format!("input_player{}_l_btn = \"{}\"", p, v));
        }
        if let Some(ref v) = m.btn_r1 {
            lines.push(format!("input_player{}_r_btn = \"{}\"", p, v));
        }
        if let Some(ref v) = m.btn_l2 {
            lines.push(format!("input_player{}_l2_btn = \"{}\"", p, v));
        }
        if let Some(ref v) = m.btn_r2 {
            lines.push(format!("input_player{}_r2_btn = \"{}\"", p, v));
        }

        if let Some(ref v) = m.btn_up {
            lines.push(format!("input_player{}_up_btn = \"{}\"", p, v));
        } else {
            lines.push(format!("input_player{}_up_btn = \"h0up\"", p));
        }
        if let Some(ref v) = m.btn_down {
            lines.push(format!("input_player{}_down_btn = \"{}\"", p, v));
        } else {
            lines.push(format!("input_player{}_down_btn = \"h0down\"", p));
        }
        if let Some(ref v) = m.btn_left {
            lines.push(format!("input_player{}_left_btn = \"{}\"", p, v));
        } else {
            lines.push(format!("input_player{}_left_btn = \"h0left\"", p));
        }
        if let Some(ref v) = m.btn_right {
            lines.push(format!("input_player{}_right_btn = \"{}\"", p, v));
        } else {
            lines.push(format!("input_player{}_right_btn = \"h0right\"", p));
        }

        lines.push(format!("input_player{}_up_axis = \"-1\"", p));
        lines.push(format!("input_player{}_down_axis = \"+1\"", p));
        lines.push(format!("input_player{}_left_axis = \"-0\"", p));
        lines.push(format!("input_player{}_right_axis = \"+0\"", p));
        lines.push(format!("input_player{}_l_x_plus_axis = \"+0\"", p));
        lines.push(format!("input_player{}_l_x_minus_axis = \"-0\"", p));
        lines.push(format!("input_player{}_l_y_plus_axis = \"+1\"", p));
        lines.push(format!("input_player{}_l_y_minus_axis = \"-1\"", p));
    }

    lines.join("\n")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_sdl_mapping() {
        let pairs = parse_sdl_mapping("a:b0,b:b1,leftx:+a0,dpup:h0u");
        assert_eq!(pairs.len(), 4);
        assert_eq!(pairs[0], ("a", "b0".to_string()));
        assert_eq!(pairs[1], ("b", "b1".to_string()));
        assert_eq!(pairs[2], ("leftx", "+a0".to_string()));
        assert_eq!(pairs[3], ("dpup", "h0u".to_string()));
    }

    #[test]
    fn test_sdl_mapping_value_to_ra() {
        assert_eq!(sdl_mapping_value_to_ra("b0"), Some("0".to_string()));
        assert_eq!(sdl_mapping_value_to_ra("b5"), Some("5".to_string()));
        assert_eq!(sdl_mapping_value_to_ra("+a0"), Some("+0".to_string()));
        assert_eq!(sdl_mapping_value_to_ra("-a1"), Some("-1".to_string()));
        assert_eq!(sdl_mapping_value_to_ra("h0u"), Some("h0up".to_string()));
        assert_eq!(sdl_mapping_value_to_ra("h0d"), Some("h0down".to_string()));
        assert_eq!(sdl_mapping_value_to_ra("h0l"), Some("h0left".to_string()));
        assert_eq!(sdl_mapping_value_to_ra("h0r"), Some("h0right".to_string()));
        assert_eq!(sdl_mapping_value_to_ra("invalid"), None);
    }

    #[test]
    fn test_sdl_mapping_to_retroarch_lines() {
        let lines = sdl_mapping_to_retroarch_lines("a:b0,b:b1,x:b2,y:b3,start:b9", 0);
        assert!(lines
            .iter()
            .any(|l| l.contains("input_player1_a_btn = \"0\"")));
        assert!(lines
            .iter()
            .any(|l| l.contains("input_player1_b_btn = \"1\"")));
        assert!(lines
            .iter()
            .any(|l| l.contains("input_player1_start_btn = \"9\"")));
    }

    #[test]
    fn test_generate_retroarch_config() {
        let mappings = vec![crate::models::GamepadMapping {
            player_index: 0,
            physical_joypad_index: Some(0),
            device_name: "Test Controller".into(),
            device_id: "test_0".into(),
            controller_type: "standard".into(),
            btn_a: Some("0".into()),
            btn_b: Some("1".into()),
            btn_x: Some("2".into()),
            btn_y: Some("3".into()),
            btn_l1: Some("4".into()),
            btn_r1: Some("5".into()),
            btn_l2: None,
            btn_r2: None,
            btn_select: Some("8".into()),
            btn_start: Some("9".into()),
            btn_hotkey: Some("8".into()),
            btn_up: Some("h0up".into()),
            btn_down: Some("h0down".into()),
            btn_left: Some("h0left".into()),
            btn_right: Some("h0right".into()),
            deadzone: 0.15,
        }];
        let config = generate_retroarch_config(&mappings);
        assert!(config.contains("input_player1_a_btn = \"0\""));
        assert!(config.contains("input_joypad_driver = \"sdl\""));
    }
}
