// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

//! Tauri IPC commands for universal Win32 display affinity, Argon2id App Password Lock,
//! and integrated Ambient Workspace Seed management.

use crate::commands::window_cmds::{emit_security_changed, emit_workspace_sync};
use crate::db::theme_repo::{
    clear_password_lock, get_screen_protection_preference, get_stored_security_record,
    set_password_lock_hash, set_screen_protection_preference,
};
use crate::domain::models::{AmbientSeedSummary, SecuritySettings, WorkspaceSyncScope};
use crate::domain::password_lock::{hash_app_password, verify_app_password};
use crate::error::AppError;
use crate::state::AppState;
use crate::storage::ambient_workspace_seed::{
    apply_ambient_workspace_seed, remove_ambient_workspace_seed,
};
use savetheplan_security::{get_window_capture_protection, set_window_capture_protection};
use tauri::{AppHandle, Manager, State, WebviewWindow};

pub fn extract_raw_window_hwnd(window: &WebviewWindow) -> Result<isize, AppError> {
    let win_hwnd = window
        .hwnd()
        .map_err(|err| AppError::Security(format!("Failed to read native window HWND: {err}")))?;
    Ok(win_hwnd.0 as isize)
}

pub fn apply_saved_window_protection(
    window: &WebviewWindow,
    state: &AppState,
) -> Result<(), AppError> {
    let (enabled, _) = {
        let session = state.lock_session();
        get_screen_protection_preference(&session.db)?
    };
    let raw_hwnd = extract_raw_window_hwnd(window)?;
    set_window_capture_protection(raw_hwnd, enabled)?;
    Ok(())
}

pub fn apply_window_protection_to_all_open_windows(
    app: &AppHandle,
    enabled: bool,
) -> Result<bool, AppError> {
    let windows = app.webview_windows();
    if windows.is_empty() {
        return Ok(false);
    }

    let mut all_protected = true;
    for win in windows.values() {
        let raw_hwnd = extract_raw_window_hwnd(win)?;
        let status = set_window_capture_protection(raw_hwnd, enabled)?;
        if !status.is_protected {
            all_protected = false;
        }
    }
    Ok(enabled && all_protected)
}

pub fn query_all_open_windows_protected_live(app: &AppHandle) -> bool {
    let windows = app.webview_windows();
    if windows.is_empty() {
        return false;
    }

    for win in windows.values() {
        let Ok(raw_hwnd) = extract_raw_window_hwnd(win) else {
            return false;
        };
        let Ok(status) = get_window_capture_protection(raw_hwnd) else {
            return false;
        };
        if !status.is_protected {
            return false;
        }
    }
    true
}

pub fn build_security_settings_snapshot(
    app: &AppHandle,
    state: &AppState,
) -> Result<SecuritySettings, AppError> {
    let rec = {
        let session = state.lock_session();
        get_stored_security_record(&session.db)?
    };
    let live_protected = query_all_open_windows_protected_live(app);
    let is_locked = rec.password_lock_enabled && !state.is_unlocked();

    Ok(SecuritySettings {
        screen_protection_enabled: rec.screen_protection_enabled,
        is_window_protected_live: live_protected,
        password_lock_enabled: rec.password_lock_enabled,
        is_app_locked: is_locked,
        ambient_seed_enabled: rec.ambient_seed_enabled,
        last_ambient_seed_at: rec.last_ambient_seed_at,
        updated_at: rec.updated_at,
    })
}

#[tauri::command]
pub fn get_security_settings_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<SecuritySettings, AppError> {
    build_security_settings_snapshot(&app, &state)
}

#[tauri::command]
pub fn set_screen_capture_protection_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    enabled: bool,
) -> Result<SecuritySettings, AppError> {
    state.ensure_unlocked()?;

    let _ = apply_window_protection_to_all_open_windows(&app, enabled)?;
    {
        let session = state.lock_session();
        set_screen_protection_preference(&session.db, enabled)?;
    }

    emit_security_changed(&app);
    build_security_settings_snapshot(&app, &state)
}

