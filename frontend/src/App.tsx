// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React, { useEffect, useMemo, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { ThemeStudioModal } from "./components/appearance/ThemeStudioModal";
import { BackupManagerModal } from "./components/backups/BackupManagerModal";
import { KanbanBoard } from "./components/kanban/KanbanBoard";
import { KanbanTaskModal } from "./components/kanban/KanbanTaskModal";
import { ProjectOverview } from "./components/overview/ProjectOverview";
import { ProjectModal } from "./components/rail/ProjectModal";
import { ProjectRail } from "./components/rail/ProjectRail";
import { GlobalSearchModal } from "./components/search/GlobalSearchModal";
import { AppLockScreen } from "./components/security/AppLockScreen";
import { SecurityCenterModal } from "./components/security/SecurityCenterModal";
import { SettingsModal } from "./components/settings/SettingsModal";
import { FluentContextMenu } from "./components/shell/FluentContextMenu";
import { PointerDragGhost } from "./components/shell/PointerDragGhost";
import { WindowTopBar } from "./components/shell/WindowTopBar";
import { CategoryModal } from "./components/sidebar/CategoryModal";
import { ProjectSidebar } from "./components/sidebar/ProjectSidebar";
import { CategoryView } from "./components/stream/CategoryView";
import { MediaLightboxModal } from "./components/stream/MediaLightboxModal";
import { MetadataManagerModal } from "./components/stream/MetadataManagerModal";
import { tauriClient } from "./ipc/tauriClient";
import { useBackupStore } from "./stores/useBackupStore";
import { useContextMenuStore } from "./stores/useContextMenuStore";
import { useKanbanStore } from "./stores/useKanbanStore";
import { useLightboxStore } from "./stores/useLightboxStore";
import { useProjectStore } from "./stores/useProjectStore";
import { useSearchStore } from "./stores/useSearchStore";
import { useSecurityStore } from "./stores/useSecurityStore";
import { useSettingsStore } from "./stores/useSettingsStore";
import { useStreamStore } from "./stores/useStreamStore";
import { useThemeStore } from "./stores/useThemeStore";
import type { WorkspaceSyncEvent } from "./types/security";

