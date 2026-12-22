use serde::{Deserialize, Serialize};

/// Type de catégorie : arborescence (platform/console/system) ou tags (genre/franchise/custom).
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum CategoryKind {
    Platform,
    Console,
    System,
    Genre,
    Franchise,
    Custom,
}

impl CategoryKind {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Platform => "platform",
            Self::Console => "console",
            Self::System => "system",
            Self::Genre => "genre",
            Self::Franchise => "franchise",
            Self::Custom => "custom",
        }
    }

    /// Vrai pour les nœuds de l'arborescence plateforme › console › système.
    pub fn is_hierarchical(self) -> bool {
        matches!(self, Self::Platform | Self::Console | Self::System)
    }
}

impl std::str::FromStr for CategoryKind {
    type Err = ();

    fn from_str(value: &str) -> Result<Self, Self::Err> {
        match value.to_ascii_lowercase().as_str() {
            "platform" => Ok(Self::Platform),
            "console" => Ok(Self::Console),
            "system" => Ok(Self::System),
            "genre" => Ok(Self::Genre),
            "franchise" => Ok(Self::Franchise),
            "custom" => Ok(Self::Custom),
            _ => Err(()),
        }
    }
}

/// Catégorie affichée en tuile carrée sur l'écran d'accueil.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Category {
    pub id: String,
    pub slug: String,
    pub name: String,
    pub kind: CategoryKind,
    pub parent_id: Option<String>,
    pub image_path: Option<String>,
    pub sort_order: i32,
    pub visible: bool,
    #[serde(default)]
    pub game_count: usize,
}

/// Association many-to-many entre un jeu et une catégorie.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct GameCategoryLink {
    pub game_id: String,
    pub category_id: String,
    pub is_primary: bool,
}

/// Entrée de création d'une catégorie par l'UI.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CategoryInput {
    pub name: String,
    pub kind: CategoryKind,
    pub parent_id: Option<String>,
    pub image_path: Option<String>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn kind_roundtrip() {
        for kind in [
            CategoryKind::Platform,
            CategoryKind::Console,
            CategoryKind::System,
            CategoryKind::Genre,
            CategoryKind::Franchise,
            CategoryKind::Custom,
        ] {
            assert_eq!(kind.as_str().parse::<CategoryKind>(), Ok(kind));
        }
        assert_eq!("inconnu".parse::<CategoryKind>(), Err(()));
    }

    #[test]
    fn hierarchical_kinds() {
        assert!(CategoryKind::Platform.is_hierarchical());
        assert!(CategoryKind::System.is_hierarchical());
        assert!(!CategoryKind::Genre.is_hierarchical());
        assert!(!CategoryKind::Custom.is_hierarchical());
    }
}
