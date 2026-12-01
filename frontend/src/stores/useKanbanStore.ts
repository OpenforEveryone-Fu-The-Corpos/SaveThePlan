// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import { create } from "zustand";
import { extractErrorMessage, tauriClient } from "../ipc/tauriClient";
import type {
  KanbanColumnRecord,
  KanbanTask,
  NewKanbanColumnInput,
  NewKanbanTaskInput,
  UpdateKanbanColumnInput,
  UpdateKanbanTaskInput,
} from "../types/kanban";
import type { Entry } from "../types/stream";

export interface KanbanDraftPrefill {
  projectId: string;
  columnId: string | null;
  categoryId: string | null;
  sourceEntryId: string | null;
  contextId: string | null;
  title: string;
  description: string;
}

interface KanbanStoreState {
  columns: KanbanColumnRecord[];
  tasks: KanbanTask[];
  categoryFilterId: string | null;
  isTaskModalOpen: boolean;
  editingTask: KanbanTask | null;
  draftPrefill: KanbanDraftPrefill | null;
  kanbanError: string | null;

  loadProjectTasks: (projectId: string, categoryFilterId?: string | null) => Promise<void>;
  loadProjectColumnsOnly: (projectId: string) => Promise<void>;
  setCategoryFilter: (projectId: string, categoryFilterId: string | null) => Promise<void>;

  createColumn: (input: NewKanbanColumnInput) => Promise<KanbanColumnRecord>;
  updateColumn: (input: UpdateKanbanColumnInput) => Promise<KanbanColumnRecord>;
  reorderColumns: (projectId: string, orderedColumnIds: string[]) => Promise<void>;
  deleteColumn: (
    projectId: string,
    columnId: string,
    fallbackColumnId?: string | null,
  ) => Promise<void>;

  openNewTaskModal: (
    projectId: string,
    defaultColumnId?: string | null,
    defaultCategoryId?: string | null,
  ) => void;
  openPromoteEntryModal: (entry: Entry) => void;
  openEditTaskModal: (task: KanbanTask) => void;
  closeTaskModal: () => void;
  createTask: (input: NewKanbanTaskInput) => Promise<KanbanTask>;
  updateTask: (input: UpdateKanbanTaskInput) => Promise<KanbanTask>;
  moveTask: (taskId: string, targetColumnId: string, position: number) => Promise<void>;
  deleteTask: (projectId: string, taskId: string) => Promise<void>;
  clearKanbanError: () => void;
}

function deriveEntryTaskTitle(bodyMarkdown: string): string {
  const firstNonEmpty =
    bodyMarkdown
      .split("\n")
      .map((line) => line.replace(/^[#>*\s]+/, "").trim())
      .find((line) => line.length > 0) ?? "";

  const cleaned = firstNonEmpty
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target: string, alias?: string) =>
      (alias ?? target).trim(),
    )
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return "Follow up on channel entry";
  }
  return cleaned.length > 88 ? `${cleaned.slice(0, 88)}...` : cleaned;
}

