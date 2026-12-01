// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React, { useCallback, useEffect, useState } from "react";
import { extractErrorMessage, tauriClient } from "../../ipc/tauriClient";
import { useProjectStore } from "../../stores/useProjectStore";
import type { GlobalSearchHit } from "../../types/kanban";
import type { ProjectOverviewStats } from "../../types/workspace";
import {
  CheckIcon,
  EditIcon,
  FolderVaultIcon,
  KanbanIcon,
  PlusIcon,
  RefreshIcon,
} from "../icons/LocalIcons";

export const ProjectOverview: React.FC = () => {
  const projects = useProjectStore((s) => s.projects);
  const activeProjectId = useProjectStore((s) => s.activeProjectId);
  const categories = useProjectStore((s) => s.categories);
  const setStageMode = useProjectStore((s) => s.setStageMode);
  const selectCategory = useProjectStore((s) => s.selectCategory);
  const selectCategoryByName = useProjectStore((s) => s.selectCategoryByName);
  const openCreateCategoryModal = useProjectStore((s) => s.openCreateCategoryModal);
  const openCreateProjectModal = useProjectStore((s) => s.openCreateProjectModal);
  const saveProjectOverview = useProjectStore((s) => s.saveProjectOverview);
  const openVaultInExplorer = useProjectStore((s) => s.openVaultInExplorer);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [stats, setStats] = useState<ProjectOverviewStats | null>(null);
  const [recentActivity, setRecentActivity] = useState<GlobalSearchHit[]>([]);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [draftOverview, setDraftOverview] = useState("");
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const refreshOverviewData = useCallback(async (projectId: string) => {
    try {
      const [loadedStats, activity] = await Promise.all([
        tauriClient.getProjectOverviewStats(projectId),
        tauriClient.listRecentActivity(projectId, 25),
      ]);
      setStats(loadedStats);
      setRecentActivity(activity);
      setOverviewError(null);
    } catch (err) {
      setOverviewError(extractErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    if (!activeProject) {
      setStats(null);
      setRecentActivity([]);
      return;
    }
    setDraftOverview(activeProject.overviewMarkdown);
    setIsEditingNotes(false);
    setSaveNotice(null);
    void refreshOverviewData(activeProject.id);
  }, [activeProject?.id, categories.length, refreshOverviewData]);

  if (!activeProject) {
    return (
      <div className="empty-state-box">
        <h2 className="empty-state-title">Welcome to SaveThePlan</h2>
        <p className="empty-state-desc">
          Create a Local Project from the left icon rail to capture channel streams,
          automatic backlinks, local file attachments, and projectwide Kanban plans offline.
        </p>
        <button
          type="button"
          className="btn-primary-gold"
          onClick={openCreateProjectModal}
        >
          <PlusIcon size={15} />
          <span>Create Local Project</span>
        </button>
      </div>
    );
  }

  const handleSaveNotes = async () => {
    try {
      await saveProjectOverview(activeProject.id, draftOverview);
      setIsEditingNotes(false);
      setSaveNotice("Saved to SQLite and overview.md");
      setOverviewError(null);
    } catch (err) {
      setOverviewError(extractErrorMessage(err));
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      void handleSaveNotes();
    }
  };

  const formatTimestamp = (epochMs: number): string => {
    return new Date(epochMs).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <section className="overview-stage" aria-label="Project Overview">
      <header
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <h1 style={{ fontSize: "17px", fontWeight: 800 }}>
              {activeProject.name} · Overview
            </h1>
            <span className="badge-green-local">LOCAL VAULT</span>
          </div>
          <p style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "2px" }}>
            Vault path: {activeProject.vaultFolderPath}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              void refreshOverviewData(activeProject.id);
            }}
            title="Refresh project metrics and activity"
          >
            <RefreshIcon size={14} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              void openVaultInExplorer();
            }}
          >
            <FolderVaultIcon size={15} />
            <span>Open Vault</span>
          </button>

          <button
            type="button"
            className="btn-primary-gold"
            onClick={() => openCreateCategoryModal(null)}
          >
            <PlusIcon size={15} />
            <span>New Channel</span>
          </button>
        </div>
      </header>

      {overviewError && <div className="form-error">{overviewError}</div>}

      <div className="overview-metrics-grid">
        <div className="metric-card">
          <div className="metric-value">{stats?.categoriesCount ?? categories.length}</div>
          <div className="metric-label">Categories</div>
        </div>

        <div className="metric-card">
          <div className="metric-value">{stats?.totalEntriesCount ?? 0}</div>
          <div className="metric-label">Total Entries</div>
        </div>

        <button
          type="button"
          className="metric-card is-interactive"
          onClick={() => setStageMode("kanban")}
        >
          <div className="metric-value" style={{ color: "var(--accent)" }}>
            {stats?.plannedTasksCount ?? 0}
          </div>
          <div className="metric-label">Planned Tasks</div>
        </button>

        <button
          type="button"
          className="metric-card is-interactive"
          onClick={() => setStageMode("kanban")}
        >
          <div className="metric-value" style={{ color: "var(--warning)" }}>
            {stats?.inProgressTasksCount ?? 0}
          </div>
          <div className="metric-label">In Progress Tasks</div>
        </button>

        <button
          type="button"
          className="metric-card is-interactive"
          onClick={() => setStageMode("kanban")}
        >
          <div className="metric-value" style={{ color: "var(--success)" }}>
            {stats?.doneTasksCount ?? 0}
          </div>
          <div className="metric-label">Done Tasks</div>
        </button>

        <div className="metric-card">
          <div className="metric-value">{stats?.pinnedEntriesCount ?? 0}</div>
          <div className="metric-label">Pinned Entries</div>
        </div>

        <div className="metric-card">
          <div className="metric-value">{stats?.localAttachmentsCount ?? 0}</div>
          <div className="metric-label">Local Attachments</div>
        </div>
      </div>

      <div className="overview-split-grid">
        <div className="surface-panel">
          <div className="surface-panel-header">
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h2 className="surface-panel-title">Project Overview Notes (overview.md)</h2>
              {saveNotice && !isEditingNotes && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    fontSize: "11.5px",
                    color: "var(--success)",
                    fontWeight: 600,
                  }}
                >
                  <CheckIcon size={13} />
                  <span>{saveNotice}</span>
                </span>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {isEditingNotes ? (
                <>
                  <button
                    type="button"
                    className="composer-mini-btn"
                    onClick={() => {
                      setDraftOverview(activeProject.overviewMarkdown);
                      setIsEditingNotes(false);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-primary-gold"
                    style={{ height: "30px", padding: "0 12px", fontSize: "12px" }}
                    onClick={() => {
                      void handleSaveNotes();
                    }}
                  >
                    Save Overview
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="composer-mini-btn"
                  onClick={() => {
                    setDraftOverview(activeProject.overviewMarkdown);
                    setIsEditingNotes(true);
                  }}
                >
                  <EditIcon size={13} />
                  <span>Edit Markdown</span>
                </button>
              )}
            </div>
          </div>

          <div className="surface-panel-body">
            {isEditingNotes ? (
              <>
                <textarea
                  className="overview-textarea"
                  value={draftOverview}
                  onChange={(e) => setDraftOverview(e.target.value)}
                  onKeyDown={handleEditorKeyDown}
                  placeholder="Write project architecture notes, milestones, and [[Category]] links here. Press Ctrl S to save to overview.md."
                  autoFocus
                />
                <p className="form-helper">
                  Persists atomically to SQLite and overview.md inside your Local Vault. Shortcut: Ctrl S.
                </p>
              </>
            ) : activeProject.overviewMarkdown.trim().length > 0 ? (
              <div className="entry-body-content">
                {renderOverviewMarkdown(
                  activeProject.overviewMarkdown,
                  (catName) => {
                    selectCategoryByName(catName);
                  },
                )}
              </div>
            ) : (
              <div style={{ padding: "18px 4px", color: "var(--text-muted)", fontSize: "13px" }}>
                No overview notes written yet. Click Edit Markdown to document goals, architecture,
                and [[Category]] links stored in overview.md.
              </div>
            )}
          </div>
        </div>

        <div className="surface-panel">
          <div className="surface-panel-header">
            <h2 className="surface-panel-title">Recent Project Activity</h2>
            <span className="kanban-count-pill">{recentActivity.length}</span>
          </div>

          <div className="surface-panel-body" style={{ maxHeight: "440px", overflowY: "auto" }}>
            {recentActivity.length === 0 ? (
              <p className="form-helper">
                No entries or tasks recorded yet in this project. Post in a Category stream or add a task on the Project Plan.
              </p>
            ) : (
              recentActivity.map((item) => (
                <button
                  key={`${item.kind}_${item.itemId}`}
                  type="button"
                  className="drawer-card"
                  onClick={() => {
                    if (item.kind === "kanban_task") {
                      setStageMode("kanban");
                    } else if (item.categoryId) {
                      selectCategory(item.categoryId);
                    }
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                      marginBottom: "4px",
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        fontSize: "11px",
                        fontWeight: 700,
                        color: item.kind === "kanban_task" ? "var(--accent)" : "var(--success)",
                      }}
                    >
                      {item.kind === "kanban_task" ? (
                        <>
                          <KanbanIcon size={12} />
                          <span>Project Plan</span>
                        </>
                      ) : (
                        <span># {item.categoryName ?? "Channel"}</span>
                      )}
                    </span>
                    <span className="tabular-nums" style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                      {formatTimestamp(item.createdAt)}
                    </span>
                  </div>

                  <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" }}>
                    {item.titleOrPreview}
                  </div>
                  <div style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "2px" }}>
                    {item.snippet}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

function renderOverviewMarkdown(
  markdown: string,
  onSelectCategoryName: (name: string) => void,
): React.ReactNode[] {
  const lines = markdown.split("\n");
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("### ")) {
      return (
        <h4 key={`ov_h3_${idx}`} style={{ fontSize: "15px", fontWeight: 700, margin: "10px 0 4px" }}>
          {trimmed.slice(4)}
        </h4>
      );
    }
    if (trimmed.startsWith("## ")) {
      return (
        <h3 key={`ov_h2_${idx}`} style={{ fontSize: "17px", fontWeight: 700, margin: "12px 0 4px" }}>
          {trimmed.slice(3)}
        </h3>
      );
    }
    if (trimmed.startsWith("# ")) {
      return (
        <h2 key={`ov_h1_${idx}`} style={{ fontSize: "19px", fontWeight: 800, margin: "12px 0 6px" }}>
          {trimmed.slice(2)}
        </h2>
      );
    }
    return (
      <div key={`ov_ln_${idx}`} style={{ minHeight: trimmed ? undefined : "10px" }}>
        {renderOverviewInlineLinks(line, `ov_in_${idx}`, onSelectCategoryName)}
      </div>
    );
  });
}

function renderOverviewInlineLinks(
  text: string,
  prefix: string,
  onSelectCategoryName: (name: string) => void,
): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const regex = /(\[\[[^\[\]\n]+\]\]|`[^`\n]+`|\*\*[^*\n]+\*\*)/g;
  let last = 0;
  let match = regex.exec(text);
  let i = 0;

  while (match !== null) {
    if (match.index > last) {
      out.push(text.slice(last, match.index));
    }
    const tok = match[0];
    if (tok.startsWith("[[") && tok.endsWith("]]")) {
      const inner = tok.slice(2, tok.length - 2);
      const [rawTarget, rawAlias] = inner.split("|");
      const target = (rawTarget ?? "").trim();
      const label = (rawAlias ?? rawTarget ?? "").trim();
      out.push(
        <button
          key={`${prefix}_${i}`}
          type="button"
          className="inline-backlink-chip"
          onClick={() => onSelectCategoryName(target)}
        >
          [[{label}]]
        </button>,
      );
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      out.push(
        <code key={`${prefix}_${i}`} className="inline-code-span">
          {tok.slice(1, tok.length - 1)}
        </code>,
      );
    } else if (tok.startsWith("**") && tok.endsWith("**")) {
      out.push(<strong key={`${prefix}_${i}`}>{tok.slice(2, tok.length - 2)}</strong>);
    }
    last = match.index + tok.length;
    i += 1;
    match = regex.exec(text);
  }

  if (last < text.length) {
    out.push(text.slice(last));
  }
  return out;
}
