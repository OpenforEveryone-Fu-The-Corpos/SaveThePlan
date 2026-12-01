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
import { CloseIcon } from "../icons/LocalIcons";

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

  const [name, setName] = useState("");
  const [groupId, setGroupId] = useState<string>("");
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
    } else if (editingCategory) {
      setName(editingCategory.name);
      setGroupId(editingCategory.groupId ?? "");
    } else {
      setName("");
      setGroupId(defaultParentGroupId ?? "");
    }
  }, [isOpen, mode, editingCategory, editingCategoryGroup, defaultParentGroupId]);

  if (!isOpen || !activeProjectId) {
    return null;
  }

  const isGroupMode = mode === "group";
  const modalTitle = isGroupMode
    ? editingCategoryGroup
      ? "Rename Category Group"
      : "New Category Group"
    : editingCategory
      ? "Edit Text Channel"
      : "New Text Channel";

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
            isCollapsed: editingCategoryGroup.isCollapsed,
            sortOrder: editingCategoryGroup.sortOrder,
          });
        } else {
          await createCategoryGroup({
            projectId: activeProjectId,
            name: trimmedName,
          });
        }
      } else if (editingCategory) {
        await updateCategory({
          id: editingCategory.id,
          name: trimmedName,
          groupId: groupId || null,
          sortOrder: editingCategory.sortOrder,
          isArchived: editingCategory.isArchived,
        });
      } else {
        await createCategory({
          projectId: activeProjectId,
          name: trimmedName,
          groupId: groupId || null,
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
          <div className="modal-body">
            {localError && <div className="form-error">{localError}</div>}

            <div className="form-field">
              <label className="form-label" htmlFor="structure_name_input">
                {isGroupMode ? "Group Folder Name" : "Channel Name"}
              </label>
              <input
                id="structure_name_input"
                type="text"
                className="form-input"
                placeholder={
                  isGroupMode
                    ? "Engineering, Operations, Archive"
                    : "general, architecture, release notes"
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
