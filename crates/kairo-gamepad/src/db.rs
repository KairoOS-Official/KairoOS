// ─────────────────────────────────────────────────────────────
// FlowCreativeStudio · Flow (Florian)
// sig: FCS-SIG-2026:e2848c38514d22829359a8cedb77c1df2960c7ae3e946d90803516a68b87bd67
// ─────────────────────────────────────────────────────────────

use serde::Serialize;
use std::path::Path;

/// A single entry from gamecontrollerdb.txt
#[derive(Debug, Clone, Serialize)]
pub struct GameControllerDbEntry {
    pub guid: String,
    pub name: String,
    pub mapping: String,
}

/// Parse a single line from gamecontrollerdb.txt.
/// Format: GUID,NAME,MAPPING
/// Lines starting with # are comments and are skipped.
pub fn parse_gamecontrollerdb_line(line: &str) -> Option<GameControllerDbEntry> {
    let line = line.trim();
    if line.is_empty() || line.starts_with('#') {
        return None;
    }

    let mut parts = line.splitn(3, ',');
    let guid = parts.next()?;
    let name = parts.next()?;
    let mapping = parts.next()?;

    Some(GameControllerDbEntry {
        guid: guid.to_string(),
        name: name.to_string(),
        mapping: mapping.to_string(),
    })
}

/// Load all entries from a gamecontrollerdb.txt file.
pub fn load_gamecontrollerdb(path: &Path) -> std::io::Result<Vec<GameControllerDbEntry>> {
    let content = std::fs::read_to_string(path)?;
    let mut entries = Vec::new();

    for line in content.lines() {
        if let Some(entry) = parse_gamecontrollerdb_line(line) {
            entries.push(entry);
        }
    }

    Ok(entries)
}

/// Convert a Vec of GameControllerDbEntry into SDL3 add_mapping format strings.
pub fn entries_to_sdl_mapping_strings(entries: &[GameControllerDbEntry]) -> Vec<String> {
    entries
        .iter()
        .map(|e| format!("{},{},{}", e.guid, e.name, e.mapping))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_gamecontrollerdb_line() {
        let line = "030000004c050000cc09000011010000,XInput Controller,a:b0,b:b1,start:b9";
        let entry = parse_gamecontrollerdb_line(line).unwrap();
        assert_eq!(entry.name, "XInput Controller");
        assert!(entry.mapping.contains("a:b0"));
    }

    #[test]
    fn test_parse_comment_and_empty() {
        assert!(parse_gamecontrollerdb_line("# comment").is_none());
        assert!(parse_gamecontrollerdb_line("").is_none());
        assert!(parse_gamecontrollerdb_line("   ").is_none());
    }

    #[test]
    fn test_entries_to_sdl_mapping_strings() {
        let entry = GameControllerDbEntry {
            guid: "030000004c050000cc09000011010000".into(),
            name: "Test".into(),
            mapping: "a:b0".into(),
        };
        let strings = entries_to_sdl_mapping_strings(&[entry]);
        assert_eq!(strings.len(), 1);
        assert!(strings[0].starts_with("030000004c050000cc09000011010000,Test,a:b0"));
    }
}
