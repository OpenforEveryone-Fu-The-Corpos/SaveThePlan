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
import { useKanbanStore } from "../../stores/useKanbanStore";
import { useProjectStore } from "../../stores/useProjectStore";
import { useStreamStore } from "../../stores/useStreamStore";
import type { KanbanPriority } from "../../types/kanban";
import { CloseIcon } from "../icons/LocalIcons";

const PRIORITY_OPTIONS: { value: KanbanPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export const KanbanTaskModal: React.FC = () => {
  const isOpen = useKanbanStore((s) => s.isTaskModalOpen);
  const columns = useKanbanStore((s) => s.columns);
  const editingTask = useKanbanStore((s) => s.editingTask);
  const draftPrefill = useKanbanStore((s) => s.draftPrefill);
  const closeTaskModal = useKanbanStore((s) => s.closeTaskModal);
  const createTask = useKanbanStore((s) => s.createTask);
  const updateTask = useKanbanStore((s) => s.updateTask);
  const loadProjectColumnsOnly = useKanbanStore((s) => s.loadProjectColumnsOnly);

  const activeProjectId = useProjectStore((s) => s.activeProjectId);
  const categories = useProjectStore((s) => s.categories);
  const stageMode = useProjectStore((s) => s.stageMode);
  const setStageMode = useProjectStore((s) => s.setStageMode);
  const contexts = useStreamStore((s) => s.contexts);
  const refreshActiveCategoryStream = useStreamStore(
    (s) => s.refreshActiveCategoryStream,
  );
  const activeCategoryId = useProjectStore((s) => s.activeCategoryId);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [columnId, setColumnId] = useState<string>("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [contextId, setContextId] = useState<string>("");
  const [priority, setPriority] = useState<KanbanPriority>("normal");
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const targetProjectId =
    editingTask?.projectId ?? draftPrefill?.projectId ?? activeProjectId;

  useEffect(() => {
    if (isOpen && targetProjectId && columns.length === 0) {
      void loadProjectColumnsOnly(targetProjectId);
    }
  }, [isOpen, targetProjectId, columns.length, loadProjectColumnsOnly]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setLocalError(null);
    const fallbackCol = columns[0]?.id ?? "";
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setColumnId(editingTask.columnId);
      setCategoryId(editingTask.categoryId ?? "");
      setContextId(editingTask.contextId ?? "");
      setPriority(editingTask.priority);
    } else if (draftPrefill) {
      setTitle(draftPrefill.title);
      setDescription(draftPrefill.description);
      setColumnId(draftPrefill.columnId ?? fallbackCol);
      setCategoryId(draftPrefill.categoryId ?? "");
      setContextId(draftPrefill.contextId ?? "");
      setPriority("normal");
    } else {
      setTitle("");
      setDescription("");
      setColumnId(fallbackCol);
      setCategoryId("");
      setContextId("");
      setPriority("normal");
    }
  }, [isOpen, editingTask, draftPrefill, columns]);

  if (!isOpen) {
    return null;
  }

  const isPromotingEntry = Boolean(!editingTask && draftPrefill?.sourceEntryId);

  const handleSave = async (openBoardAfterSave: boolean) => {
    if (!targetProjectId) {
      setLocalError("Select or create a project first");
      return;
    }
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setLocalError("Task title cannot be empty");
      return;
    }

    setSubmitting(true);
    setLocalError(null);
    try {
      if (editingTask) {
        await updateTask({
          id: editingTask.id,
          columnId: columnId || editingTask.columnId,
          categoryId: categoryId || null,
          contextId: contextId || null,
          title: cleanTitle,
          description,
          priority,
          position: editingTask.position,
        });
      } else {
        await createTask({
          projectId: targetProjectId,
          columnId: columnId || null,
          categoryId: categoryId || null,
          sourceEntryId: draftPrefill?.sourceEntryId ?? null,
          contextId: contextId || null,
          title: cleanTitle,
          description: description || null,
          priority,
        });
      }

      if (targetProjectId && activeCategoryId) {
        void refreshActiveCategoryStream(targetProjectId, activeCategoryId);
      }

      if (openBoardAfterSave) {
        setStageMode("kanban");
      }
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSave(false);
  };

  return (
    <div className="modal-backdrop" onClick={closeTaskModal}>
      <div
        className="modal-card is-wide"
        role="dialog"
        aria-modal="true"
        aria-label={
          editingTask
            ? "Edit Kanban Task"
            : isPromotingEntry
              ? "Promote Entry to Project Plan"
              : "New Kanban Task"
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">
            {editingTask
              ? "Edit Task"
              : isPromotingEntry
                ? "Promote Entry to Project Plan"
                : "New Task"}
          </h2>
          <button
            type="button"
            className="icon-action-btn"
            aria-label="Close"
            onClick={closeTaskModal}
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <form onSubmit={onFormSubmit}>
          <div className="modal-body">
            {localError && <div className="form-error">{localError}</div>}

            <div className="form-field">
              <label className="form-label" htmlFor="kanban_task_title">
                Task Title
              </label>
              <input
                id="kanban_task_title"
                type="text"
                className="form-input"
                placeholder="What needs to be accomplished?"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "12px",
              }}
            >
              <div className="form-field">
                <label className="form-label" htmlFor="kanban_task_column">
                  Column
                </label>
                <select
                  id="kanban_task_column"
                  className="form-input"
                  value={columnId}
                  onChange={(e) => setColumnId(e.target.value)}
                >
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="kanban_task_priority">
                  Priority
                </label>
                <select
                  id="kanban_task_priority"
                  className="form-input"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as KanbanPriority)}
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "12px",
              }}
            >
              <div className="form-field">
                <label className="form-label" htmlFor="kanban_task_category">
                  Text Channel
                </label>
                <select
                  id="kanban_task_category"
                  className="form-input"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">Projectwide (Unassigned)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      # {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="kanban_task_context">
                  Context
                </label>
                <select
                  id="kanban_task_context"
                  className="form-input"
                  value={contextId}
                  onChange={(e) => setContextId(e.target.value)}
                >
                  <option value="">Without Context</option>
                  {contexts.map((ctx) => (
                    <option key={ctx.id} value={ctx.id}>
                      {ctx.symbol} {ctx.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="kanban_task_desc">
                Notes and Details
              </label>
              <textarea
                id="kanban_task_desc"
                className="form-input"
                style={{ minHeight: "108px", padding: "10px 12px", height: "auto", resize: "vertical" }}
                placeholder="Optional implementation details, acceptance criteria, or notes"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={closeTaskModal}
            >
              Cancel
            </button>

            {isPromotingEntry && stageMode !== "kanban" && (
              <button
                type="button"
                className="btn-secondary"
                disabled={submitting}
                onClick={() => {
                  void handleSave(true);
                }}
              >
                Add and Open Plan
              </button>
            )}

            <button
              type="submit"
              className="btn-primary-gold"
              disabled={submitting}
            >
              {editingTask
                ? "Save Changes"
                : isPromotingEntry
                  ? "Add to Project Plan"
                  : "+ Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
