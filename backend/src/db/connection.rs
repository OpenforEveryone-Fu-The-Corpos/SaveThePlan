// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

//! SQLite connection setup, V1 to V2 schema migration runner, and FTS5 runtime verification.

use crate::db::metadata_repo::seed_default_metadata_for_project;
use crate::error::AppError;
use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use std::fs;
use std::path::Path;
use uuid::Uuid;

const SCHEMA_SQL: &str = include_str!("../../sql/schema.sql");
const TARGET_SCHEMA_USER_VERSION: i64 = 5;

pub fn open_database(db_path: &Path) -> Result<Connection, AppError> {
    if let Some(parent) = db_path.parent() {
        fs::create_dir_all(parent)?;
    }

    let mut conn = Connection::open(db_path)?;
    conn.busy_timeout(std::time::Duration::from_millis(5_000))?;
    initialize_connection(&mut conn)?;
    Ok(conn)
}

pub fn open_memory_database() -> Result<Connection, AppError> {
    let mut conn = Connection::open_in_memory()?;
    initialize_connection(&mut conn)?;
    Ok(conn)
}

pub fn initialize_connection(conn: &mut Connection) -> Result<(), AppError> {
    let _journal_mode: String =
        conn.query_row("PRAGMA journal_mode = WAL", [], |row| row.get(0))?;
    conn.execute_batch("PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA temp_store = MEMORY;")?;

    let has_existing_projects = table_exists(conn, "projects")?;
    let pre_migration_version: i64 = if has_existing_projects {
        conn.query_row("PRAGMA user_version", [], |r| r.get(0))?
    } else {
        0
    };
    if has_existing_projects {
        migrate_existing_database_to_v2(conn)?;
    }

    conn.execute_batch(SCHEMA_SQL)?;

    /* Ensure every existing project has at least one Kanban column */
    seed_missing_default_kanban_columns(conn)?;

    /* V4 migration: seed per-server Contexts and Entry Types and remap legacy global refs */
    if has_existing_projects && pre_migration_version < 4 {
        seed_missing_default_metadata(conn)?;
    }

    conn.execute_batch(&format!(
        "PRAGMA foreign_keys = ON; PRAGMA user_version = {TARGET_SCHEMA_USER_VERSION};"
    ))?;
    verify_fts5_runtime_support(conn)?;
    Ok(())
}

pub fn verify_fts5_runtime_support(conn: &Connection) -> Result<(), AppError> {
    let fts5_enabled: i64 = conn.query_row(
        "SELECT sqlite_compileoption_used('ENABLE_FTS5')",
        [],
        |row| row.get(0),
    )?;

    if fts5_enabled != 1 {
        return Err(AppError::Database(
            "SQLite runtime was built without ENABLE_FTS5 support".to_string(),
        ));
    }

    Ok(())
}

fn table_exists(conn: &Connection, table_name: &str) -> Result<bool, AppError> {
    let count: i64 = conn.query_row(
        "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = ?1",
        params![table_name],
        |r| r.get(0),
    )?;
    Ok(count > 0)
}

fn column_exists(conn: &Connection, table_name: &str, column_name: &str) -> Result<bool, AppError> {
    let pragma_sql = format!("PRAGMA table_info({table_name})");
    let mut stmt = conn.prepare(&pragma_sql)?;
    let rows = stmt.query_map([], |r| r.get::<_, String>(1))?;
    for col_res in rows {
        if col_res?.eq_ignore_ascii_case(column_name) {
            return Ok(true);
        }
    }
    Ok(false)
}

fn kanban_tasks_has_legacy_status_constraint(conn: &Connection) -> Result<bool, AppError> {
    let ddl: Option<String> = conn
        .query_row(
            "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'kanban_tasks'",
            [],
            |r| r.get(0),
        )
        .optional()?;

    let Some(raw_sql) = ddl else {
        return Ok(false);
    };
    let lower = raw_sql.to_ascii_lowercase();
    Ok(lower.contains("'in_progress'") && lower.contains("check"))
}

