// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React, { useEffect, useState } from "react";
import { extractErrorMessage } from "../../ipc/tauriClient";
import { useProjectStore } from "../../stores/useProjectStore";
import { useThemeStore } from "../../stores/useThemeStore";
import { hexToRgba } from "../../theme/applyThemeVariables";
import { CATEGORY_THEME_SWATCHES } from "../../theme/colorPresets";
import {
  ChevronDownIcon,
  CloseIcon,
  StarHighlightIcon,
} from "../icons/LocalIcons";

export const CategoryModal: React.FC = () => {
  const isOpen = useProjectStore((s) => s.isCategoryModalOpen);
  const mode = useProjectStore((s) => s.structureModalMode);
  const defaultParentGroupId = useProjectStore((s) => s.defaultParentGroupId);
  const editingCategory = useProjectStore((s) => s.editingCategory);
  const editingCategoryGroup = useProjectStore((s) => s.editingCategoryGroup);
  const categoryGroups = useProjectStore((s) => s.categoryGroups);
  const activeProjectId = useProjectStore((s) => s.activeProjectId);

  const closeCategoryModal = useProjectStore((s) => s.closeCategoryModal);
  const createCategory = useProjectStore((s) => s.createCategory);
  const updateCategory = useProjectStore((s) => s.updateCategory);
  const createCategoryGroup = useProjectStore((s) => s.createCategoryGroup);
  const updateCategoryGroup = useProjectStore((s) => s.updateCategoryGroup);

  const categoryColorThemeEnabled = useThemeStore(
    (s) => s.settings.categoryColorThemeEnabled,
  );

  const [name, setName] = useState("");
  const [groupId, setGroupId] = useState<string>("");
  const [colorHex, setColorHex] = useState<string | null>(null);
  const [customHexDraft, setCustomHexDraft] = useState("#3B82F6");
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setLocalError(null);
    if (mode === "group") {
      setName(editingCategoryGroup?.name ?? "");
      setGroupId("");
      const existingColor = editingCategoryGroup?.colorHex ?? null;
      setColorHex(existingColor);
      setCustomHexDraft(existingColor ?? "#10B981");
      setIsHighlighted(false);
    } else if (editingCategory) {
      setName(editingCategory.name);
      setGroupId(editingCategory.groupId ?? "");
      const existingColor = editingCategory.colorHex ?? null;
      setColorHex(existingColor);
      setCustomHexDraft(existingColor ?? "#3B82F6");
      setIsHighlighted(editingCategory.isHighlighted);
    } else {
      setName("");
      setGroupId(defaultParentGroupId ?? "");
      setColorHex(null);
      setCustomHexDraft("#3B82F6");
      setIsHighlighted(false);
    }
  }, [isOpen, mode, editingCategory, editingCategoryGroup, defaultParentGroupId]);

  if (!isOpen || !activeProjectId) {
    return null;
  }

  const isGroupMode = mode === "group";
  const modalTitle = isGroupMode
    ? editingCategoryGroup
      ? "Edit Category Group"
      : "New Category Group"
    : editingCategory
      ? "Edit Text Channel"
      : "New Text Channel";

  const inheritedGroupColor =
    !isGroupMode && groupId
      ? categoryGroups.find((g) => g.id === groupId)?.colorHex ?? null
      : null;

  const effectivePreviewColor = colorHex ?? inheritedGroupColor;

  const handleApplyCustomColor = (rawValue: string) => {
    setCustomHexDraft(rawValue);
    const trimmed = rawValue.trim();
    const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
    if (/^#[0-9A-Fa-f]{6}$/.test(withHash)) {
      setColorHex(withHash.toUpperCase());
      setLocalError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError("Name cannot be empty");
      return;
    }

    setIsSubmitting(true);
    setLocalError(null);
    try {
      if (isGroupMode) {
        if (editingCategoryGroup) {
          await updateCategoryGroup({
            id: editingCategoryGroup.id,
            name: trimmedName,
            colorHex: colorHex,
            clearColor: colorHex === null,
            isCollapsed: editingCategoryGroup.isCollapsed,
            sortOrder: editingCategoryGroup.sortOrder,
          });
        } else {
          await createCategoryGroup({
            projectId: activeProjectId,
            name: trimmedName,
            colorHex: colorHex,
          });
        }
      } else if (editingCategory) {
        await updateCategory({
          id: editingCategory.id,
          name: trimmedName,
          groupId: groupId || null,
          colorHex: colorHex,
          clearColor: colorHex === null,
          isHighlighted,
          sortOrder: editingCategory.sortOrder,
          isArchived: editingCategory.isArchived,
        });
      } else {
        await createCategory({
          projectId: activeProjectId,
          name: trimmedName,
          groupId: groupId || null,
          colorHex: colorHex,
          isHighlighted,
        });
      }
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={closeCategoryModal}>
      <div
        className="modal-card"
        style={{ maxWidth: "480px" }}
        role="dialog"
        aria-modal="true"
        aria-label={modalTitle}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{modalTitle}</h2>
          <button
            type="button"
            className="icon-action-btn"
            aria-label="Close"
            onClick={closeCategoryModal}
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ gap: "13px" }}>
            {localError && <div className="form-error">{localError}</div>}

            <div className="form-field">
              <label className="form-label" htmlFor="structure_name_input">
                {isGroupMode ? "Category Group Name" : "Channel Name"}
              </label>
              <input
                id="structure_name_input"
                type="text"
                className="form-input"
                placeholder={
                  isGroupMode
                    ? "Engineering, Operations, Design"
                    : "general, architecture, release-notes"
                }
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>

            {!isGroupMode && categoryGroups.length > 0 && (
              <div className="form-field">
                <label className="form-label" htmlFor="channel_group_select">
                  Category Group (Optional)
                </label>
                <select
                  id="channel_group_select"
                  className="form-input"
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                >
                  <option value="">Top Level (Ungrouped)</option>
                  {categoryGroups.map((grp) => (
                    <option key={grp.id} value={grp.id}>
                      {grp.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-field">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                }}
              >
                <span className="form-label">
                  {isGroupMode ? "Category Theme Color" : "Channel Theme Color"}
                </span>
                {colorHex ? (
                  <button
                    type="button"
                    className="composer-mini-btn"
                    style={{ height: "22px", fontSize: "11px" }}
                    onClick={() => setColorHex(null)}
                  >
                    Reset to Default
                  </button>
                ) : (
                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                    {inheritedGroupColor
                      ? `Inherits group color (${inheritedGroupColor})`
                      : "Uses server theme"}
                  </span>
                )}
              </div>

              <div className="category-color-swatch-grid">
                {CATEGORY_THEME_SWATCHES.map((swatch) => {
                  const selected =
                    colorHex?.toUpperCase() === swatch.hex.toUpperCase();
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      className={`color-preset-card ${selected ? "is-selected" : ""}`}
                      style={
                        selected
                          ? {
                              borderColor: swatch.hex,
                              backgroundColor: hexToRgba(swatch.hex, 0.16),
                            }
                          : undefined
                      }
                      onClick={() => {
                        setColorHex(swatch.hex);
                        setCustomHexDraft(swatch.hex);
                      }}
                    >
                      <span
                        className="color-swatch-dot"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <span>{swatch.label}</span>
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginTop: "4px",
                }}
              >
                <label
                  title="Pick any custom hex color"
                  style={{
                    width: "30px",
                    height: "30px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: colorHex ?? customHexDraft,
                    border: "1px solid var(--border-subtle)",
                    cursor: "pointer",
                    display: "inline-flex",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  <input
                    type="color"
                    value={
                      /^#[0-9A-Fa-f]{6}$/.test(colorHex ?? customHexDraft)
                        ? (colorHex ?? customHexDraft)
                        : "#3B82F6"
                    }
                    onChange={(e) => {
                      const picked = e.target.value.toUpperCase();
                      setColorHex(picked);
                      setCustomHexDraft(picked);
                    }}
                    style={{
                      opacity: 0,
                      width: "100%",
                      height: "100%",
                      cursor: "pointer",
                    }}
                  />
                </label>

                <input
                  type="text"
                  className="form-input tabular-nums"
                  style={{
                    width: "108px",
                    height: "30px",
                    fontFamily: "var(--font-mono)",
                  }}
                  placeholder="#3B82F6"
                  value={colorHex ?? customHexDraft}
                  onChange={(e) => handleApplyCustomColor(e.target.value)}
                />

                <span className="form-helper" style={{ flex: 1 }}>
                  {categoryColorThemeEnabled
                    ? "Active color also tints workspace theme (Settings: ON)"
                    : "Sidebar indicator only (Category Themes disabled in Settings)"}
                </span>
              </div>
            </div>

            {!isGroupMode && (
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
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      color: isHighlighted
                        ? effectivePreviewColor ?? "var(--accent)"
                        : "var(--text-muted)",
                      display: "inline-flex",
                    }}
                  >
                    <StarHighlightIcon size={15} filled={isHighlighted} />
                  </span>
                  <div>
                    <div
                      style={{
                        fontSize: "12.5px",
                        fontWeight: 700,
                        color: "var(--text-primary)",
                      }}
                    >
                      Highlight Channel
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                      Keeps this channel visually marked in the sidebar
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isHighlighted}
                  aria-label="Highlight channel in sidebar"
                  className={`fluent-switch ${isHighlighted ? "is-on" : ""}`}
                  onClick={() => setIsHighlighted((prev) => !prev)}
                >
                  <span className="fluent-switch-thumb" />
                </button>
              </div>
            )}

            <div className="form-field">
              <span className="form-label">Live Sidebar Preview</span>
              <div className="live-preview-bar" style={{ justifyContent: "flex-start" }}>
                {isGroupMode ? (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: effectivePreviewColor ?? "var(--text-muted)",
                    }}
                  >
                    <ChevronDownIcon size={11} />
                    {effectivePreviewColor && (
                      <span
                        style={{
                          width: "7px",
                          height: "7px",
                          borderRadius: "50%",
                          backgroundColor: effectivePreviewColor,
                        }}
                      />
                    )}
                    <span>{name.trim() || "Engineering"}</span>
                  </div>
                ) : (
                  <div
                    className={`sidebar-category-row ${isHighlighted ? "is-highlighted" : ""}`}
                    style={{
                      width: "100%",
                      cursor: "default",
                      ...(effectivePreviewColor
                        ? ({
                            "--channel-tint": effectivePreviewColor,
                            "--channel-tint-soft": hexToRgba(
                              effectivePreviewColor,
                              0.15,
                            ),
                            "--channel-tint-border": hexToRgba(
                              effectivePreviewColor,
                              0.45,
                            ),
                          } as React.CSSProperties)
                        : {}),
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        minWidth: 0,
                      }}
                    >
                      <span
                        className="sidebar-category-symbol"
                        style={{
                          marginRight: 0,
                          color: effectivePreviewColor ?? undefined,
                        }}
                      >
                        #
                      </span>
                      <span>{name.trim() || "general"}</span>
                    </div>
                    {isHighlighted && (
                      <span
                        className="sidebar-highlight-star"
                        style={{
                          color: effectivePreviewColor ?? "var(--accent)",
                        }}
                      >
                        <StarHighlightIcon size={11} filled={true} />
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={closeCategoryModal}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-gold"
              disabled={isSubmitting}
            >
              {isGroupMode
                ? editingCategoryGroup
                  ? "Save Group"
                  : "Create Group"
                : editingCategory
                  ? "Save Channel"
                  : "Create Channel"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
