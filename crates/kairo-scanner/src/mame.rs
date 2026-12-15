use quick_xml::events::Event;
use quick_xml::Reader;
use serde::{Deserialize, Serialize};

use super::ScannerError;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
pub struct MameMachine {
    pub name: String,
    pub cloneof: Option<String>,
    pub description: String,
    pub year: Option<String>,
    pub manufacturer: Option<String>,
    pub roms: Vec<String>,
}

fn attr_value(e: &quick_xml::events::BytesStart, key: &str) -> Option<String> {
    e.attributes()
        .filter_map(|a| a.ok())
        .find(|a| a.key.as_ref() == key.as_bytes())
        .and_then(|a| a.unescape_value().ok())
        .map(|v| v.into_owned())
}

pub fn parse_mame_listxml(content: &str) -> Result<Vec<MameMachine>, ScannerError> {
    let mut reader = Reader::from_str(content);
    reader.trim_text(true);

    let mut machines = Vec::new();
    let mut current: Option<MameMachine> = None;
    let mut capture: Option<&'static str> = None;

    loop {
        match reader.read_event_into(&mut Vec::new()) {
            Ok(Event::Start(e)) => match e.name().as_ref() {
                b"machine" => {
                    current = Some(MameMachine {
                        name: attr_value(&e, "name").unwrap_or_default(),
                        cloneof: attr_value(&e, "cloneof"),
                        ..Default::default()
                    });
                }
                b"description" => capture = Some("description"),
                b"year" => capture = Some("year"),
                b"manufacturer" => capture = Some("manufacturer"),
                b"rom" => {
                    if let (Some(machine), Some(name)) = (current.as_mut(), attr_value(&e, "name"))
                    {
                        machine.roms.push(name);
                    }
                }
                _ => {}
            },
            Ok(Event::Empty(e)) => match e.name().as_ref() {
                b"rom" => {
                    if let (Some(machine), Some(name)) = (current.as_mut(), attr_value(&e, "name"))
                    {
                        machine.roms.push(name);
                    }
                }
                b"machine" => machines.push(MameMachine {
                    name: attr_value(&e, "name").unwrap_or_default(),
                    cloneof: attr_value(&e, "cloneof"),
                    ..Default::default()
                }),
                _ => {}
            },
            Ok(Event::Text(e)) => {
                if let (Some(field), Some(machine)) = (capture, current.as_mut()) {
                    let text = e.unescape().map(|t| t.into_owned()).unwrap_or_default();
                    let text = text.trim().to_string();
                    match field {
                        "description" => machine.description = text,
                        "year" => machine.year = Some(text),
                        "manufacturer" => machine.manufacturer = Some(text),
                        _ => {}
                    }
                }
            }
            Ok(Event::End(e)) => match e.name().as_ref() {
                b"machine" => {
                    if let Some(machine) = current.take() {
                        machines.push(machine);
                    }
                    capture = None;
                }
                b"description" | b"year" | b"manufacturer" => capture = None,
                _ => {}
            },
            Ok(Event::Eof) => break,
            Ok(_) => {}
            Err(e) => return Err(ScannerError::Parse(format!("XML MAME invalide: {}", e))),
        }
    }

    Ok(machines)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_mame_listxml() {
        let xml = r#"<?xml version="1.0"?>
<mame>
  <machine name="pacman">
    <description>Pac-Man (Midway)</description>
    <year>1980</year>
    <manufacturer>Namco</manufacturer>
    <rom name="pacman.6e" size="4096" crc="test"/>
    <rom name="pacman.6f" size="4096" crc="test2"/>
  </machine>
  <machine name="pacmanf" cloneof="pacman">
    <description>Pac-Man (compact version)</description>
    <year>1982</year>
    <manufacturer>Namco</manufacturer>
  </machine>
</mame>"#;
        let machines = parse_mame_listxml(xml).expect("parse listxml");
        assert_eq!(machines.len(), 2);

        let pacman = &machines[0];
        assert_eq!(pacman.name, "pacman");
        assert_eq!(pacman.description, "Pac-Man (Midway)");
        assert_eq!(pacman.year.as_deref(), Some("1980"));
        assert_eq!(pacman.manufacturer.as_deref(), Some("Namco"));
        assert_eq!(pacman.roms, vec!["pacman.6e", "pacman.6f"]);
        assert!(pacman.cloneof.is_none());

        assert_eq!(machines[1].cloneof.as_deref(), Some("pacman"));
        assert!(machines[1].roms.is_empty());
    }

    #[test]
    fn empty_listxml_yields_no_machines() {
        let machines = parse_mame_listxml("<mame></mame>").expect("parse");
        assert!(machines.is_empty());
    }
}
