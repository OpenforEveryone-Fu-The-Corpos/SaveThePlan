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
import {
  extractErrorMessage,
  tauriClient,
  toLocalAssetUrl,
} from "../../ipc/tauriClient";
import { useProjectStore } from "../../stores/useProjectStore";
import { buildProjectBadgeGradient } from "../../theme/applyThemeVariables";
import { PROJECT_BADGE_SWATCHES } from "../../theme/colorPresets";
import { CloseIcon, ImageIcon } from "../icons/LocalIcons";

export const ProjectModal: React.FC = () => {
  const isOpen = useProjectStore((s) => s.isProjectModalOpen);
  const editingProject = useProjectStore((s) => s.editingProject);
  const closeProjectModal = useProjectStore((s) => s.closeProjectModal);
  const createProject = useProjectStore((s) => s.createProject);
  const updateProject = useProjectStore((s) => s.updateProject);

  const [name, setName] = useState("");
  const [bgHex, setBgHex] = useState("#252830");
  const [pickedImagePath, setPickedImagePath] = useState<string | null>(null);
  const [clearExistingIcon, setClearExistingIcon] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editingProject) {
        setName(editingProject.name);
        setBgHex(editingProject.iconBgHex || "#252830");
        setPickedImagePath(null);
        setClearExistingIcon(false);
      } else {
        setName("");
        setBgHex("#252830");
        setPickedImagePath(null);
        setClearExistingIcon(false);
      }
      setLocalError(null);
    }
  }, [isOpen, editingProject]);

  if (!isOpen) {
    return null;
  }

  const activePreviewPath = pickedImagePath
    ? pickedImagePath
    : !clearExistingIcon && editingProject?.iconImagePath
      ? editingProject.iconImagePath
      : null;

  const derivedInitials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "SP";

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setLocalError("Project Name cannot be empty");
      return;
    }

    setIsSubmitting(true);
    setLocalError(null);
    try {
      if (editingProject) {
        await updateProject({
          id: editingProject.id,
          name: trimmed,
          initials: null,
          iconImageSourcePath: pickedImagePath,
          clearCustomIcon: clearExistingIcon,
          iconBgHex: bgHex,
          overviewMarkdown: editingProject.overviewMarkdown,
          sortOrder: editingProject.sortOrder,
          isArchived: editingProject.isArchived,
        });
      } else {
        await createProject({
          name: trimmed,
          iconImageSourcePath: pickedImagePath,
          iconBgHex: bgHex,
          overviewMarkdown: null,
        });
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
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={editingProject ? "Edit Project" : "New Project"}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">
            {editingProject ? "Edit Project" : "New Project"}
          </h2>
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
          <div className="modal-body">
            {localError && <div className="form-error">{localError}</div>}

            <div className="form-field">
              <label className="form-label" htmlFor="project_name_input">
                Project Name
              </label>
              <input
                id="project_name_input"
                type="text"
                className="form-input"
                placeholder="Enter project name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="form-field">
              <span className="form-label">Project Badge and Image</span>
              <div className="project-avatar-picker-row">
                <button
                  type="button"
                  className="project-avatar-circle"
                  style={{
                    background: activePreviewPath
                      ? "transparent"
                      : buildProjectBadgeGradient(bgHex),
                  }}
                  title="Choose Project Image"
                  onClick={() => {
                    void handlePickImage();
                  }}
                >
                  {activePreviewPath ? (
                    <img
                      src={toLocalAssetUrl(activePreviewPath)}
                      alt="Project preview"
                    />
                  ) : (
                    <span>{derivedInitials}</span>
                  )}
                </button>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        void handlePickImage();
                      }}
                    >
                      <ImageIcon size={14} />
                      <span>Custom Image</span>
                    </button>

                    {activePreviewPath && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setPickedImagePath(null);
                          setClearExistingIcon(true);
                        }}
                      >
                        Remove Image
                      </button>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                    {PROJECT_BADGE_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        title={`Badge gradient ${swatch}`}
                        className={`accent-swatch-btn ${bgHex.toUpperCase() === swatch ? "is-active" : ""}`}
                        style={{
                          width: "20px",
                          height: "20px",
                          background: buildProjectBadgeGradient(swatch),
                        }}
                        onClick={() => setBgHex(swatch)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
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
              {editingProject ? "Save Project" : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
