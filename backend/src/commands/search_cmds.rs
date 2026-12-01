// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

//! Tauri IPC command for instant Ctrl K offline FTS5 global search.

use crate::db::search_repo;
use crate::domain::models::{GlobalSearchHit, GlobalSearchResults};
use crate::error::AppError;
use crate::state::AppState;
use tauri::State;

#[tauri::command]
pub fn search_workspace_cmd(
    state: State<'_, AppState>,
    query: String,
    project_id: Option<String>,
    limit_per_section: Option<usize>,
) -> Result<GlobalSearchResults, AppError> {
    state.ensure_unlocked()?;
    let session = state.lock_session();
    let limit = limit_per_section.unwrap_or(25);
    search_repo::search_workspace(&session.db, &query, project_id.as_deref(), limit)
}

#[tauri::command]
pub fn list_recent_activity_cmd(
    state: State<'_, AppState>,
    project_id: Option<String>,
    limit: Option<usize>,
) -> Result<Vec<GlobalSearchHit>, AppError> {
    state.ensure_unlocked()?;
    let session = state.lock_session();
    let max_items = limit.unwrap_or(40);
    search_repo::list_recent_activity(&session.db, project_id.as_deref(), max_items)
}