fn migrate_existing_database_to_v2(conn: &mut Connection) -> Result<(), AppError> {
    let user_version: i64 = conn.query_row("PRAGMA user_version", [], |r| r.get(0))?;

    /* 1. Category Groups table and nullable group_id foreign key on categories */
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS category_groups (
            id TEXT PRIMARY KEY NOT NULL,
            project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            name TEXT NOT NULL CHECK (length(trim(name)) > 0),
            name_normalized TEXT NOT NULL CHECK (length(trim(name_normalized)) > 0),
            sort_order INTEGER NOT NULL DEFAULT 0,
            is_collapsed INTEGER NOT NULL DEFAULT 0 CHECK (is_collapsed IN (0, 1)),
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL,
            UNIQUE (project_id, name_normalized)
        );
        CREATE INDEX IF NOT EXISTS idx_category_groups_project_sort
            ON category_groups (project_id, sort_order ASC, created_at ASC);",
    )?;

    if table_exists(conn, "categories")? && !column_exists(conn, "categories", "group_id")? {
        conn.execute_batch(
            "ALTER TABLE categories ADD COLUMN group_id TEXT REFERENCES category_groups(id) ON DELETE SET NULL;",
        )?;
    }

    /* 2. Dynamic Kanban Columns table and seeding for existing projects */
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS kanban_columns (
            id TEXT PRIMARY KEY NOT NULL,
            project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            slug TEXT NOT NULL CHECK (length(trim(slug)) > 0),
            name TEXT NOT NULL CHECK (length(trim(name)) > 0),
            color_hex TEXT NOT NULL DEFAULT '#E5B842' CHECK (length(color_hex) = 7 AND substr(color_hex, 1, 1) = '#'),
            is_done_column INTEGER NOT NULL DEFAULT 0 CHECK (is_done_column IN (0, 1)),
            position INTEGER NOT NULL DEFAULT 0,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL,
            UNIQUE (project_id, slug)
        );
        CREATE INDEX IF NOT EXISTS idx_kanban_columns_project_pos
            ON kanban_columns (project_id, position ASC, created_at ASC);",
    )?;

    seed_missing_default_kanban_columns(conn)?;

    /* 3. Rebuild kanban_tasks if missing column_id or holding legacy three status CHECK constraint */
    if table_exists(conn, "kanban_tasks")? {
        let needs_rebuild = !column_exists(conn, "kanban_tasks", "column_id")?
            || kanban_tasks_has_legacy_status_constraint(conn)?;

        if needs_rebuild {
            rebuild_kanban_tasks_for_dynamic_columns(conn)?;
        }
    }

    /* 4. Migrate untouched default theme_settings corner_style from soft to sharp and add V2/V3 columns */
    if table_exists(conn, "theme_settings")? {
        if user_version < 2 {
            conn.execute(
                "UPDATE theme_settings
                 SET corner_style = 'sharp'
                 WHERE id = 1 AND updated_at = 0 AND corner_style = 'soft'",
                [],
            )?;
        }
        if !column_exists(conn, "theme_settings", "gradient_mode")? {
            conn.execute_batch(
                "ALTER TABLE theme_settings
                 ADD COLUMN gradient_mode TEXT NOT NULL DEFAULT 'subtle' CHECK (gradient_mode IN ('flat', 'subtle', 'rich'));",
            )?;
        }
        if !column_exists(conn, "theme_settings", "category_color_theme_enabled")? {
            conn.execute_batch(
                "ALTER TABLE theme_settings
                 ADD COLUMN category_color_theme_enabled INTEGER NOT NULL DEFAULT 1 CHECK (category_color_theme_enabled IN (0, 1));",
            )?;
        }
        if !column_exists(conn, "theme_settings", "sidebar_width_px")? {
            conn.execute_batch(
                "ALTER TABLE theme_settings
                 ADD COLUMN sidebar_width_px INTEGER NOT NULL DEFAULT 256 CHECK (sidebar_width_px BETWEEN 190 AND 440);",
            )?;
            if column_exists(conn, "theme_settings", "sidebar_width")? {
                conn.execute(
                    "UPDATE theme_settings
                     SET sidebar_width_px = CASE sidebar_width
                         WHEN 'narrow' THEN 204
                         WHEN 'wide' THEN 300
                         ELSE 256
                     END
                     WHERE id = 1",
                    [],
                )?;
            }
        }
        if !column_exists(conn, "theme_settings", "server_themes_enabled")? {
            conn.execute_batch(
                "ALTER TABLE theme_settings
                 ADD COLUMN server_themes_enabled INTEGER NOT NULL DEFAULT 1 CHECK (server_themes_enabled IN (0, 1));",
            )?;
        }
        if !column_exists(conn, "theme_settings", "show_channel_entry_counts")? {
            conn.execute_batch(
                "ALTER TABLE theme_settings
                 ADD COLUMN show_channel_entry_counts INTEGER NOT NULL DEFAULT 1 CHECK (show_channel_entry_counts IN (0, 1));",
            )?;
        }
        if !column_exists(conn, "theme_settings", "language")? {
            conn.execute_batch(
                "ALTER TABLE theme_settings
                 ADD COLUMN language TEXT NOT NULL DEFAULT 'en';",
            )?;
        }
    }

    /* 4b. V3 per-project theme columns and per-category color & highlight columns */
    if table_exists(conn, "projects")? {
        if !column_exists(conn, "projects", "theme_preset_id")? {
            conn.execute_batch(
                "ALTER TABLE projects
                 ADD COLUMN theme_preset_id TEXT REFERENCES theme_presets(id) ON DELETE SET NULL;",
            )?;
        }
        if !column_exists(conn, "projects", "theme_accent_hex")? {
            conn.execute_batch(
                "ALTER TABLE projects
                 ADD COLUMN theme_accent_hex TEXT CHECK (theme_accent_hex IS NULL OR (length(theme_accent_hex) = 7 AND substr(theme_accent_hex, 1, 1) = '#'));",
            )?;
        }
        if !column_exists(conn, "projects", "theme_corner_style")? {
            conn.execute_batch(
                "ALTER TABLE projects
                 ADD COLUMN theme_corner_style TEXT CHECK (theme_corner_style IS NULL OR theme_corner_style IN ('sharp', 'soft', 'round'));",
            )?;
        }
        if !column_exists(conn, "projects", "theme_gradient_mode")? {
            conn.execute_batch(
                "ALTER TABLE projects
                 ADD COLUMN theme_gradient_mode TEXT CHECK (theme_gradient_mode IS NULL OR theme_gradient_mode IN ('flat', 'subtle', 'rich'));",
            )?;
        }
    }

    if table_exists(conn, "category_groups")? && !column_exists(conn, "category_groups", "color_hex")? {
        conn.execute_batch(
            "ALTER TABLE category_groups
             ADD COLUMN color_hex TEXT CHECK (color_hex IS NULL OR (length(color_hex) = 7 AND substr(color_hex, 1, 1) = '#'));",
        )?;
    }

    if table_exists(conn, "categories")? {
        if !column_exists(conn, "categories", "color_hex")? {
            conn.execute_batch(
                "ALTER TABLE categories
                 ADD COLUMN color_hex TEXT CHECK (color_hex IS NULL OR (length(color_hex) = 7 AND substr(color_hex, 1, 1) = '#'));",
            )?;
        }
        if !column_exists(conn, "categories", "is_highlighted")? {
            conn.execute_batch(
                "ALTER TABLE categories
                 ADD COLUMN is_highlighted INTEGER NOT NULL DEFAULT 0 CHECK (is_highlighted IN (0, 1));",
            )?;
        }
    }

    /* 5. Expand security_settings for App Password Lock and Ambient Workspace Seed */
    if table_exists(conn, "security_settings")? {
        if !column_exists(conn, "security_settings", "password_lock_enabled")? {
            conn.execute_batch(
                "ALTER TABLE security_settings
                 ADD COLUMN password_lock_enabled INTEGER NOT NULL DEFAULT 0 CHECK (password_lock_enabled IN (0, 1));",
            )?;
        }
        if !column_exists(conn, "security_settings", "password_hash")? {
            conn.execute_batch(
                "ALTER TABLE security_settings
                 ADD COLUMN password_hash TEXT NOT NULL DEFAULT '';",
            )?;
        }
        if !column_exists(conn, "security_settings", "ambient_seed_enabled")? {
            conn.execute_batch(
                "ALTER TABLE security_settings
                 ADD COLUMN ambient_seed_enabled INTEGER NOT NULL DEFAULT 0 CHECK (ambient_seed_enabled IN (0, 1));",
            )?;
        }
        if !column_exists(conn, "security_settings", "last_ambient_seed_at")? {
            conn.execute_batch(
                "ALTER TABLE security_settings
                 ADD COLUMN last_ambient_seed_at INTEGER;",
            )?;
        }
    }

    Ok(())
}

