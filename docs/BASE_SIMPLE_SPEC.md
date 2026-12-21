# Base simple — spécification courte

> Objectif : une interface d'accueil sobre et 100 % manette. Détails complets hors dépôt :
> `notes/base-simple/GOAL.md`, `SPEC.md`, `PLAN.md`.

## 1. Modèle des catégories

```text
Plateforme (Nintendo)
└── Console (Super Nintendo)
    └── Système (snes)          → jeux indexés

Tags indépendants : Genre (Action, Aventure…) · Franchise (Mario, Zelda…)
```

- Une catégorie a : `id`, `slug`, `name`, `kind`, `parent_id`, `image_path`, `sort_order`, `visible`.
- Un jeu peut appartenir à **plusieurs** catégories via `game_categories` (dont une « principale »).
- Les systèmes existants restent la source de vérité pour les ROM ; aucune migration destructive.
- Persistance SQLite + miroir JSON, chemins absolus via `AppPaths`, debounce 300 ms sur les écritures UI.

## 2. Les deux écrans

| Écran | Contenu |
|---|---|
| **Accueil** | Grille centrée de tuiles **carrées** : image, nom, nombre de jeux. Pas de HeroShowcase ni de barre de filtres. |
| **Catégorie** | Fil d'Ariane, sous-catégories, puis grille des jeux de la catégorie et de ses descendants. |

Les modales existantes (fiche jeu, ajout, paramètres) restent accessibles depuis ces deux écrans.

## 3. Images

- Images par défaut fournies dans `src/assets/categories/`.
- Import manuel depuis un fichier local, copie dans `config/images/categories/`.
- Fallback sur une image générique. **Aucun appel réseau, aucun scraping, aucune IA.**

## 4. Navigation manette

| Bouton | Action |
|---|---|
| D-Pad / Stick | Déplacement entre tuiles et jeux |
| A | Ouvrir la catégorie / lancer le jeu / valider |
| B | Retour à l'écran précédent / fermer une modale |
| LB / RB | Catégorie précédente / suivante |
| X | Favori |
| Y | Fiche détaillée du jeu |

Focus visuel explicite ; aucun élément inatteignable. Souris et clavier restent utilisables en complément.

## 5. Règles de code

- Petits fichiers (~250 lignes max), un hook / composant / module par responsabilité.
- `src/api/` est le seul pont vers Tauri ; aucun appel direct à `window.__TAURI__` dans les composants.
- Le scraper reste un plugin détachable ; zéro import de plugin dans le core.
- Réutiliser React, Tailwind, Lucide, clsx, tailwind-merge et les plugins Tauri déjà installés.
