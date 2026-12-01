// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

//! SQLite repository for optional Entry Contexts and Entry Types (global presets and project scoped).

use crate::domain::models::{
    validate_hex_color, validate_non_empty_trimmed, EntryContext, EntryType, NewContextInput,
    NewEntryTypeInput, UpdateContextInput, UpdateEntryTypeInput,
};
use crate::error::AppError;
use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension, Row};
use uuid::Uuid;

const DEFAULT_CONTEXTS: &[(&str, &str, &str, &str, &str, i64)] = &[
    ("ctx_architecture", "Architecture", "@", "indigo", "#5865F2", 1),
    ("ctx_research", "Research", "?", "cyan", "#06B6D4", 2),
    ("ctx_operations", "Operations", "!", "amber", "#F59E0B", 3),
    ("ctx_release", "Release", "^", "emerald", "#23A55A", 4),
];

const DEFAULT_ENTRY_TYPES: &[(&str, &str, &str, &str, &str, i64)] = &[
    ("type_note", "Note", "#", "slate", "#94A3B8", 1),
    ("type_decision", "Decision", "*", "emerald", "#23A55A", 2),
    ("type_blocker", "Blocker", "!", "crimson", "#F23F43", 3),
    ("type_idea", "Idea", "+", "violet", "#8B5CF6", 4),
];

/// Seeds independent default Contexts and Entry Types scoped to a single server project,
/// and remaps any legacy global preset references inside that project onto its own rows.
pub fn seed_default_metadata_for_project(
    conn: &Connection,
    project_id: &str,
    now_ms: i64,
) -> Result<(), AppError> {
    for &(legacy_id, name, symbol, color_preset, color_hex, sort_order) in DEFAULT_CONTEXTS {
        let new_id = format!("ctx_{}", Uuid::new_v4().simple());
        conn.execute(
            "INSERT OR IGNORE INTO contexts (
                id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                new_id,
                project_id,
                name,
                symbol,
                color_preset,
                color_hex,
                sort_order,
                now_ms,
                now_ms,
            ],
        )?;

        if let Some(target_id) = conn
            .query_row(
                "SELECT id FROM contexts WHERE project_id = ?1 AND lower(name) = lower(?2) LIMIT 1",
                params![project_id, name],
                |r| r.get::<_, String>(0),
            )
            .optional()?
        {
            conn.execute(
                "UPDATE entries SET context_id = ?1 WHERE project_id = ?2 AND context_id = ?3",
                params![target_id, project_id, legacy_id],
            )?;
            conn.execute(
                "UPDATE kanban_tasks SET context_id = ?1 WHERE project_id = ?2 AND context_id = ?3",
                params![target_id, project_id, legacy_id],
            )?;
        }
    }

    for &(legacy_id, name, symbol, color_preset, color_hex, sort_order) in DEFAULT_ENTRY_TYPES {
        let new_id = format!("type_{}", Uuid::new_v4().simple());
        conn.execute(
            "INSERT OR IGNORE INTO entry_types (
                id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                new_id,
                project_id,
                name,
                symbol,
                color_preset,
                color_hex,
                sort_order,
                now_ms,
                now_ms,
            ],
        )?;

        if let Some(target_id) = conn
            .query_row(
                "SELECT id FROM entry_types WHERE project_id = ?1 AND lower(name) = lower(?2) LIMIT 1",
                params![project_id, name],
                |r| r.get::<_, String>(0),
            )
            .optional()?
        {
            conn.execute(
                "UPDATE entries SET entry_type_id = ?1 WHERE project_id = ?2 AND entry_type_id = ?3",
                params![target_id, project_id, legacy_id],
            )?;
        }
    }

    Ok(())
}

pub fn list_contexts_for_project(
    conn: &Connection,
    project_id: &str,
) -> Result<Vec<EntryContext>, AppError> {
    let mut stmt = conn.prepare(
        "SELECT id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at
         FROM contexts
         WHERE project_id = ?1
         ORDER BY sort_order ASC, lower(name) ASC",
    )?;
    let rows = stmt.query_map(params![project_id], map_context_row)?;
    let mut out = Vec::new();
    for item in rows {
        out.push(item?);
    }
    Ok(out)
}

pub fn get_context_by_id(conn: &Connection, context_id: &str) -> Result<EntryContext, AppError> {
    conn.query_row(
        "SELECT id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at
         FROM contexts
         WHERE id = ?1",
        params![context_id],
        map_context_row,
    )
    .optional()?
    .ok_or_else(|| AppError::Validation(format!("Context not found: {context_id}")))
}