fn seed_missing_default_metadata(conn: &Connection) -> Result<(), AppError> {
    if !table_exists(conn, "projects")?
        || !table_exists(conn, "contexts")?
        || !table_exists(conn, "entry_types")?
    {
        return Ok(());
    }

    let project_ids: Vec<String> = {
        let mut stmt = conn.prepare("SELECT id FROM projects")?;
        let mapped = stmt.query_map([], |r| r.get(0))?;
        let mut ids = Vec::new();
        for item in mapped {
            ids.push(item?);
        }
        ids
    };

    if project_ids.is_empty() {
        return Ok(());
    }

    let now_ms = Utc::now().timestamp_millis();
    for pid in project_ids {
        seed_default_metadata_for_project(conn, &pid, now_ms)?;
    }
    Ok(())
}

pub fn seed_default_kanban_columns_for_project(
    conn: &Connection,
    project_id: &str,
    now_ms: i64,
) -> Result<(), AppError> {
    let defaults = [
        ("planned", "Planned", "#E5B842", 0i64, 0i64),
        ("in_progress", "In Progress", "#F0B232", 0i64, 1i64),
        ("done", "Done", "#2DC770", 1i64, 2i64),
    ];

    for (slug, name, color_hex, is_done, pos) in defaults {
        let col_id = format!("kcol_{}", Uuid::new_v4().simple());
        conn.execute(
            "INSERT OR IGNORE INTO kanban_columns (
                id, project_id, slug, name, color_hex, is_done_column, position, created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![col_id, project_id, slug, name, color_hex, is_done, pos, now_ms, now_ms],
        )?;
    }

    Ok(())
}

