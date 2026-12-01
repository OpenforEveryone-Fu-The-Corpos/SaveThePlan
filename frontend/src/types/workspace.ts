// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

/* Workspace hierarchy TypeScript interfaces matching Rust camelCase serialization */

export type WorkspaceStageMode = "kanban" | "overview" | "category";

export interface Project {
  id: string;
  name: string;
  slug: string;
  initials: string;
  iconImagePath: string | null;
  iconBgHex: string;
  overviewMarkdown: string;
  vaultFolderPath: string;
  sortOrder: number;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface NewProjectInput {
  name: string;
  iconImageSourcePath: string | null;
  iconBgHex: string | null;
  overviewMarkdown: string | null;
}

export interface UpdateProjectInput {
  id: string;
  name: string;
  initials: string | null;
  iconImageSourcePath: string | null;
  clearCustomIcon: boolean;
  iconBgHex: string;
  overviewMarkdown: string;
  sortOrder: number;
  isArchived: boolean;
}

export interface CategoryGroup {
  id: string;
  projectId: string;
  name: string;
  nameNormalized: string;
  sortOrder: number;
  isCollapsed: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface NewCategoryGroupInput {
  projectId: string;
  name: string;
}

export interface UpdateCategoryGroupInput {
  id: string;
  name: string;
  isCollapsed: boolean;
  sortOrder: number;
}

export interface CategoryPlacementInput {
  id: string;
  groupId: string | null;
  sortOrder: number;
}

export interface Category {
  id: string;
  projectId: string;
  groupId: string | null;
  name: string;
  nameNormalized: string;
  slug: string;
  channelSymbol: string;
  description: string;
  vaultFolderPath: string;
  sortOrder: number;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface NewCategoryInput {
  projectId: string;
  name: string;
  groupId?: string | null;
  channelSymbol?: string | null;
  description?: string | null;
}

export interface UpdateCategoryInput {
  id: string;
  name: string;
  groupId?: string | null;
  channelSymbol?: string | null;
  description?: string | null;
  sortOrder: number;
  isArchived: boolean;
}

export interface VaultStatusInfo {
  appConfigDir: string;
  activeVaultDir: string;
  sqliteIndexPath: string;
}

export interface ProjectOverviewStats {
  projectId: string;
  categoriesCount: number;
  totalEntriesCount: number;
  plannedTasksCount: number;
  inProgressTasksCount: number;
  doneTasksCount: number;
  pinnedEntriesCount: number;
  localAttachmentsCount: number;
}