pub fn create_context(
    conn: &Connection,
    input: &NewContextInput,
) -> Result<EntryContext, AppError> {
    let name = validate_non_empty_trimmed(&input.name, "Context name")?;
    let symbol = validate_non_empty_trimmed(&input.symbol, "Context symbol")?;
    let color_preset = validate_non_empty_trimmed(&input.color_preset, "Color preset")?;
    let color_hex = validate_hex_color(&input.color_hex)?;
    let now_ms = Utc::now().timestamp_millis();
    let id = format!("ctx_{}", Uuid::new_v4().simple());

    let sort_order: i64 = match &input.project_id {
        Some(pid) => conn.query_row(
            "SELECT CASE WHEN COUNT(*) = 0 THEN 0 ELSE MAX(sort_order) + 1 END
             FROM contexts WHERE project_id = ?1",
            params![pid],
            |r| r.get(0),
        )?,
        None => conn.query_row(
            "SELECT CASE WHEN COUNT(*) = 0 THEN 0 ELSE MAX(sort_order) + 1 END
             FROM contexts WHERE project_id IS NULL",
            [],
            |r| r.get(0),
        )?,
    };

    conn.execute(
        "INSERT INTO contexts (
            id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        params![
            id,
            input.project_id,
            name,
            symbol,
            color_preset,
            color_hex,
            sort_order,
            now_ms,
            now_ms,
        ],
    )?;

    get_context_by_id(conn, &id)
}

pub fn update_context(
    conn: &Connection,
    input: &UpdateContextInput,
) -> Result<EntryContext, AppError> {
    let _existing = get_context_by_id(conn, &input.id)?;
    let name = validate_non_empty_trimmed(&input.name, "Context name")?;
    let symbol = validate_non_empty_trimmed(&input.symbol, "Context symbol")?;
    let color_preset = validate_non_empty_trimmed(&input.color_preset, "Color preset")?;
    let color_hex = validate_hex_color(&input.color_hex)?;
    let now_ms = Utc::now().timestamp_millis();

    conn.execute(
        "UPDATE contexts
         SET name = ?1, symbol = ?2, color_preset = ?3, color_hex = ?4, sort_order = ?5, updated_at = ?6
         WHERE id = ?7",
        params![
            name,
            symbol,
            color_preset,
            color_hex,
            input.sort_order,
            now_ms,
            input.id,
        ],
    )?;

    get_context_by_id(conn, &input.id)
}

pub fn delete_context(conn: &Connection, context_id: &str) -> Result<(), AppError> {
    conn.execute("DELETE FROM contexts WHERE id = ?1", params![context_id])?;
    Ok(())
}

pub fn list_entry_types_for_project(
    conn: &Connection,
    project_id: &str,
) -> Result<Vec<EntryType>, AppError> {
    let mut stmt = conn.prepare(
        "SELECT id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at
         FROM entry_types
         WHERE project_id = ?1
         ORDER BY sort_order ASC, lower(name) ASC",
    )?;
    let rows = stmt.query_map(params![project_id], map_entry_type_row)?;
    let mut out = Vec::new();
    for item in rows {
        out.push(item?);
    }
    Ok(out)
}

pub fn get_entry_type_by_id(conn: &Connection, type_id: &str) -> Result<EntryType, AppError> {
    conn.query_row(
        "SELECT id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at
         FROM entry_types
         WHERE id = ?1",
        params![type_id],
        map_entry_type_row,
    )
    .optional()?
    .ok_or_else(|| AppError::Validation(format!("Entry type not found: {type_id}")))
}

pub fn create_entry_type(
    conn: &Connection,
    input: &NewEntryTypeInput,
) -> Result<EntryType, AppError> {
    let name = validate_non_empty_trimmed(&input.name, "Entry type name")?;
    let symbol = validate_non_empty_trimmed(&input.symbol, "Entry type symbol")?;
    let color_preset = validate_non_empty_trimmed(&input.color_preset, "Color preset")?;
    let color_hex = validate_hex_color(&input.color_hex)?;
    let now_ms = Utc::now().timestamp_millis();
    let id = format!("type_{}", Uuid::new_v4().simple());

    let sort_order: i64 = match &input.project_id {
        Some(pid) => conn.query_row(
            "SELECT CASE WHEN COUNT(*) = 0 THEN 0 ELSE MAX(sort_order) + 1 END
             FROM entry_types WHERE project_id = ?1",
            params![pid],
            |r| r.get(0),
        )?,
        None => conn.query_row(
            "SELECT CASE WHEN COUNT(*) = 0 THEN 0 ELSE MAX(sort_order) + 1 END
             FROM entry_types WHERE project_id IS NULL",
            [],
            |r| r.get(0),
        )?,
    };

    conn.execute(
        "INSERT INTO entry_types (
            id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        params![
            id,
            input.project_id,
            name,
            symbol,
            color_preset,
            color_hex,
            sort_order,
            now_ms,
            now_ms,
        ],
    )?;

    get_entry_type_by_id(conn, &id)
}