export const useKanbanStore = create<KanbanStoreState>()((set, get) => ({
  columns: [],
  tasks: [],
  categoryFilterId: null,
  isTaskModalOpen: false,
  editingTask: null,
  draftPrefill: null,
  kanbanError: null,

  loadProjectTasks: async (projectId, categoryFilterId = null) => {
    try {
      const [columns, tasks] = await Promise.all([
        tauriClient.listKanbanColumns(projectId),
        tauriClient.listKanbanTasks(projectId, categoryFilterId),
      ]);
      set({ columns, tasks, categoryFilterId, kanbanError: null });
    } catch (err) {
      set({ kanbanError: extractErrorMessage(err) });
    }
  },

  loadProjectColumnsOnly: async (projectId) => {
    try {
      const columns = await tauriClient.listKanbanColumns(projectId);
      set({ columns });
    } catch {
      /* Silent when transitioning */
    }
  },

  setCategoryFilter: async (projectId, categoryFilterId) => {
    await get().loadProjectTasks(projectId, categoryFilterId);
  },

  createColumn: async (input) => {
    const created = await tauriClient.createKanbanColumn(input);
    const columns = await tauriClient.listKanbanColumns(input.projectId);
    set({ columns, kanbanError: null });
    return created;
  },

  updateColumn: async (input) => {
    const updated = await tauriClient.updateKanbanColumn(input);
    const [columns, tasks] = await Promise.all([
      tauriClient.listKanbanColumns(updated.projectId),
      tauriClient.listKanbanTasks(updated.projectId, get().categoryFilterId),
    ]);
    set({ columns, tasks, kanbanError: null });
    return updated;
  },

  reorderColumns: async (projectId, orderedColumnIds) => {
    try {
      const columns = await tauriClient.reorderKanbanColumns(
        projectId,
        orderedColumnIds,
      );
      set({ columns, kanbanError: null });
    } catch (err) {
      set({ kanbanError: extractErrorMessage(err) });
    }
  },

  deleteColumn: async (projectId, columnId, fallbackColumnId = null) => {
    try {
      const columns = await tauriClient.deleteKanbanColumn(
        columnId,
        fallbackColumnId,
      );
      const tasks = await tauriClient.listKanbanTasks(
        projectId,
        get().categoryFilterId,
      );
      set({ columns, tasks, kanbanError: null });
    } catch (err) {
      set({ kanbanError: extractErrorMessage(err) });
    }
  },

  openNewTaskModal: (projectId, defaultColumnId = null, defaultCategoryId = null) => {
    const firstColId = get().columns[0]?.id ?? null;
    set({
      isTaskModalOpen: true,
      editingTask: null,
      draftPrefill: {
        projectId,
        columnId: defaultColumnId ?? firstColId,
        categoryId: defaultCategoryId ?? get().categoryFilterId,
        sourceEntryId: null,
        contextId: null,
        title: "",
        description: "",
      },
      kanbanError: null,
    });
  },

  openPromoteEntryModal: (entry) => {
    const firstColId = get().columns[0]?.id ?? null;
    set({
      isTaskModalOpen: true,
      editingTask: null,
      draftPrefill: {
        projectId: entry.projectId,
        columnId: firstColId,
        categoryId: entry.categoryId,
        sourceEntryId: entry.id,
        contextId: entry.contextId,
        title: deriveEntryTaskTitle(entry.bodyMarkdown),
        description: entry.bodyMarkdown,
      },
      kanbanError: null,
    });
  },

  openEditTaskModal: (task) => {
    set({
      isTaskModalOpen: true,
      editingTask: task,
      draftPrefill: null,
      kanbanError: null,
    });
  },

  closeTaskModal: () => {
    set({
      isTaskModalOpen: false,
      editingTask: null,
      draftPrefill: null,
    });
  },

  createTask: async (input) => {
    const created = await tauriClient.createKanbanTask(input);
    const [columns, tasks] = await Promise.all([
      tauriClient.listKanbanColumns(input.projectId),
      tauriClient.listKanbanTasks(input.projectId, get().categoryFilterId),
    ]);
    set({
      columns,
      tasks,
      isTaskModalOpen: false,
      editingTask: null,
      draftPrefill: null,
      kanbanError: null,
    });
    return created;
  },

  updateTask: async (input) => {
    const updated = await tauriClient.updateKanbanTask(input);
    const tasks = await tauriClient.listKanbanTasks(
      updated.projectId,
      get().categoryFilterId,
    );
    set({
      tasks,
      isTaskModalOpen: false,
      editingTask: null,
      draftPrefill: null,
      kanbanError: null,
    });
    return updated;
  },

  moveTask: async (taskId, targetColumnId, position) => {
    try {
      const allTasks = await tauriClient.moveKanbanTask(
        taskId,
        targetColumnId,
        position,
      );
      const filterId = get().categoryFilterId;
      const visible = filterId
        ? allTasks.filter((t) => t.categoryId === filterId)
        : allTasks;
      set({ tasks: visible, kanbanError: null });
    } catch (err) {
      set({ kanbanError: extractErrorMessage(err) });
    }
  },

  deleteTask: async (projectId, taskId) => {
    try {
      await tauriClient.deleteKanbanTask(taskId);
      const tasks = await tauriClient.listKanbanTasks(projectId, get().categoryFilterId);
      set({ tasks, kanbanError: null });
    } catch (err) {
      set({ kanbanError: extractErrorMessage(err) });
    }
  },

  clearKanbanError: () => set({ kanbanError: null }),
}));
