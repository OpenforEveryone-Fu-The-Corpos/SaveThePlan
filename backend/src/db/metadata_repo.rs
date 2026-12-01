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

pub fn list_contexts_for_project(
    conn: &Connection,
    project_id: &str,
) -> Result<Vec<EntryContext>, AppError> {
    let mut stmt = conn.prepare(
        "SELECT id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at
         FROM contexts
         WHERE project_id IS NULL OR project_id = ?1
         ORDER BY CASE WHEN project_id IS NULL THEN 0 ELSE 1 END ASC, sort_order ASC, lower(name) ASC",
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
         WHERE project_id IS NULL OR project_id = ?1
         ORDER BY CASE WHEN project_id IS NULL THEN 0 ELSE 1 END ASC, sort_order ASC, lower(name) ASC",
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