fn seed_missing_default_kanban_columns(conn: &Connection) -> Result<(), AppError> {
    if !table_exists(conn, "projects")? || !table_exists(conn, "kanban_columns")? {
        return Ok(());
    }

    let project_ids: Vec<String> = {
        let mut stmt = conn.prepare(
            "SELECT p.id
             FROM projects p
             WHERE NOT EXISTS (
                 SELECT 1 FROM kanban_columns kc WHERE kc.project_id = p.id
             )",
        )?;
        let mapped = stmt.query_map([], |r| r.get(0))?;
        let mut ids = Vec::new();
        for item in mapped {
            ids.push(item?);
        }
        ids
    };

    if project_ids.is_empty() {
        return Ok(());
    }

    let now_ms = Utc::now().timestamp_millis();
    for pid in project_ids {
        seed_default_kanban_columns_for_project(conn, &pid, now_ms)?;
    }
    Ok(())
}

fn rebuild_kanban_tasks_for_dynamic_columns(conn: &mut Connection) -> Result<(), AppError> {
    let had_column_id = column_exists(conn, "kanban_tasks", "column_id")?;

    conn.execute_batch("PRAGMA foreign_keys = OFF;")?;

    let rebuild_res = (|| -> Result<(), AppError> {
        let tx = conn.transaction()?;

        tx.execute_batch(
            "DROP TRIGGER IF EXISTS trg_kanban_fts_insert;
             DROP TRIGGER IF EXISTS trg_kanban_fts_update;
             DROP TRIGGER IF EXISTS trg_kanban_fts_delete;
             DROP INDEX IF EXISTS idx_kanban_project_column;
             DROP INDEX IF EXISTS idx_kanban_project_category;
             DROP INDEX IF EXISTS idx_kanban_tasks_source_entry;",
        )?;

        /* Clear duplicate source_entry_id links if a V1 vault promoted the same entry twice */
        tx.execute_batch(
            "UPDATE kanban_tasks
             SET source_entry_id = NULL
             WHERE source_entry_id IS NOT NULL
               AND rowid NOT IN (
                   SELECT MIN(rowid)
                   FROM kanban_tasks
                   WHERE source_entry_id IS NOT NULL
                   GROUP BY source_entry_id
               );",
        )?;

        tx.execute_batch(
            "CREATE TABLE kanban_tasks_v2 (
                id TEXT PRIMARY KEY NOT NULL,
                project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                column_id TEXT NOT NULL REFERENCES kanban_columns(id),
                category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
                source_entry_id TEXT REFERENCES entries(id) ON DELETE SET NULL,
                context_id TEXT REFERENCES contexts(id) ON DELETE SET NULL,
                title TEXT NOT NULL CHECK (length(trim(title)) > 0),
                description TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'planned' CHECK (length(trim(status)) > 0),
                priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
                position INTEGER NOT NULL DEFAULT 0,
                vault_file_path TEXT NOT NULL UNIQUE,
                completed_at INTEGER,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );",
        )?;

        if had_column_id {
            tx.execute_batch(
                "INSERT INTO kanban_tasks_v2 (
                    id, project_id, column_id, category_id, source_entry_id, context_id,
                    title, description, status, priority, position,
                    vault_file_path, completed_at, created_at, updated_at
                )
                SELECT
                    k.id,
                    k.project_id,
                    COALESCE(
                        (SELECT kc.id FROM kanban_columns kc WHERE kc.id = k.column_id AND kc.project_id = k.project_id),
                        (SELECT kc.id FROM kanban_columns kc WHERE kc.project_id = k.project_id AND kc.slug = k.status LIMIT 1),
                        (SELECT kc.id FROM kanban_columns kc WHERE kc.project_id = k.project_id ORDER BY kc.position ASC LIMIT 1)
                    ),
                    k.category_id,
                    k.source_entry_id,
                    k.context_id,
                    k.title,
                    k.description,
                    k.status,
                    k.priority,
                    k.position,
                    k.vault_file_path,
                    k.completed_at,
                    k.created_at,
                    k.updated_at
                FROM kanban_tasks k;",
            )?;
        } else {
            tx.execute_batch(
                "INSERT INTO kanban_tasks_v2 (
                    id, project_id, column_id, category_id, source_entry_id, context_id,
                    title, description, status, priority, position,
                    vault_file_path, completed_at, created_at, updated_at
                )
                SELECT
                    k.id,
                    k.project_id,
                    COALESCE(
                        (SELECT kc.id FROM kanban_columns kc WHERE kc.project_id = k.project_id AND kc.slug = k.status LIMIT 1),
                        (SELECT kc.id FROM kanban_columns kc WHERE kc.project_id = k.project_id ORDER BY kc.position ASC LIMIT 1)
                    ),
                    k.category_id,
                    k.source_entry_id,
                    k.context_id,
                    k.title,
                    k.description,
                    k.status,
                    k.priority,
                    k.position,
                    k.vault_file_path,
                    k.completed_at,
                    k.created_at,
                    k.updated_at
                FROM kanban_tasks k;",
            )?;
        }

        tx.execute_batch(
            "DROP TABLE kanban_tasks;
             ALTER TABLE kanban_tasks_v2 RENAME TO kanban_tasks;",
        )?;

        tx.commit()?;
        Ok(())
    })();

    let _ = conn.execute_batch("PRAGMA foreign_keys = ON;");
    rebuild_res
}

