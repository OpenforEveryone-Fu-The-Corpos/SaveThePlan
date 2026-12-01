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
import { useProjectStore } from "./useProjectStore";
import type {
  Backlink,
  Entry,
  EntryContext,
  EntryType,
  NewContextInput,
  NewEntryInput,
  NewEntryTypeInput,
  Topic,
  UpdateContextInput,
  UpdateEntryInput,
  UpdateEntryTypeInput,
} from "../types/stream";

export type MetadataModalKind = "context" | "type" | null;
export type SideDrawerKind = "backlinks" | "pinned" | null;

interface StreamStoreState {
  loadedMetadataProjectId: string | null;
  entries: Entry[];
  pinnedEntries: Entry[];
  backlinks: Backlink[];
  projectTopics: Topic[];
  contexts: EntryContext[];
  entryTypes: EntryType[];

  selectedContextId: string | null;
  selectedEntryTypeId: string | null;
  draftBody: string;
  stagedFilePaths: string[];

  inChannelFilterQuery: string;
  activeTopicFilter: string | null;
  openDrawer: SideDrawerKind;
  metadataModalKind: MetadataModalKind;
  metadataModalEditId: string | null;
  editingEntryId: string | null;
  jumpToEntryId: string | null;
  jumpToEntryNonce: number;
  streamError: string | null;

  loadProjectMetadata: (projectId: string) => Promise<void>;
  loadCategoryStream: (projectId: string, categoryId: string) => Promise<void>;
  refreshActiveCategoryStream: (projectId: string, categoryId: string) => Promise<void>;

  setSelectedContextId: (id: string | null) => void;
  setSelectedEntryTypeId: (id: string | null) => void;
  setDraftBody: (body: string) => void;
  addStagedFilePaths: (paths: string[]) => void;
  removeStagedFilePath: (pathToRemove: string) => void;

  setInChannelFilterQuery: (query: string) => void;
  setActiveTopicFilter: (topic: string | null) => void;
  requestJumpToEntry: (entryId: string) => void;
  clearJumpToEntry: () => void;
  toggleSideDrawer: (kind: Exclude<SideDrawerKind, null>) => void;
  closeSideDrawer: () => void;

  openMetadataModal: (
    kind: Exclude<MetadataModalKind, null>,
    editItemId?: string | null,
  ) => void;
  closeMetadataModal: () => void;
  createAndSelectContext: (input: NewContextInput) => Promise<EntryContext>;
  updateContextItem: (
    input: UpdateContextInput,
    projectId: string | null,
    activeCategoryId: string | null,
  ) => Promise<EntryContext>;
  deleteContextItem: (
    contextId: string,
    projectId: string | null,
    activeCategoryId: string | null,
  ) => Promise<void>;
  createAndSelectEntryType: (input: NewEntryTypeInput) => Promise<EntryType>;
  updateEntryTypeItem: (
    input: UpdateEntryTypeInput,
    projectId: string | null,
    activeCategoryId: string | null,
  ) => Promise<EntryType>;
  deleteEntryTypeItem: (
    typeId: string,
    projectId: string | null,
    activeCategoryId: string | null,
  ) => Promise<void>;

  sendEntry: (projectId: string, categoryId: string) => Promise<void>;
  startEditingEntry: (entryId: string | null) => void;
  saveEditedEntry: (input: UpdateEntryInput) => Promise<void>;
  togglePinEntry: (entry: Entry) => Promise<void>;
  deleteEntry: (projectId: string, categoryId: string, entryId: string) => Promise<void>;
  switchEntryTaskColumn: (entryId: string, targetColumnId: string) => Promise<void>;
  linkEntryToTask: (entryId: string, taskId: string | null) => Promise<void>;
  revealAttachment: (storedVaultPath: string) => Promise<void>;
  clearStreamError: () => void;
}

