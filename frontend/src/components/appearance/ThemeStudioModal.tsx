// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React, { useEffect, useMemo, useState } from "react";
import { useProjectStore } from "../../stores/useProjectStore";
import { useThemeStore } from "../../stores/useThemeStore";
import {
  CUSTOM_ACCENT_SWATCHES,
  DEFAULT_THEME_PRESET,
  PRESET_STUDIO_METADATA,
  type PresetFilterCategory,
} from "../../theme/colorPresets";
import type {
  CornerStyle,
  GradientMode,
  SidebarWidth,
  ThemePreset,
  UiDensity,
} from "../../types/appearance";
import { CheckIcon, CloseIcon } from "../icons/LocalIcons";

const FILTER_TABS: { id: PresetFilterCategory; label: string }[] = [
  { id: "all", label: "All 20" },
  { id: "dark_oled", label: "Dark and OLED" },
  { id: "light_warm", label: "Light and Warm" },
  { id: "vivid_contrast", label: "Vivid and Contrast" },
];

const DENSITY_OPTIONS: { id: UiDensity; label: string }[] = [
  { id: "compact", label: "Compact" },
  { id: "normal", label: "Normal" },
  { id: "spacious", label: "Spacious" },
];

const SIDEBAR_OPTIONS: { id: SidebarWidth; label: string }[] = [
  { id: "narrow", label: "Narrow" },
  { id: "normal", label: "Normal" },
  { id: "wide", label: "Wide" },
];

const CORNER_OPTIONS: { id: CornerStyle; label: string }[] = [
  { id: "sharp", label: "Sharp" },
  { id: "soft", label: "Soft" },
  { id: "round", label: "Round" },
];

const GRADIENT_OPTIONS: { id: GradientMode; label: string }[] = [
  { id: "flat", label: "Flat" },
  { id: "subtle", label: "Subtle" },
  { id: "rich", label: "Rich" },
];

