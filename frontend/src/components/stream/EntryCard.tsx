// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React, { useMemo, useState } from "react";
import { toLocalAssetUrl } from "../../ipc/tauriClient";
import {
  type ContextMenuEntry,
  useContextMenuStore,
} from "../../stores/useContextMenuStore";
import {
  type LightboxMediaItem,
  useLightboxStore,
} from "../../stores/useLightboxStore";
import { hexToRgba } from "../../theme/applyThemeVariables";
import type { KanbanColumnRecord } from "../../types/kanban";
import type {
  Attachment,
  Entry,
  EntryContext,
  EntryType,
} from "../../types/stream";
import {
  classifyLocalMedia,
  formatBytesCompact,
} from "../../utils/mediaClassification";
import {
  ChevronDownIcon,
  EditIcon,
  ExternalWindowIcon,
  FolderVaultIcon,
  KanbanIcon,
  MoreHorizontalIcon,
  PaperclipIcon,
  PinIcon,
  TrashIcon,
} from "../icons/LocalIcons";

interface EntryCardProps {
  entry: Entry;
  contexts: EntryContext[];
  entryTypes: EntryType[];
  kanbanColumns: KanbanColumnRecord[];
  isEditing: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: (
    contextId: string | null,
    entryTypeId: string | null,
    bodyMarkdown: string,
  ) => Promise<void>;
  onPromoteToKanban: (targetColumnId?: string | null) => Promise<void> | void;
  onSwitchLinkedTaskColumn: (targetColumnId: string) => void;
  onUnlinkTask: () => void;
  onOpenProjectPlan: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
  onNavigateCategoryName: (name: string) => void;
  onSelectTopic: (topic: string) => void;
  onRevealAttachment: (storedVaultPath: string) => void;
}

