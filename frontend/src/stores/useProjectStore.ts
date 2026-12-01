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
  Category,
  CategoryGroup,
  CategoryPlacementInput,
  NewCategoryGroupInput,
  NewCategoryInput,
  NewProjectInput,
  Project,
  UpdateCategoryGroupInput,
  UpdateCategoryInput,
  UpdateProjectInput,
  UpdateProjectThemeInput,
  VaultStatusInfo,
  WorkspaceStageMode,
} from "../types/workspace";

export type StructureModalMode = "channel" | "group";

interface ProjectStoreState {
  projects: Project[];
  categoryGroups: CategoryGroup[];
  categories: Category[];
  activeProjectId: string | null;
  activeCategoryId: string | null;
  stageMode: WorkspaceStageMode;
  vaultStatus: VaultStatusInfo | null;

  isProjectModalOpen: boolean;
  editingProject: Project | null;

  isCategoryModalOpen: boolean;
  structureModalMode: StructureModalMode;
  defaultParentGroupId: string | null;
  editingCategory: Category | null;
  editingCategoryGroup: CategoryGroup | null;

  errorMessage: string | null;

  initializeWorkspace: (preferredProjectId?: string | null) => Promise<void>;
  refreshWorkspaceSilently: () => Promise<void>;
  selectProject: (projectId: string) => Promise<void>;
  setStageMode: (mode: WorkspaceStageMode) => void;
  selectCategory: (categoryId: string) => void;
  selectCategoryByName: (targetName: string) => boolean;
  openProjectPlanWindow: (projectId?: string | null) => Promise<void>;