export const useStreamStore = create<StreamStoreState>()((set, get) => ({
  loadedMetadataProjectId: null,
  entries: [],
  pinnedEntries: [],
  backlinks: [],
  projectTopics: [],
  contexts: [],
  entryTypes: [],

  selectedContextId: null,
  selectedEntryTypeId: null,
  draftBody: "",
  stagedFilePaths: [],

  inChannelFilterQuery: "",
  activeTopicFilter: null,
  openDrawer: null,
  metadataModalKind: null,
  metadataModalEditId: null,
  editingEntryId: null,
  jumpToEntryId: null,
  jumpToEntryNonce: 0,
  streamError: null,

  loadProjectMetadata: async (projectId: string) => {
    const isSameProject = get().loadedMetadataProjectId === projectId;
    if (!isSameProject) {
      set({
        loadedMetadataProjectId: projectId,
        contexts: [],
        entryTypes: [],
        projectTopics: [],
        selectedContextId: null,
        selectedEntryTypeId: null,
      });
    }
    try {
      const [contexts, entryTypes, projectTopics] = await Promise.all([
        tauriClient.listContexts(projectId),
        tauriClient.listEntryTypes(projectId),
        tauriClient.listProjectTopics(projectId),
      ]);
      if (get().loadedMetadataProjectId !== projectId) {
        return;
      }
      const prevCtxId = get().selectedContextId;
      const prevTypeId = get().selectedEntryTypeId;
      set({
        loadedMetadataProjectId: projectId,
        contexts,
        entryTypes,
        projectTopics,
        selectedContextId:
          isSameProject && prevCtxId && contexts.some((c) => c.id === prevCtxId)
            ? prevCtxId
            : null,
        selectedEntryTypeId:
          isSameProject && prevTypeId && entryTypes.some((t) => t.id === prevTypeId)
            ? prevTypeId
            : null,
      });
    } catch (err) {
      if (get().loadedMetadataProjectId !== projectId) {
        return;
      }
      set({ streamError: extractErrorMessage(err) });
    }
  },

  loadCategoryStream: async (projectId: string, categoryId: string) => {
    try {
      const [entries, pinnedEntries, backlinks, projectTopics] = await Promise.all([
        tauriClient.listEntries(categoryId),
        tauriClient.listPinnedEntries(categoryId),
        tauriClient.listCategoryBacklinks(categoryId),
        tauriClient.listProjectTopics(projectId),
      ]);
      set({
        entries,
        pinnedEntries,
        backlinks,
        projectTopics,
        inChannelFilterQuery: "",
        activeTopicFilter: null,
        editingEntryId: null,
        streamError: null,
      });
    } catch (err) {
      set({ streamError: extractErrorMessage(err) });
    }
  },

  refreshActiveCategoryStream: async (projectId: string, categoryId: string) => {
    try {
      const [entries, pinnedEntries, backlinks, projectTopics] = await Promise.all([
        tauriClient.listEntries(categoryId),
        tauriClient.listPinnedEntries(categoryId),
        tauriClient.listCategoryBacklinks(categoryId),
        tauriClient.listProjectTopics(projectId),
      ]);
      set({
        entries,
        pinnedEntries,
        backlinks,
        projectTopics,
      });
    } catch {
      /* Silent when background window sync runs */
    }
  },

  setSelectedContextId: (id) => set({ selectedContextId: id }),
  setSelectedEntryTypeId: (id) => set({ selectedEntryTypeId: id }),
  setDraftBody: (body) => set({ draftBody: body }),

  addStagedFilePaths: (paths) => {
    const existing = get().stagedFilePaths;
    const merged = [...existing];
    for (const p of paths) {
      if (!merged.includes(p)) {
        merged.push(p);
      }
    }
    set({ stagedFilePaths: merged });
  },

  removeStagedFilePath: (pathToRemove) => {
    set({
      stagedFilePaths: get().stagedFilePaths.filter((p) => p !== pathToRemove),
    });
  },

  setInChannelFilterQuery: (query) => set({ inChannelFilterQuery: query }),
  setActiveTopicFilter: (topic) => set({ activeTopicFilter: topic }),
  requestJumpToEntry: (entryId) =>
    set((state) => ({
      jumpToEntryId: entryId,
      jumpToEntryNonce: state.jumpToEntryNonce + 1,
      inChannelFilterQuery: "",
      activeTopicFilter: null,
    })),
  clearJumpToEntry: () => set({ jumpToEntryId: null }),

  toggleSideDrawer: (kind) => {
    set({ openDrawer: get().openDrawer === kind ? null : kind });
  },

  closeSideDrawer: () => set({ openDrawer: null }),

  openMetadataModal: (kind, editItemId = null) =>
    set({ metadataModalKind: kind, metadataModalEditId: editItemId }),
  closeMetadataModal: () =>
    set({ metadataModalKind: null, metadataModalEditId: null }),

  createAndSelectContext: async (input: NewContextInput) => {
    const created = await tauriClient.createContext(input);
    if (input.projectId) {
      const contexts = await tauriClient.listContexts(input.projectId);
      set({
        contexts,
        selectedContextId: created.id,
        metadataModalKind: null,
        metadataModalEditId: null,
      });
    } else {
      set({
        contexts: [...get().contexts, created],
        selectedContextId: created.id,
        metadataModalKind: null,
        metadataModalEditId: null,
      });
    }
    return created;
  },

  updateContextItem: async (input, projectId, activeCategoryId) => {
    const updated = await tauriClient.updateContext(input);
    const contexts = projectId
      ? await tauriClient.listContexts(projectId)
      : get().contexts.map((c) => (c.id === updated.id ? updated : c));
    set({
      contexts,
      entries: get().entries.map((e) =>
        e.contextId === updated.id ? { ...e, context: updated } : e,
      ),
      pinnedEntries: get().pinnedEntries.map((e) =>
        e.contextId === updated.id ? { ...e, context: updated } : e,
      ),
      metadataModalKind: null,
      metadataModalEditId: null,
    });
    if (projectId && activeCategoryId) {
      void get().refreshActiveCategoryStream(projectId, activeCategoryId);
    }
    return updated;
  },

  deleteContextItem: async (contextId, projectId, activeCategoryId) => {
    await tauriClient.deleteContext(contextId);
    const contexts = projectId
      ? await tauriClient.listContexts(projectId)
      : get().contexts.filter((c) => c.id !== contextId);
    set({
      contexts,
      selectedContextId:
        get().selectedContextId === contextId ? null : get().selectedContextId,
      entries: get().entries.map((e) =>
        e.contextId === contextId ? { ...e, contextId: null, context: null } : e,
      ),
      pinnedEntries: get().pinnedEntries.map((e) =>
        e.contextId === contextId ? { ...e, contextId: null, context: null } : e,
      ),
      metadataModalEditId:
        get().metadataModalEditId === contextId ? null : get().metadataModalEditId,
    });
    if (projectId && activeCategoryId) {
      void get().refreshActiveCategoryStream(projectId, activeCategoryId);
    }
  },

  createAndSelectEntryType: async (input: NewEntryTypeInput) => {
    const created = await tauriClient.createEntryType(input);
    if (input.projectId) {
      const entryTypes = await tauriClient.listEntryTypes(input.projectId);
      set({
        entryTypes,
        selectedEntryTypeId: created.id,
        metadataModalKind: null,
        metadataModalEditId: null,
      });
    } else {
      set({
        entryTypes: [...get().entryTypes, created],
        selectedEntryTypeId: created.id,
        metadataModalKind: null,
        metadataModalEditId: null,
      });
    }
    return created;
  },

  updateEntryTypeItem: async (input, projectId, activeCategoryId) => {
    const updated = await tauriClient.updateEntryType(input);
    const entryTypes = projectId
      ? await tauriClient.listEntryTypes(projectId)
      : get().entryTypes.map((t) => (t.id === updated.id ? updated : t));
    set({
      entryTypes,
      entries: get().entries.map((e) =>
        e.entryTypeId === updated.id ? { ...e, entryType: updated } : e,
      ),
      pinnedEntries: get().pinnedEntries.map((e) =>
        e.entryTypeId === updated.id ? { ...e, entryType: updated } : e,
      ),
      metadataModalKind: null,
      metadataModalEditId: null,
    });
    if (projectId && activeCategoryId) {
      void get().refreshActiveCategoryStream(projectId, activeCategoryId);
    }
    return updated;
  },

  deleteEntryTypeItem: async (typeId, projectId, activeCategoryId) => {
    await tauriClient.deleteEntryType(typeId);
    const entryTypes = projectId
      ? await tauriClient.listEntryTypes(projectId)
      : get().entryTypes.filter((t) => t.id !== typeId);
    set({
      entryTypes,
      selectedEntryTypeId:
        get().selectedEntryTypeId === typeId ? null : get().selectedEntryTypeId,
      entries: get().entries.map((e) =>
        e.entryTypeId === typeId ? { ...e, entryTypeId: null, entryType: null } : e,
      ),
      pinnedEntries: get().pinnedEntries.map((e) =>
        e.entryTypeId === typeId ? { ...e, entryTypeId: null, entryType: null } : e,
      ),
      metadataModalEditId:
        get().metadataModalEditId === typeId ? null : get().metadataModalEditId,
    });
    if (projectId && activeCategoryId) {
      void get().refreshActiveCategoryStream(projectId, activeCategoryId);
    }
  },

  sendEntry: async (projectId: string, categoryId: string) => {
    const { draftBody, stagedFilePaths, selectedContextId, selectedEntryTypeId } = get();
    if (!draftBody.trim() && stagedFilePaths.length === 0) {
      return;
    }

    const payload: NewEntryInput = {
      projectId,
      categoryId,
      contextId: selectedContextId,
      entryTypeId: selectedEntryTypeId,
      bodyMarkdown: draftBody,
      attachmentSourcePaths: stagedFilePaths,
    };

    try {
      await tauriClient.createEntry(payload);
      const [entries, backlinks, projectTopics] = await Promise.all([
        tauriClient.listEntries(categoryId),
        tauriClient.listCategoryBacklinks(categoryId),
        tauriClient.listProjectTopics(projectId),
      ]);
      set({
        entries,
        backlinks,
        projectTopics,
        draftBody: "",
        stagedFilePaths: [],
        streamError: null,
      });
      useProjectStore.getState().setCategoryEntryCount(categoryId, entries.length);
    } catch (err) {
      set({ streamError: extractErrorMessage(err) });
    }
  },

  startEditingEntry: (entryId) => set({ editingEntryId: entryId }),

  saveEditedEntry: async (input: UpdateEntryInput) => {
    try {
      const updated = await tauriClient.updateEntry(input);
      const [entries, pinnedEntries, backlinks, projectTopics] = await Promise.all([
        tauriClient.listEntries(updated.categoryId),
        tauriClient.listPinnedEntries(updated.categoryId),
        tauriClient.listCategoryBacklinks(updated.categoryId),
        tauriClient.listProjectTopics(updated.projectId),
      ]);
      set({
        entries,
        pinnedEntries,
        backlinks,
        projectTopics,
        editingEntryId: null,
        streamError: null,
      });
    } catch (err) {
      set({ streamError: extractErrorMessage(err) });
    }
  },

  togglePinEntry: async (entry: Entry) => {
    try {
      await tauriClient.setEntryPinned(entry.id, !entry.isPinned);
      const [entries, pinnedEntries] = await Promise.all([
        tauriClient.listEntries(entry.categoryId),
        tauriClient.listPinnedEntries(entry.categoryId),
      ]);
      set({ entries, pinnedEntries, streamError: null });
    } catch (err) {
      set({ streamError: extractErrorMessage(err) });
    }
  },

  deleteEntry: async (projectId: string, categoryId: string, entryId: string) => {
    try {
      await tauriClient.deleteEntry(entryId);
      const [entries, pinnedEntries, backlinks, projectTopics] = await Promise.all([
        tauriClient.listEntries(categoryId),
        tauriClient.listPinnedEntries(categoryId),
        tauriClient.listCategoryBacklinks(categoryId),
        tauriClient.listProjectTopics(projectId),
      ]);
      set({
        entries,
        pinnedEntries,
        backlinks,
        projectTopics,
        streamError: null,
      });
      useProjectStore.getState().setCategoryEntryCount(categoryId, entries.length);
    } catch (err) {
      set({ streamError: extractErrorMessage(err) });
    }
  },

  switchEntryTaskColumn: async (entryId: string, targetColumnId: string) => {
    try {
      const updated = await tauriClient.setEntryKanbanColumn(entryId, targetColumnId);
      set({
        entries: get().entries.map((e) => (e.id === updated.id ? updated : e)),
        pinnedEntries: get().pinnedEntries.map((e) =>
          e.id === updated.id ? updated : e,
        ),
        streamError: null,
      });
    } catch (err) {
      set({ streamError: extractErrorMessage(err) });
    }
  },

  linkEntryToTask: async (entryId: string, taskId: string | null) => {
    try {
      const updated = await tauriClient.linkEntryToKanbanTask(entryId, taskId);
      set({
        entries: get().entries.map((e) => (e.id === updated.id ? updated : e)),
        pinnedEntries: get().pinnedEntries.map((e) =>
          e.id === updated.id ? updated : e,
        ),
        streamError: null,
      });
    } catch (err) {
      set({ streamError: extractErrorMessage(err) });
    }
  },

  revealAttachment: async (storedVaultPath: string) => {
    try {
      await tauriClient.revealVaultFileInExplorer(storedVaultPath);
    } catch (err) {
      set({ streamError: extractErrorMessage(err) });
    }
  },

  clearStreamError: () => set({ streamError: null }),
}));
