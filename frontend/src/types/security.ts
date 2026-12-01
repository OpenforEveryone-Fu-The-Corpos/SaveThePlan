// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

/* Capture Protection, App Password Lock (UI only, no encryption), decoy data, and Multi Window Sync interfaces */

export interface SecuritySettings {
  screenProtectionEnabled: boolean;
  isWindowProtectedLive: boolean;
  passwordLockEnabled: boolean;
  isAppLocked: boolean;
  ambientSeedEnabled: boolean;
  lastAmbientSeedAt: number | null;
  updatedAt: number;
}

/* Counts of the fictional demo projects, made-up notes, completed demo tasks, and synthetic cache files */
export interface AmbientSeedSummary {
  projectsSeeded: number;
  entriesSeeded: number;
  tasksSeeded: number;
  footprintFilesWritten: number;
  completedAtMs: number;
}

export type WorkspaceSyncScope =
  | "projects"
  | "categories"
  | "entries"
  | "kanban"
  | "metadata"
  | "theme"
  | "security";

export interface WorkspaceSyncEvent {
  scope: WorkspaceSyncScope;
  projectId: string | null;
  categoryId: string | null;
}

/* A decoy AI agent workspace: fake files SaveThePlan generated in an empty folder; nothing runs there */
export interface SentinelEndpointRecord {
  nodeId: string;
  label: string;
  targetPath: string;
  normalizedKey: string;
  targetPathHash: string;
  fileCount: number;
  deployedAtMs: number;
  lastRefreshedAtMs: number;
}