#[tauri::command]
pub fn set_app_password_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    current_password: Option<String>,
    new_password: String,
) -> Result<SecuritySettings, AppError> {
    state.ensure_unlocked()?;

    let existing = {
        let session = state.lock_session();
        get_stored_security_record(&session.db)?
    };

    if existing.password_lock_enabled {
        let provided_current = current_password.unwrap_or_default();
        /* The session lock above is already released; the back-off lock is taken last */
        if !state.verify_password_with_backoff(|| {
            verify_app_password(provided_current, &existing.password_hash)
        })? {
            return Err(AppError::Security(
                "Current password is incorrect".to_string(),
            ));
        }
    }

    let phc_hash = hash_app_password(new_password)?;
    {
        let session = state.lock_session();
        set_password_lock_hash(&session.db, &phc_hash)?;
    }
    state.set_unlocked(true);

    emit_security_changed(&app);
    build_security_settings_snapshot(&app, &state)
}

#[tauri::command]
pub fn remove_app_password_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    current_password: String,
) -> Result<SecuritySettings, AppError> {
    state.ensure_unlocked()?;

    let existing = {
        let session = state.lock_session();
        get_stored_security_record(&session.db)?
    };

    if existing.password_lock_enabled
        && !state.verify_password_with_backoff(|| {
            verify_app_password(current_password, &existing.password_hash)
        })?
    {
        return Err(AppError::Security(
            "Current password is incorrect".to_string(),
        ));
    }

    {
        let session = state.lock_session();
        clear_password_lock(&session.db)?;
    }
    state.set_unlocked(true);

    emit_security_changed(&app);
    build_security_settings_snapshot(&app, &state)
}

#[tauri::command]
pub fn unlock_app_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
    password: String,
) -> Result<SecuritySettings, AppError> {
    let rec = {
        let session = state.lock_session();
        get_stored_security_record(&session.db)?
    };

    /* Wrong passwords start an exponential back-off shared with the change and remove commands */
    if rec.password_lock_enabled
        && !state
            .verify_password_with_backoff(|| verify_app_password(password, &rec.password_hash))?
    {
        return Err(AppError::Security(
            "Incorrect password. Please try again.".to_string(),
        ));
    }

    state.set_unlocked(true);
    emit_security_changed(&app);
    emit_workspace_sync(&app, WorkspaceSyncScope::Projects, None, None);
    build_security_settings_snapshot(&app, &state)
}

#[tauri::command]
pub fn lock_app_now_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<SecuritySettings, AppError> {
    let rec = {
        let session = state.lock_session();
        get_stored_security_record(&session.db)?
    };

    if !rec.password_lock_enabled {
        return Err(AppError::Validation(
            "Configure an app password before locking the workspace".to_string(),
        ));
    }

    state.set_unlocked(false);
    emit_security_changed(&app);
    build_security_settings_snapshot(&app, &state)
}

#[tauri::command]
pub async fn apply_ambient_workspace_seed_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<AmbientSeedSummary, AppError> {
    state.ensure_unlocked()?;

    let state_cloned = state.inner().clone();
    let summary = tauri::async_runtime::spawn_blocking(move || {
        let app_cfg = state_cloned.app_config_dir().to_path_buf();
        let mut session = state_cloned.lock_session();
        let vault_root = session.bootstrap.active_vault_dir.clone();
        apply_ambient_workspace_seed(&mut session.db, &vault_root, &app_cfg)
    })
    .await
    .map_err(|err| AppError::Storage(format!("Ambient workspace seed worker error: {err}")))??;

    emit_workspace_sync(&app, WorkspaceSyncScope::Projects, None, None);
    emit_security_changed(&app);
    Ok(summary)
}

#[tauri::command]
pub async fn remove_ambient_workspace_seed_cmd(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<SecuritySettings, AppError> {
    state.ensure_unlocked()?;

    let state_cloned = state.inner().clone();
    tauri::async_runtime::spawn_blocking(move || {
        let app_cfg = state_cloned.app_config_dir().to_path_buf();
        let mut session = state_cloned.lock_session();
        let vault_root = session.bootstrap.active_vault_dir.clone();
        remove_ambient_workspace_seed(&mut session.db, &vault_root, &app_cfg)
    })
    .await
    .map_err(|err| AppError::Storage(format!("Ambient workspace cleanup worker error: {err}")))??;

    emit_workspace_sync(&app, WorkspaceSyncScope::Projects, None, None);
    emit_security_changed(&app);
    build_security_settings_snapshot(&app, &state)
}
