// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

//! SQLite repository for the 20 local Theme Studio presets, Appearance settings, and Security preferences.

use crate::domain::models::{
    validate_hex_color, CornerStyle, GradientMode, ThemePreset, ThemeSettings, ThemeStudioBundle,
    UiDensity, UpdateThemeSettingsInput,
};
use crate::error::AppError;
use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension, Row};

#[derive(Debug, Clone)]
pub struct StoredSecurityRecord {
    pub screen_protection_enabled: bool,
    pub password_lock_enabled: bool,
    pub password_hash: String,
    pub ambient_seed_enabled: bool,
    pub last_ambient_seed_at: Option<i64>,
    pub updated_at: i64,
}

pub fn get_theme_studio_bundle(conn: &Connection) -> Result<ThemeStudioBundle, AppError> {
    let presets = list_theme_presets(conn)?;
    let settings = get_theme_settings(conn)?;
    Ok(ThemeStudioBundle { presets, settings })
}

pub fn list_theme_presets(conn: &Connection) -> Result<Vec<ThemePreset>, AppError> {
    let mut stmt = conn.prepare(
        "SELECT id, name, sort_order, is_high_contrast,
                bg_rail_hex, bg_sidebar_hex, bg_primary_hex, bg_elevated_hex, bg_input_hex,
                text_primary_hex, text_secondary_hex, text_muted_hex, border_subtle_hex,
                accent_hex, success_hex, warning_hex, danger_hex
         FROM theme_presets
         ORDER BY sort_order ASC",
    )?;
    let rows = stmt.query_map([], map_preset_row)?;
    let mut out = Vec::new();
    for item in rows {
        out.push(item?);
    }
    Ok(out)
}

pub fn get_theme_preset_by_id(
    conn: &Connection,
    preset_id: &str,
) -> Result<ThemePreset, AppError> {
    conn.query_row(
        "SELECT id, name, sort_order, is_high_contrast,
                bg_rail_hex, bg_sidebar_hex, bg_primary_hex, bg_elevated_hex, bg_input_hex,
                text_primary_hex, text_secondary_hex, text_muted_hex, border_subtle_hex,
                accent_hex, success_hex, warning_hex, danger_hex
         FROM theme_presets
         WHERE id = ?1",
        params![preset_id],
        map_preset_row,
    )
    .optional()?
    .ok_or_else(|| AppError::Validation(format!("Theme preset not found: {preset_id}")))
}

pub fn get_theme_settings(conn: &Connection) -> Result<ThemeSettings, AppError> {
    conn.query_row(
        "SELECT active_preset_id, use_custom_accent, custom_accent_hex,
                ui_density, sidebar_width_px, corner_style, gradient_mode, font_size_px,
                category_color_theme_enabled, server_themes_enabled, show_channel_entry_counts,
                language, updated_at
         FROM theme_settings
         WHERE id = 1",
        [],
        |row| {
            let use_custom_int: i64 = row.get(1)?;
            let density_raw: String = row.get(3)?;
            let sidebar_width_px: i64 = row.get(4)?;
            let corner_raw: String = row.get(5)?;
            let grad_raw: String = row.get(6)?;
            let cat_theme_int: i64 = row.get(8)?;
            let server_themes_int: i64 = row.get(9)?;
            let show_counts_int: i64 = row.get(10)?;
            let language_raw: String = row.get(11)?;

            Ok(ThemeSettings {
                active_preset_id: row.get(0)?,
                use_custom_accent: use_custom_int != 0,
                custom_accent_hex: row.get(2)?,
                ui_density: UiDensity::from_str_checked(&density_raw).unwrap_or(UiDensity::Normal),
                sidebar_width_px: sidebar_width_px.clamp(190, 440),
                corner_style: CornerStyle::from_str_checked(&corner_raw)
                    .unwrap_or(CornerStyle::Sharp),
                gradient_mode: GradientMode::from_str_checked(&grad_raw)
                    .unwrap_or(GradientMode::Subtle),
                font_size_px: row.get(7)?,
                category_color_theme_enabled: cat_theme_int != 0,
                server_themes_enabled: server_themes_int != 0,
                show_channel_entry_counts: show_counts_int != 0,
                language: if language_raw.trim().is_empty() {
                    "en".to_string()
                } else {
                    language_raw
                },
                updated_at: row.get(12)?,
            })
        },
    )
    .map_err(AppError::from)
}