export const EntryCard: React.FC<EntryCardProps> = ({
  entry,
  contexts,
  entryTypes,
  kanbanColumns,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onPromoteToKanban,
  onSwitchLinkedTaskColumn,
  onUnlinkTask,
  onOpenProjectPlan,
  onTogglePin,
  onDelete,
  onNavigateCategoryName,
  onSelectTopic,
  onRevealAttachment,
}) => {
  const [editBody, setEditBody] = useState(entry.bodyMarkdown);
  const [editContextId, setEditContextId] = useState<string | null>(
    entry.contextId,
  );
  const [editTypeId, setEditTypeId] = useState<string | null>(
    entry.entryTypeId,
  );
  const [saving, setSaving] = useState(false);
  const [promoting, setPromoting] = useState(false);

  const openContextMenu = useContextMenuStore((s) => s.openContextMenu);
  const openLightbox = useLightboxStore((s) => s.openLightbox);

  const handleQuickPromote = async (targetColumnId?: string | null) => {
    if (promoting) {
      return;
    }
    setPromoting(true);
    try {
      await onPromoteToKanban(targetColumnId ?? null);
    } finally {
      setPromoting(false);
    }
  };

  const beginEdit = () => {
    setEditBody(entry.bodyMarkdown);
    setEditContextId(entry.contextId);
    setEditTypeId(entry.entryTypeId);
    onStartEdit();
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveEdit(editContextId, editTypeId, editBody);
    } finally {
      setSaving(false);
    }
  };

  const formattedTime = new Date(entry.createdAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const { imageAtts, videoAtts, audioAtts, otherAtts, lightboxGallery } =
    useMemo(() => {
      const imgs: Attachment[] = [];
      const vids: Attachment[] = [];
      const auds: Attachment[] = [];
      const others: Attachment[] = [];

      for (const att of entry.attachments) {
        const kind = classifyLocalMedia(
          att.extension || att.originalFileName || att.storedVaultPath,
        );
        if (kind === "image") {
          imgs.push(att);
        } else if (kind === "video") {
          vids.push(att);
        } else if (kind === "audio") {
          auds.push(att);
        } else {
          others.push(att);
        }
      }

      const gallery: LightboxMediaItem[] = [
        ...imgs.map((a) => ({
          id: a.id,
          kind: "image" as const,
          url: toLocalAssetUrl(a.storedVaultPath),
          fileName: a.originalFileName,
          byteSize: a.byteSize,
          vaultPath: a.storedVaultPath,
        })),
        ...vids.map((a) => ({
          id: a.id,
          kind: "video" as const,
          url: toLocalAssetUrl(a.storedVaultPath),
          fileName: a.originalFileName,
          byteSize: a.byteSize,
          vaultPath: a.storedVaultPath,
        })),
      ];

      return {
        imageAtts: imgs,
        videoAtts: vids,
        audioAtts: auds,
        otherAtts: others,
        lightboxGallery: gallery,
      };
    }, [entry.attachments]);

  const openAddToPlanMenuAt = (x: number, y: number) => {
    const items: ContextMenuEntry[] =
      kanbanColumns.length > 0
        ? kanbanColumns.map((col) => ({
            id: `quick_add_col_${col.id}`,
            label: col.name,
            dotColor: col.colorHex,
            onSelect: () => {
              void handleQuickPromote(col.id);
            },
          }))
        : [
            {
              id: "quick_add_default",
              label: "Planned",
              dotColor: "#E5B842",
              onSelect: () => {
                void handleQuickPromote(null);
              },
            },
          ];

    openContextMenu(x, y, items, "Add to Project Plan");
  };

  const openLinkedPlanMenuAt = (x: number, y: number) => {
    const linked = entry.linkedTask;
    if (!linked) {
      return;
    }

    const columnsList =
      kanbanColumns.length > 0
        ? kanbanColumns
        : [
            {
              id: linked.columnId,
              name: linked.columnName,
              colorHex: linked.columnColorHex,
            },
          ];

    const items: ContextMenuEntry[] = columnsList.map((col, idx) => ({
      id: `linked_col_${col.id}`,
      label: col.name,
      dotColor: col.colorHex,
      sectionLabel: idx === 0 ? "Status Column" : undefined,
      checked: col.id === linked.columnId,
      onSelect: () => {
        if (col.id !== linked.columnId) {
          onSwitchLinkedTaskColumn(col.id);
        }
      },
    }));

    items.push(
      {
        id: "open_plan_board",
        label: "Open Project Plan",
        separatorBefore: true,
        onSelect: onOpenProjectPlan,
      },
      {
        id: "unlink_linked_task",
        label: "Remove from Project Plan",
        danger: true,
        separatorBefore: true,
        onSelect: onUnlinkTask,
      },
    );

    openContextMenu(x, y, items, `Project Plan · ${linked.title}`);
  };

  const openEntryMenuAt = (x: number, y: number) => {
    const selectedText = window.getSelection()?.toString().trim() ?? "";
    const items: ContextMenuEntry[] = [];

    if (selectedText.length > 0) {
      items.push({
        id: "copy_selection",
        label: "Copy Selected Text",
        shortcut: "Ctrl C",
        onSelect: () => {
          void navigator.clipboard.writeText(selectedText);
        },
      });
    }

    items.push(
      {
        id: "copy_entry",
        label: "Copy Entry Markdown",
        onSelect: () => {
          void navigator.clipboard.writeText(entry.bodyMarkdown);
        },
      },
      {
        id: "edit_entry",
        label: "Edit Entry",
        onSelect: beginEdit,
      },
      {
        id: "pin_entry",
        label: entry.isPinned ? "Unpin Entry" : "Pin Entry",
        checked: entry.isPinned,
        onSelect: onTogglePin,
      },
    );

    if (!entry.linkedTask) {
      if (kanbanColumns.length > 0) {
        kanbanColumns.forEach((col, idx) => {
          items.push({
            id: `promote_kanban_${col.id}`,
            label: col.name,
            dotColor: col.colorHex,
            separatorBefore: idx === 0,
            sectionLabel: idx === 0 ? "Add to Project Plan" : undefined,
            onSelect: () => {
              void handleQuickPromote(col.id);
            },
          });
        });
      } else {
        items.push({
          id: "promote_kanban",
          label: "Add to Project Plan",
          separatorBefore: true,
          onSelect: () => {
            void handleQuickPromote(null);
          },
        });
      }
    } else {
      const linked = entry.linkedTask;
      kanbanColumns.forEach((col, idx) => {
        items.push({
          id: `switch_col_${col.id}`,
          label: col.name,
          dotColor: col.colorHex,
          separatorBefore: idx === 0,
          sectionLabel: idx === 0 ? "Project Plan Column" : undefined,
          checked: col.id === linked.columnId,
          onSelect: () => {
            if (col.id !== linked.columnId) {
              onSwitchLinkedTaskColumn(col.id);
            }
          },
        });
      });
      items.push({
        id: "unlink_kanban",
        label: "Remove from Project Plan",
        danger: true,
        onSelect: onUnlinkTask,
      });
    }

    if (entry.attachments.length > 0) {
      items.push({
        id: "reveal_first_att",
        label: "Reveal Attachment in Explorer",
        separatorBefore: true,
        onSelect: () => onRevealAttachment(entry.attachments[0].storedVaultPath),
      });
    }

    items.push({
      id: "delete_entry",
      label: "Delete Entry",
      danger: true,
      separatorBefore: true,
      onSelect: onDelete,
    });

    openContextMenu(x, y, items, formattedTime);
  };

  const handleAttachmentContextMenu = (
    e: React.MouseEvent<HTMLElement>,
    att: Attachment,
    galleryIdx: number,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const items: ContextMenuEntry[] = [];
    if (galleryIdx >= 0) {
      items.push({
        id: "open_lightbox",
        label: "Open Full Preview",
        onSelect: () => openLightbox(lightboxGallery, galleryIdx),
      });
    }
    items.push(
      {
        id: "reveal_vault",
        label: "Reveal in Windows Explorer",
        onSelect: () => onRevealAttachment(att.storedVaultPath),
      },
      {
        id: "copy_filename",
        label: "Copy File Name",
        onSelect: () => {
          void navigator.clipboard.writeText(att.originalFileName);
        },
      },
    );

    openContextMenu(e.clientX, e.clientY, items, att.originalFileName);
  };

  return (
    <article
      className={`entry-card ${entry.isPinned ? "is-pinned" : ""}`}
      onContextMenu={(e) => {
        e.preventDefault();
        openEntryMenuAt(e.clientX, e.clientY);
      }}
    >
      <div className="entry-card-top">
        <div className="entry-badges-row">
          {entry.context && (
            <span
              className="meta-badge"
              style={{
                backgroundColor: hexToRgba(entry.context.colorHex, 0.16),
                borderColor: hexToRgba(entry.context.colorHex, 0.45),
                color: entry.context.colorHex,
              }}
            >
              <span>{entry.context.symbol}</span>
              <span>{entry.context.name}</span>
            </span>
          )}

          {entry.entryType && (
            <span
              className="meta-badge"
              style={{
                backgroundColor: hexToRgba(entry.entryType.colorHex, 0.16),
                borderColor: hexToRgba(entry.entryType.colorHex, 0.45),
                color: entry.entryType.colorHex,
              }}
            >
              <span>{entry.entryType.symbol}</span>
              <span>{entry.entryType.name}</span>
            </span>
          )}

          {entry.isPinned && (
            <span
              className="meta-badge"
              style={{
                backgroundColor: "var(--accent-soft)",
                borderColor: "var(--accent-border)",
                color: "var(--accent)",
              }}
            >
              Pinned
            </span>
          )}

          <span className="entry-timestamp">{formattedTime}</span>
        </div>

        <div className="entry-card-top-right">
          {entry.linkedTask && (
            <button
              type="button"
              className="entry-plan-status-pill"
              title={`Project Plan: ${entry.linkedTask.title} (${entry.linkedTask.columnName}) · Click to change status`}
              style={{
                backgroundColor: hexToRgba(entry.linkedTask.columnColorHex, 0.14),
                borderColor: hexToRgba(entry.linkedTask.columnColorHex, 0.4),
                color: entry.linkedTask.columnColorHex,
              }}
              onClick={(e) => {
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                openLinkedPlanMenuAt(rect.left, rect.bottom + 4);
              }}
            >
              <span
                className="entry-plan-status-dot"
                style={{ backgroundColor: entry.linkedTask.columnColorHex }}
              />
              <span>{entry.linkedTask.columnName}</span>
              <ChevronDownIcon size={11} />
            </button>
          )}

          <div className="entry-actions-group">
            {!entry.linkedTask && (
              <div className="entry-plan-split">
                <button
                  type="button"
                  className="entry-plan-split-main"
                  title="Add to Project Plan (1 click)"
                  disabled={promoting}
                  onClick={() => {
                    void handleQuickPromote(null);
                  }}
                >
                  <KanbanIcon size={12} />
                  <span>{promoting ? "Adding..." : "+ Plan"}</span>
                </button>
                <button
                  type="button"
                  className="entry-plan-split-drop"
                  title="Add to specific Project Plan column"
                  aria-label="Choose Project Plan column"
                  disabled={promoting}
                  onClick={(e) => {
                    e.stopPropagation();
                    const rect = e.currentTarget.getBoundingClientRect();
                    openAddToPlanMenuAt(rect.left, rect.bottom + 4);
                  }}
                >
                  <ChevronDownIcon size={11} />
                </button>
              </div>
            )}

            <button
              type="button"
              className={`icon-action-btn ${entry.isPinned ? "is-pinned" : ""}`}
              title={entry.isPinned ? "Unpin Entry" : "Pin Entry"}
              onClick={onTogglePin}
            >
              <PinIcon size={13} />
            </button>

            <button
              type="button"
              className="icon-action-btn"
              title="Edit Entry"
              onClick={beginEdit}
            >
              <EditIcon size={13} />
            </button>

            <button
              type="button"
              className="icon-action-btn is-danger"
              title="Delete Entry"
              onClick={onDelete}
            >
              <TrashIcon size={13} />
            </button>

            <button
              type="button"
              className="icon-action-btn"
              title="More Entry Actions"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                openEntryMenuAt(rect.left, rect.bottom + 4);
              }}
            >
              <MoreHorizontalIcon size={13} />
            </button>
          </div>
        </div>
      </div>

      {isEditing ? (
        <form
          onSubmit={submitEdit}
          style={{ display: "flex", flexDirection: "column", gap: "6px" }}
        >
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {(() => {
              const activeEditCtx = contexts.find((c) => c.id === editContextId);
              const activeEditType = entryTypes.find((t) => t.id === editTypeId);
              return (
                <>
                  <select
                    className="composer-select"
                    value={editContextId ?? ""}
                    style={
                      activeEditCtx
                        ? {
                            backgroundColor: hexToRgba(activeEditCtx.colorHex, 0.14),
                            borderColor: hexToRgba(activeEditCtx.colorHex, 0.45),
                            color: activeEditCtx.colorHex,
                            fontWeight: 600,
                          }
                        : undefined
                    }
                    onChange={(e) => setEditContextId(e.target.value || null)}
                  >
                    <option value="">Without Context</option>
                    {contexts.map((ctx) => (
                      <option key={ctx.id} value={ctx.id}>
                        {ctx.symbol} {ctx.name}
                      </option>
                    ))}
                  </select>

                  <select
                    className="composer-select"
                    value={editTypeId ?? ""}
                    style={
                      activeEditType
                        ? {
                            backgroundColor: hexToRgba(activeEditType.colorHex, 0.14),
                            borderColor: hexToRgba(activeEditType.colorHex, 0.45),
                            color: activeEditType.colorHex,
                            fontWeight: 600,
                          }
                        : undefined
                    }
                    onChange={(e) => setEditTypeId(e.target.value || null)}
                  >
                    <option value="">Without Type</option>
                    {entryTypes.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.symbol} {tp.name}
                      </option>
                    ))}
                  </select>
                </>
              );
            })()}
          </div>

          <textarea
            className="form-input"
            style={{ minHeight: "72px", padding: "8px", height: "auto" }}
            value={editBody}
            onChange={(e) => setEditBody(e.target.value)}
          />

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={onCancelEdit}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-gold"
              disabled={saving}
            >
              Save Changes
            </button>
          </div>
        </form>
      ) : (
        entry.bodyMarkdown.trim().length > 0 && (
          <div className="entry-body-content">
            {renderEntryBodyNodes(
              entry.bodyMarkdown,
              onNavigateCategoryName,
              onSelectTopic,
            )}
          </div>
        )
      )}

      {imageAtts.length > 0 && (
        <div className="entry-media-grid">
          {imageAtts.map((att) => {
            const gIdx = lightboxGallery.findIndex((g) => g.id === att.id);
            return (
              <button
                key={att.id}
                type="button"
                className="entry-media-thumb-btn"
                title={`${att.originalFileName} · Click to inspect full resolution`}
                onClick={() => openLightbox(lightboxGallery, Math.max(0, gIdx))}
                onContextMenu={(e) => handleAttachmentContextMenu(e, att, gIdx)}
              >
                <img
                  src={toLocalAssetUrl(att.storedVaultPath)}
                  alt={att.originalFileName}
                  className="entry-media-thumb-img"
                  loading="lazy"
                />
                <span className="entry-media-caption">
                  <span className="entry-media-caption-name">
                    {att.originalFileName}
                  </span>
                  <span className="tabular-nums">
                    {formatBytesCompact(att.byteSize)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {videoAtts.length > 0 && (
        <div className="entry-video-list">
          {videoAtts.map((att) => {
            const gIdx = lightboxGallery.findIndex((g) => g.id === att.id);
            return (
              <div
                key={att.id}
                className="entry-video-card"
                onContextMenu={(e) => handleAttachmentContextMenu(e, att, gIdx)}
              >
                <video
                  src={toLocalAssetUrl(att.storedVaultPath)}
                  className="entry-video-player"
                  controls
                  preload="metadata"
                  playsInline
                />
                <div className="entry-video-bar">
                  <span
                    style={{
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      maxWidth: "250px",
                    }}
                  >
                    {att.originalFileName} · {formatBytesCompact(att.byteSize)}
                  </span>
                  <div style={{ display: "inline-flex", gap: "4px" }}>
                    <button
                      type="button"
                      className="icon-action-btn"
                      style={{ width: "22px", height: "22px" }}
                      title="Expand video in viewer"
                      onClick={() =>
                        openLightbox(lightboxGallery, Math.max(0, gIdx))
                      }
                    >
                      <ExternalWindowIcon size={12} />
                    </button>
                    <button
                      type="button"
                      className="icon-action-btn"
                      style={{ width: "22px", height: "22px" }}
                      title="Reveal video in Windows Explorer"
                      onClick={() => onRevealAttachment(att.storedVaultPath)}
                    >
                      <FolderVaultIcon size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {audioAtts.length > 0 && (
        <div className="entry-audio-list">
          {audioAtts.map((att) => (
            <div
              key={att.id}
              className="entry-audio-card"
              onContextMenu={(e) => handleAttachmentContextMenu(e, att, -1)}
            >
              <span
                style={{
                  fontSize: "11.5px",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  maxWidth: "160px",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {att.originalFileName}
              </span>
              <audio
                src={toLocalAssetUrl(att.storedVaultPath)}
                className="entry-audio-player"
                controls
                preload="metadata"
              />
              <button
                type="button"
                className="icon-action-btn"
                style={{ width: "22px", height: "22px" }}
                title="Reveal audio file in Windows Explorer"
                onClick={() => onRevealAttachment(att.storedVaultPath)}
              >
                <FolderVaultIcon size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {otherAtts.length > 0 && (
        <div className="entry-attachments-row">
          {otherAtts.map((att) => (
            <button
              key={att.id}
              type="button"
              className="attachment-chip"
              title="Reveal local vault file in Windows Explorer"
              onClick={() => onRevealAttachment(att.storedVaultPath)}
              onContextMenu={(e) => handleAttachmentContextMenu(e, att, -1)}
            >
              <PaperclipIcon size={12} />
              <span>{att.originalFileName}</span>
              <span className="tabular-nums" style={{ color: "var(--text-muted)" }}>
                ({formatBytesCompact(att.byteSize)})
              </span>
            </button>
          ))}
        </div>
      )}
    </article>
  );
};

function renderEntryBodyNodes(
  markdown: string,
  onNavigateCategoryName: (name: string) => void,
  onSelectTopic: (topic: string) => void,
): React.ReactNode[] {
  const blocks: React.ReactNode[] = [];
  const fenceRegex = /(```[\s\S]*?```|~~~[\s\S]*?~~~)/g;
  const parts = markdown.split(fenceRegex);

  parts.forEach((part, bIdx) => {
    if (
      (part.startsWith("```") && part.endsWith("```") && part.length >= 6) ||
      (part.startsWith("~~~") && part.endsWith("~~~") && part.length >= 6)
    ) {
      const lines = part.split("\n");
      const codeBody = lines.slice(1, lines.length - 1).join("\n");
      blocks.push(
        <pre key={`fence_${bIdx}`} className="fenced-code-block">
          <code>{codeBody}</code>
        </pre>,
      );
    } else if (part.length > 0) {
      blocks.push(
        <React.Fragment key={`prose_${bIdx}`}>
          {renderInlineTokens(
            part,
            `p_${bIdx}`,
            onNavigateCategoryName,
            onSelectTopic,
          )}
        </React.Fragment>,
      );
    }
  });

  return blocks;
}

function renderInlineTokens(
  text: string,
  keyPrefix: string,
  onNavigateCategoryName: (name: string) => void,
  onSelectTopic: (topic: string) => void,
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex =
    /(`[^`\n]+`|\*\*[^*\n]+\*\*|\[\[[^\[\]\n]+\]\]|(?<![A-Za-z0-9_#/&])#[A-Za-z\u00C0-\u024F][A-Za-z0-9_\u00C0-\u024F]{0,63})/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null = tokenRegex.exec(text);
  let seq = 0;

  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code key={`${keyPrefix}_c_${seq}`} className="inline-code-span">
          {token.slice(1, token.length - 1)}
        </code>,
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={`${keyPrefix}_b_${seq}`}>
          {token.slice(2, token.length - 2)}
        </strong>,
      );
    } else if (token.startsWith("[[") && token.endsWith("]]")) {
      const inner = token.slice(2, token.length - 2);
      const [rawTarget, rawAlias] = inner.split("|");
      const targetName = (rawTarget ?? "").trim();
      const label = (rawAlias ?? rawTarget ?? "").trim();
      nodes.push(
        <button
          key={`${keyPrefix}_l_${seq}`}
          type="button"
          className="inline-backlink-chip"
          title={`Open Channel ${targetName}`}
          onClick={() => onNavigateCategoryName(targetName)}
        >
          [[{label}]]
        </button>,
      );
    } else if (token.startsWith("#")) {
      const tag = token.slice(1);
      nodes.push(
        <button
          key={`${keyPrefix}_t_${seq}`}
          type="button"
          className="inline-topic-pill"
          title={`Filter by #${tag}`}
          onClick={() => onSelectTopic(tag)}
        >
          #{tag}
        </button>,
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
    seq += 1;
    match = tokenRegex.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}
