// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

//! Tauri IPC commands for dynamic Project Plan Kanban columns, tasks, and Entry task linking.

use crate::commands::window_cmds::emit_workspace_sync;
use crate::db::kanban_repo;
use crate::domain::models::{
    Entry, KanbanColumn, KanbanTask, NewKanbanColumnInput, NewKanbanTaskInput,
    UpdateKanbanColumnInput, UpdateKanbanTaskInput, WorkspaceSyncScope,
};
use crate::error::AppError;
use crate::state::AppState;
use tauri::{AppHandle, State};

#[tauri::command]
pub fn list_kanban_columns_cmd(
    state: State<'_, AppState>,
    project_id: String,
) -> Result<Vec<KanbanColumn>, AppError> {
    state.ensure_unlocked()?;
    let session = state.lock_session();
    kanban_repo::list_kanban_columns(&session.db, &project_id)
}

#[tauri::command]
pub fn create_kanban_column_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    input: NewKanbanColumnInput,
) -> Result<KanbanColumn, AppError> {
    state.ensure_unlocked()?;
    let created = {
        let mut session = state.lock_session();
        kanban_repo::create_kanban_column(&mut session.db, &input)?
    };
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Kanban,
        Some(created.project_id.clone()),
        None,
    );
    Ok(created)
}

#[tauri::command]
pub fn update_kanban_column_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpdateKanbanColumnInput,
) -> Result<KanbanColumn, AppError> {
    state.ensure_unlocked()?;
    let updated = {
        let mut session = state.lock_session();
        kanban_repo::update_kanban_column(&mut session.db, &input)?
    };
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Kanban,
        Some(updated.project_id.clone()),
        None,
    );
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Entries,
        Some(updated.project_id.clone()),
        None,
    );
    Ok(updated)
}

#[tauri::command]
pub fn reorder_kanban_columns_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    project_id: String,
    ordered_column_ids: Vec<String>,
) -> Result<Vec<KanbanColumn>, AppError> {
    state.ensure_unlocked()?;
    let cols = {
        let mut session = state.lock_session();
        kanban_repo::reorder_kanban_columns(&mut session.db, &project_id, &ordered_column_ids)?
    };
    emit_workspace_sync(&app, WorkspaceSyncScope::Kanban, Some(project_id), None);
    Ok(cols)
}

#[tauri::command]
pub fn delete_kanban_column_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    column_id: String,
    fallback_column_id: Option<String>,
) -> Result<Vec<KanbanColumn>, AppError> {
    state.ensure_unlocked()?;
    let (project_id, cols) = {
        let mut session = state.lock_session();
        let existing = kanban_repo::get_kanban_column_by_id(&session.db, &column_id)?;
        let cols = kanban_repo::delete_kanban_column(
            &mut session.db,
            &column_id,
            fallback_column_id.as_deref(),
        )?;
        (existing.project_id, cols)
    };
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Kanban,
        Some(project_id.clone()),
        None,
    );
    emit_workspace_sync(&app, WorkspaceSyncScope::Entries, Some(project_id), None);
    Ok(cols)
}

#[tauri::command]
pub fn list_kanban_tasks_cmd(
    state: State<'_, AppState>,
    project_id: String,
    category_id: Option<String>,
) -> Result<Vec<KanbanTask>, AppError> {
    state.ensure_unlocked()?;
    let session = state.lock_session();
    kanban_repo::list_kanban_tasks(&session.db, &project_id, category_id.as_deref())
}

#[tauri::command]
pub fn create_kanban_task_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    input: NewKanbanTaskInput,
) -> Result<KanbanTask, AppError> {
    state.ensure_unlocked()?;
    let created = {
        let mut session = state.lock_session();
        kanban_repo::create_kanban_task(&mut session.db, &input)?
    };
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Kanban,
        Some(created.project_id.clone()),
        created.category_id.clone(),
    );
    if created.source_entry_id.is_some() {
        emit_workspace_sync(
            &app,
            WorkspaceSyncScope::Entries,
            Some(created.project_id.clone()),
            created.category_id.clone(),
        );
    }
    Ok(created)
}

#[tauri::command]
pub fn update_kanban_task_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    input: UpdateKanbanTaskInput,
) -> Result<KanbanTask, AppError> {
    state.ensure_unlocked()?;
    let updated = {
        let mut session = state.lock_session();
        kanban_repo::update_kanban_task(&mut session.db, &input)?
    };
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Kanban,
        Some(updated.project_id.clone()),
        updated.category_id.clone(),
    );
    if updated.source_entry_id.is_some() {
        emit_workspace_sync(
            &app,
            WorkspaceSyncScope::Entries,
            Some(updated.project_id.clone()),
            updated.category_id.clone(),
        );
    }
    Ok(updated)
}

#[tauri::command]
pub fn move_kanban_task_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    task_id: String,
    target_column_id: String,
    target_position: usize,
) -> Result<Vec<KanbanTask>, AppError> {
    state.ensure_unlocked()?;
    let (project_id, has_linked_entry, tasks) = {
        let mut session = state.lock_session();
        let existing = kanban_repo::get_kanban_task_by_id(&session.db, &task_id)?;
        let tasks =
            kanban_repo::move_kanban_task(&mut session.db, &task_id, &target_column_id, target_position)?;
        (
            existing.project_id,
            existing.source_entry_id.is_some(),
            tasks,
        )
    };
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Kanban,
        Some(project_id.clone()),
        None,
    );
    if has_linked_entry {
        emit_workspace_sync(&app, WorkspaceSyncScope::Entries, Some(project_id), None);
    }
    Ok(tasks)
}

#[tauri::command]
pub fn link_entry_to_kanban_task_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    entry_id: String,
    task_id: Option<String>,
) -> Result<Entry, AppError> {
    state.ensure_unlocked()?;
    let entry = {
        let mut session = state.lock_session();
        kanban_repo::link_entry_to_kanban_task(&mut session.db, &entry_id, task_id.as_deref())?
    };
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Entries,
        Some(entry.project_id.clone()),
        Some(entry.category_id.clone()),
    );
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Kanban,
        Some(entry.project_id.clone()),
        Some(entry.category_id.clone()),
    );
    Ok(entry)
}

#[tauri::command]
pub fn set_entry_kanban_column_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    entry_id: String,
    target_column_id: String,
) -> Result<Entry, AppError> {
    state.ensure_unlocked()?;
    let entry = {
        let mut session = state.lock_session();
        kanban_repo::set_entry_linked_task_column(&mut session.db, &entry_id, &target_column_id)?
    };
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Entries,
        Some(entry.project_id.clone()),
        Some(entry.category_id.clone()),
    );
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Kanban,
        Some(entry.project_id.clone()),
        Some(entry.category_id.clone()),
    );
    Ok(entry)
}

#[tauri::command]
pub fn delete_kanban_task_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    task_id: String,
) -> Result<(), AppError> {
    state.ensure_unlocked()?;
    let (project_id, has_linked_entry) = {
        let mut session = state.lock_session();
        let vault_root = session.bootstrap.active_vault_dir.clone();
        let existing = kanban_repo::get_kanban_task_by_id(&session.db, &task_id)?;
        kanban_repo::delete_kanban_task(&mut session.db, &vault_root, &task_id)?;
        (existing.project_id, existing.source_entry_id.is_some())
    };
    emit_workspace_sync(
        &app,
        WorkspaceSyncScope::Kanban,
        Some(project_id.clone()),
        None,
    );
    if has_linked_entry {
        emit_workspace_sync(&app, WorkspaceSyncScope::Entries, Some(project_id), None);
    }
    Ok(())
}
