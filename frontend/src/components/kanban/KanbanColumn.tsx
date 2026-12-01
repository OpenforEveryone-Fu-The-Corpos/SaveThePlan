// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React, { useState } from "react";
import { useContextMenuStore } from "../../stores/useContextMenuStore";
import {
  type PointerDropTarget,
  startPointerDragSession,
  useDragStore,
} from "../../stores/useDragStore";
import type {
  KanbanColumnRecord,
  KanbanPriority,
  KanbanTask,
} from "../../types/kanban";
import type { EntryContext } from "../../types/stream";
import type { Category } from "../../types/workspace";
import {
  CheckIcon,
  MoreHorizontalIcon,
  PlusIcon,
} from "../icons/LocalIcons";
import { KanbanTaskCard } from "./KanbanTaskCard";

interface KanbanColumnProps {
  column: KanbanColumnRecord;
  allColumns: KanbanColumnRecord[];
  canMoveColumnLeft: boolean;
  canMoveColumnRight: boolean;
  canDeleteColumn: boolean;
  prevColumn: KanbanColumnRecord | null;
  nextColumn: KanbanColumnRecord | null;
  tasks: KanbanTask[];
  categories: Category[];
  contexts: EntryContext[];
  isStandaloneWindow: boolean;
  onQuickAddInColumn: (columnId: string) => void;
  onRenameColumn: (columnId: string, name: string) => void;
  onToggleDoneColumn: (column: KanbanColumnRecord) => void;
  onShiftColumnLeft: () => void;
  onShiftColumnRight: () => void;
  onDeleteColumn: () => void;
  onCommitColumnDrop: (draggedColumnId: string, target: PointerDropTarget) => void;
  onCommitTaskDrop: (draggedTaskId: string, target: PointerDropTarget) => void;
  onEditTask: (task: KanbanTask) => void;
  onChangeTaskPriority: (task: KanbanTask, priority: KanbanPriority) => void;
  onDeleteTask: (taskId: string) => void;
  onMoveTask: (taskId: string, targetColumnId: string, targetPosition: number) => void;
  onJumpToCategory: (categoryId: string) => void;
}