  openCreateProjectModal: () => void;
  openEditProjectModal: (project: Project) => void;
  closeProjectModal: () => void;
  createProject: (
    input: NewProjectInput,
    createStarterChannel?: boolean,
  ) => Promise<Project>;
  updateProject: (input: UpdateProjectInput) => Promise<Project>;
  updateProjectTheme: (input: UpdateProjectThemeInput) => Promise<Project>;
  saveProjectOverview: (projectId: string, overviewMarkdown: string) => Promise<Project>;
  reorderProjects: (orderedIds: string[]) => Promise<void>;
  archiveProject: (projectId: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;

  openCreateCategoryModal: (defaultGroupId?: string | null) => void;
  openCreateCategoryGroupModal: () => void;
  openEditCategoryModal: (category: Category) => void;
  openEditCategoryGroupModal: (group: CategoryGroup) => void;
  closeCategoryModal: () => void;

  createCategory: (input: NewCategoryInput) => Promise<Category>;
  updateCategory: (input: UpdateCategoryInput) => Promise<Category>;
  toggleCategoryHighlighted: (category: Category) => Promise<void>;
  setCategoryColor: (categoryId: string, colorHex: string | null) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  moveAndReorderCategories: (
    projectId: string,
    placements: CategoryPlacementInput[],
  ) => Promise<void>;

  createCategoryGroup: (input: NewCategoryGroupInput) => Promise<CategoryGroup>;
  updateCategoryGroup: (input: UpdateCategoryGroupInput) => Promise<CategoryGroup>;
  setCategoryGroupColor: (groupId: string, colorHex: string | null) => Promise<void>;
  toggleCategoryGroupCollapsed: (group: CategoryGroup) => Promise<void>;
  reorderCategoryGroups: (projectId: string, orderedGroupIds: string[]) => Promise<void>;
  deleteCategoryGroup: (groupId: string) => Promise<void>;

  openVaultInExplorer: () => Promise<void>;
  relocateVaultRoot: (newPath: string) => Promise<void>;
  clearError: () => void;
}

export const useProjectStore = create<ProjectStoreState>()((set, get) => ({
  projects: [],
  categoryGroups: [],
  categories: [],
  activeProjectId: null,
  activeCategoryId: null,
  stageMode: "overview",
  vaultStatus: null,

  isProjectModalOpen: false,
  editingProject: null,

  isCategoryModalOpen: false,
  structureModalMode: "channel",
  defaultParentGroupId: null,
  editingCategory: null,
  editingCategoryGroup: null,

  errorMessage: null,

  initializeWorkspace: async (preferredProjectId = null) => {
    try {
      const [projects, vaultStatus] = await Promise.all([
        tauriClient.listProjects(false),
        tauriClient.getVaultStatus(),
      ]);

      if (projects.length === 0) {
        set({
          projects: [],
          categoryGroups: [],
          categories: [],
          activeProjectId: null,
          activeCategoryId: null,
          stageMode: "overview",
          vaultStatus,
          errorMessage: null,
        });
        return;
      }

      const chosenProject =
        (preferredProjectId
          ? projects.find((p) => p.id === preferredProjectId)
          : null) ?? projects[0];

      const [categoryGroups, categories] = await Promise.all([
        tauriClient.listCategoryGroups(chosenProject.id),
        tauriClient.listCategories(chosenProject.id, false),
      ]);
      const firstCat = categories[0] ?? null;

      set({
        projects,
        categoryGroups,
        categories,
        activeProjectId: chosenProject.id,
        activeCategoryId: firstCat ? firstCat.id : null,
        stageMode: firstCat ? "category" : "overview",
        vaultStatus,
        errorMessage: null,
      });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  refreshWorkspaceSilently: async () => {
    try {
      const projects = await tauriClient.listProjects(false);
      const currentActiveId = get().activeProjectId;
      const activeProject =
        projects.find((p) => p.id === currentActiveId) ?? projects[0] ?? null;

      if (!activeProject) {
        set({
          projects: [],
          categoryGroups: [],
          categories: [],
          activeProjectId: null,
          activeCategoryId: null,
        });
        return;
      }

      const [categoryGroups, categories] = await Promise.all([
        tauriClient.listCategoryGroups(activeProject.id),
        tauriClient.listCategories(activeProject.id, false),
      ]);

      const currentCatId = get().activeCategoryId;
      const stillHasCat = currentCatId
        ? categories.some((c) => c.id === currentCatId)
        : false;
      const fallbackCat = categories[0]?.id ?? null;

      set({
        projects,
        categoryGroups,
        categories,
        activeProjectId: activeProject.id,
        activeCategoryId: stillHasCat ? currentCatId : fallbackCat,
      });
    } catch {
      /* Silent when locked or transitioning */
    }
  },

  selectProject: async (projectId: string) => {
    try {
      const [categoryGroups, categories] = await Promise.all([
        tauriClient.listCategoryGroups(projectId),
        tauriClient.listCategories(projectId, false),
      ]);
      const firstCat = categories[0] ?? null;
      set({
        activeProjectId: projectId,
        categoryGroups,
        categories,
        activeCategoryId: firstCat ? firstCat.id : null,
        stageMode: firstCat ? "category" : "overview",
        errorMessage: null,
      });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  setStageMode: (mode: WorkspaceStageMode) => {
    set({ stageMode: mode });
  },

  selectCategory: (categoryId: string) => {
    set({
      activeCategoryId: categoryId,
      stageMode: "category",
    });
  },

  selectCategoryByName: (targetName: string) => {
    const normalized = targetName.trim().replace(/\s+/g, " ").toLowerCase();
    const match = get().categories.find((c) => c.nameNormalized === normalized);
    if (!match) {
      return false;
    }
    set({
      activeCategoryId: match.id,
      stageMode: "category",
    });
    return true;
  },

  openProjectPlanWindow: async (projectId = null) => {
    try {
      const targetId = projectId ?? get().activeProjectId;
      await tauriClient.openProjectPlanWindow(targetId);
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  openCreateProjectModal: () => {
    set({ isProjectModalOpen: true, editingProject: null });
  },

  openEditProjectModal: (project: Project) => {
    set({ isProjectModalOpen: true, editingProject: project });
  },

  closeProjectModal: () => {
    set({ isProjectModalOpen: false, editingProject: null });
  },

  createProject: async (input: NewProjectInput, createStarterChannel = false) => {
    const created = await tauriClient.createProject(input);
    if (createStarterChannel) {
      try {
        await tauriClient.createCategory({
          projectId: created.id,
          name: "general",
          groupId: null,
        });
      } catch {
        /* Starter channel creation is best-effort if vault rules intervene */
      }
    }
    const [projects, categoryGroups, categories] = await Promise.all([
      tauriClient.listProjects(false),
      tauriClient.listCategoryGroups(created.id),
      tauriClient.listCategories(created.id, false),
    ]);
    const firstCat = categories[0] ?? null;
    set({
      projects,
      categoryGroups,
      categories,
      activeProjectId: created.id,
      activeCategoryId: firstCat ? firstCat.id : null,
      stageMode: firstCat ? "category" : "overview",
      isProjectModalOpen: false,
      editingProject: null,
      errorMessage: null,
    });
    return created;
  },

  updateProject: async (input: UpdateProjectInput) => {
    const updated = await tauriClient.updateProject(input);
    const projects = await tauriClient.listProjects(false);
    set({
      projects,
      isProjectModalOpen: false,
      editingProject: null,
      errorMessage: null,
    });
    return updated;
  },

  updateProjectTheme: async (input: UpdateProjectThemeInput) => {
    const updated = await tauriClient.updateProjectTheme(input);
    const projects = get().projects.map((p) => (p.id === updated.id ? updated : p));
    set({ projects, errorMessage: null });
    return updated;
  },

  saveProjectOverview: async (projectId: string, overviewMarkdown: string) => {
    const updated = await tauriClient.updateProjectOverview(projectId, overviewMarkdown);
    const projects = get().projects.map((p) => (p.id === updated.id ? updated : p));
    set({ projects, errorMessage: null });
    return updated;
  },

  reorderProjects: async (orderedIds: string[]) => {
    try {
      await tauriClient.reorderProjects(orderedIds);
      const projects = await tauriClient.listProjects(false);
      set({ projects, errorMessage: null });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  archiveProject: async (projectId: string) => {
    try {
      await tauriClient.setProjectArchived(projectId, true);
      const projects = await tauriClient.listProjects(false);
      const currentActive = get().activeProjectId;

      if (currentActive === projectId) {
        const nextProj = projects[0] ?? null;
        if (nextProj) {
          const [categoryGroups, categories] = await Promise.all([
            tauriClient.listCategoryGroups(nextProj.id),
            tauriClient.listCategories(nextProj.id, false),
          ]);
          const firstCat = categories[0] ?? null;
          set({
            projects,
            categoryGroups,
            categories,
            activeProjectId: nextProj.id,
            activeCategoryId: firstCat ? firstCat.id : null,
            stageMode: firstCat ? "category" : "overview",
            errorMessage: null,
          });
        } else {
          set({
            projects: [],
            categoryGroups: [],
            categories: [],
            activeProjectId: null,
            activeCategoryId: null,
            stageMode: "overview",
            errorMessage: null,
          });
        }
      } else {
        set({ projects, errorMessage: null });
      }
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  deleteProject: async (projectId: string) => {
    /* The backend refuses before anything is deleted, for example while a file is in use */
    try {
      await tauriClient.deleteProject(projectId);
      const projects = await tauriClient.listProjects(false);
      const currentActive = get().activeProjectId;

      if (currentActive === projectId) {
        const nextProj = projects[0] ?? null;
        if (nextProj) {
          const [categoryGroups, categories] = await Promise.all([
            tauriClient.listCategoryGroups(nextProj.id),
            tauriClient.listCategories(nextProj.id, false),
          ]);
          const firstCat = categories[0] ?? null;
          set({
            projects,
            categoryGroups,
            categories,
            activeProjectId: nextProj.id,
            activeCategoryId: firstCat ? firstCat.id : null,
            stageMode: firstCat ? "category" : "overview",
            errorMessage: null,
          });
        } else {
          set({
            projects: [],
            categoryGroups: [],
            categories: [],
            activeProjectId: null,
            activeCategoryId: null,
            stageMode: "overview",
            errorMessage: null,
          });
        }
      } else {
        set({ projects, errorMessage: null });
      }
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  openCreateCategoryModal: (defaultGroupId = null) => {
    set({
      isCategoryModalOpen: true,
      structureModalMode: "channel",
      defaultParentGroupId: defaultGroupId,
      editingCategory: null,
      editingCategoryGroup: null,
    });
  },

  openCreateCategoryGroupModal: () => {
    set({
      isCategoryModalOpen: true,
      structureModalMode: "group",
      defaultParentGroupId: null,
      editingCategory: null,
      editingCategoryGroup: null,
    });
  },

  openEditCategoryModal: (category: Category) => {
    set({
      isCategoryModalOpen: true,
      structureModalMode: "channel",
      defaultParentGroupId: category.groupId,
      editingCategory: category,
      editingCategoryGroup: null,
    });
  },

  openEditCategoryGroupModal: (group: CategoryGroup) => {
    set({
      isCategoryModalOpen: true,
      structureModalMode: "group",
      defaultParentGroupId: null,
      editingCategory: null,
      editingCategoryGroup: group,
    });
  },

  closeCategoryModal: () => {
    set({
      isCategoryModalOpen: false,
      defaultParentGroupId: null,
      editingCategory: null,
      editingCategoryGroup: null,
    });
  },

  createCategory: async (input: NewCategoryInput) => {
    const created = await tauriClient.createCategory(input);
    const [categoryGroups, categories] = await Promise.all([
      tauriClient.listCategoryGroups(input.projectId),
      tauriClient.listCategories(input.projectId, false),
    ]);
    set({
      categoryGroups,
      categories,
      activeCategoryId: created.id,
      stageMode: "category",
      isCategoryModalOpen: false,
      editingCategory: null,
      editingCategoryGroup: null,
      errorMessage: null,
    });
    return created;
  },

  updateCategory: async (input: UpdateCategoryInput) => {
    const updated = await tauriClient.updateCategory(input);
    const [categoryGroups, categories] = await Promise.all([
      tauriClient.listCategoryGroups(updated.projectId),
      tauriClient.listCategories(updated.projectId, false),
    ]);
    set({
      categoryGroups,
      categories,
      isCategoryModalOpen: false,
      editingCategory: null,
      editingCategoryGroup: null,
      errorMessage: null,
    });
    return updated;
  },

  toggleCategoryHighlighted: async (category: Category) => {
    try {
      const updated = await tauriClient.setCategoryHighlighted(
        category.id,
        !category.isHighlighted,
      );
      set({
        categories: get().categories.map((c) =>
          c.id === updated.id ? updated : c,
        ),
        errorMessage: null,
      });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  setCategoryColor: async (categoryId: string, colorHex: string | null) => {
    try {
      const updated = await tauriClient.setCategoryColor(categoryId, colorHex);
      set({
        categories: get().categories.map((c) =>
          c.id === updated.id ? updated : c,
        ),
        errorMessage: null,
      });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  deleteCategory: async (categoryId: string) => {
    const activeProjectId = get().activeProjectId;
    try {
      await tauriClient.deleteCategory(categoryId);
      if (!activeProjectId) {
        set({ errorMessage: null });
        return;
      }
      const categories = await tauriClient.listCategories(activeProjectId, false);
      const wasActive = get().activeCategoryId === categoryId;
      const nextCat = categories[0] ?? null;

      set({
        categories,
        activeCategoryId: wasActive ? (nextCat ? nextCat.id : null) : get().activeCategoryId,
        stageMode: wasActive ? (nextCat ? "category" : "overview") : get().stageMode,
        errorMessage: null,
      });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  moveAndReorderCategories: async (
    projectId: string,
    placements: CategoryPlacementInput[],
  ) => {
    try {
      const categories = await tauriClient.moveAndReorderCategories(projectId, placements);
      set({ categories, errorMessage: null });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  createCategoryGroup: async (input: NewCategoryGroupInput) => {
    const created = await tauriClient.createCategoryGroup(input);
    const categoryGroups = await tauriClient.listCategoryGroups(input.projectId);
    set({
      categoryGroups,
      isCategoryModalOpen: false,
      editingCategory: null,
      editingCategoryGroup: null,
      errorMessage: null,
    });
    return created;
  },

  updateCategoryGroup: async (input: UpdateCategoryGroupInput) => {
    const updated = await tauriClient.updateCategoryGroup(input);
    const categoryGroups = await tauriClient.listCategoryGroups(updated.projectId);
    set({
      categoryGroups,
      isCategoryModalOpen: false,
      editingCategory: null,
      editingCategoryGroup: null,
      errorMessage: null,
    });
    return updated;
  },

  setCategoryGroupColor: async (groupId: string, colorHex: string | null) => {
    try {
      const updated = await tauriClient.setCategoryGroupColor(groupId, colorHex);
      set({
        categoryGroups: get().categoryGroups.map((g) =>
          g.id === updated.id ? updated : g,
        ),
        errorMessage: null,
      });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  toggleCategoryGroupCollapsed: async (group: CategoryGroup) => {
    try {
      const updated = await tauriClient.setCategoryGroupCollapsed(
        group.id,
        !group.isCollapsed,
      );
      set({
        categoryGroups: get().categoryGroups.map((g) =>
          g.id === updated.id ? updated : g,
        ),
      });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  reorderCategoryGroups: async (projectId: string, orderedGroupIds: string[]) => {
    try {
      const categoryGroups = await tauriClient.reorderCategoryGroups(
        projectId,
        orderedGroupIds,
      );
      set({ categoryGroups, errorMessage: null });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  deleteCategoryGroup: async (groupId: string) => {
    const activeProjectId = get().activeProjectId;
    try {
      await tauriClient.deleteCategoryGroup(groupId);
      if (!activeProjectId) {
        set({ errorMessage: null });
        return;
      }
      const [categoryGroups, categories] = await Promise.all([
        tauriClient.listCategoryGroups(activeProjectId),
        tauriClient.listCategories(activeProjectId, false),
      ]);
      set({ categoryGroups, categories, errorMessage: null });
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  openVaultInExplorer: async () => {
    try {
      await tauriClient.openVaultFolder();
    } catch (err) {
      set({ errorMessage: extractErrorMessage(err) });
    }
  },

  relocateVaultRoot: async (newPath: string) => {
    const vaultStatus = await tauriClient.relocateVaultRoot(newPath);
    set({ vaultStatus });
    await get().initializeWorkspace();
  },

  clearError: () => set({ errorMessage: null }),
}));
