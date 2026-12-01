// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React from "react";
import { toLocalAssetUrl } from "../../ipc/tauriClient";
import { useBackupStore } from "../../stores/useBackupStore";
import { useContextMenuStore } from "../../stores/useContextMenuStore";
import { useDeleteConfirmStore } from "../../stores/useDeleteConfirmStore";
import {
  type PointerDropTarget,
  startPointerDragSession,
  useDragStore,
} from "../../stores/useDragStore";
import { useProjectStore } from "../../stores/useProjectStore";
import { useSecurityStore } from "../../stores/useSecurityStore";
import { useSettingsStore } from "../../stores/useSettingsStore";
import { useThemeStore } from "../../stores/useThemeStore";
import {
  buildProjectBadgeGradient,
  pickReadableForeground,
} from "../../theme/applyThemeVariables";
import type { Project } from "../../types/workspace";
import {
  BackupDriveIcon,
  PaletteIcon,
  PlusIcon,
  SettingsGearIcon,
  ShieldLockIcon,
} from "../icons/LocalIcons";

export const ProjectRail: React.FC = () => {
  const projects = useProjectStore((s) => s.projects);
  const activeProjectId = useProjectStore((s) => s.activeProjectId);
  const selectProject = useProjectStore((s) => s.selectProject);
  const setStageMode = useProjectStore((s) => s.setStageMode);
  const openProjectPlanWindow = useProjectStore((s) => s.openProjectPlanWindow);
  const openCreateProjectModal = useProjectStore((s) => s.openCreateProjectModal);
  const openEditProjectModal = useProjectStore((s) => s.openEditProjectModal);
  const openCreateCategoryModal = useProjectStore((s) => s.openCreateCategoryModal);
  const openCreateCategoryGroupModal = useProjectStore(
    (s) => s.openCreateCategoryGroupModal,
  );
  const reorderProjects = useProjectStore((s) => s.reorderProjects);
  const archiveProject = useProjectStore((s) => s.archiveProject);
  const deleteProject = useProjectStore((s) => s.deleteProject);

  const openThemeStudio = useThemeStore((s) => s.openThemeStudio);
  const openBackupModal = useBackupStore((s) => s.openBackupModal);
  const openSecurityModal = useSecurityStore((s) => s.openSecurityModal);
  const openSettings = useSettingsStore((s) => s.openSettings);
  const openContextMenu = useContextMenuStore((s) => s.openContextMenu);
  const requestDeleteConfirm = useDeleteConfirmStore((s) => s.requestDeleteConfirm);
  const hoverTarget = useDragStore((s) => s.hoverTarget);

  const isProtected = useSecurityStore(
    (s) => s.securitySettings?.isWindowProtectedLive ?? false,
  );

  const commitProjectDrop = (draggedId: string, target: PointerDropTarget) => {
    if (target.targetKind !== "project" || target.targetId === draggedId) {
      return;
    }
    const without = projects.map((p) => p.id).filter((id) => id !== draggedId);
    const idx = without.indexOf(target.targetId);
    if (idx < 0) {
      return;
    }
    const insertAt = target.edge === "before" ? idx : idx + 1;
    without.splice(insertAt, 0, draggedId);
    void reorderProjects(without);
  };

  const handleProjectContextMenu = (
    e: React.MouseEvent<HTMLElement>,
    project: Project,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const isActive = project.id === activeProjectId;

    openContextMenu(
      e.clientX,
      e.clientY,
      [
        {
          id: "open_project",
          label: "Open Project",
          checked: isActive,
          onSelect: () => {
            void selectProject(project.id);
          },
        },
        {
          id: "project_overview",
          label: "Project Overview",
          onSelect: () => {
            void (async () => {
              if (!isActive) {
                await selectProject(project.id);
              }
              setStageMode("overview");
            })();
          },
        },
        {
          id: "project_plan",
          label: "Project Plan",
          onSelect: () => {
            void (async () => {
              if (!isActive) {
                await selectProject(project.id);
              }
              setStageMode("kanban");
            })();
          },
        },
        {
          id: "project_plan_window",
          label: "Open Project Plan in Window",
          onSelect: () => {
            void openProjectPlanWindow(project.id);
          },
        },
        {
          id: "new_channel",
          label: "New Text Channel",
          separatorBefore: true,
          onSelect: () => {
            void (async () => {
              if (!isActive) {
                await selectProject(project.id);
              }
              openCreateCategoryModal(null);
            })();
          },
        },
        {
          id: "new_group",
          label: "New Category Group",
          onSelect: () => {
            void (async () => {
              if (!isActive) {
                await selectProject(project.id);
              }
              openCreateCategoryGroupModal();
            })();
          },
        },
        {
          id: "server_appearance",
          label: "Server Appearance & Theme",
          separatorBefore: true,
          onSelect: () => {
            void (async () => {
              if (!isActive) {
                await selectProject(project.id);
              }
              openThemeStudio("project");
            })();
          },
        },
        {
          id: "edit_project",
          label: "Edit Project",
          onSelect: () => openEditProjectModal(project),
        },
        {
          id: "archive_project",
          label: "Archive Project",
          onSelect: () => {
            void archiveProject(project.id);
          },
        },
        {
          id: "delete_project",
          label: "Delete Project",
          danger: true,
          separatorBefore: true,
          onSelect: () => {
            requestDeleteConfirm({
              title: "Delete Server Project?",
              targetName: project.name,
              description: `Permanently deletes "${project.name}", all category groups, channels, stream entries, attachments, and Project Plan tasks from your Local Vault. This cannot be undone.`,
              confirmLabel: "Delete Server",
              severity: "critical",
              onConfirm: () => deleteProject(project.id),
            });
          },
        },
      ],
      project.name,
    );
  };

  const handleRailBackgroundContextMenu = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    openContextMenu(
      e.clientX,
      e.clientY,
      [
        {
          id: "create_project",
          label: "Create Local Project",
          onSelect: openCreateProjectModal,
        },
        {
          id: "appearance",
          label: "Appearance Studio",
          separatorBefore: true,
          onSelect: () => openThemeStudio("global"),
        },
        {
          id: "backups",
          label: "Multi Path Backups",
          onSelect: () => {
            void openBackupModal();
          },
        },
        {
          id: "security",
          label: "Security and Password Lock",
          onSelect: () => {
            void openSecurityModal();
          },
        },
        {
          id: "settings",
          label: "Settings",
          separatorBefore: true,
          onSelect: () => openSettings(),
        },
      ],
      "Workspace",
    );
  };

  return (
    <aside
      className="project-rail"
      aria-label="Local Projects"
      onContextMenu={handleRailBackgroundContextMenu}
    >
      <div className="rail-projects-scroll">
        {projects.map((project) => {
          const isActive = project.id === activeProjectId;
          const isDropBefore =
            hoverTarget?.targetKind === "project" &&
            hoverTarget.targetId === project.id &&
            hoverTarget.edge === "before";
          const isDropAfter =
            hoverTarget?.targetKind === "project" &&
            hoverTarget.targetId === project.id &&
            hoverTarget.edge === "after";

          return (
            <div
              key={project.id}
              data-drop-project-id={project.id}
              className={`rail-item-wrapper ${isDropBefore ? "is-drop-before" : ""} ${isDropAfter ? "is-drop-after" : ""}`}
            >
              {isActive && <span className="rail-active-pill" />}
              <button
                type="button"
                className={`rail-project-btn ${isActive ? "is-active" : ""}`}
                style={{
                  background: project.iconImagePath
                    ? "transparent"
                    : buildProjectBadgeGradient(project.iconBgHex),
                  color: pickReadableForeground(project.iconBgHex),
                }}
                title={`${project.name} (Right click for options, drag to reorder)`}
                onPointerDown={(e) => {
                  startPointerDragSession(
                    e,
                    {
                      kind: "project",
                      itemId: project.id,
                      label: project.name,
                    },
                    (target) => commitProjectDrop(project.id, target),
                  );
                }}
                onContextMenu={(e) => handleProjectContextMenu(e, project)}
                onClick={() => {
                  void selectProject(project.id);
                }}
              >
                {project.iconImagePath ? (
                  <img
                    src={toLocalAssetUrl(project.iconImagePath)}
                    alt={project.name}
                    className="rail-project-img"
                  />
                ) : (
                  <span>{project.initials}</span>
                )}
              </button>
            </div>
          );
        })}

        <button
          type="button"
          className="rail-add-btn"
          title="Create Local Project"
          onClick={openCreateProjectModal}
        >
          <PlusIcon size={16} />
        </button>
      </div>

      <div className="rail-bottom-tools">
        <button
          type="button"
          className="rail-tool-btn"
          title="Appearance and Surface Gradients"
          onClick={() => openThemeStudio("project")}
        >
          <PaletteIcon size={16} />
        </button>

        <button
          type="button"
          className="rail-tool-btn"
          title="Multi Path Backups"
          onClick={() => {
            void openBackupModal();
          }}
        >
          <BackupDriveIcon size={16} />
        </button>

        <button
          type="button"
          className={`rail-tool-btn ${isProtected ? "is-protected" : ""}`}
          title="Security and Password Lock"
          onClick={() => {
            void openSecurityModal();
          }}
        >
          <ShieldLockIcon size={16} />
        </button>

        <button
          type="button"
          className="rail-tool-btn"
          title="Settings"
          onClick={() => openSettings()}
        >
          <SettingsGearIcon size={16} />
        </button>
      </div>
    </aside>
  );
};
