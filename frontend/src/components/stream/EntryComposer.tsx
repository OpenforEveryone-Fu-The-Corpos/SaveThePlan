// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React, { useRef, useState } from "react";
import {
  extractErrorMessage,
  tauriClient,
  toLocalAssetUrl,
} from "../../ipc/tauriClient";
import { useContextMenuStore } from "../../stores/useContextMenuStore";
import {
  type LightboxMediaItem,
  useLightboxStore,
} from "../../stores/useLightboxStore";
import { useStreamStore } from "../../stores/useStreamStore";
import {
  classifyLocalMedia,
  extractLeafFileName,
} from "../../utils/mediaClassification";
import {
  CloseIcon,
  FormatTextIcon,
  PaperclipIcon,
  PlayIcon,
  PlusIcon,
  SendIcon,
} from "../icons/LocalIcons";

interface EntryComposerProps {
  projectId: string;
  categoryId: string;
  categoryName: string;
}

export const EntryComposer: React.FC<EntryComposerProps> = ({
  projectId,
  categoryId,
  categoryName,
}) => {
  const contexts = useStreamStore((s) => s.contexts);
  const entryTypes = useStreamStore((s) => s.entryTypes);
  const selectedContextId = useStreamStore((s) => s.selectedContextId);
  const selectedEntryTypeId = useStreamStore((s) => s.selectedEntryTypeId);
  const draftBody = useStreamStore((s) => s.draftBody);
  const stagedFilePaths = useStreamStore((s) => s.stagedFilePaths);

  const setSelectedContextId = useStreamStore((s) => s.setSelectedContextId);
  const setSelectedEntryTypeId = useStreamStore((s) => s.setSelectedEntryTypeId);
  const setDraftBody = useStreamStore((s) => s.setDraftBody);
  const addStagedFilePaths = useStreamStore((s) => s.addStagedFilePaths);
  const removeStagedFilePath = useStreamStore((s) => s.removeStagedFilePath);
  const openMetadataModal = useStreamStore((s) => s.openMetadataModal);
  const sendEntry = useStreamStore((s) => s.sendEntry);

  const openLightbox = useLightboxStore((s) => s.openLightbox);
  const openContextMenu = useContextMenuStore((s) => s.openContextMenu);

  const [showFormatHelper, setShowFormatHelper] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleAttachFiles = async () => {
    try {
      const picked = await tauriClient.pickLocalFiles("Attach Local Media or Files");
      if (picked.length > 0) {
        addStagedFilePaths(picked);
      }
    } catch (err) {
      useStreamStore.setState({ streamError: extractErrorMessage(err) });
    }
  };

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraftBody(`${draftBody}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? draftBody.length;
    const end = el.selectionEnd ?? draftBody.length;
    const updated = `${draftBody.slice(0, start)}${snippet}${draftBody.slice(end)}`;
    setDraftBody(updated);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + snippet.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleSend = async () => {
    if ((!draftBody.trim() && stagedFilePaths.length === 0) || isSending) {
      return;
    }
    setIsSending(true);
    try {
      await sendEntry(projectId, categoryId);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const stagedLightboxItems: LightboxMediaItem[] = stagedFilePaths
    .map((p) => ({
      path: p,
      kind: classifyLocalMedia(p),
    }))
    .filter(
      (item): item is { path: string; kind: "image" | "video" } =>
        item.kind === "image" || item.kind === "video",
    )
    .map((item) => ({
      id: item.path,
      kind: item.kind,
      url: toLocalAssetUrl(item.path),
      fileName: extractLeafFileName(item.path),
      byteSize: null,
      vaultPath: item.path,
    }));

  const placeholderText = `Message #${categoryName} · drop files anywhere · [[Channel]] #Topic`;

  return (
    <div className="composer-shell">
      <div className="composer-box">
        <div className="composer-meta-bar">
          <div className="composer-selectors-left">
            <div className="composer-field-group">
              <label className="composer-field-label" htmlFor="composer_ctx_select">
                CONTEXT
              </label>
              <select
                id="composer_ctx_select"
                className="composer-select"
                value={selectedContextId ?? ""}
                onChange={(e) => setSelectedContextId(e.target.value || null)}
              >
                <option value="">None</option>
                {contexts.map((ctx) => (
                  <option key={ctx.id} value={ctx.id}>
                    {ctx.symbol} {ctx.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="composer-mini-btn"
                title="Create Context"
                onClick={() => openMetadataModal("context")}
              >
                <PlusIcon size={11} />
              </button>
            </div>

            <div className="composer-field-group">
              <label className="composer-field-label" htmlFor="composer_type_select">
                TYPE
              </label>
              <select
                id="composer_type_select"
                className="composer-select"
                value={selectedEntryTypeId ?? ""}
                onChange={(e) => setSelectedEntryTypeId(e.target.value || null)}
              >
                <option value="">None</option>
                {entryTypes.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.symbol} {tp.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="composer-mini-btn"
                title="Create Type"
                onClick={() => openMetadataModal("type")}
              >
                <PlusIcon size={11} />
              </button>
            </div>
          </div>

          <div className="composer-tools-right">
            <button
              type="button"
              className="composer-mini-btn"
              onClick={() => setShowFormatHelper((v) => !v)}
            >
              <FormatTextIcon size={12} />
              <span>Format</span>
            </button>

            <button
              type="button"
              className="composer-mini-btn"
              title="Attach local images, videos, audio, or files"
              onClick={() => {
                void handleAttachFiles();
              }}
            >
              <PaperclipIcon size={12} />
              <span>Attach</span>
            </button>
          </div>
        </div>

        {showFormatHelper && (
          <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="composer-mini-btn"
              onClick={() => insertSnippet("**bold**")}
            >
              Bold
            </button>
            <button
              type="button"
              className="composer-mini-btn"
              onClick={() => insertSnippet("`inline code`")}
            >
              Code
            </button>
            <button
              type="button"
              className="composer-mini-btn"
              onClick={() => insertSnippet("[[Channel]]")}
            >
              [[Backlink]]
            </button>
            <button
              type="button"
              className="composer-mini-btn"
              onClick={() => insertSnippet("#Topic")}
            >
              #Topic
            </button>
          </div>
        )}

        {stagedFilePaths.length > 0 && (
          <div className="composer-staged-files">
            {stagedFilePaths.map((fullPath) => {
              const leaf = extractLeafFileName(fullPath);
              const mediaKind = classifyLocalMedia(fullPath);
              const lightboxIdx = stagedLightboxItems.findIndex(
                (i) => i.id === fullPath,
              );

              return (
                <span
                  key={fullPath}
                  className="staged-file-pill"
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openContextMenu(
                      e.clientX,
                      e.clientY,
                      [
                        ...(lightboxIdx >= 0
                          ? [
                              {
                                id: "preview_staged",
                                label: "Preview Media",
                                onSelect: () =>
                                  openLightbox(stagedLightboxItems, lightboxIdx),
                              },
                            ]
                          : []),
                        {
                          id: "remove_staged",
                          label: "Remove Staged File",
                          danger: true,
                          onSelect: () => removeStagedFilePath(fullPath),
                        },
                      ],
                      leaf,
                    );
                  }}
                >
                  {mediaKind === "image" ? (
                    <img
                      src={toLocalAssetUrl(fullPath)}
                      alt={leaf}
                      className="staged-media-thumb"
                      onClick={() => {
                        if (lightboxIdx >= 0) {
                          openLightbox(stagedLightboxItems, lightboxIdx);
                        }
                      }}
                    />
                  ) : mediaKind === "video" ? (
                    <button
                      type="button"
                      className="icon-action-btn"
                      style={{ width: "22px", height: "22px", color: "var(--accent)" }}
                      title="Preview staged video"
                      onClick={() => {
                        if (lightboxIdx >= 0) {
                          openLightbox(stagedLightboxItems, lightboxIdx);
                        }
                      }}
                    >
                      <PlayIcon size={12} />
                    </button>
                  ) : (
                    <PaperclipIcon size={12} />
                  )}
                  <span style={{ maxWidth: "180px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {leaf}
                  </span>
                  <button
                    type="button"
                    className="icon-action-btn"
                    style={{ width: "18px", height: "18px" }}
                    aria-label="Remove file"
                    onClick={() => removeStagedFilePath(fullPath)}
                  >
                    <CloseIcon size={11} />
                  </button>
                </span>
              );
            })}
          </div>
        )}

        <div className="composer-input-row">
          <textarea
            ref={textareaRef}
            className="composer-textarea"
            placeholder={placeholderText}
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />

          <button
            type="button"
            className="btn-primary-gold"
            disabled={isSending || (!draftBody.trim() && stagedFilePaths.length === 0)}
            onClick={() => {
              void handleSend();
            }}
          >
            <SendIcon size={13} />
            <span>Send</span>
          </button>
        </div>
      </div>
    </div>
  );
};