export const KanbanColumn: React.FC<KanbanColumnProps> = ({
  column,
  allColumns,
  canMoveColumnLeft,
  canMoveColumnRight,
  canDeleteColumn,
  prevColumn,
  nextColumn,
  tasks,
  categories,
  contexts,
  isStandaloneWindow,
  onQuickAddInColumn,
  onRenameColumn,
  onToggleDoneColumn,
  onShiftColumnLeft,
  onShiftColumnRight,
  onDeleteColumn,
  onCommitColumnDrop,
  onCommitTaskDrop,
  onEditTask,
  onChangeTaskPriority,
  onDeleteTask,
  onMoveTask,
  onJumpToCategory,
}) => {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftName, setDraftName] = useState(column.name);

  const openContextMenu = useContextMenuStore((s) => s.openContextMenu);
  const activeDrag = useDragStore((s) => s.activeDrag);
  const hoverTarget = useDragStore((s) => s.hoverTarget);

  const isTaskDragInside =
    activeDrag?.kind === "kanban_task" &&
    ((hoverTarget?.targetKind === "kanban_column" &&
      hoverTarget.targetId === column.id) ||
      (hoverTarget?.targetKind === "kanban_task" &&
        hoverTarget.secondaryId === column.id));

  const isColDropBefore =
    activeDrag?.kind === "kanban_column" &&
    hoverTarget?.targetKind === "kanban_column" &&
    hoverTarget.targetId === column.id &&
    hoverTarget.edge === "before";

  const isColDropAfter =
    activeDrag?.kind === "kanban_column" &&
    hoverTarget?.targetKind === "kanban_column" &&
    hoverTarget.targetId === column.id &&
    hoverTarget.edge === "after";

  const submitRename = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim();
    if (cleaned && cleaned !== column.name) {
      onRenameColumn(column.id, cleaned);
    }
    setIsRenaming(false);
  };

  const openColumnMenuAt = (x: number, y: number) => {
    openContextMenu(
      x,
      y,
      [
        {
          id: "col_add_task",
          label: "Add Task in Column",
          onSelect: () => onQuickAddInColumn(column.id),
        },
        {
          id: "col_rename",
          label: "Rename Column",
          onSelect: () => {
            setDraftName(column.name);
            setIsRenaming(true);
          },
        },
        {
          id: "col_toggle_done",
          label: "Marks Tasks Completed",
          checked: column.isDoneColumn,
          onSelect: () => onToggleDoneColumn(column),
        },
        {
          id: "col_move_left",
          label: "Move Column Left",
          separatorBefore: true,
          disabled: !canMoveColumnLeft,
          onSelect: onShiftColumnLeft,
        },
        {
          id: "col_move_right",
          label: "Move Column Right",
          disabled: !canMoveColumnRight,
          onSelect: onShiftColumnRight,
        },
        {
          id: "col_delete",
          label: "Delete Column (Moves Tasks Safely)",
          danger: true,
          separatorBefore: true,
          disabled: !canDeleteColumn,
          onSelect: onDeleteColumn,
        },
      ],
      column.name,
    );
  };

  return (
    <section
      data-drop-kanban-col-id={column.id}
      className={`kanban-column ${isTaskDragInside ? "is-drag-over" : ""} ${isColDropBefore ? "is-col-drop-before" : ""} ${isColDropAfter ? "is-col-drop-after" : ""}`}
      aria-label={column.name}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openColumnMenuAt(e.clientX, e.clientY);
      }}
    >
      <header
        className="kanban-column-header"
        onPointerDown={(e) => {
          if (isRenaming) {
            return;
          }
          startPointerDragSession(
            e,
            {
              kind: "kanban_column",
              itemId: column.id,
              label: column.name,
            },
            (target) => onCommitColumnDrop(column.id, target),
          );
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          {isRenaming ? (
            <form
              onSubmit={submitRename}
              style={{ display: "flex", alignItems: "center", gap: "4px" }}
            >
              <input
                type="text"
                className="form-input"
                style={{ height: "24px", padding: "0 7px", fontSize: "12px" }}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={() => setIsRenaming(false)}
                autoFocus
              />
              <button
                type="submit"
                className="icon-action-btn"
                title="Save column name"
                onMouseDown={(e) => e.preventDefault()}
              >
                <CheckIcon size={12} />
              </button>
            </form>
          ) : (
            <div className="kanban-column-title-row">
              <span
                style={{
                  width: "7px",
                  height: "7px",
                  borderRadius: "var(--radius-pill)",
                  backgroundColor: column.colorHex,
                  flexShrink: 0,
                }}
              />
              <h2
                className="kanban-column-title"
                onDoubleClick={() => {
                  setDraftName(column.name);
                  setIsRenaming(true);
                }}
              >
                {column.name}
              </h2>
              <span className="kanban-count-pill">{tasks.length}</span>
            </div>
          )}
        </div>

        <div
          className="kanban-column-header-tools"
          data-no-drag="true"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="icon-action-btn"
            style={{ width: "22px", height: "22px" }}
            title={`Add task to ${column.name}`}
            onClick={() => onQuickAddInColumn(column.id)}
          >
            <PlusIcon size={14} />
          </button>
          <button
            type="button"
            className="icon-action-btn"
            style={{ width: "22px", height: "22px" }}
            title="Column Options"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              openColumnMenuAt(rect.left, rect.bottom + 4);
            }}
          >
            <MoreHorizontalIcon size={13} />
          </button>
        </div>
      </header>

      <div className="kanban-column-body">
        {tasks.length === 0 ? (
          <div className="kanban-empty-col">
            <div className="kanban-empty-title">Empty</div>
            <p className="kanban-empty-desc">
              Drop tasks here or right click to add a task
            </p>
          </div>
        ) : (
          tasks.map((task) => (
            <KanbanTaskCard
              key={task.id}
              task={task}
              allColumns={allColumns}
              prevColumn={prevColumn}
              nextColumn={nextColumn}
              categories={categories}
              contexts={contexts}
              isStandaloneWindow={isStandaloneWindow}
              onEdit={onEditTask}
              onChangePriority={onChangeTaskPriority}
              onDelete={onDeleteTask}
              onMoveColumn={(taskId, nextColId) =>
                onMoveTask(taskId, nextColId, 0)
              }
              onCommitTaskDrop={onCommitTaskDrop}
              onJumpToCategory={onJumpToCategory}
            />
          ))
        )}
      </div>
    </section>
  );
};