#[cfg(test)]
mod tests {
    use super::*;
    use rusqlite::params;
    use std::env;

    #[test]
    fn initializes_schema_seeds_sharp_corners_and_enforces_constraints() {
        let conn = open_memory_database().expect("in memory SQLite schema must initialize");

        let fk_on: i64 = conn
            .query_row("PRAGMA foreign_keys", [], |r| r.get(0))
            .unwrap();
        assert_eq!(fk_on, 1);

        let user_ver: i64 = conn
            .query_row("PRAGMA user_version", [], |r| r.get(0))
            .unwrap();
        assert_eq!(user_ver, 5);

        let (cat_theme_default, server_themes_default, counts_default, width_default, lang_default): (i64, i64, i64, i64, String) = conn
            .query_row(
                "SELECT category_color_theme_enabled, server_themes_enabled, show_channel_entry_counts, sidebar_width_px, language FROM theme_settings WHERE id = 1",
                [],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?)),
            )
            .unwrap();
        assert_eq!(cat_theme_default, 1);
        assert_eq!(server_themes_default, 1);
        assert_eq!(counts_default, 1);
        assert_eq!(width_default, 256);
        assert_eq!(lang_default, "en");

        let preset_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM theme_presets", [], |r| r.get(0))
            .unwrap();
        assert_eq!(preset_count, 20);

        let default_corner: String = conn
            .query_row(
                "SELECT corner_style FROM theme_settings WHERE id = 1",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(default_corner, "sharp");

        let oled_bg: String = conn
            .query_row(
                "SELECT bg_primary_hex FROM theme_presets WHERE id = 'pure_oled_black'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(oled_bg, "#000000");

        let gold_accent: String = conn
            .query_row(
                "SELECT accent_hex FROM theme_presets WHERE id = 'hc_gold_black'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(gold_accent, "#FFD700");

        let too_small_font = conn.execute(
            "UPDATE theme_settings SET font_size_px = 7 WHERE id = 1",
            [],
        );
        assert!(too_small_font.is_err());

        let too_large_font = conn.execute(
            "UPDATE theme_settings SET font_size_px = 73 WHERE id = 1",
            [],
        );
        assert!(too_large_font.is_err());

        conn.execute(
            "UPDATE theme_settings SET font_size_px = 8 WHERE id = 1",
            [],
        )
        .unwrap();
        conn.execute(
            "UPDATE theme_settings SET font_size_px = 72 WHERE id = 1",
            [],
        )
        .unwrap();
    }

    #[test]
    fn migrates_existing_v1_database_smoothly_without_losing_tasks_or_custom_settings() {
        let sandbox = env::temp_dir().join(format!("stp_v1_mig_{}", Uuid::new_v4()));
        fs::create_dir_all(&sandbox).unwrap();
        let db_path = sandbox.join("legacy_v1.db");

        {
            let legacy_conn = Connection::open(&db_path).unwrap();
            legacy_conn
                .execute_batch(
                    "CREATE TABLE projects (
                        id TEXT PRIMARY KEY NOT NULL,
                        name TEXT NOT NULL,
                        slug TEXT NOT NULL UNIQUE,
                        initials TEXT NOT NULL,
                        icon_image_path TEXT,
                        icon_bg_hex TEXT NOT NULL DEFAULT '#313338',
                        overview_markdown TEXT NOT NULL DEFAULT '',
                        vault_folder_path TEXT NOT NULL UNIQUE,
                        sort_order INTEGER NOT NULL DEFAULT 0,
                        is_archived INTEGER NOT NULL DEFAULT 0,
                        created_at INTEGER NOT NULL,
                        updated_at INTEGER NOT NULL
                    );
                    CREATE TABLE categories (
                        id TEXT PRIMARY KEY NOT NULL,
                        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                        name TEXT NOT NULL,
                        name_normalized TEXT NOT NULL,
                        slug TEXT NOT NULL,
                        channel_symbol TEXT NOT NULL DEFAULT '#',
                        description TEXT NOT NULL DEFAULT '',
                        vault_folder_path TEXT NOT NULL,
                        sort_order INTEGER NOT NULL DEFAULT 0,
                        is_archived INTEGER NOT NULL DEFAULT 0,
                        created_at INTEGER NOT NULL,
                        updated_at INTEGER NOT NULL
                    );
                    CREATE TABLE contexts (
                        id TEXT PRIMARY KEY NOT NULL,
                        project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
                        name TEXT NOT NULL,
                        symbol TEXT NOT NULL DEFAULT '@',
                        color_preset TEXT NOT NULL DEFAULT 'indigo',
                        color_hex TEXT NOT NULL DEFAULT '#5865F2',
                        sort_order INTEGER NOT NULL DEFAULT 0,
                        created_at INTEGER NOT NULL,
                        updated_at INTEGER NOT NULL
                    );
                    CREATE TABLE entries (
                        id TEXT PRIMARY KEY NOT NULL,
                        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                        category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
                        context_id TEXT REFERENCES contexts(id) ON DELETE SET NULL,
                        entry_type_id TEXT,
                        body_markdown TEXT NOT NULL,
                        search_tags_cache TEXT NOT NULL DEFAULT '',
                        vault_file_path TEXT NOT NULL UNIQUE,
                        is_pinned INTEGER NOT NULL DEFAULT 0,
                        pinned_at INTEGER,
                        created_at INTEGER NOT NULL,
                        updated_at INTEGER NOT NULL
                    );
                    CREATE TABLE kanban_tasks (
                        id TEXT PRIMARY KEY NOT NULL,
                        project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
                        category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
                        source_entry_id TEXT REFERENCES entries(id) ON DELETE SET NULL,
                        context_id TEXT REFERENCES contexts(id) ON DELETE SET NULL,
                        title TEXT NOT NULL,
                        description TEXT NOT NULL DEFAULT '',
                        status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'in_progress', 'done')),
                        priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
                        position INTEGER NOT NULL DEFAULT 0,
                        vault_file_path TEXT NOT NULL UNIQUE,
                        completed_at INTEGER,
                        created_at INTEGER NOT NULL,
                        updated_at INTEGER NOT NULL
                    );
                    CREATE TABLE theme_presets (
                        id TEXT PRIMARY KEY NOT NULL,
                        name TEXT NOT NULL UNIQUE,
                        sort_order INTEGER NOT NULL,
                        is_high_contrast INTEGER NOT NULL DEFAULT 0,
                        bg_rail_hex TEXT NOT NULL,
                        bg_sidebar_hex TEXT NOT NULL,
                        bg_primary_hex TEXT NOT NULL,
                        bg_elevated_hex TEXT NOT NULL,
                        bg_input_hex TEXT NOT NULL,
                        text_primary_hex TEXT NOT NULL,
                        text_secondary_hex TEXT NOT NULL,
                        text_muted_hex TEXT NOT NULL,
                        border_subtle_hex TEXT NOT NULL,
                        accent_hex TEXT NOT NULL,
                        success_hex TEXT NOT NULL,
                        warning_hex TEXT NOT NULL,
                        danger_hex TEXT NOT NULL
                    );
                    INSERT INTO theme_presets VALUES (
                        'discord_ash', 'Charcoal Gold Dark', 1, 0,
                        '#111215', '#17181C', '#1D1F24', '#252830', '#292C35',
                        '#F4F5F7', '#B8BDC7', '#858B98', '#2E323C', '#E5B842',
                        '#2DC770', '#F0B232', '#F23F43'
                    );
                    CREATE TABLE theme_settings (
                        id INTEGER PRIMARY KEY CHECK (id = 1),
                        active_preset_id TEXT NOT NULL DEFAULT 'discord_ash',
                        use_custom_accent INTEGER NOT NULL DEFAULT 0,
                        custom_accent_hex TEXT NOT NULL DEFAULT '#5865F2',
                        ui_density TEXT NOT NULL DEFAULT 'normal',
                        sidebar_width TEXT NOT NULL DEFAULT 'normal',
                        corner_style TEXT NOT NULL DEFAULT 'soft',
                        font_size_px INTEGER NOT NULL DEFAULT 15,
                        updated_at INTEGER NOT NULL
                    );
                    INSERT INTO theme_settings VALUES (1, 'discord_ash', 0, '#E5B842', 'normal', 'normal', 'soft', 15, 0);
                    CREATE TABLE security_settings (
                        id INTEGER PRIMARY KEY CHECK (id = 1),
                        screen_protection_enabled INTEGER NOT NULL DEFAULT 1,
                        updated_at INTEGER NOT NULL
                    );
                    INSERT INTO security_settings VALUES (1, 1, 5000);
                    INSERT INTO projects VALUES ('proj_legacy', 'Legacy Alpha', 'legacy_alpha', 'LA', NULL, '#313338', '', 'C:\\Vault\\projects\\legacy_alpha', 0, 0, 100, 100);
                    INSERT INTO categories VALUES ('cat_legacy', 'proj_legacy', 'General', 'general', 'general', '#', '', 'C:\\Vault\\projects\\legacy_alpha\\categories\\general', 0, 0, 100, 100);
                    INSERT INTO kanban_tasks VALUES ('tsk_legacy', 'proj_legacy', 'cat_legacy', NULL, NULL, 'Ship V2 Migration', 'Seamless SQLite upgrade', 'in_progress', 'high', 0, 'C:\\Vault\\projects\\legacy_alpha\\kanban\\tsk_legacy.json', NULL, 200, 200);",
                )
                .unwrap();
        }

        let upgraded = open_database(&db_path).expect("V1 database must migrate cleanly to V2");

        let corner_after: String = upgraded
            .query_row("SELECT corner_style FROM theme_settings WHERE id = 1", [], |r| r.get(0))
            .unwrap();
        assert_eq!(corner_after, "sharp");

        let col_count: i64 = upgraded
            .query_row(
                "SELECT COUNT(*) FROM kanban_columns WHERE project_id = 'proj_legacy'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(col_count, 3);

        let (mapped_slug, mapped_name): (String, String) = upgraded
            .query_row(
                "SELECT kc.slug, kc.name
                 FROM kanban_tasks k
                 INNER JOIN kanban_columns kc ON kc.id = k.column_id
                 WHERE k.id = 'tsk_legacy'",
                [],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .unwrap();
        assert_eq!(mapped_slug, "in_progress");
        assert_eq!(mapped_name, "In Progress");

        /* Verify custom column status beyond the old three status constraint works */
        upgraded
            .execute(
                "INSERT INTO kanban_columns (id, project_id, slug, name, color_hex, is_done_column, position, created_at, updated_at)
                 VALUES ('kcol_qa', 'proj_legacy', 'qa_review', 'QA Review', '#38BDF8', 0, 3, 300, 300)",
                [],
            )
            .unwrap();
        upgraded
            .execute(
                "UPDATE kanban_tasks SET column_id = 'kcol_qa', status = 'qa_review' WHERE id = 'tsk_legacy'",
                [],
            )
            .unwrap();

        let (prot_kept, pwd_enabled): (i64, i64) = upgraded
            .query_row(
                "SELECT screen_protection_enabled, password_lock_enabled FROM security_settings WHERE id = 1",
                [],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .unwrap();
        assert_eq!(prot_kept, 1);
        assert_eq!(pwd_enabled, 0);

        let legacy_ctx_count: i64 = upgraded
            .query_row(
                "SELECT COUNT(*) FROM contexts WHERE project_id = 'proj_legacy'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(legacy_ctx_count, 4);

        let legacy_type_count: i64 = upgraded
            .query_row(
                "SELECT COUNT(*) FROM entry_types WHERE project_id = 'proj_legacy'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(legacy_type_count, 4);

        drop(upgraded);
        let _ = fs::remove_dir_all(&sandbox);
    }

    #[test]
    fn synchronizes_entries_and_kanban_fts5_triggers_and_resolves_backlinks() {
        let conn = open_memory_database().unwrap();

        conn.execute(
            "INSERT INTO projects (id, name, slug, initials, vault_folder_path, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, 1000, 1000)",
            params!["proj_1", "Alpha Core", "alpha_core", "AC", r"C:\Vault\projects\alpha_core"],
        )
        .unwrap();

        seed_default_kanban_columns_for_project(&conn, "proj_1", 1000).unwrap();
        let planned_col_id: String = conn
            .query_row(
                "SELECT id FROM kanban_columns WHERE project_id = 'proj_1' AND slug = 'planned'",
                [],
                |r| r.get(0),
            )
            .unwrap();

        conn.execute(
            "INSERT INTO categories (id, project_id, name, name_normalized, slug, vault_folder_path, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1000, 1000)",
            params![
                "cat_general",
                "proj_1",
                "General",
                "general",
                "general",
                r"C:\Vault\projects\alpha_core\categories\general"
            ],
        )
        .unwrap();

        conn.execute(
            "INSERT INTO entries (id, project_id, category_id, context_id, entry_type_id, body_markdown, search_tags_cache, vault_file_path, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 1001, 1001)",
            params![
                "entry_1",
                "proj_1",
                "cat_general",
                "ctx_architecture",
                "type_decision",
                "Deploying offline snapshot engine for [[Security Specs]] #storage",
                "storage",
                r"C:\Vault\projects\alpha_core\categories\general\entry_1.md"
            ],
        )
        .unwrap();

        conn.execute(
            "INSERT INTO backlinks (id, project_id, source_entry_id, source_category_id, target_category_id, target_category_name, target_name_normalized, created_at)
             VALUES (?1, ?2, ?3, ?4, NULL, ?5, ?6, 1001)",
            params![
                "bl_1",
                "proj_1",
                "entry_1",
                "cat_general",
                "Security Specs",
                "security specs"
            ],
        )
        .unwrap();

        let fts_hits_initial: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM entries_fts WHERE entries_fts MATCH 'snapshot'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(fts_hits_initial, 1);

        conn.execute(
            "UPDATE entries SET body_markdown = 'Refactored cryptographic manifest verifier' WHERE id = 'entry_1'",
            [],
        )
        .unwrap();

        let old_hits: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM entries_fts WHERE entries_fts MATCH 'snapshot'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(old_hits, 0);

        let new_hits: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM entries_fts WHERE entries_fts MATCH 'cryptographic'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(new_hits, 1);

        conn.execute(
            "INSERT INTO categories (id, project_id, name, name_normalized, slug, vault_folder_path, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1005, 1005)",
            params![
                "cat_sec",
                "proj_1",
                "Security Specs",
                "security specs",
                "security_specs",
                r"C:\Vault\projects\alpha_core\categories\security_specs"
            ],
        )
        .unwrap();

        let resolved_target: Option<String> = conn
            .query_row(
                "SELECT target_category_id FROM backlinks WHERE id = 'bl_1'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(resolved_target.as_deref(), Some("cat_sec"));

        conn.execute(
            "INSERT INTO kanban_tasks (id, project_id, column_id, category_id, title, description, status, vault_file_path, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'planned', ?7, 1010, 1010)",
            params![
                "task_1",
                "proj_1",
                planned_col_id,
                "cat_sec",
                "Audit Win32 display affinity",
                "Verify black capture frame under screen recording",
                r"C:\Vault\projects\alpha_core\kanban\task_1.json"
            ],
        )
        .unwrap();

        let kanban_hits: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM kanban_tasks_fts WHERE kanban_tasks_fts MATCH 'affinity'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(kanban_hits, 1);

        conn.execute("DELETE FROM entries WHERE id = 'entry_1'", [])
            .unwrap();
        let entry_hits_after_delete: i64 = conn
            .query_row("SELECT COUNT(*) FROM entries_fts", [], |r| r.get(0))
            .unwrap();
        assert_eq!(entry_hits_after_delete, 0);

        conn.execute("DELETE FROM kanban_tasks WHERE id = 'task_1'", [])
            .unwrap();
        let kanban_hits_after_delete: i64 = conn
            .query_row("SELECT COUNT(*) FROM kanban_tasks_fts", [], |r| r.get(0))
            .unwrap();
        assert_eq!(kanban_hits_after_delete, 0);
    }

    #[test]
    fn configures_five_second_sqlite_busy_timeout_on_disk_database() {
        let sandbox = env::temp_dir().join(format!("stp_busy_to_{}", Uuid::new_v4()));
        let db_path = sandbox.join("index").join("savetheplan.db");
        let conn = open_database(&db_path).expect("disk SQLite database must open");
        let timeout_ms: i64 = conn
            .query_row("PRAGMA busy_timeout", [], |r| r.get(0))
            .unwrap();
        assert_eq!(timeout_ms, 5_000);
        drop(conn);
        let _ = fs::remove_dir_all(&sandbox);
    }
}
