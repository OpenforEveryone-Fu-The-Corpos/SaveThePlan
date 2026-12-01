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
import {
  type ContextMenuEntry,
  useContextMenuStore,
} from "../../stores/useContextMenuStore";
import { useDeleteConfirmStore } from "../../stores/useDeleteConfirmStore";
import {
  type PointerDropTarget,
  startPointerDragSession,
  useDragStore,
} from "../../stores/useDragStore";
import { useProjectStore } from "../../stores/useProjectStore";
import { useThemeStore } from "../../stores/useThemeStore";
import { hexToRgba } from "../../theme/applyThemeVariables";
import type {
  Category,
  CategoryGroup,
  CategoryPlacementInput,
} from "../../types/workspace";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ExternalWindowIcon,
  FolderVaultIcon,
  KanbanIcon,
  MoreHorizontalIcon,
  OverviewIcon,
  PaletteIcon,
  PlusIcon,
  StarHighlightIcon,
} from "../icons/LocalIcons";
import { DismissibleError } from "../shell/DismissibleError";

export const ProjectSidebar: React.FC = () => {
  const projects = useProjectStore((s) => s.projects);
  const activeProjectId = useProjectStore((s) => s.activeProjectId);
  const categoryGroups = useProjectStore((s) => s.categoryGroups);
  const categories = useProjectStore((s) => s.categories);
  const activeCategoryId = useProjectStore((s) => s.activeCategoryId);
  const stageMode = useProjectStore((s) => s.stageMode);

  const setStageMode = useProjectStore((s) => s.setStageMode);
  const selectCategory = useProjectStore((s) => s.selectCategory);
  const openProjectPlanWindow = useProjectStore((s) => s.openProjectPlanWindow);
  const openEditProjectModal = useProjectStore((s) => s.openEditProjectModal);
  const archiveProject = useProjectStore((s) => s.archiveProject);
  const deleteProject = useProjectStore((s) => s.deleteProject);

  const openCreateCategoryModal = useProjectStore((s) => s.openCreateCategoryModal);
  const openCreateCategoryGroupModal = useProjectStore(
    (s) => s.openCreateCategoryGroupModal,
  );
  const openEditCategoryModal = useProjectStore((s) => s.openEditCategoryModal);
  const openEditCategoryGroupModal = useProjectStore(
    (s) => s.openEditCategoryGroupModal,
  );
  const toggleCategoryGroupCollapsed = useProjectStore(
    (s) => s.toggleCategoryGroupCollapsed,
  );
  const toggleCategoryHighlighted = useProjectStore(
    (s) => s.toggleCategoryHighlighted,
  );
  const setCategoryColor = useProjectStore((s) => s.setCategoryColor);
  const setCategoryGroupColor = useProjectStore((s) => s.setCategoryGroupColor);
  const reorderCategoryGroups = useProjectStore((s) => s.reorderCategoryGroups);
  const deleteCategory = useProjectStore((s) => s.deleteCategory);
  const deleteCategoryGroup = useProjectStore((s) => s.deleteCategoryGroup);
  const moveAndReorderCategories = useProjectStore(
    (s) => s.moveAndReorderCategories,
  );
  const openVaultInExplorer = useProjectStore((s) => s.openVaultInExplorer);
  const errorMessage = useProjectStore((s) => s.errorMessage);
  const clearError = useProjectStore((s) => s.clearError);

  const openThemeStudio = useThemeStore((s) => s.openThemeStudio);
  const openContextMenu = useContextMenuStore((s) => s.openContextMenu);
  const requestDeleteConfirm = useDeleteConfirmStore((s) => s.requestDeleteConfirm);
  const hoverTarget = useDragStore((s) => s.hoverTarget);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  /* Refusals of project, channel, and vault actions, for example a delete blocked by an open file */
  const errorBanner = errorMessage ? (
    <DismissibleError
      message={errorMessage}
      onDismiss={clearError}
      style={{ margin: "6px 8px 0" }}
    />
  ) : null;

  if (!activeProject) {
    return (
      <aside className="project-sidebar">
        <div className="sidebar-project-header">
          <div>
            <div className="sidebar-project-name">No Active Project</div>
            <div className="sidebar-project-subtitle">Local Workspace</div>
          </div>
        </div>
        {errorBanner}
        <div className="empty-state-box">
          <p className="empty-state-desc">
            Select the plus button on the left rail to create your first Local Project.
          </p>
        </div>
        <div className="sidebar-vault-footer">
          <button
            type="button"
            className="vault-footer-btn"
            onClick={() => {
              void openVaultInExplorer();
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <FolderVaultIcon size={14} />
              <span>Local Vault</span>
            </span>
            <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>Open</span>
          </button>
        </div>
      </aside>
    );
  }

  const ungroupedChannels = categories.filter((c) => c.groupId === null);

  const buildPlacementsFromBuckets = (
    draggedId: string,
    destinationGroupId: string | null,
    anchorChannelId: string | null,
    anchorEdge: "before" | "after" | "inside",
  ): CategoryPlacementInput[] => {
    const moving = categories.find((c) => c.id === draggedId);
    if (!moving) {
      return [];
    }

    const bucketKeys: Array<string | null> = [
      null,
      ...categoryGroups.map((g) => g.id),
    ];

    const placements: CategoryPlacementInput[] = [];

    for (const bucketGrpId of bucketKeys) {
      const existingInBucket = categories.filter(
        (c) => c.groupId === bucketGrpId && c.id !== draggedId,
      );

      if (bucketGrpId === destinationGroupId) {
        const nextBucket = [...existingInBucket];
        if (anchorChannelId && anchorEdge !== "inside") {
          const anchorIdx = nextBucket.findIndex((c) => c.id === anchorChannelId);
          if (anchorIdx >= 0) {
            const insertIdx = anchorEdge === "before" ? anchorIdx : anchorIdx + 1;
            nextBucket.splice(insertIdx, 0, { ...moving, groupId: destinationGroupId });
          } else {
            nextBucket.push({ ...moving, groupId: destinationGroupId });
          }
        } else {
          nextBucket.push({ ...moving, groupId: destinationGroupId });
        }

        nextBucket.forEach((cat, idx) => {
          placements.push({
            id: cat.id,
            groupId: destinationGroupId,
            sortOrder: idx,
          });
        });
      } else {
        existingInBucket.forEach((cat, idx) => {
          placements.push({
            id: cat.id,
            groupId: bucketGrpId,
            sortOrder: idx,
          });
        });
      }
    }

    return placements;
  };

  const moveChannelDirect = (
    channelId: string,
    destinationGroupId: string | null,
    anchorChannelId: string | null = null,
    anchorEdge: "before" | "after" | "inside" = "inside",
  ) => {
    if (!activeProjectId) {
      return;
    }
    const placements = buildPlacementsFromBuckets(
      channelId,
      destinationGroupId,
      anchorChannelId,
      anchorEdge,
    );
    if (placements.length === 0) {
      return;
    }
    void moveAndReorderCategories(activeProjectId, placements);

    if (destinationGroupId) {
      const targetGroup = categoryGroups.find((g) => g.id === destinationGroupId);
      if (targetGroup && targetGroup.isCollapsed) {
        void toggleCategoryGroupCollapsed(targetGroup);
      }
    }
  };

  const commitChannelDrop = (draggedId: string, target: PointerDropTarget) => {
    if (target.targetKind === "channel") {
      moveChannelDirect(
        draggedId,
        target.secondaryId,
        target.targetId,
        target.edge,
      );
    } else if (target.targetKind === "group_zone") {
      moveChannelDirect(draggedId, target.targetId, null, "inside");
    } else if (target.targetKind === "root_zone") {
      moveChannelDirect(draggedId, null, null, "inside");
    }
  };

  const commitGroupDrop = (draggedGroupId: string, target: PointerDropTarget) => {
    if (
      !activeProjectId ||
      target.targetKind !== "group_header" ||
      target.targetId === draggedGroupId
    ) {
      return;
    }
    const without = categoryGroups
      .map((g) => g.id)
      .filter((id) => id !== draggedGroupId);
    const idx = without.indexOf(target.targetId);
    if (idx < 0) {
      return;
    }
    const insertIdx = target.edge === "before" ? idx : idx + 1;
    without.splice(insertIdx, 0, draggedGroupId);
    void reorderCategoryGroups(activeProjectId, without);
  };

  const openProjectHeaderMenu = (x: number, y: number) => {
    openContextMenu(
      x,
      y,
      [
        {
          id: "proj_overview",
          label: "Project Overview",
          checked: stageMode === "overview",
          onSelect: () => setStageMode("overview"),
        },
        {
          id: "proj_plan",
          label: "Project Plan",
          checked: stageMode === "kanban",
          onSelect: () => setStageMode("kanban"),
        },
        {
          id: "proj_plan_win",
          label: "Open Project Plan in Window",
          onSelect: () => {
            void openProjectPlanWindow(activeProject.id);
          },
        },
        {
          id: "new_chan",
          label: "New Text Channel",
          separatorBefore: true,
          onSelect: () => openCreateCategoryModal(null),
        },
        {
          id: "new_grp",
          label: "New Category Group",
          onSelect: openCreateCategoryGroupModal,
        },
        {
          id: "open_vault",
          label: "Open Local Vault in Explorer",
          onSelect: () => {
            void openVaultInExplorer();
          },
        },
        {
          id: "server_theme",
          label: "Server Appearance & Theme",
          separatorBefore: true,
          onSelect: () => openThemeStudio("project"),
        },
        {
          id: "edit_proj",
          label: "Edit Project",
          onSelect: () => openEditProjectModal(activeProject),
        },
        {
          id: "arch_proj",
          label: "Archive Project",
          onSelect: () => {
            void archiveProject(activeProject.id);
          },
        },
        {
          id: "del_proj",
          label: "Delete Project",
          danger: true,
          separatorBefore: true,
          onSelect: () => {
            requestDeleteConfirm({
              title: "Delete Server Project?",
              targetName: activeProject.name,
              description: `Permanently deletes "${activeProject.name}", all category groups, channels, stream entries, attachments, and Project Plan tasks from your Local Vault. This cannot be undone.`,
              confirmLabel: "Delete Server",
              severity: "critical",
              onConfirm: () => deleteProject(activeProject.id),
            });
          },
        },
      ],
      activeProject.name,
    );
  };

  const handleChannelContextMenu = (
    e: React.MouseEvent<HTMLElement>,
    cat: Category,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const moveEntries: ContextMenuEntry[] = [
      {
        id: "move_root",
        label: "Top Level (Ungrouped)",
        separatorBefore: true,
        sectionLabel: "Move to Group",
        checked: cat.groupId === null,
        onSelect: () => {
          if (cat.groupId !== null) {
            moveChannelDirect(cat.id, null);
          }
        },
      },
      ...categoryGroups.map((grp) => ({
        id: `move_grp_${grp.id}`,
        label: grp.name,
        checked: cat.groupId === grp.id,
        onSelect: () => {
          if (cat.groupId !== grp.id) {
            moveChannelDirect(cat.id, grp.id);
          }
        },
      })),
    ];

    openContextMenu(
      e.clientX,
      e.clientY,
      [
        {
          id: "highlight_chan",
          label: cat.isHighlighted ? "Remove Highlight" : "Highlight Channel",
          checked: cat.isHighlighted,
          onSelect: () => {
            void toggleCategoryHighlighted(cat);
          },
        },
        {
          id: "rename_chan",
          label: "Edit Channel & Color",
          onSelect: () => openEditCategoryModal(cat),
        },
        ...(cat.colorHex
          ? [
              {
                id: "clear_chan_color",
                label: "Reset Channel Color",
                onSelect: () => {
                  void setCategoryColor(cat.id, null);
                },
              },
            ]
          : []),
        ...moveEntries,
        {
          id: "delete_chan",
          label: "Delete Channel",
          danger: true,
          separatorBefore: true,
          onSelect: () => {
            requestDeleteConfirm({
              title: "Delete Channel?",
              targetName: `# ${cat.name}`,
              description: `Permanently deletes #${cat.name} along with all stream entries and unreferenced local attachments inside it.`,
              confirmLabel: "Delete Channel",
              severity: "critical",
              onConfirm: () => deleteCategory(cat.id),
            });
          },
        },
      ],
      `# ${cat.name}`,
    );
  };

  const handleGroupContextMenu = (
    e: React.MouseEvent<HTMLElement>,
    grp: CategoryGroup,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    openContextMenu(
      e.clientX,
      e.clientY,
      [
        {
          id: "toggle_collapse",
          label: grp.isCollapsed ? "Expand Group" : "Collapse Group",
          onSelect: () => {
            void toggleCategoryGroupCollapsed(grp);
          },
        },
        {
          id: "add_chan_in_grp",
          label: "New Channel in Group",
          onSelect: () => openCreateCategoryModal(grp.id),
        },
        {
          id: "rename_grp",
          label: "Edit Group & Color",
          onSelect: () => openEditCategoryGroupModal(grp),
        },
        ...(grp.colorHex
          ? [
              {
                id: "clear_grp_color",
                label: "Reset Group Color",
                onSelect: () => {
                  void setCategoryGroupColor(grp.id, null);
                },
              },
            ]
          : []),
        {
          id: "delete_grp",
          label: "Delete Group (Keep Channels)",
          danger: true,
          separatorBefore: true,
          onSelect: () => {
            requestDeleteConfirm({
              title: "Delete Category Group?",
              targetName: grp.name,
              description: `Deletes the "${grp.name}" group folder. Channels inside this group are kept safely and moved to Top Level (Ungrouped).`,
              confirmLabel: "Delete Group",
              severity: "critical",
              onConfirm: () => deleteCategoryGroup(grp.id),
            });
          },
        },
      ],
      grp.name,
    );
  };

  const handleSidebarEmptyContextMenu = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    openContextMenu(
      e.clientX,
      e.clientY,
      [
        {
          id: "new_chan_bg",
          label: "New Text Channel",
          onSelect: () => openCreateCategoryModal(null),
        },
        {
          id: "new_grp_bg",
          label: "New Category Group",
          onSelect: openCreateCategoryGroupModal,
        },
        {
          id: "plan_win_bg",
          label: "Open Project Plan in Window",
          separatorBefore: true,
          onSelect: () => {
            void openProjectPlanWindow(activeProject.id);
          },
        },
        {
          id: "vault_bg",
          label: "Open Local Vault in Explorer",
          onSelect: () => {
            void openVaultInExplorer();
          },
        },
      ],
      "Channels",
    );
  };

  const renderChannelRow = (cat: Category) => {
    const isSelected = stageMode === "category" && activeCategoryId === cat.id;
    const isDropBefore =
      hoverTarget?.targetKind === "channel" &&
      hoverTarget.targetId === cat.id &&
      hoverTarget.edge === "before";
    const isDropAfter =
      hoverTarget?.targetKind === "channel" &&
      hoverTarget.targetId === cat.id &&
      hoverTarget.edge === "after";

    const parentGroupColor = cat.groupId
      ? categoryGroups.find((g) => g.id === cat.groupId)?.colorHex ?? null
      : null;
    const effectiveChannelColor = cat.colorHex ?? parentGroupColor;

    const channelTintStyle: React.CSSProperties | undefined = effectiveChannelColor
      ? ({
          "--channel-tint": effectiveChannelColor,
          "--channel-tint-soft": hexToRgba(effectiveChannelColor, 0.14),
          "--channel-tint-border": hexToRgba(effectiveChannelColor, 0.44),
        } as React.CSSProperties)
      : undefined;

    return (
      <div
        key={cat.id}
        data-drop-channel-id={cat.id}
        data-drop-channel-group-id={cat.groupId ?? ""}
        className={`sidebar-category-row ${isSelected ? "is-active" : ""} ${cat.isHighlighted ? "is-highlighted" : ""} ${isDropBefore ? "is-drop-before" : ""} ${isDropAfter ? "is-drop-after" : ""}`}
        style={channelTintStyle}
        onPointerDown={(e) => {
          startPointerDragSession(
            e,
            {
              kind: "channel",
              itemId: cat.id,
              label: `# ${cat.name}`,
            },
            (target) => commitChannelDrop(cat.id, target),
          );
        }}
        onContextMenu={(e) => handleChannelContextMenu(e, cat)}
        onClick={() => selectCategory(cat.id)}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            minWidth: 0,
            overflow: "hidden",
          }}
        >
          <span
            className="sidebar-category-symbol"
            style={
              effectiveChannelColor
                ? { color: effectiveChannelColor }
                : undefined
            }
          >
            #
          </span>
          <span
            style={{
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {cat.name}
          </span>
        </div>

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "3px",
            flexShrink: 0,
          }}
        >
          {cat.isHighlighted && (
            <span
              className="sidebar-highlight-star"
              title="Highlighted channel"
              style={{
                color: effectiveChannelColor ?? "var(--accent)",
              }}
            >
              <StarHighlightIcon size={11} filled={true} />
            </span>
          )}

          <span
            className="sidebar-row-hover-tools"
            data-no-drag="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="icon-action-btn"
              style={{ width: "20px", height: "20px" }}
              title="Channel Options"
              onClick={(e) => handleChannelContextMenu(e, cat)}
            >
              <MoreHorizontalIcon size={13} />
            </button>
          </span>
        </span>
      </div>
    );
  };

  const isRootZoneHovered = hoverTarget?.targetKind === "root_zone";

  return (
    <aside
      className="project-sidebar"
      aria-label="Project Structure"
      onContextMenu={handleSidebarEmptyContextMenu}
    >
      <div
        className="sidebar-project-header"
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          openProjectHeaderMenu(e.clientX, e.clientY);
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div className="sidebar-project-name">{activeProject.name}</div>
          <div className="sidebar-project-subtitle">
            {activeProject.themePresetId ? "Custom Server Theme" : "Local Project"}
          </div>
        </div>

        <div style={{ display: "inline-flex", alignItems: "center", gap: "2px" }}>
          <button
            type="button"
            className="icon-action-btn"
            title="Server Appearance & Theme"
            onClick={() => openThemeStudio("project")}
          >
            <PaletteIcon size={14} />
          </button>

          <button
            type="button"
            className="icon-action-btn"
            aria-label="Project Menu"
            onClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              openProjectHeaderMenu(rect.left, rect.bottom + 4);
            }}
          >
            <MoreHorizontalIcon size={15} />
          </button>
        </div>
      </div>

      {errorBanner}

      <div className="sidebar-nav-cards">
        <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
          <button
            type="button"
            style={{ flex: 1 }}
            className={`sidebar-nav-card ${stageMode === "kanban" ? "is-active" : ""}`}
            onClick={() => setStageMode("kanban")}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openContextMenu(
                e.clientX,
                e.clientY,
                [
                  {
                    id: "open_plan_inline",
                    label: "Open Project Plan Here",
                    checked: stageMode === "kanban",
                    onSelect: () => setStageMode("kanban"),
                  },
                  {
                    id: "open_plan_second_win",
                    label: "Open in Dedicated Second Window",
                    onSelect: () => {
                      void openProjectPlanWindow(activeProject.id);
                    },
                  },
                ],
                "Project Plan",
              );
            }}
          >
            <KanbanIcon size={14} />
            <span>Project Plan</span>
          </button>
          <button
            type="button"
            className="icon-action-btn"
            title="Open Project Plan in dedicated second window"
            onClick={() => {
              void openProjectPlanWindow(activeProject.id);
            }}
          >
            <ExternalWindowIcon size={13} />
          </button>
        </div>

        <button
          type="button"
          className={`sidebar-nav-card ${stageMode === "overview" ? "is-active" : ""}`}
          onClick={() => setStageMode("overview")}
        >
          <OverviewIcon size={14} />
          <span>Overview</span>
        </button>
      </div>

      <div className="sidebar-section-header" data-drop-root-zone="true">
        <span>CHANNELS</span>
        <div style={{ display: "flex", alignItems: "center", gap: "2px" }}>
          <button
            type="button"
            className="icon-action-btn"
            style={{ width: "22px", height: "22px" }}
            title="New Category Group"
            onClick={openCreateCategoryGroupModal}
          >
            <FolderVaultIcon size={13} />
          </button>
          <button
            type="button"
            className="icon-action-btn"
            style={{ width: "22px", height: "22px" }}
            title="New Text Channel"
            onClick={() => openCreateCategoryModal(null)}
          >
            <PlusIcon size={14} />
          </button>
        </div>
      </div>

      <div className="sidebar-categories-list">
        {categories.length === 0 && categoryGroups.length === 0 ? (
          <div style={{ padding: "6px", fontSize: "11.5px", color: "var(--text-muted)" }}>
            No channels yet. Click + or right click here to create a channel or group.
          </div>
        ) : (
          <>
            <div
              data-drop-root-zone="true"
              className={`sidebar-root-dropzone ${isRootZoneHovered ? "is-drop-target" : ""}`}
            >
              {ungroupedChannels.map(renderChannelRow)}
            </div>

            {categoryGroups.map((grp) => {
              const groupChannels = categories.filter((c) => c.groupId === grp.id);
              const isGroupZoneHovered =
                hoverTarget?.targetKind === "group_zone" &&
                hoverTarget.targetId === grp.id;
              const isGroupDropBefore =
                hoverTarget?.targetKind === "group_header" &&
                hoverTarget.targetId === grp.id &&
                hoverTarget.edge === "before";
              const isGroupDropAfter =
                hoverTarget?.targetKind === "group_header" &&
                hoverTarget.targetId === grp.id &&
                hoverTarget.edge === "after";

              return (
                <div
                  key={grp.id}
                  data-drop-group-zone-id={grp.id}
                  className={`sidebar-group-block ${isGroupZoneHovered ? "is-drop-target" : ""}`}
                >
                  <div
                    data-drop-group-header-id={grp.id}
                    className={`sidebar-group-header ${isGroupDropBefore ? "is-drop-before" : ""} ${isGroupDropAfter ? "is-drop-after" : ""}`}
                    onPointerDown={(e) => {
                      startPointerDragSession(
                        e,
                        {
                          kind: "group",
                          itemId: grp.id,
                          label: grp.name,
                        },
                        (target) => commitGroupDrop(grp.id, target),
                      );
                    }}
                    onContextMenu={(e) => handleGroupContextMenu(e, grp)}
                    onClick={() => {
                      void toggleCategoryGroupCollapsed(grp);
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        minWidth: 0,
                        overflow: "hidden",
                        color: grp.colorHex ?? undefined,
                      }}
                    >
                      {grp.isCollapsed ? (
                        <ChevronRightIcon size={11} />
                      ) : (
                        <ChevronDownIcon size={11} />
                      )}
                      {grp.colorHex && (
                        <span
                          style={{
                            width: "6px",
                            height: "6px",
                            borderRadius: "50%",
                            backgroundColor: grp.colorHex,
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <span
                        style={{
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {grp.name}
                      </span>
                    </span>

                    <span
                      className="sidebar-row-hover-tools"
                      data-no-drag="true"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="icon-action-btn"
                        style={{ width: "20px", height: "20px" }}
                        title={`Add channel inside ${grp.name}`}
                        onClick={() => openCreateCategoryModal(grp.id)}
                      >
                        <PlusIcon size={12} />
                      </button>
                      <button
                        type="button"
                        className="icon-action-btn"
                        style={{ width: "20px", height: "20px" }}
                        title="Group Options"
                        onClick={(e) => handleGroupContextMenu(e, grp)}
                      >
                        <MoreHorizontalIcon size={12} />
                      </button>
                    </span>
                  </div>

                  {!grp.isCollapsed && groupChannels.map(renderChannelRow)}
                </div>
              );
            })}
          </>
        )}
      </div>

      <div className="sidebar-vault-footer">
        <button
          type="button"
          className="vault-footer-btn"
          title="Open active Local Vault folder in Windows Explorer"
          onClick={() => {
            void openVaultInExplorer();
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <FolderVaultIcon size={14} />
            <span>Local Vault</span>
          </span>
          <span style={{ fontSize: "10.5px", color: "var(--text-muted)" }}>Explorer</span>
        </button>
      </div>
    </aside>
  );
};