pub fn update_entry_type(
    conn: &Connection,
    input: &UpdateEntryTypeInput,
) -> Result<EntryType, AppError> {
    let _existing = get_entry_type_by_id(conn, &input.id)?;
    let name = validate_non_empty_trimmed(&input.name, "Entry type name")?;
    let symbol = validate_non_empty_trimmed(&input.symbol, "Entry type symbol")?;
    let color_preset = validate_non_empty_trimmed(&input.color_preset, "Color preset")?;
    let color_hex = validate_hex_color(&input.color_hex)?;
    let now_ms = Utc::now().timestamp_millis();

    conn.execute(
        "UPDATE entry_types
         SET name = ?1, symbol = ?2, color_preset = ?3, color_hex = ?4, sort_order = ?5, updated_at = ?6
         WHERE id = ?7",
        params![
            name,
            symbol,
            color_preset,
            color_hex,
            input.sort_order,
            now_ms,
            input.id,
        ],
    )?;

    get_entry_type_by_id(conn, &input.id)
}

pub fn delete_entry_type(conn: &Connection, type_id: &str) -> Result<(), AppError> {
    conn.execute("DELETE FROM entry_types WHERE id = ?1", params![type_id])?;
    Ok(())
}

pub(crate) fn map_context_row(row: &Row<'_>) -> rusqlite::Result<EntryContext> {
    Ok(EntryContext {
        id: row.get(0)?,
        project_id: row.get(1)?,
        name: row.get(2)?,
        symbol: row.get(3)?,
        color_preset: row.get(4)?,
        color_hex: row.get(5)?,
        sort_order: row.get(6)?,
        created_at: row.get(7)?,
        updated_at: row.get(8)?,
    })
}

pub(crate) fn map_entry_type_row(row: &Row<'_>) -> rusqlite::Result<EntryType> {
    Ok(EntryType {
        id: row.get(0)?,
        project_id: row.get(1)?,
        name: row.get(2)?,
        symbol: row.get(3)?,
        color_preset: row.get(4)?,
        color_hex: row.get(5)?,
        sort_order: row.get(6)?,
        created_at: row.get(7)?,
        updated_at: row.get(8)?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::connection::open_database;
    use crate::db::projects_repo::create_project;
    use crate::domain::models::NewProjectInput;
    use std::env;
    use std::fs;

    #[test]
    fn isolates_contexts_and_entry_types_per_server_project() {
        let sandbox = env::temp_dir().join(format!("stp_meta_{}", Uuid::new_v4()));
        let vault_root = sandbox.join("Vault");
        let db_path = vault_root.join("index").join("savetheplan.db");

        let mut conn = open_database(&db_path).unwrap();
        let proj_a = create_project(
            &mut conn,
            &vault_root,
            &NewProjectInput {
                name: "Server Alpha".to_string(),
                ..Default::default()
            },
        )
        .unwrap();
        let proj_b = create_project(
            &mut conn,
            &vault_root,
            &NewProjectInput {
                name: "Server Beta".to_string(),
                ..Default::default()
            },
        )
        .unwrap();

        let ctx_a = list_contexts_for_project(&conn, &proj_a.id).unwrap();
        let ctx_b = list_contexts_for_project(&conn, &proj_b.id).unwrap();
        assert_eq!(ctx_a.len(), 4);
        assert_eq!(ctx_b.len(), 4);
        assert_ne!(ctx_a[0].id, ctx_b[0].id);

        let updated_a = update_context(
            &conn,
            &UpdateContextInput {
                id: ctx_a[0].id.clone(),
                name: "Core Design".to_string(),
                symbol: "★".to_string(),
                color_preset: "custom".to_string(),
                color_hex: "#FF33AA".to_string(),
                sort_order: ctx_a[0].sort_order,
            },
        )
        .unwrap();
        assert_eq!(updated_a.color_hex, "#FF33AA");

        let ctx_b_after = list_contexts_for_project(&conn, &proj_b.id).unwrap();
        assert_eq!(ctx_b_after[0].name, "Architecture");
        assert_eq!(ctx_b_after[0].color_hex, "#5865F2");

        let types_a = list_entry_types_for_project(&conn, &proj_a.id).unwrap();
        let types_b = list_entry_types_for_project(&conn, &proj_b.id).unwrap();
        assert_eq!(types_a.len(), 4);
        assert_eq!(types_b.len(), 4);

        let updated_type_a = update_entry_type(
            &conn,
            &UpdateEntryTypeInput {
                id: types_a[0].id.clone(),
                name: "Hotfix".to_string(),
                symbol: "!".to_string(),
                color_preset: "custom".to_string(),
                color_hex: "#11EE99".to_string(),
                sort_order: types_a[0].sort_order,
            },
        )
        .unwrap();
        assert_eq!(updated_type_a.color_hex, "#11EE99");

        let types_b_after = list_entry_types_for_project(&conn, &proj_b.id).unwrap();
        assert_eq!(types_b_after[0].name, "Note");
        assert_eq!(types_b_after[0].color_hex, "#94A3B8");

        drop(conn);
        let _ = fs::remove_dir_all(&sandbox);
    }
}