pub fn update_theme_settings(
    conn: &Connection,
    input: &UpdateThemeSettingsInput,
) -> Result<ThemeSettings, AppError> {
    let _preset = get_theme_preset_by_id(conn, input.active_preset_id.trim())?;
    let clean_accent = validate_hex_color(&input.custom_accent_hex)?;

    if !(8..=72).contains(&input.font_size_px) {
        return Err(AppError::Validation(
            "Text size must be between 8 px and 72 px".to_string(),
        ));
    }

    if !(190..=440).contains(&input.sidebar_width_px) {
        return Err(AppError::Validation(
            "Sidebar width must be between 190 px and 440 px".to_string(),
        ));
    }

    let clean_lang = input.language.trim().to_ascii_lowercase();
    let final_lang = if clean_lang.is_empty() || clean_lang.len() > 10 {
        "en".to_string()
    } else {
        clean_lang
    };

    let now_ms = Utc::now().timestamp_millis();
    conn.execute(
        "UPDATE theme_settings
         SET active_preset_id = ?1,
             use_custom_accent = ?2,
             custom_accent_hex = ?3,
             ui_density = ?4,
             sidebar_width_px = ?5,
             corner_style = ?6,
             gradient_mode = ?7,
             font_size_px = ?8,
             category_color_theme_enabled = ?9,
             server_themes_enabled = ?10,
             show_channel_entry_counts = ?11,
             language = ?12,
             updated_at = ?13
         WHERE id = 1",
        params![
            input.active_preset_id.trim(),
            i64::from(input.use_custom_accent),
            clean_accent,
            input.ui_density.as_str(),
            input.sidebar_width_px,
            input.corner_style.as_str(),
            input.gradient_mode.as_str(),
            input.font_size_px,
            i64::from(input.category_color_theme_enabled),
            i64::from(input.server_themes_enabled),
            i64::from(input.show_channel_entry_counts),
            final_lang,
            now_ms,
        ],
    )?;

    get_theme_settings(conn)
}

pub fn get_stored_security_record(conn: &Connection) -> Result<StoredSecurityRecord, AppError> {
    conn.query_row(
        "SELECT screen_protection_enabled, password_lock_enabled, password_hash,
                ambient_seed_enabled, last_ambient_seed_at, updated_at
         FROM security_settings
         WHERE id = 1",
        [],
        |row| {
            let prot_int: i64 = row.get(0)?;
            let pwd_int: i64 = row.get(1)?;
            let pwd_hash: String = row.get(2)?;
            let seed_int: i64 = row.get(3)?;
            let seed_ts: Option<i64> = row.get(4)?;
            let updated: i64 = row.get(5)?;
            Ok(StoredSecurityRecord {
                screen_protection_enabled: prot_int != 0,
                password_lock_enabled: pwd_int != 0 && !pwd_hash.trim().is_empty(),
                password_hash: pwd_hash,
                ambient_seed_enabled: seed_int != 0,
                last_ambient_seed_at: seed_ts,
                updated_at: updated,
            })
        },
    )
    .map_err(AppError::from)
}

pub fn get_screen_protection_preference(conn: &Connection) -> Result<(bool, i64), AppError> {
    let rec = get_stored_security_record(conn)?;
    Ok((rec.screen_protection_enabled, rec.updated_at))
}

pub fn set_screen_protection_preference(
    conn: &Connection,
    enabled: bool,
) -> Result<StoredSecurityRecord, AppError> {
    let now_ms = Utc::now().timestamp_millis();
    conn.execute(
        "UPDATE security_settings
         SET screen_protection_enabled = ?1, updated_at = ?2
         WHERE id = 1",
        params![i64::from(enabled), now_ms],
    )?;
    get_stored_security_record(conn)
}

pub fn set_password_lock_hash(
    conn: &Connection,
    phc_hash: &str,
) -> Result<StoredSecurityRecord, AppError> {
    let now_ms = Utc::now().timestamp_millis();
    conn.execute(
        "UPDATE security_settings
         SET password_lock_enabled = 1, password_hash = ?1, updated_at = ?2
         WHERE id = 1",
        params![phc_hash, now_ms],
    )?;
    get_stored_security_record(conn)
}

pub fn clear_password_lock(conn: &Connection) -> Result<StoredSecurityRecord, AppError> {
    let now_ms = Utc::now().timestamp_millis();
    conn.execute(
        "UPDATE security_settings
         SET password_lock_enabled = 0, password_hash = '', updated_at = ?1
         WHERE id = 1",
        params![now_ms],
    )?;
    get_stored_security_record(conn)
}

pub fn set_ambient_seed_metadata(
    conn: &Connection,
    enabled: bool,
    last_seed_at: Option<i64>,
) -> Result<StoredSecurityRecord, AppError> {
    let now_ms = Utc::now().timestamp_millis();
    conn.execute(
        "UPDATE security_settings
         SET ambient_seed_enabled = ?1, last_ambient_seed_at = ?2, updated_at = ?3
         WHERE id = 1",
        params![i64::from(enabled), last_seed_at, now_ms],
    )?;
    get_stored_security_record(conn)
}