export const App: React.FC = () => {
  const queryParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const isProjectPlanWindow = queryParams.get("window") === "project_plan";
  const initialQueryProjectId = queryParams.get("projectId");

  const activeProjectId = useProjectStore((s) => s.activeProjectId);
  const activeCategoryId = useProjectStore((s) => s.activeCategoryId);
  const categories = useProjectStore((s) => s.categories);
  const stageMode = useProjectStore((s) => s.stageMode);
  const initializeWorkspace = useProjectStore((s) => s.initializeWorkspace);
  const refreshWorkspaceSilently = useProjectStore((s) => s.refreshWorkspaceSilently);
  const selectProject = useProjectStore((s) => s.selectProject);
  const selectCategory = useProjectStore((s) => s.selectCategory);
  const closeProjectModal = useProjectStore((s) => s.closeProjectModal);
  const closeCategoryModal = useProjectStore((s) => s.closeCategoryModal);

  const loadProjectMetadata = useStreamStore((s) => s.loadProjectMetadata);
  const refreshActiveCategoryStream = useStreamStore(
    (s) => s.refreshActiveCategoryStream,
  );
  const addStagedFilePaths = useStreamStore((s) => s.addStagedFilePaths);
  const closeMetadataModal = useStreamStore((s) => s.closeMetadataModal);

  const initializeTheme = useThemeStore((s) => s.initializeTheme);
  const closeThemeStudio = useThemeStore((s) => s.closeThemeStudio);

  const openSearchModal = useSearchStore((s) => s.openSearchModal);
  const closeSearchModal = useSearchStore((s) => s.closeSearchModal);

  const closeBackupModal = useBackupStore((s) => s.closeBackupModal);

  const loadProjectTasks = useKanbanStore((s) => s.loadProjectTasks);
  const loadProjectColumnsOnly = useKanbanStore((s) => s.loadProjectColumnsOnly);
  const categoryFilterId = useKanbanStore((s) => s.categoryFilterId);
  const closeTaskModal = useKanbanStore((s) => s.closeTaskModal);

  const securitySettings = useSecurityStore((s) => s.securitySettings);
  const initializeSecurity = useSecurityStore((s) => s.initializeSecurity);
  const refreshSecuritySettings = useSecurityStore((s) => s.refreshSecuritySettings);
  const closeSecurityModal = useSecurityStore((s) => s.closeSecurityModal);
  const closeSettings = useSettingsStore((s) => s.closeSettings);

  const closeContextMenu = useContextMenuStore((s) => s.closeContextMenu);
  const closeLightbox = useLightboxStore((s) => s.closeLightbox);

  const [isOsFileHovering, setIsOsFileHovering] = useState(false);

  const isAppLocked = Boolean(
    securitySettings?.passwordLockEnabled && securitySettings?.isAppLocked,
  );

  useEffect(() => {
    void initializeTheme();
    void (async () => {
      const sec = await initializeSecurity();
      if (!sec || !sec.isAppLocked) {
        await initializeWorkspace(initialQueryProjectId);
      }
    })();
  }, [
    initializeTheme,
    initializeSecurity,
    initializeWorkspace,
    initialQueryProjectId,
  ]);

  useEffect(() => {
    if (activeProjectId && !isAppLocked) {
      void loadProjectMetadata(activeProjectId);
      void loadProjectColumnsOnly(activeProjectId);
    }
  }, [
    activeProjectId,
    isAppLocked,
    loadProjectMetadata,
    loadProjectColumnsOnly,
  ]);

  /* Native Windows Explorer file drag and drop into active channel composer */
  useEffect(() => {
    if (isProjectPlanWindow || isAppLocked) {
      setIsOsFileHovering(false);
      return;
    }

    let unlistenDrop: (() => void) | null = null;

    void getCurrentWebview()
      .onDragDropEvent((event) => {
        const payload = event.payload;
        if (payload.type === "enter" || payload.type === "over") {
          setIsOsFileHovering(true);
        } else if (payload.type === "leave") {
          setIsOsFileHovering(false);
        } else if (payload.type === "drop") {
          setIsOsFileHovering(false);
          const droppedPaths = payload.paths.filter((p) => p.trim().length > 0);
          if (droppedPaths.length === 0) {
            return;
          }

          void (async () => {
            try {
              await tauriClient.allowLocalAssetPaths(droppedPaths);
            } catch {
              /* Non fatal: the backend grants preview access to dropped files only, never folders */
            }

            const projState = useProjectStore.getState();
            if (projState.stageMode !== "category") {
              const targetCat =
                projState.activeCategoryId ?? projState.categories[0]?.id ?? null;
              if (targetCat) {
                selectCategory(targetCat);
              }
            }
            addStagedFilePaths(droppedPaths);
          })();
        }
      })
      .then((fn) => {
        unlistenDrop = fn;
      })
      .catch(() => {
        /* Safe fallback outside Tauri webview */
      });

    return () => {
      if (unlistenDrop) {
        unlistenDrop();
      }
    };
  }, [isProjectPlanWindow, isAppLocked, selectCategory, addStagedFilePaths]);

  /* Event driven cross window live synchronization (zero polling) */
  useEffect(() => {
    let unlistenSync: (() => void) | null = null;
    let unlistenSecurity: (() => void) | null = null;
    let unlistenFocusPlan: (() => void) | null = null;

    void listen<WorkspaceSyncEvent>("workspace:sync", (ev) => {
      const payload = ev.payload;
      const projId = useProjectStore.getState().activeProjectId;
      const catId = useProjectStore.getState().activeCategoryId;
      const kanbanFilter = useKanbanStore.getState().categoryFilterId;

      if (payload.scope === "theme") {
        void useThemeStore.getState().initializeTheme();
        return;
      }

      if (payload.scope === "projects" || payload.scope === "categories") {
        void refreshWorkspaceSilently();
      }

      if (payload.scope === "kanban" && projId) {
        if (!payload.projectId || payload.projectId === projId) {
          void loadProjectTasks(projId, kanbanFilter);
        }
      }

      if (payload.scope === "entries" && projId && catId && !isProjectPlanWindow) {
        if (!payload.projectId || payload.projectId === projId) {
          void refreshActiveCategoryStream(projId, catId);
        }
      }

      if (payload.scope === "metadata" && projId) {
        void loadProjectMetadata(projId);
      }
    }).then((fn) => {
      unlistenSync = fn;
    });

    void listen("workspace:security_changed", () => {
      void (async () => {
        const prevLocked = Boolean(
          useSecurityStore.getState().securitySettings?.isAppLocked,
        );
        const updated = await refreshSecuritySettings();
        if (prevLocked && updated && !updated.isAppLocked) {
          await initializeWorkspace(initialQueryProjectId);
        }
      })();
    }).then((fn) => {
      unlistenSecurity = fn;
    });

    if (isProjectPlanWindow) {
      void listen<string | null>("workspace:focus_project_plan", (ev) => {
        if (ev.payload) {
          void selectProject(ev.payload);
        }
      }).then((fn) => {
        unlistenFocusPlan = fn;
      });
    }

    return () => {
      if (unlistenSync) unlistenSync();
      if (unlistenSecurity) unlistenSecurity();
      if (unlistenFocusPlan) unlistenFocusPlan();
    };
  }, [
    isProjectPlanWindow,
    initialQueryProjectId,
    initializeWorkspace,
    refreshWorkspaceSilently,
    refreshSecuritySettings,
    loadProjectTasks,
    refreshActiveCategoryStream,
    loadProjectMetadata,
    selectProject,
    activeProjectId,
    activeCategoryId,
    categoryFilterId,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isAppLocked) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !isProjectPlanWindow) {
        e.preventDefault();
        openSearchModal("search");
      } else if (e.key === "Escape") {
        closeContextMenu();
        closeLightbox();
        closeSearchModal();
        closeProjectModal();
        closeCategoryModal();
        closeMetadataModal();
        closeTaskModal();
        closeThemeStudio();
        closeBackupModal();
        closeSecurityModal();
        closeSettings();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    isAppLocked,
    isProjectPlanWindow,
    openSearchModal,
    closeContextMenu,
    closeLightbox,
    closeSearchModal,
    closeProjectModal,
    closeCategoryModal,
    closeMetadataModal,
    closeTaskModal,
    closeThemeStudio,
    closeBackupModal,
    closeSecurityModal,
    closeSettings,
  ]);

  /* Suppress native WebView browser menu outside editable inputs */
  const handleShellContextMenu = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target && target.closest("input, textarea")) {
      return;
    }
    e.preventDefault();
  };

  const activeCategoryName =
    categories.find((c) => c.id === activeCategoryId)?.name ??
    categories[0]?.name ??
    "Channel";

  if (isAppLocked) {
    return (
      <div className="app-shell" onContextMenu={handleShellContextMenu}>
        <WindowTopBar
          isProjectPlanWindow={isProjectPlanWindow}
          isAppLocked={true}
        />
        <AppLockScreen
          onUnlocked={() => {
            void initializeWorkspace(initialQueryProjectId);
          }}
        />
      </div>
    );
  }

  if (isProjectPlanWindow) {
    return (
      <div className="app-shell" onContextMenu={handleShellContextMenu}>
        <WindowTopBar isProjectPlanWindow={true} isAppLocked={false} />
        <div className="workspace-body">
          <main className="main-stage">
            <KanbanBoard isStandaloneWindow={true} />
          </main>
        </div>
        <KanbanTaskModal />
        <FluentContextMenu />
        <PointerDragGhost />
      </div>
    );
  }

  return (
    <div className="app-shell" onContextMenu={handleShellContextMenu}>
      <WindowTopBar isProjectPlanWindow={false} isAppLocked={false} />

      <div className="workspace-body">
        <ProjectRail />
        <ProjectSidebar />

        <main className="main-stage">
          {stageMode === "kanban" && <KanbanBoard isStandaloneWindow={false} />}
          {stageMode === "overview" && <ProjectOverview />}
          {stageMode === "category" && <CategoryView />}
        </main>
      </div>

      {isOsFileHovering && (
        <div className="os-drop-overlay" aria-hidden="true">
          <div className="os-drop-card">
            <div className="os-drop-title">
              Drop Local Media or Files into #{activeCategoryName}
            </div>
            <div className="os-drop-desc">
              Images, videos, audio, and documents stay 100 percent inside your offline vault
            </div>
          </div>
        </div>
      )}

      <ProjectModal />
      <CategoryModal />
      <MetadataManagerModal />
      <KanbanTaskModal />
      <GlobalSearchModal />
      <ThemeStudioModal />
      <BackupManagerModal />
      <SecurityCenterModal />
      <SettingsModal />
      <MediaLightboxModal />
      <FluentContextMenu />
      <PointerDragGhost />
    </div>
  );
};
