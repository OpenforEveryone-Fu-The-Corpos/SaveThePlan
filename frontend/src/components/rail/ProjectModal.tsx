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
import {
  extractErrorMessage,
  tauriClient,
  toLocalAssetUrl,
} from "../../ipc/tauriClient";
import { useProjectStore } from "../../stores/useProjectStore";
import { useThemeStore } from "../../stores/useThemeStore";
import {
  buildProjectBadgeGradient,
  pickReadableForeground,
} from "../../theme/applyThemeVariables";
import {
  DEFAULT_THEME_PRESET,
  PROJECT_BADGE_SWATCHES,
} from "../../theme/colorPresets";
import { generateProjectInitials } from "../../utils/projectInitials";
import {
  CheckIcon,
  CloseIcon,
  ImageIcon,
  PaletteIcon,
} from "../icons/LocalIcons";

export const ProjectModal: React.FC = () => {
  const isOpen = useProjectStore((s) => s.isProjectModalOpen);
  const editingProject = useProjectStore((s) => s.editingProject);
  const closeProjectModal = useProjectStore((s) => s.closeProjectModal);
  const createProject = useProjectStore((s) => s.createProject);
  const updateProject = useProjectStore((s) => s.updateProject);

  const presets = useThemeStore((s) => s.presets);
  const globalSettings = useThemeStore((s) => s.settings);

  const [name, setName] = useState("");
  const [customInitials, setCustomInitials] = useState("");
  const [bgHex, setBgHex] = useState("#3B82F6");
  const [pickedImagePath, setPickedImagePath] = useState<string | null>(null);
  const [clearExistingIcon, setClearExistingIcon] = useState(false);
  const [serverPresetId, setServerPresetId] = useState<string>("");
  const [createStarterChannel, setCreateStarterChannel] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editingProject) {
        setName(editingProject.name);
        const autoForExisting = generateProjectInitials(editingProject.name);
        setCustomInitials(
          editingProject.initials !== autoForExisting
            ? editingProject.initials
            : "",
        );
        setBgHex(editingProject.iconBgHex || "#252830");
        setPickedImagePath(null);
        setClearExistingIcon(false);
        setServerPresetId(editingProject.themePresetId ?? "");
        setCreateStarterChannel(false);
      } else {
        setName("");
        setCustomInitials("");
        setBgHex("#3B82F6");
        setPickedImagePath(null);
        setClearExistingIcon(false);
        setServerPresetId("");
        setCreateStarterChannel(true);
      }
      setLocalError(null);
    }
  }, [isOpen, editingProject]);

  const previewPreset = useMemo(() => {
    const targetId = serverPresetId || globalSettings.activePresetId;
    return (
      presets.find((p) => p.id === targetId) ??
      presets[0] ??
      DEFAULT_THEME_PRESET
    );
  }, [presets, serverPresetId, globalSettings.activePresetId]);

  if (!isOpen) {
    return null;
  }

  const activePreviewPath = pickedImagePath
    ? pickedImagePath
    : !clearExistingIcon && editingProject?.iconImagePath
      ? editingProject.iconImagePath
      : null;

  const autoInitials = generateProjectInitials(name.trim() || "New Project");
  const effectiveInitials = generateProjectInitials(
    name.trim() || "New Project",
    customInitials,
  );
  const badgeTextColor = pickReadableForeground(bgHex);

  const handlePickImage = async () => {
    try {
      const selected = await tauriClient.pickLocalImage("Select Project Image");
      if (selected) {
        setPickedImagePath(selected);
        setClearExistingIcon(false);
      }
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    }
  };

  const handleHexInputChange = (raw: string) => {
    const trimmed = raw.trim();
    const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
    if (/^#[0-9A-Fa-f]{6}$/.test(withHash)) {
      setBgHex(withHash.toUpperCase());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setLocalError("Project Name cannot be empty");
      return;
    }

    const cleanedInitials = customInitials.trim() || null;

    setIsSubmitting(true);
    setLocalError(null);
    try {
      if (editingProject) {
        await updateProject({
          id: editingProject.id,
          name: trimmed,
          initials: cleanedInitials,
          iconImageSourcePath: pickedImagePath,
          clearCustomIcon: clearExistingIcon,
          iconBgHex: bgHex,
          themePresetId: serverPresetId || null,
          themeAccentHex:
            serverPresetId === (editingProject.themePresetId ?? "")
              ? editingProject.themeAccentHex
              : null,
          themeCornerStyle: editingProject.themeCornerStyle,
          themeGradientMode: editingProject.themeGradientMode,
          updateThemeFields: true,
          overviewMarkdown: editingProject.overviewMarkdown,
          sortOrder: editingProject.sortOrder,
          isArchived: editingProject.isArchived,
        });
      } else {
        await createProject(
          {
            name: trimmed,
            initials: cleanedInitials,
            iconImageSourcePath: pickedImagePath,
            iconBgHex: bgHex,
            themePresetId: serverPresetId || null,
            overviewMarkdown: null,
          },
          createStarterChannel,
        );
      }
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={closeProjectModal}>
      <div
        className="modal-card is-wide"
        style={{ maxWidth: "540px" }}
        role="dialog"
        aria-modal="true"
        aria-label={editingProject ? "Edit Server Project" : "Create New Server Project"}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              {editingProject ? "Edit Server Project" : "Create Server Project"}
            </h2>
            <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "1px" }}>
              100% offline local project vault with dedicated channels, Kanban plan, and server theme
            </div>
          </div>
          <button
            type="button"
            className="icon-action-btn"
            aria-label="Close"
            onClick={closeProjectModal}
          >
            <CloseIcon size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ gap: "14px" }}>
            {localError && <div className="form-error">{localError}</div>}

            {/* 1:1 Realistic Live Rail + Sidebar Preview */}
            <div
              className="project-live-preview-shell"
              style={{
                borderColor: previewPreset.borderSubtleHex,
                backgroundColor: previewPreset.bgPrimaryHex,
              }}
            >
              <div
                className="project-live-preview-rail"
                style={{
                  backgroundColor: previewPreset.bgRailHex,
                  borderColor: previewPreset.borderSubtleHex,
                }}
              >
                <span
                  className="project-live-preview-pill"
                  style={{ backgroundColor: previewPreset.accentHex }}
                />
                <div
                  className="rail-project-btn is-active"
                  style={{
                    background: activePreviewPath
                      ? "transparent"
                      : buildProjectBadgeGradient(bgHex),
                    color: badgeTextColor,
                    borderColor: previewPreset.accentHex,
                    cursor: "pointer",
                  }}
                  title="Exact 1:1 Left Rail Icon Preview (click to pick custom image)"
                  onClick={() => {
                    void handlePickImage();
                  }}
                >
                  {activePreviewPath ? (
                    <img
                      src={toLocalAssetUrl(activePreviewPath)}
                      alt="Project preview"
                      className="rail-project-img"
                    />
                  ) : (
                    <span>{effectiveInitials}</span>
                  )}
                </div>
              </div>

              <div
                className="project-live-preview-sidebar"
                style={{
                  backgroundColor: previewPreset.bgSidebarHex,
                  borderColor: previewPreset.borderSubtleHex,
                }}
              >
                <div
                  className="project-live-preview-header"
                  style={{ borderColor: previewPreset.borderSubtleHex }}
                >
                  <div
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      color: previewPreset.textPrimaryHex,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {name.trim() || "New Project"}
                  </div>
                  <div style={{ fontSize: "10.5px", color: previewPreset.textMutedHex }}>
                    {serverPresetId ? previewPreset.name : "Global Theme"}
                  </div>
                </div>

                <div style={{ padding: "7px 8px", display: "flex", flexDirection: "column", gap: "3px" }}>
                  <div
                    style={{
                      padding: "3px 7px",
                      borderRadius: "var(--radius-sm)",
                      backgroundColor: previewPreset.bgElevatedHex,
                      color: previewPreset.textPrimaryHex,
                      fontSize: "11.5px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <span style={{ color: previewPreset.accentHex, fontFamily: "var(--font-mono)" }}>#</span>
                    <span>
                      {editingProject
                        ? "channels"
                        : createStarterChannel
                          ? "general"
                          : "overview"}
                    </span>
                  </div>
                </div>
              </div>

              <div
                className="project-live-preview-stage"
                style={{ backgroundColor: previewPreset.bgPrimaryHex }}
              >
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    letterSpacing: "0.07em",
                    textTransform: "uppercase",
                    color: previewPreset.textMutedHex,
                  }}
                >
                  LIVE RAIL & SERVER PREVIEW
                </span>
                <div
                  style={{
                    padding: "6px 9px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: previewPreset.bgElevatedHex,
                    border: `1px solid ${previewPreset.borderSubtleHex}`,
                    fontSize: "11.5px",
                    color: previewPreset.textSecondaryHex,
                  }}
                >
                  Badge{" "}
                  <strong style={{ color: previewPreset.textPrimaryHex }}>
                    {activePreviewPath ? "Custom Image" : effectiveInitials}
                  </strong>{" "}
                  · Design{" "}
                  <strong style={{ color: previewPreset.accentHex }}>
                    {previewPreset.name}
                  </strong>
                </div>
              </div>
            </div>

            {/* Name and Optional Custom Initials */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 128px",
                gap: "10px",
              }}
            >
              <div className="form-field">
                <label className="form-label" htmlFor="project_name_input">
                  Server / Project Name
                </label>
                <input
                  id="project_name_input"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Studio Core, Game Design"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="project_initials_input">
                  Badge Text (1–4)
                </label>
                <input
                  id="project_initials_input"
                  type="text"
                  maxLength={4}
                  className="form-input tabular-nums"
                  style={{ textTransform: "uppercase", fontWeight: 700 }}
                  placeholder={autoInitials}
                  value={customInitials}
                  onChange={(e) => setCustomInitials(e.target.value)}
                />
              </div>
            </div>

            {/* Badge Color & Custom Image */}
            <div className="form-field">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                <span className="form-label">Rail Badge Color & Icon</span>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <button
                    type="button"
                    className="composer-mini-btn"
                    onClick={() => {
                      void handlePickImage();
                    }}
                  >
                    <ImageIcon size={13} />
                    <span>{activePreviewPath ? "Change Image" : "Upload Image"}</span>
                  </button>

                  {activePreviewPath && (
                    <button
                      type="button"
                      className="composer-mini-btn"
                      onClick={() => {
                        setPickedImagePath(null);
                        setClearExistingIcon(true);
                      }}
                    >
                      Remove Image
                    </button>
                  )}
                </div>
              </div>

              <div className="project-swatch-grid">
                {PROJECT_BADGE_SWATCHES.map((swatch) => {
                  const selected = bgHex.toUpperCase() === swatch.toUpperCase();
                  return (
                    <button
                      key={swatch}
                      type="button"
                      title={`Badge color ${swatch}`}
                      className={`project-badge-swatch ${selected ? "is-active" : ""}`}
                      style={{
                        background: buildProjectBadgeGradient(swatch),
                        color: pickReadableForeground(swatch),
                      }}
                      onClick={() => setBgHex(swatch)}
                    >
                      {selected && <CheckIcon size={12} />}
                    </button>
                  );
                })}

                <label
                  className="project-badge-swatch is-custom-picker"
                  title="Pick any custom badge color"
                  style={{
                    background: buildProjectBadgeGradient(bgHex),
                    color: badgeTextColor,
                  }}
                >
                  <span style={{ fontSize: "10px", fontWeight: 800 }}>#</span>
                  <input
                    type="color"
                    value={bgHex}
                    onChange={(e) => handleHexInputChange(e.target.value)}
                    style={{
                      position: "absolute",
                      inset: 0,
                      opacity: 0,
                      cursor: "pointer",
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Per-Server Theme Preset Selector */}
            <div className="form-field">
              <label
                className="form-label"
                htmlFor="project_server_theme_select"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <PaletteIcon size={13} />
                <span>Dedicated Server Design (Theme)</span>
              </label>
              <select
                id="project_server_theme_select"
                className="form-input"
                value={serverPresetId}
                onChange={(e) => setServerPresetId(e.target.value)}
              >
                <option value="">
                  Follow Global Workspace Theme ({presets.find((p) => p.id === globalSettings.activePresetId)?.name ?? "Default"})
                </option>
                {presets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </select>
              <span className="form-helper">
                Stays saved exclusively for this server. You can also customize accents & corners per server in Appearance Studio.
              </span>
            </div>

            {/* Starter Channel Option for New Projects */}
            {!editingProject && (
              <div
                className="surface-panel"
                style={{
                  padding: "9px 12px",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "12.5px",
                      fontWeight: 700,
                      color: "var(--text-primary)",
                    }}
                  >
                    Create #general starter channel
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                    Opens your new server ready to post notes immediately
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={createStarterChannel}
                  aria-label="Create general starter channel"
                  className={`fluent-switch ${createStarterChannel ? "is-on" : ""}`}
                  onClick={() => setCreateStarterChannel((prev) => !prev)}
                >
                  <span className="fluent-switch-thumb" />
                </button>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={closeProjectModal}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-gold"
              disabled={isSubmitting}
            >
              {editingProject ? "Save Server" : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