export const ThemeStudioModal: React.FC = () => {
  const isOpen = useThemeStore((s) => s.isStudioOpen);
  const studioScope = useThemeStore((s) => s.studioScope);
  const setStudioScope = useThemeStore((s) => s.setStudioScope);
  const presets = useThemeStore((s) => s.presets);
  const settings = useThemeStore((s) => s.settings);
  const activeContext = useThemeStore((s) => s.activeContext);
  const themeError = useThemeStore((s) => s.themeError);
  const closeThemeStudio = useThemeStore((s) => s.closeThemeStudio);
  const updateThemeSettings = useThemeStore((s) => s.updateThemeSettings);

  const projects = useProjectStore((s) => s.projects);
  const activeProjectId = useProjectStore((s) => s.activeProjectId);
  const updateProjectTheme = useProjectStore((s) => s.updateProjectTheme);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId],
  );

  const effectiveScope = activeProject ? studioScope : "global";

  const hasProjectCustomTheme = Boolean(
    activeProject &&
      (activeProject.themePresetId ||
        activeProject.themeAccentHex ||
        activeProject.themeCornerStyle ||
        activeProject.themeGradientMode),
  );

  const displayedPresetId =
    effectiveScope === "project" && activeProject?.themePresetId
      ? activeProject.themePresetId
      : settings.activePresetId;

  const activePreset: ThemePreset = useMemo(
    () =>
      presets.find((p) => p.id === displayedPresetId) ??
      presets[0] ??
      DEFAULT_THEME_PRESET,
    [presets, displayedPresetId],
  );

  const displayedCustomAccent =
    effectiveScope === "project"
      ? activeProject?.themeAccentHex ?? null
      : settings.useCustomAccent
        ? settings.customAccentHex
        : null;

  const displayedCornerStyle: CornerStyle =
    effectiveScope === "project" && activeProject?.themeCornerStyle
      ? activeProject.themeCornerStyle
      : settings.cornerStyle;

  const displayedGradientMode: GradientMode =
    effectiveScope === "project" && activeProject?.themeGradientMode
      ? activeProject.themeGradientMode
      : settings.gradientMode;

  const effectiveAccent = displayedCustomAccent ?? activePreset.accentHex;

  const [activeFilter, setActiveFilter] = useState<PresetFilterCategory>("all");
  const [hexInput, setHexInput] = useState(effectiveAccent);
  const [fontSizeInput, setFontSizeInput] = useState(String(settings.fontSizePx));
  const [localHexError, setLocalHexError] = useState<string | null>(null);

  useEffect(() => {
    setHexInput(effectiveAccent);
    setFontSizeInput(String(settings.fontSizePx));
    setLocalHexError(null);
  }, [effectiveAccent, settings.fontSizePx, effectiveScope, isOpen]);

  const visiblePresets = useMemo(() => {
    if (activeFilter === "all") {
      return presets;
    }
    return presets.filter((preset) => {
      const meta = PRESET_STUDIO_METADATA[preset.id];
      return meta ? meta.category === activeFilter : true;
    });
  }, [presets, activeFilter]);

  if (!isOpen) {
    return null;
  }

  const applyGlobalPartial = (patch: Partial<typeof settings>) => {
    setLocalHexError(null);
    void updateThemeSettings({
      activePresetId: patch.activePresetId ?? settings.activePresetId,
      useCustomAccent: patch.useCustomAccent ?? settings.useCustomAccent,
      customAccentHex: patch.customAccentHex ?? settings.customAccentHex,
      uiDensity: patch.uiDensity ?? settings.uiDensity,
      sidebarWidth: patch.sidebarWidth ?? settings.sidebarWidth,
      cornerStyle: patch.cornerStyle ?? settings.cornerStyle,
      gradientMode: patch.gradientMode ?? settings.gradientMode,
      fontSizePx: patch.fontSizePx ?? settings.fontSizePx,
      categoryColorThemeEnabled:
        patch.categoryColorThemeEnabled ?? settings.categoryColorThemeEnabled,
    });
  };

  const applyServerThemePatch = (patch: {
    themePresetId?: string | null;
    themeAccentHex?: string | null;
    themeCornerStyle?: CornerStyle | null;
    themeGradientMode?: GradientMode | null;
  }) => {
    if (!activeProject) {
      return;
    }
    setLocalHexError(null);
    void updateProjectTheme({
      projectId: activeProject.id,
      themePresetId:
        patch.themePresetId !== undefined
          ? patch.themePresetId
          : activeProject.themePresetId,
      themeAccentHex:
        patch.themeAccentHex !== undefined
          ? patch.themeAccentHex
          : activeProject.themeAccentHex,
      themeCornerStyle:
        patch.themeCornerStyle !== undefined
          ? patch.themeCornerStyle
          : activeProject.themeCornerStyle,
      themeGradientMode:
        patch.themeGradientMode !== undefined
          ? patch.themeGradientMode
          : activeProject.themeGradientMode,
    });
  };

  const handleSelectPreset = (presetId: string) => {
    if (effectiveScope === "project" && activeProject) {
      applyServerThemePatch({ themePresetId: presetId });
    } else {
      applyGlobalPartial({ activePresetId: presetId });
    }
  };

  const handleSelectCornerStyle = (cornerStyle: CornerStyle) => {
    if (effectiveScope === "project" && activeProject) {
      applyServerThemePatch({ themeCornerStyle: cornerStyle });
    } else {
      applyGlobalPartial({ cornerStyle });
    }
  };

  const handleSelectGradientMode = (gradientMode: GradientMode) => {
    if (effectiveScope === "project" && activeProject) {
      applyServerThemePatch({ themeGradientMode: gradientMode });
    } else {
      applyGlobalPartial({ gradientMode });
    }
  };

  const handleApplyCustomHex = () => {
    const raw = hexInput.trim();
    const withHash = raw.startsWith("#") ? raw : `#${raw}`;
    if (!/^#[0-9A-Fa-f]{6}$/.test(withHash)) {
      setLocalHexError("Enter a valid six digit hex color such as #f0b429");
      return;
    }
    const upper = withHash.toUpperCase();
    setHexInput(upper);
    if (effectiveScope === "project" && activeProject) {
      applyServerThemePatch({ themeAccentHex: upper });
    } else {
      applyGlobalPartial({
        useCustomAccent: true,
        customAccentHex: upper,
      });
    }
  };

  const handleSelectAccentSwatch = (swatchHex: string) => {
    const upper = swatchHex.toUpperCase();
    setHexInput(upper);
    if (effectiveScope === "project" && activeProject) {
      applyServerThemePatch({ themeAccentHex: upper });
    } else {
      applyGlobalPartial({
        useCustomAccent: true,
        customAccentHex: upper,
      });
    }
  };

  const handleResetPresetColor = () => {
    setHexInput(activePreset.accentHex);
    if (effectiveScope === "project" && activeProject) {
      applyServerThemePatch({ themeAccentHex: null });
    } else {
      applyGlobalPartial({
        useCustomAccent: false,
        customAccentHex: activePreset.accentHex,
      });
    }
  };

  const handleResetServerTheme = () => {
    if (!activeProject) {
      return;
    }
    void updateProjectTheme({
      projectId: activeProject.id,
      themePresetId: null,
      themeAccentHex: null,
      themeCornerStyle: null,
      themeGradientMode: null,
    });
  };

  const commitFontSize = (rawVal: string) => {
    const parsed = Number.parseInt(rawVal, 10);
    if (Number.isNaN(parsed)) {
      setFontSizeInput(String(settings.fontSizePx));
      return;
    }
    const clamped = Math.min(72, Math.max(8, parsed));
    setFontSizeInput(String(clamped));
    if (clamped !== settings.fontSizePx) {
      applyGlobalPartial({ fontSizePx: clamped });
    }
  };

  return (
    <div className="modal-backdrop" onClick={closeThemeStudio}>
      <div
        className="modal-card is-xxl"
        role="dialog"
        aria-modal="true"
        aria-label="Appearance and Colors Studio"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">Appearance and Colors</h2>
          <button
            type="button"
            className="icon-action-btn"
            aria-label="Close"
            onClick={closeThemeStudio}
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ gap: "16px" }}>
          {activeProject && (
            <div className="studio-scope-bar">
              <div className="studio-scope-tabs">
                <button
                  type="button"
                  className={`studio-scope-tab ${effectiveScope === "project" ? "is-active" : ""}`}
                  onClick={() => setStudioScope("project")}
                >
                  <span className="studio-scope-tab-title">
                    Server: {activeProject.name}
                  </span>
                  <span className="studio-scope-tab-badge">
                    {hasProjectCustomTheme ? "Custom Design" : "Inherits Global"}
                  </span>
                </button>

                <button
                  type="button"
                  className={`studio-scope-tab ${effectiveScope === "global" ? "is-active" : ""}`}
                  onClick={() => setStudioScope("global")}
                >
                  <span className="studio-scope-tab-title">
                    Global Default (All Servers)
                  </span>
                  <span className="studio-scope-tab-badge">Fallback</span>
                </button>
              </div>

              <div className="studio-scope-info">
                <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                  {effectiveScope === "project"
                    ? `Palette, accent, corners, and surface gradients saved exclusively for "${activeProject.name}" — stays persistent every time you switch servers.`
                    : "Applies to all servers that do not have their own dedicated Server Design override."}
                </span>

                {effectiveScope === "project" && hasProjectCustomTheme && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ height: "28px", fontSize: "11.5px", flexShrink: 0 }}
                    onClick={handleResetServerTheme}
                  >
                    Reset Server to Global Theme
                  </button>
                )}
              </div>
            </div>
          )}

          {(themeError || localHexError) && (
            <div className="form-error">{localHexError ?? themeError}</div>
          )}

          <div className="schema-preview-card">
            <div className="schema-preview-topbar">
              <span>
                {effectiveScope === "project" && activeProject
                  ? `SERVER PREVIEW · ${activeProject.name.toUpperCase()}`
                  : "GLOBAL SCHEMA PREVIEW"}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                {settings.categoryColorThemeEnabled && activeContext.categoryColorHex && (
                  <span
                    className="meta-badge"
                    style={{
                      backgroundColor: "var(--accent-soft)",
                      borderColor: "var(--accent-border)",
                      color: "var(--accent)",
                      letterSpacing: "normal",
                    }}
                  >
                    Category Tint {activeContext.categoryColorHex}
                  </span>
                )}
                <span
                  className="meta-badge"
                  style={{
                    backgroundColor: "var(--accent-soft)",
                    borderColor: "var(--accent-border)",
                    color: "var(--accent)",
                    letterSpacing: "normal",
                  }}
                >
                  {activePreset.name}
                  {displayedCustomAccent ? ` · Custom ${displayedCustomAccent}` : ""}
                </span>
              </div>
            </div>

            <div className="schema-preview-body">
              <div className="schema-preview-sidebar">
                <div className="schema-preview-chan is-active"># general</div>
                <div className="schema-preview-chan"># tasks</div>
                <div className="schema-preview-chan"># notes</div>
              </div>

              <div className="schema-preview-stream">
                <div className="schema-preview-msg">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      marginBottom: "4px",
                      fontSize: "11px",
                    }}
                  >
                    <span
                      style={{
                        padding: "1px 6px",
                        borderRadius: "var(--radius-pill)",
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent)",
                        fontWeight: 700,
                      }}
                    >
                      @ Architecture
                    </span>
                    <span style={{ color: "var(--text-muted)" }}>Today · 14:20</span>
                  </div>
                  <div style={{ fontSize: "var(--content-font-size)" }}>
                    Synced offline vault snapshot and linked [[tasks]] for #release_v1.
                  </div>
                </div>

                <div className="schema-preview-msg">
                  <div style={{ fontSize: "var(--content-font-size)" }}>
                    Each server can keep its own full palette, gradients, and corners while colored categories dynamically tint the view.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <h3 style={{ fontSize: "13.5px", fontWeight: 700 }}>
                {effectiveScope === "project" && activeProject
                  ? `Color Presets for ${activeProject.name}`
                  : "Global Color Presets"}
              </h3>

              <div className="segmented-tabs">
                {FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`segmented-tab-btn ${activeFilter === tab.id ? "is-active" : ""}`}
                    onClick={() => setActiveFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="preset-studio-grid">
              {visiblePresets.map((preset) => {
                const isSelected = preset.id === displayedPresetId;
                const meta = PRESET_STUDIO_METADATA[preset.id];
                const dots = [
                  preset.bgRailHex,
                  preset.bgElevatedHex,
                  preset.textPrimaryHex,
                  preset.accentHex,
                ];

                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`preset-studio-card ${isSelected ? "is-active" : ""}`}
                    onClick={() => handleSelectPreset(preset.id)}
                  >
                    <div className="preset-mini-window">
                      <div style={{ backgroundColor: preset.bgRailHex }} />
                      <div
                        style={{
                          backgroundColor: preset.bgSidebarHex,
                          padding: "5px 4px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "3px",
                        }}
                      >
                        <div
                          style={{
                            height: "4px",
                            borderRadius: "2px",
                            backgroundColor: preset.accentHex,
                            width: "80%",
                          }}
                        />
                        <div
                          style={{
                            height: "4px",
                            borderRadius: "2px",
                            backgroundColor: preset.textMutedHex,
                            opacity: 0.45,
                            width: "65%",
                          }}
                        />
                      </div>
                      <div
                        style={{
                          backgroundColor: preset.bgPrimaryHex,
                          padding: "6px",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        }}
                      >
                        <div
                          style={{
                            height: "14px",
                            borderRadius: "3px",
                            backgroundColor: preset.bgElevatedHex,
                            border: `1px solid ${preset.borderSubtleHex}`,
                            padding: "3px 5px",
                          }}
                        >
                          <div
                            style={{
                              height: "4px",
                              width: "70%",
                              borderRadius: "2px",
                              backgroundColor: preset.textPrimaryHex,
                            }}
                          />
                        </div>
                        <div
                          style={{
                            height: "8px",
                            width: "42%",
                            borderRadius: "3px",
                            backgroundColor: preset.accentHex,
                          }}
                        />
                      </div>
                    </div>

                    {isSelected && (
                      <span className="preset-check-badge" title="Active Preset">
                        <CheckIcon size={12} />
                      </span>
                    )}

                    <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-primary)" }}>
                      {preset.name}
                    </div>

                    <div
                      style={{
                        fontSize: "11.5px",
                        color: "var(--text-muted)",
                        lineHeight: 1.35,
                        minHeight: "30px",
                      }}
                    >
                      {meta?.description ?? "Local desktop theme preset"}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                      {dots.map((hex, dIdx) => (
                        <span
                          key={`${preset.id}_dot_${dIdx}`}
                          style={{
                            width: "13px",
                            height: "13px",
                            borderRadius: "50%",
                            backgroundColor: hex,
                            border: "1px solid rgba(128, 128, 128, 0.38)",
                          }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <h3 style={{ fontSize: "13.5px", fontWeight: 700 }}>Layout, Shape & Category Themes</h3>

            <div className="layout-shape-grid">
              <div className="layout-shape-card">
                <div className="form-label">
                  Corners {effectiveScope === "project" ? "(This Server)" : "(Global)"}
                </div>
                <div className="segmented-tabs" style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {CORNER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`segmented-tab-btn ${displayedCornerStyle === opt.id ? "is-active" : ""}`}
                      onClick={() => handleSelectCornerStyle(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="layout-shape-card">
                <div className="form-label">
                  Surface Gradients {effectiveScope === "project" ? "(This Server)" : "(Global)"}
                </div>
                <div className="segmented-tabs" style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {GRADIENT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`segmented-tab-btn ${displayedGradientMode === opt.id ? "is-active" : ""}`}
                      onClick={() => handleSelectGradientMode(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="layout-shape-card">
                <div className="form-label">Category Color Themes (Global)</div>
                <div className="segmented-tabs" style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(2, 1fr)" }}>
                  <button
                    type="button"
                    className={`segmented-tab-btn ${settings.categoryColorThemeEnabled ? "is-active" : ""}`}
                    onClick={() => applyGlobalPartial({ categoryColorThemeEnabled: true })}
                  >
                    Enabled (Default)
                  </button>
                  <button
                    type="button"
                    className={`segmented-tab-btn ${!settings.categoryColorThemeEnabled ? "is-active" : ""}`}
                    onClick={() => applyGlobalPartial({ categoryColorThemeEnabled: false })}
                  >
                    Off
                  </button>
                </div>
              </div>

              <div className="layout-shape-card">
                <div className="form-label">Density (Global)</div>
                <div className="segmented-tabs" style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {DENSITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`segmented-tab-btn ${settings.uiDensity === opt.id ? "is-active" : ""}`}
                      onClick={() => applyGlobalPartial({ uiDensity: opt.id })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="layout-shape-card">
                <div className="form-label">Navigation (Global)</div>
                <div className="segmented-tabs" style={{ width: "100%", display: "grid", gridTemplateColumns: "repeat(3, 1fr)" }}>
                  {SIDEBAR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`segmented-tab-btn ${settings.sidebarWidth === opt.id ? "is-active" : ""}`}
                      onClick={() => applyGlobalPartial({ sidebarWidth: opt.id })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="layout-shape-card">
                <div className="form-label">Text Size (8 to 72 px · Global)</div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <input
                    type="number"
                    min={8}
                    max={72}
                    className="form-input tabular-nums"
                    style={{ width: "92px", height: "34px" }}
                    value={fontSizeInput}
                    onChange={(e) => {
                      const v = e.target.value;
                      setFontSizeInput(v);
                      const n = Number.parseInt(v, 10);
                      if (!Number.isNaN(n) && n >= 8 && n <= 72) {
                        applyGlobalPartial({ fontSizePx: n });
                      }
                    }}
                    onBlur={(e) => commitFontSize(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        commitFontSize(fontSizeInput);
                      }
                    }}
                  />
                  <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-secondary)" }}>
                    px
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <h3 style={{ fontSize: "13.5px", fontWeight: 700 }}>
              {effectiveScope === "project" && activeProject
                ? `Custom Accent for ${activeProject.name}`
                : "Global Custom Accent"}
            </h3>

            <div className="accent-custom-bar">
              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
                {CUSTOM_ACCENT_SWATCHES.map((swatchHex) => {
                  const isCurrentSwatch =
                    Boolean(displayedCustomAccent) &&
                    displayedCustomAccent?.toUpperCase() === swatchHex.toUpperCase();
                  return (
                    <button
                      key={swatchHex}
                      type="button"
                      className={`accent-swatch-btn ${isCurrentSwatch ? "is-active" : ""}`}
                      style={{ backgroundColor: swatchHex }}
                      title={`Select ${swatchHex}`}
                      onClick={() => handleSelectAccentSwatch(swatchHex)}
                    />
                  );
                })}
              </div>

              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <label
                  title="Pick custom accent color"
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(hexInput.trim())
                      ? hexInput.trim()
                      : effectiveAccent,
                    border: "1px solid var(--border-subtle)",
                    cursor: "pointer",
                    display: "inline-flex",
                    overflow: "hidden",
                  }}
                >
                  <input
                    type="color"
                    value={
                      /^#[0-9A-Fa-f]{6}$/.test(hexInput.trim())
                        ? hexInput.trim()
                        : effectiveAccent
                    }
                    onChange={(e) => setHexInput(e.target.value.toUpperCase())}
                    style={{ opacity: 0, width: "100%", height: "100%", cursor: "pointer" }}
                  />
                </label>

                <input
                  type="text"
                  className="form-input tabular-nums"
                  style={{ width: "112px", height: "34px", fontFamily: "var(--font-mono)" }}
                  placeholder="#f0b429"
                  value={hexInput}
                  onChange={(e) => setHexInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleApplyCustomHex();
                    }
                  }}
                />

                <button
                  type="button"
                  className="btn-primary-gold"
                  style={{ height: "34px" }}
                  onClick={handleApplyCustomHex}
                >
                  Apply
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  style={{ height: "34px" }}
                  onClick={handleResetPresetColor}
                >
                  Preset Color
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={closeThemeStudio}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
