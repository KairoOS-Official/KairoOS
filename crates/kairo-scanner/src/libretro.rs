use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

use super::ScannerError;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LibretroCoreInfo {
    pub short_name: String,
    pub display_name: String,
    pub core_name: String,
    pub supported_extensions: Vec<String>,
    pub categories: Vec<String>,
    pub authors: Vec<String>,
    pub info_path: String,
    pub core_path: Option<String>,
}

fn strip_quotes(value: &str) -> &str {
    let v = value.trim();
    if v.len() >= 2 && v.starts_with('"') && v.ends_with('"') {
        &v[1..v.len() - 1]
    } else {
        v
    }
}

fn split_pipe(value: &str) -> Vec<String> {
    value
        .split('|')
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect()
}

pub fn parse_libretro_info(content: &str, short_name: &str) -> LibretroCoreInfo {
    let mut display_name = String::new();
    let mut core_name = String::new();
    let mut supported_extensions = Vec::new();
    let mut categories = Vec::new();
    let mut authors = Vec::new();

    for line in content.lines() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let Some((key, value)) = line.split_once('=') else {
            continue;
        };
        let value = strip_quotes(value);
        match key.trim() {
            "display_name" => display_name = value.to_string(),
            "core_name" => core_name = value.to_string(),
            "supported_extensions" => {
                supported_extensions = split_pipe(value).iter().map(|e| e.to_lowercase()).collect()
            }
            "categories" => categories = split_pipe(value),
            "authors" => authors = split_pipe(value),
            _ => {}
        }
    }

    if core_name.is_empty() {
        core_name = short_name.to_string();
    }
    if display_name.is_empty() {
        display_name = core_name.clone();
    }

    LibretroCoreInfo {
        short_name: short_name.to_string(),
        display_name,
        core_name,
        supported_extensions,
        categories,
        authors,
        info_path: String::new(),
        core_path: None,
    }
}

pub fn parse_libretro_info_file<P: AsRef<Path>>(
    path: P,
    cores_dir: Option<&Path>,
) -> Result<LibretroCoreInfo, ScannerError> {
    let path = path.as_ref();
    let content = fs::read_to_string(path)?;
    let stem = path
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("unknown")
        .to_string();
    let short_name = stem.strip_suffix("_libretro").unwrap_or(&stem).to_string();
    let mut info = parse_libretro_info(&content, &short_name);
    info.info_path = path.to_string_lossy().to_string();
    if let Some(dir) = cores_dir {
        for ext in ["dll", "so", "dylib"] {
            let candidate = dir.join(format!("{}_libretro.{}", short_name, ext));
            if candidate.exists() {
                info.core_path = Some(candidate.to_string_lossy().to_string());
                break;
            }
        }
    }
    Ok(info)
}

pub fn scan_libretro_cores<P: AsRef<Path>>(
    info_dir: P,
    cores_dir: Option<&Path>,
) -> Result<Vec<LibretroCoreInfo>, ScannerError> {
    let info_dir = info_dir.as_ref();
    let mut cores = Vec::new();
    if !info_dir.exists() {
        return Ok(cores);
    }
    for entry in fs::read_dir(info_dir)? {
        let entry = entry?;
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) == Some("info") {
            if let Ok(info) = parse_libretro_info_file(&path, cores_dir) {
                cores.push(info);
            }
        }
    }
    cores.sort_by(|a, b| a.display_name.cmp(&b.display_name));
    Ok(cores)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_libretro_info_content() {
        let content = r#"# FCEUmm info
display_name = "Nintendo - NES / Famicom"
core_name = "FCEUmm"
authors = "FCEUmm team"
supported_extensions = "nes|fds|unf|unif"
categories = "System"
"#;
        let info = parse_libretro_info(content, "fceumm");
        assert_eq!(info.display_name, "Nintendo - NES / Famicom");
        assert_eq!(info.core_name, "FCEUmm");
        assert_eq!(info.supported_extensions, vec!["nes", "fds", "unf", "unif"]);
        assert_eq!(info.categories, vec!["System"]);
        assert_eq!(info.authors, vec!["FCEUmm team"]);
    }

    #[test]
    fn falls_back_to_core_name_for_display() {
        let info = parse_libretro_info("core_name = \"mGBA\"\n", "mgba");
        assert_eq!(info.display_name, "mGBA");
        assert_eq!(info.short_name, "mgba");
    }

    #[test]
    fn scans_info_files_and_links_core() {
        let dir = tempfile::tempdir().expect("tempdir");
        let info_path = dir.path().join("mgba_libretro.info");
        fs::write(
            &info_path,
            "display_name = \"Nintendo - Game Boy Advance\"\ncore_name = \"mGBA\"\nsupported_extensions = \"gba|agb\"\n",
        )
        .expect("write info");
        fs::write(dir.path().join("mgba_libretro.dll"), b"fake").expect("write core");

        let cores = scan_libretro_cores(dir.path(), Some(dir.path())).expect("scan");
        assert_eq!(cores.len(), 1);
        assert_eq!(cores[0].short_name, "mgba");
        assert!(cores[0].core_path.is_some());
        assert_eq!(cores[0].supported_extensions, vec!["gba", "agb"]);
    }
}
