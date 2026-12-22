use chrono::Utc;

use kairo_models::{CategoryInput, CategoryKind, Game};

use super::Database;

fn sample_game(id: &str, genre: Option<&str>, franchise: Option<&str>) -> Game {
    let now = Utc::now();
    Game {
        id: id.into(),
        system_id: "snes".into(),
        title: "Super Mario World".into(),
        original_title: None,
        file_path: format!("C:\\Roms\\snes\\{}.sfc", id),
        file_name: format!("{}.sfc", id),
        file_size: 1024,
        file_hash: None,
        franchise: franchise.map(str::to_string),
        cover_url: None,
        backdrop_url: None,
        logo_url: None,
        release_date: None,
        publisher: None,
        developer: None,
        genre: genre.map(str::to_string),
        players: Some(2),
        rating: None,
        synopsis: None,
        favorite: false,
        hidden: false,
        play_count: 0,
        play_time_seconds: 0,
        last_played: None,
        created_at: now,
        updated_at: now,
    }
}

#[test]
fn categories_seed_and_custom() {
    let db = Database::open_in_memory().expect("DB");
    let cats = db.get_categories().expect("get_categories");
    assert!(cats.iter().any(|c| c.kind == CategoryKind::Platform));
    assert!(cats
        .iter()
        .any(|c| c.kind == CategoryKind::System && c.id == "sys-snes"));
    assert!(cats
        .iter()
        .any(|c| c.kind == CategoryKind::System && c.id == "sys-ps1"));
    assert!(cats.iter().all(|c| c.game_count == 0));

    let created = db
        .create_category(CategoryInput {
            name: "Aventure".into(),
            kind: CategoryKind::Genre,
            parent_id: None,
            image_path: None,
        })
        .expect("create");
    assert_eq!(created.name, "Aventure");
    assert_eq!(created.kind, CategoryKind::Genre);
    assert!(db.get_category(&created.id).expect("get").is_some());

    db.delete_category(&created.id).expect("delete");
    assert!(db.get_category(&created.id).expect("get").is_none());

    // Une catégorie système est masquée, pas supprimée
    db.delete_category("sys-snes").expect("hide");
    assert_eq!(
        db.get_category("sys-snes").expect("get").unwrap().visible,
        false
    );
}

#[test]
fn category_games_and_links() {
    let db = Database::open_in_memory().expect("DB");
    let game = sample_game("mario-world", Some("Platformer"), Some("Super Mario"));
    db.insert_game(&game).expect("insert");
    db.sync_categories().expect("sync");

    let sys_games = db.get_games_by_category("sys-snes").expect("sys games");
    assert_eq!(sys_games.len(), 1);
    assert_eq!(sys_games[0].id, "mario-world");

    let genre_games = db
        .get_games_by_category("genre-platformer")
        .expect("genre games");
    assert_eq!(genre_games.len(), 1);

    let franchise_games = db
        .get_games_by_category("franchise-super-mario")
        .expect("franchise games");
    assert_eq!(franchise_games.len(), 1);

    let plat_games = db
        .get_games_by_category("plat-nintendo")
        .expect("platform games");
    assert_eq!(plat_games.len(), 1);

    let custom = db
        .create_category(CategoryInput {
            name: "Coup de cœur".into(),
            kind: CategoryKind::Custom,
            parent_id: None,
            image_path: None,
        })
        .expect("create");
    db.set_game_categories("mario-world", &[custom.id.clone()])
        .expect("set links");
    assert_eq!(
        db.get_game_categories("mario-world").expect("links"),
        vec![custom.id.clone()]
    );
    assert_eq!(
        db.get_games_by_category(&custom.id)
            .expect("custom games")
            .len(),
        1
    );
}