fn map_preset_row(row: &Row<'_>) -> rusqlite::Result<ThemePreset> {
    let hc_int: i64 = row.get(3)?;
    Ok(ThemePreset {
        id: row.get(0)?,
        name: row.get(1)?,
        sort_order: row.get(2)?,
        is_high_contrast: hc_int != 0,
        bg_rail_hex: row.get(4)?,
        bg_sidebar_hex: row.get(5)?,
        bg_primary_hex: row.get(6)?,
        bg_elevated_hex: row.get(7)?,
        bg_input_hex: row.get(8)?,
        text_primary_hex: row.get(9)?,
        text_secondary_hex: row.get(10)?,
        text_muted_hex: row.get(11)?,
        border_subtle_hex: row.get(12)?,
        accent_hex: row.get(13)?,
        success_hex: row.get(14)?,
        warning_hex: row.get(15)?,
        danger_hex: row.get(16)?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::connection::open_memory_database;

    #[test]
    fn reads_all_twenty_presets_defaults_to_sharp_corners_and_updates_security_settings() {
        let conn = open_memory_database().unwrap();

        let bundle = get_theme_studio_bundle(&conn).unwrap();
        assert_eq!(bundle.presets.len(), 20);
        assert_eq!(bundle.settings.active_preset_id, "discord_ash");
        assert_eq!(bundle.settings.corner_style, CornerStyle::Sharp);
        assert_eq!(bundle.settings.sidebar_width_px, 256);
        assert_eq!(bundle.settings.font_size_px, 15);
        assert!(bundle.settings.category_color_theme_enabled);
        assert!(bundle.settings.server_themes_enabled);
        assert!(bundle.settings.show_channel_entry_counts);
        assert_eq!(bundle.settings.language, "en");

        let updated = update_theme_settings(
            &conn,
            &UpdateThemeSettingsInput {
                active_preset_id: "hc_gold_black".to_string(),
                use_custom_accent: true,
                custom_accent_hex: "#00ff99".to_string(),
                ui_density: UiDensity::Compact,
                sidebar_width_px: 312,
                corner_style: CornerStyle::Soft,
                gradient_mode: GradientMode::Rich,
                font_size_px: 48,
                category_color_theme_enabled: false,
                server_themes_enabled: false,
                show_channel_entry_counts: false,
                language: "de".to_string(),
            },
        )
        .unwrap();

        assert_eq!(updated.active_preset_id, "hc_gold_black");
        assert!(updated.use_custom_accent);
        assert_eq!(updated.custom_accent_hex, "#00FF99");
        assert_eq!(updated.ui_density, UiDensity::Compact);
        assert_eq!(updated.sidebar_width_px, 312);
        assert_eq!(updated.corner_style, CornerStyle::Soft);
        assert_eq!(updated.gradient_mode, GradientMode::Rich);
        assert_eq!(updated.font_size_px, 48);
        assert!(!updated.category_color_theme_enabled);
        assert!(!updated.server_themes_enabled);
        assert!(!updated.show_channel_entry_counts);
        assert_eq!(updated.language, "de");

        let invalid_font = update_theme_settings(
            &conn,
            &UpdateThemeSettingsInput {
                active_preset_id: "pure_oled_black".to_string(),
                use_custom_accent: false,
                custom_accent_hex: "#5865F2".to_string(),
                ui_density: UiDensity::Normal,
                sidebar_width_px: 256,
                corner_style: CornerStyle::Round,
                gradient_mode: GradientMode::Flat,
                font_size_px: 75,
                category_color_theme_enabled: true,
                server_themes_enabled: true,
                show_channel_entry_counts: true,
                language: "en".to_string(),
            },
        );
        assert!(invalid_font.is_err());

        let invalid_sidebar = update_theme_settings(
            &conn,
            &UpdateThemeSettingsInput {
                active_preset_id: "pure_oled_black".to_string(),
                use_custom_accent: false,
                custom_accent_hex: "#5865F2".to_string(),
                ui_density: UiDensity::Normal,
                sidebar_width_px: 120,
                corner_style: CornerStyle::Round,
                gradient_mode: GradientMode::Flat,
                font_size_px: 15,
                category_color_theme_enabled: true,
                server_themes_enabled: true,
                show_channel_entry_counts: true,
                language: "en".to_string(),
            },
        );
        assert!(invalid_sidebar.is_err());

        let initial_sec = get_stored_security_record(&conn).unwrap();
        assert!(!initial_sec.screen_protection_enabled);
        assert!(!initial_sec.password_lock_enabled);

        let enabled_sec = set_screen_protection_preference(&conn, true).unwrap();
        assert!(enabled_sec.screen_protection_enabled);
    }
}
