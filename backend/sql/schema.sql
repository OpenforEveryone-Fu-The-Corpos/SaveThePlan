/* ============================================================================
 * A Project by Studio DLLusion (https://www.dllusion.com)
 * Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
 *
 * Created for the free community, against corporate exploitation.
 * Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
 * and the official YouTube channel link must remain intact and unaltered
 * in all copies and derivative works.
 * ============================================================================ */

/* SaveThePlan Local SQLite and FTS5 Schema V3 */
/* 100 percent offline embedded index synchronized with local vault files */

PRAGMA synchronous = FULL;
PRAGMA foreign_keys = ON;
PRAGMA temp_store = MEMORY;

/* 1. Projects */
CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    slug TEXT NOT NULL UNIQUE CHECK (length(trim(slug)) > 0),
    initials TEXT NOT NULL CHECK (length(trim(initials)) BETWEEN 1 AND 4),
    icon_image_path TEXT,
    icon_bg_hex TEXT NOT NULL DEFAULT '#313338' CHECK (length(icon_bg_hex) = 7 AND substr(icon_bg_hex, 1, 1) = '#'),
    theme_preset_id TEXT REFERENCES theme_presets(id) ON DELETE SET NULL,
    theme_accent_hex TEXT CHECK (theme_accent_hex IS NULL OR (length(theme_accent_hex) = 7 AND substr(theme_accent_hex, 1, 1) = '#')),
    theme_corner_style TEXT CHECK (theme_corner_style IS NULL OR theme_corner_style IN ('sharp', 'soft', 'round')),
    theme_gradient_mode TEXT CHECK (theme_gradient_mode IS NULL OR theme_gradient_mode IN ('flat', 'subtle', 'rich')),
    overview_markdown TEXT NOT NULL DEFAULT '',
    vault_folder_path TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_projects_sort
    ON projects (is_archived, sort_order ASC, created_at ASC);

/* 2. Collapsible Category Groups (Discord style folders) and Text Channels */
CREATE TABLE IF NOT EXISTS category_groups (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    name_normalized TEXT NOT NULL CHECK (length(trim(name_normalized)) > 0),
    color_hex TEXT CHECK (color_hex IS NULL OR (length(color_hex) = 7 AND substr(color_hex, 1, 1) = '#')),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_collapsed INTEGER NOT NULL DEFAULT 0 CHECK (is_collapsed IN (0, 1)),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    UNIQUE (project_id, name_normalized)
);

CREATE INDEX IF NOT EXISTS idx_category_groups_project_sort
    ON category_groups (project_id, sort_order ASC, created_at ASC);

CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    group_id TEXT REFERENCES category_groups(id) ON DELETE SET NULL,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    name_normalized TEXT NOT NULL CHECK (length(trim(name_normalized)) > 0),
    slug TEXT NOT NULL CHECK (length(trim(slug)) > 0),
    channel_symbol TEXT NOT NULL DEFAULT '#',
    description TEXT NOT NULL DEFAULT '',
    color_hex TEXT CHECK (color_hex IS NULL OR (length(color_hex) = 7 AND substr(color_hex, 1, 1) = '#')),
    is_highlighted INTEGER NOT NULL DEFAULT 0 CHECK (is_highlighted IN (0, 1)),
    vault_folder_path TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    UNIQUE (project_id, name_normalized),
    UNIQUE (project_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_categories_project_sort
    ON categories (project_id, is_archived, sort_order ASC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_categories_project_group_sort
    ON categories (project_id, group_id, is_archived, sort_order ASC, created_at ASC);

/* 3. Optional Entry Contexts with custom name, symbol, and color preset */
CREATE TABLE IF NOT EXISTS contexts (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    symbol TEXT NOT NULL DEFAULT '@',
    color_preset TEXT NOT NULL DEFAULT 'indigo',
    color_hex TEXT NOT NULL DEFAULT '#5865F2' CHECK (length(color_hex) = 7 AND substr(color_hex, 1, 1) = '#'),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_contexts_global_name
    ON contexts (lower(name))
    WHERE project_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_contexts_project_name
    ON contexts (project_id, lower(name))
    WHERE project_id IS NOT NULL;

/* 4. Optional Entry Types */
CREATE TABLE IF NOT EXISTS entry_types (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    symbol TEXT NOT NULL DEFAULT '*',
    color_preset TEXT NOT NULL DEFAULT 'emerald',
    color_hex TEXT NOT NULL DEFAULT '#23A55A' CHECK (length(color_hex) = 7 AND substr(color_hex, 1, 1) = '#'),
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_entry_types_global_name
    ON entry_types (lower(name))
    WHERE project_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_entry_types_project_name
    ON entry_types (project_id, lower(name))
    WHERE project_id IS NOT NULL;

/* 5. Channel Stream Entries */
CREATE TABLE IF NOT EXISTS entries (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    context_id TEXT REFERENCES contexts(id) ON DELETE SET NULL,
    entry_type_id TEXT REFERENCES entry_types(id) ON DELETE SET NULL,
    body_markdown TEXT NOT NULL,
    search_tags_cache TEXT NOT NULL DEFAULT '',
    vault_file_path TEXT NOT NULL UNIQUE,
    is_pinned INTEGER NOT NULL DEFAULT 0 CHECK (is_pinned IN (0, 1)),
    pinned_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_entries_category_timeline
    ON entries (category_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_entries_category_pinned
    ON entries (category_id, is_pinned, pinned_at DESC)
    WHERE is_pinned = 1;

CREATE INDEX IF NOT EXISTS idx_entries_project_recent
    ON entries (project_id, created_at DESC);

/* 6. Local File Attachments on Entries */
CREATE TABLE IF NOT EXISTS entry_attachments (
    id TEXT PRIMARY KEY NOT NULL,
    entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    original_file_name TEXT NOT NULL,
    stored_vault_path TEXT NOT NULL,
    extension TEXT NOT NULL DEFAULT '',
    byte_size INTEGER NOT NULL CHECK (byte_size >= 0),
    blake3_hash TEXT NOT NULL CHECK (length(blake3_hash) = 64),
    created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_attachments_entry
    ON entry_attachments (entry_id);

CREATE INDEX IF NOT EXISTS idx_attachments_project_hash
    ON entry_attachments (project_id, blake3_hash);

/* 7. Double Bracket Category Backlinks */
CREATE TABLE IF NOT EXISTS backlinks (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    source_entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
    source_category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    target_category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    target_category_name TEXT NOT NULL,
    target_name_normalized TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    UNIQUE (source_entry_id, target_name_normalized)
);

CREATE INDEX IF NOT EXISTS idx_backlinks_target_category
    ON backlinks (target_category_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_backlinks_unresolved_lookup
    ON backlinks (project_id, target_name_normalized);

CREATE TRIGGER IF NOT EXISTS trg_categories_resolve_backlinks
AFTER INSERT ON categories
BEGIN
    UPDATE backlinks
    SET target_category_id = NEW.id,
        target_category_name = NEW.name
    WHERE project_id = NEW.project_id
      AND target_name_normalized = NEW.name_normalized
      AND target_category_id IS NULL;
END;

CREATE TRIGGER IF NOT EXISTS trg_categories_rename_backlinks
AFTER UPDATE OF name, name_normalized ON categories
BEGIN
    UPDATE backlinks
    SET target_category_name = NEW.name
    WHERE target_category_id = NEW.id;

    UPDATE backlinks
    SET target_category_id = NEW.id,
        target_category_name = NEW.name
    WHERE project_id = NEW.project_id
      AND target_name_normalized = NEW.name_normalized
      AND target_category_id IS NULL;
END;

/* 8. Hashtag Topics and Entry Topic Links */
CREATE TABLE IF NOT EXISTS topics (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    tag_normalized TEXT NOT NULL CHECK (length(trim(tag_normalized)) > 0),
    display_tag TEXT NOT NULL CHECK (length(trim(display_tag)) > 0),
    created_at INTEGER NOT NULL,
    UNIQUE (project_id, tag_normalized)
);

CREATE TABLE IF NOT EXISTS entry_topics (
    entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
    topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    PRIMARY KEY (entry_id, topic_id)
);

CREATE INDEX IF NOT EXISTS idx_entry_topics_topic
    ON entry_topics (topic_id);

/* 9. Dynamic User Customizable Project Plan Columns and Tasks */
CREATE TABLE IF NOT EXISTS kanban_columns (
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
    ON kanban_columns (project_id, position ASC, created_at ASC);

CREATE TABLE IF NOT EXISTS kanban_tasks (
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
);

CREATE INDEX IF NOT EXISTS idx_kanban_project_column
    ON kanban_tasks (project_id, column_id, position ASC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_kanban_project_category
    ON kanban_tasks (project_id, category_id, column_id, position ASC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_kanban_tasks_source_entry
    ON kanban_tasks (source_entry_id)
    WHERE source_entry_id IS NOT NULL;

/* 10. FTS5 Instant Global Search Virtual Tables and Sync Triggers */
CREATE VIRTUAL TABLE IF NOT EXISTS entries_fts USING fts5 (
    entry_id UNINDEXED,
    project_id UNINDEXED,
    category_id UNINDEXED,
    body_markdown,
    search_tags_cache,
    tokenize = 'porter unicode61'
);

CREATE TRIGGER IF NOT EXISTS trg_entries_fts_insert
AFTER INSERT ON entries
BEGIN
    INSERT INTO entries_fts (entry_id, project_id, category_id, body_markdown, search_tags_cache)
    VALUES (NEW.id, NEW.project_id, NEW.category_id, NEW.body_markdown, NEW.search_tags_cache);
END;

CREATE TRIGGER IF NOT EXISTS trg_entries_fts_update
AFTER UPDATE OF body_markdown, search_tags_cache, category_id ON entries
BEGIN
    DELETE FROM entries_fts WHERE entry_id = OLD.id;
    INSERT INTO entries_fts (entry_id, project_id, category_id, body_markdown, search_tags_cache)
    VALUES (NEW.id, NEW.project_id, NEW.category_id, NEW.body_markdown, NEW.search_tags_cache);
END;

CREATE TRIGGER IF NOT EXISTS trg_entries_fts_delete
AFTER DELETE ON entries
BEGIN
    DELETE FROM entries_fts WHERE entry_id = OLD.id;
END;

CREATE VIRTUAL TABLE IF NOT EXISTS kanban_tasks_fts USING fts5 (
    task_id UNINDEXED,
    project_id UNINDEXED,
    category_id UNINDEXED,
    title,
    description,
    tokenize = 'porter unicode61'
);

CREATE TRIGGER IF NOT EXISTS trg_kanban_fts_insert
AFTER INSERT ON kanban_tasks
BEGIN
    INSERT INTO kanban_tasks_fts (task_id, project_id, category_id, title, description)
    VALUES (NEW.id, NEW.project_id, COALESCE(NEW.category_id, ''), NEW.title, NEW.description);
END;

CREATE TRIGGER IF NOT EXISTS trg_kanban_fts_update
AFTER UPDATE OF title, description, category_id ON kanban_tasks
BEGIN
    DELETE FROM kanban_tasks_fts WHERE task_id = OLD.id;
    INSERT INTO kanban_tasks_fts (task_id, project_id, category_id, title, description)
    VALUES (NEW.id, NEW.project_id, COALESCE(NEW.category_id, ''), NEW.title, NEW.description);
END;

CREATE TRIGGER IF NOT EXISTS trg_kanban_fts_delete
AFTER DELETE ON kanban_tasks
BEGIN
    DELETE FROM kanban_tasks_fts WHERE task_id = OLD.id;
END;

/* 11. Multi Path Local Backup Targets, Snapshots, and Incremental File Hashes */
CREATE TABLE IF NOT EXISTS backup_targets (
    id TEXT PRIMARY KEY NOT NULL,
    label TEXT NOT NULL CHECK (length(trim(label)) > 0),
    target_path TEXT NOT NULL UNIQUE CHECK (length(trim(target_path)) > 0),
    is_enabled INTEGER NOT NULL DEFAULT 1 CHECK (is_enabled IN (0, 1)),
    interval_minutes INTEGER NOT NULL DEFAULT 30 CHECK (interval_minutes BETWEEN 5 AND 10080),
    max_snapshots INTEGER NOT NULL DEFAULT 20 CHECK (max_snapshots BETWEEN 1 AND 500),
    last_backup_at INTEGER,
    last_verified_at INTEGER,
    last_status TEXT NOT NULL DEFAULT 'idle' CHECK (last_status IN ('idle', 'running', 'verified', 'failed')),
    last_error TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS backup_snapshots (
    id TEXT PRIMARY KEY NOT NULL,
    target_id TEXT NOT NULL REFERENCES backup_targets(id) ON DELETE CASCADE,
    snapshot_folder_name TEXT NOT NULL,
    manifest_blake3_hash TEXT NOT NULL CHECK (length(manifest_blake3_hash) = 64),
    files_copied_count INTEGER NOT NULL DEFAULT 0 CHECK (files_copied_count >= 0),
    files_reused_count INTEGER NOT NULL DEFAULT 0 CHECK (files_reused_count >= 0),
    total_bytes INTEGER NOT NULL DEFAULT 0 CHECK (total_bytes >= 0),
    is_hash_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_hash_verified IN (0, 1)),
    status TEXT NOT NULL DEFAULT 'verified' CHECK (status IN ('running', 'verified', 'failed')),
    error_message TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    verified_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_backup_snapshots_target
    ON backup_snapshots (target_id, created_at DESC);

CREATE TABLE IF NOT EXISTS backup_file_hashes (
    target_id TEXT NOT NULL REFERENCES backup_targets(id) ON DELETE CASCADE,
    relative_vault_path TEXT NOT NULL,
    blake3_hash TEXT NOT NULL CHECK (length(blake3_hash) = 64),
    byte_size INTEGER NOT NULL CHECK (byte_size >= 0),
    last_snapshot_id TEXT NOT NULL REFERENCES backup_snapshots(id) ON DELETE CASCADE,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (target_id, relative_vault_path)
);

/* 12. Appearance Engine: 20 Local Theme Presets and Live Theme Settings */
CREATE TABLE IF NOT EXISTS theme_presets (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL,
    is_high_contrast INTEGER NOT NULL DEFAULT 0 CHECK (is_high_contrast IN (0, 1)),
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

CREATE TABLE IF NOT EXISTS theme_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    active_preset_id TEXT NOT NULL DEFAULT 'discord_ash' REFERENCES theme_presets(id),
    use_custom_accent INTEGER NOT NULL DEFAULT 0 CHECK (use_custom_accent IN (0, 1)),
    custom_accent_hex TEXT NOT NULL DEFAULT '#5865F2' CHECK (length(custom_accent_hex) = 7 AND substr(custom_accent_hex, 1, 1) = '#'),
    ui_density TEXT NOT NULL DEFAULT 'normal' CHECK (ui_density IN ('compact', 'normal', 'spacious')),
    sidebar_width_px INTEGER NOT NULL DEFAULT 256 CHECK (sidebar_width_px BETWEEN 190 AND 440),
    corner_style TEXT NOT NULL DEFAULT 'sharp' CHECK (corner_style IN ('sharp', 'soft', 'round')),
    gradient_mode TEXT NOT NULL DEFAULT 'subtle' CHECK (gradient_mode IN ('flat', 'subtle', 'rich')),
    font_size_px INTEGER NOT NULL DEFAULT 15 CHECK (font_size_px BETWEEN 8 AND 72),
    category_color_theme_enabled INTEGER NOT NULL DEFAULT 1 CHECK (category_color_theme_enabled IN (0, 1)),
    server_themes_enabled INTEGER NOT NULL DEFAULT 1 CHECK (server_themes_enabled IN (0, 1)),
    show_channel_entry_counts INTEGER NOT NULL DEFAULT 1 CHECK (show_channel_entry_counts IN (0, 1)),
    language TEXT NOT NULL DEFAULT 'en',
    updated_at INTEGER NOT NULL
);

/* 13. Local Window Capture Protection, App Password Lock, and Ambient Workspace Seed */
CREATE TABLE IF NOT EXISTS security_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    screen_protection_enabled INTEGER NOT NULL DEFAULT 0 CHECK (screen_protection_enabled IN (0, 1)),
    password_lock_enabled INTEGER NOT NULL DEFAULT 0 CHECK (password_lock_enabled IN (0, 1)),
    password_hash TEXT NOT NULL DEFAULT '',
    ambient_seed_enabled INTEGER NOT NULL DEFAULT 0 CHECK (ambient_seed_enabled IN (0, 1)),
    last_ambient_seed_at INTEGER,
    updated_at INTEGER NOT NULL
);

/* 14. Projects created by the Ambient Workspace Seed, the only list its cleanup deletes */
CREATE TABLE IF NOT EXISTS ambient_seed_projects (
    project_id TEXT PRIMARY KEY NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    seeded_at INTEGER NOT NULL
);

/* Seed all 20 Local Color Presets */
INSERT OR IGNORE INTO theme_presets (
    id, name, sort_order, is_high_contrast,
    bg_rail_hex, bg_sidebar_hex, bg_primary_hex, bg_elevated_hex, bg_input_hex,
    text_primary_hex, text_secondary_hex, text_muted_hex, border_subtle_hex,
    accent_hex, success_hex, warning_hex, danger_hex
) VALUES
    ('discord_ash', 'Charcoal Gold Dark', 1, 0, '#111215', '#17181C', '#1D1F24', '#252830', '#292C35', '#F4F5F7', '#B8BDC7', '#858B98', '#2E323C', '#E5B842', '#2DC770', '#F0B232', '#F23F43'),
    ('pure_oled_black', 'Pure OLED Black', 2, 0, '#000000', '#050505', '#000000', '#0D0D0F', '#121215', '#FFFFFF', '#C8CCD4', '#8A9099', '#1F2024', '#5865F2', '#2DC770', '#F5B82E', '#F5474B'),
    ('hc_gold_black', 'High Contrast Gold on Black', 3, 1, '#000000', '#000000', '#000000', '#0F0D00', '#171400', '#FFD700', '#FFE866', '#CCB000', '#FFD700', '#FFD700', '#00FF88', '#FFAE00', '#FF4444'),
    ('hc_ice_black', 'High Contrast Ice on Black', 4, 1, '#000000', '#000000', '#000000', '#081217', '#0D1B22', '#FFFFFF', '#7DF9FF', '#58C7CE', '#7DF9FF', '#00E5FF', '#00FF9D', '#FFE600', '#FF4D6D'),
    ('midnight_slate', 'Midnight Slate', 5, 0, '#0B0F19', '#111827', '#182132', '#1F2A40', '#243049', '#F8FAFC', '#CBD5E1', '#94A3B8', '#2D3B55', '#38BDF8', '#22C55E', '#EAB308', '#EF4444'),
    ('nordic_frost', 'Nordic Frost', 6, 0, '#242933', '#2E3440', '#3B4252', '#434C5E', '#4C566A', '#ECEFF4', '#E5E9F0', '#9AA5B8', '#4C566A', '#88C0D0', '#A3BE8C', '#EBCB8B', '#BF616A'),
    ('tokyo_storm', 'Tokyo Night Storm', 7, 0, '#16161E', '#1A1B26', '#24283B', '#292E42', '#1F2335', '#C0CAF5', '#A9B1D6', '#737AA2', '#3B4261', '#7AA2F7', '#9ECE6A', '#E0AF68', '#F7768E'),
    ('gruvbox_hearth', 'Gruvbox Hearth', 8, 0, '#1D2021', '#282828', '#32302F', '#3C3836', '#504945', '#EBDBB2', '#D5C4A1', '#A89984', '#504945', '#FABD2F', '#B8BB26', '#FE8019', '#FB4934'),
    ('dracula_vault', 'Dracula Vault', 9, 0, '#191A21', '#21222C', '#282A36', '#343746', '#3B3F51', '#F8F8F2', '#CFD2E6', '#8B93B8', '#44475A', '#BD93F9', '#50FA7B', '#F1FA8C', '#FF5555'),
    ('emerald_canopy', 'Emerald Canopy', 10, 0, '#091410', '#0F201A', '#152B23', '#1D392E', '#234538', '#ECFDF5', '#A7F3D0', '#6EE7B7', '#2A5243', '#10B981', '#34D399', '#FBBF24', '#F87171'),
    ('crimson_forge', 'Crimson Forge', 11, 0, '#140A0C', '#1F1013', '#29151A', '#361C22', '#42222A', '#FFF1F2', '#FECDD3', '#FDA4AF', '#542B35', '#F43F5E', '#22C55E', '#F59E0B', '#EF4444'),
    ('amber_terminal', 'Amber Terminal', 12, 0, '#0D0A04', '#161106', '#1E1709', '#29200D', '#332810', '#FEF3C7', '#FDE68A', '#D9A74A', '#473716', '#F59E0B', '#10B981', '#FBBF24', '#EF4444'),
    ('cobalt_command', 'Cobalt Command', 13, 0, '#08101E', '#0E1B31', '#142542', '#1C3257', '#233D69', '#EFF6FF', '#BFDBFE', '#93C5FD', '#2D4B7E', '#3B82F6', '#22C55E', '#F59E0B', '#EF4444'),
    ('violet_nebula', 'Violet Nebula', 14, 0, '#110B1C', '#1A112B', '#231738', '#2E1F49', '#382659', '#F5F3FF', '#DDD6FE', '#A78BFA', '#47306E', '#8B5CF6', '#34D399', '#FBBF24', '#F87171'),
    ('graphite_mono', 'Graphite Monochrome', 15, 0, '#121212', '#1A1A1A', '#222222', '#2B2B2B', '#333333', '#F5F5F5', '#CCCCCC', '#999999', '#3D3D3D', '#E5E5E5', '#4ADE80', '#FACC15', '#F87171'),
    ('copper_espresso', 'Copper Espresso', 16, 0, '#140F0D', '#1E1613', '#271D19', '#332621', '#3E2F29', '#FAF5F0', '#E6D5C7', '#B89F8D', '#4D3A32', '#D97742', '#4ADE80', '#FBBF24', '#F87171'),
    ('oceanic_trench', 'Oceanic Trench', 17, 0, '#061318', '#0B1E26', '#102A35', '#163746', '#1C4456', '#ECFEFF', '#A5F3FC', '#67E8F9', '#24556B', '#06B6D4', '#10B981', '#F59E0B', '#EF4444'),
    ('sandstone_warm', 'Sandstone Warm Light', 18, 0, '#DDD6CA', '#EAE4DA', '#F5F1EA', '#FFFFFF', '#EAE4DA', '#1F1C18', '#4A443C', '#787065', '#D4CCC0', '#B45309', '#15803D', '#B45309', '#B91C1C'),
    ('paper_daylight', 'Paper Daylight', 19, 0, '#E2E8F0', '#F1F5F9', '#FFFFFF', '#F8FAFC', '#F1F5F9', '#0F172A', '#334155', '#64748B', '#CBD5E1', '#2563EB', '#16A34A', '#D97706', '#DC2626'),
    ('mint_studio_light', 'Mint Studio Light', 20, 0, '#D5E6DF', '#E6F2ED', '#F6FBF9', '#FFFFFF', '#E6F2ED', '#0F2920', '#2C4F42', '#5A7D70', '#C2DBD1', '#059669', '#16A34A', '#D97706', '#DC2626');

/* Seed Singleton Theme Settings and Security Settings */
INSERT OR IGNORE INTO theme_settings (
    id, active_preset_id, use_custom_accent, custom_accent_hex,
    ui_density, sidebar_width_px, corner_style, gradient_mode, font_size_px,
    category_color_theme_enabled, server_themes_enabled, show_channel_entry_counts,
    language, updated_at
) VALUES (
    1, 'discord_ash', 0, '#E5B842',
    'normal', 256, 'sharp', 'subtle', 15,
    1, 1, 1,
    'en', 0
);

INSERT OR IGNORE INTO security_settings (
    id, screen_protection_enabled, password_lock_enabled, password_hash,
    ambient_seed_enabled, last_ambient_seed_at, updated_at
) VALUES (
    1, 0, 0, '', 0, NULL, 0
);

/* Seed Default Optional Global Contexts and Entry Types */
INSERT OR IGNORE INTO contexts (id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at) VALUES
    ('ctx_architecture', NULL, 'Architecture', '@', 'indigo', '#5865F2', 1, 0, 0),
    ('ctx_research', NULL, 'Research', '?', 'cyan', '#06B6D4', 2, 0, 0),
    ('ctx_operations', NULL, 'Operations', '!', 'amber', '#F59E0B', 3, 0, 0),
    ('ctx_release', NULL, 'Release', '^', 'emerald', '#23A55A', 4, 0, 0);

INSERT OR IGNORE INTO entry_types (id, project_id, name, symbol, color_preset, color_hex, sort_order, created_at, updated_at) VALUES
    ('type_note', NULL, 'Note', '#', 'slate', '#94A3B8', 1, 0, 0),
    ('type_decision', NULL, 'Decision', '*', 'emerald', '#23A55A', 2, 0, 0),
    ('type_blocker', NULL, 'Blocker', '!', 'crimson', '#F23F43', 3, 0, 0),
    ('type_idea', NULL, 'Idea', '+', 'violet', '#8B5CF6', 4, 0, 0);
