// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React, { useState } from "react";
import { extractErrorMessage, tauriClient } from "../../ipc/tauriClient";
import { useBackupStore } from "../../stores/useBackupStore";
import { useDeleteConfirmStore } from "../../stores/useDeleteConfirmStore";
import { useProjectStore } from "../../stores/useProjectStore";
import type { BackupTarget } from "../../types/backup";
import {
  CheckIcon,
  CloseIcon,
  EditIcon,
  FolderVaultIcon,
  PlayIcon,
  PlusIcon,
  RefreshIcon,
  TrashIcon,
} from "../icons/LocalIcons";

export const BackupManagerModal: React.FC = () => {
  const isOpen = useBackupStore((s) => s.isBackupModalOpen);
  const targets = useBackupStore((s) => s.targets);
  const snapshotsByTarget = useBackupStore((s) => s.snapshotsByTarget);
  const isRunningBackup = useBackupStore((s) => s.isRunningBackup);
  const backupError = useBackupStore((s) => s.backupError);

  const closeBackupModal = useBackupStore((s) => s.closeBackupModal);
  const loadSnapshots = useBackupStore((s) => s.loadSnapshots);
  const createTarget = useBackupStore((s) => s.createTarget);
  const updateTarget = useBackupStore((s) => s.updateTarget);
  const deleteTarget = useBackupStore((s) => s.deleteTarget);
  const runTargetNow = useBackupStore((s) => s.runTargetNow);
  const runAllNow = useBackupStore((s) => s.runAllNow);
  const requestDeleteConfirm = useDeleteConfirmStore((s) => s.requestDeleteConfirm);

  const vaultStatus = useProjectStore((s) => s.vaultStatus);
  const openVaultInExplorer = useProjectStore((s) => s.openVaultInExplorer);
  const relocateVaultRoot = useProjectStore((s) => s.relocateVaultRoot);

  const [relocateCandidatePath, setRelocateCandidatePath] = useState("");
  const [relocateBusy, setRelocateBusy] = useState(false);
  const [vaultNotice, setVaultNotice] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<BackupTarget | null>(null);
  const [label, setLabel] = useState("");
  const [targetPath, setTargetPath] = useState("");
  const [intervalMinutes, setIntervalMinutes] = useState("30");
  const [maxSnapshots, setMaxSnapshots] = useState("20");
  const [expandedTargetId, setExpandedTargetId] = useState<string | null>(null);

  if (!isOpen) {
    return null;
  }

  const openNewTargetForm = () => {
    setEditingTarget(null);
    setLabel("");
    setTargetPath("");
    setIntervalMinutes("30");
    setMaxSnapshots("20");
    setLocalError(null);
    setIsFormOpen(true);
  };

  const openEditTargetForm = (target: BackupTarget) => {
    setEditingTarget(target);
    setLabel(target.label);
    setTargetPath(target.targetPath);
    setIntervalMinutes(String(target.intervalMinutes));
    setMaxSnapshots(String(target.maxSnapshots));
    setLocalError(null);
    setIsFormOpen(true);
  };

  const handleBrowseBackupFolder = async () => {
    try {
      const picked = await tauriClient.pickLocalFolder("Select Local Backup Target Folder");
      if (picked) {
        setTargetPath(picked);
      }
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    }
  };

  const handleBrowseVaultRelocation = async () => {
    try {
      const picked = await tauriClient.pickLocalFolder("Select Empty Folder for Local Vault Relocation");
      if (picked) {
        setRelocateCandidatePath(picked);
        setVaultNotice(null);
      }
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    }
  };

  const handleExecuteRelocation = async () => {
    const dest = relocateCandidatePath.trim();
    if (!dest) {
      setLocalError("Choose a destination folder before relocating the Local Vault");
      return;
    }
    setRelocateBusy(true);
    setLocalError(null);
    setVaultNotice(null);
    try {
      await relocateVaultRoot(dest);
      setRelocateCandidatePath("");
      setVaultNotice("Local Vault relocated and SQLite index handles switched cleanly");
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setRelocateBusy(false);
    }
  };

  const handleSubmitTargetForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const cleanLabel = label.trim();
    const cleanPath = targetPath.trim();
    const parsedInterval = Number.parseInt(intervalMinutes, 10);
    const parsedMax = Number.parseInt(maxSnapshots, 10);

    if (!cleanLabel || !cleanPath) {
      setLocalError("Provide both a target label and a local destination folder");
      return;
    }
    if (Number.isNaN(parsedInterval) || parsedInterval < 5 || parsedInterval > 10080) {
      setLocalError("Backup interval must be between 5 and 10080 minutes");
      return;
    }
    if (Number.isNaN(parsedMax) || parsedMax < 1 || parsedMax > 500) {
      setLocalError("Maximum retained snapshots must be between 1 and 500");
      return;
    }

    try {
      if (editingTarget) {
        await updateTarget({
          id: editingTarget.id,
          label: cleanLabel,
          targetPath: cleanPath,
          isEnabled: editingTarget.isEnabled,
          intervalMinutes: parsedInterval,
          maxSnapshots: parsedMax,
        });
      } else {
        await createTarget({
          label: cleanLabel,
          targetPath: cleanPath,
          intervalMinutes: parsedInterval,
          maxSnapshots: parsedMax,
        });
      }
      setIsFormOpen(false);
      setEditingTarget(null);
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    }
  };

  const toggleSnapshotsDrawer = (targetId: string) => {
    if (expandedTargetId === targetId) {
      setExpandedTargetId(null);
    } else {
      setExpandedTargetId(targetId);
      void loadSnapshots(targetId);
    }
  };

  const formatTime = (epochMs: number | null): string => {
    if (!epochMs) {
      return "Never";
    }
    return new Date(epochMs).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="modal-backdrop" onClick={closeBackupModal}>
      <div
        className="modal-card is-xxl"
        role="dialog"
        aria-modal="true"
        aria-label="Multi Path Local Backups"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <h2 className="modal-title">Multi Path Local Backups</h2>
            <span className="badge-green-local">BLAKE3 VERIFIED</span>
          </div>
          <button
            type="button"
            className="icon-action-btn"
            aria-label="Close"
            onClick={closeBackupModal}
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ gap: "18px" }}>
          {(localError || backupError) && (
            <div className="form-error">{localError ?? backupError}</div>
          )}

          <div className="surface-panel">
            <div className="surface-panel-header">
              <span className="surface-panel-title">Active Local Vault Location</span>
              <button
                type="button"
                className="composer-mini-btn"
                onClick={() => {
                  void openVaultInExplorer();
                }}
              >
                <FolderVaultIcon size={14} />
                <span>Open Folder in Explorer</span>
              </button>
            </div>

            <div className="surface-panel-body">
              <div style={{ fontSize: "12.5px", fontFamily: "var(--font-mono)", color: "var(--text-primary)", wordBreak: "break-all" }}>
                {vaultStatus?.activeVaultDir ?? "Initializing local vault..."}
              </div>
              <div className="form-helper">
                Portable SQLite index: {vaultStatus?.sqliteIndexPath ?? ""}
              </div>

              {vaultNotice && (
                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "var(--success)", fontWeight: 600 }}>
                  <CheckIcon size={14} />
                  <span>{vaultNotice}</span>
                </div>
              )}

              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px", marginTop: "4px" }}>
                <input
                  type="text"
                  className="form-input"
                  style={{ flex: 1, minWidth: "240px", height: "34px" }}
                  placeholder="Select an empty local folder on any drive to relocate your Vault..."
                  value={relocateCandidatePath}
                  onChange={(e) => setRelocateCandidatePath(e.target.value)}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ height: "34px" }}
                  onClick={() => {
                    void handleBrowseVaultRelocation();
                  }}
                >
                  Browse Folder
                </button>
                <button
                  type="button"
                  className="btn-primary-gold"
                  style={{ height: "34px" }}
                  disabled={relocateBusy || !relocateCandidatePath.trim()}
                  onClick={() => {
                    void handleExecuteRelocation();
                  }}
                >
                  Relocate Local Vault
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }}>Configured Backup Target Drives and Folders</h3>
              <p className="form-helper">
                Incremental online SQLite snapshots with post write BLAKE3 verification and automatic retention pruning.
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={isRunningBackup || targets.length === 0}
                onClick={() => {
                  void runAllNow();
                }}
              >
                <RefreshIcon size={14} />
                <span>{isRunningBackup ? "Running Snapshots..." : "Backup All Now"}</span>
              </button>

              <button
                type="button"
                className="btn-primary-gold"
                onClick={openNewTargetForm}
              >
                <PlusIcon size={15} />
                <span>Add Backup Target</span>
              </button>
            </div>
          </div>

          {isFormOpen && (
            <form className="surface-panel" onSubmit={handleSubmitTargetForm}>
              <div className="surface-panel-header">
                <span className="surface-panel-title">
                  {editingTarget ? "Edit Backup Target" : "New Local Backup Target"}
                </span>
              </div>
              <div className="surface-panel-body">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: "12px" }}>
                  <div className="form-field">
                    <label className="form-label">Target Label</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="External USB SSD or Drive D"
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Destination Folder</label>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input
                        type="text"
                        className="form-input"
                        style={{ flex: 1 }}
                        placeholder="D:\SaveThePlanBackups"
                        value={targetPath}
                        onChange={(e) => setTargetPath(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          void handleBrowseBackupFolder();
                        }}
                      >
                        Choose
                      </button>
                    </div>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div className="form-field">
                    <label className="form-label">Automatic Interval (minutes, 5 to 10080)</label>
                    <input
                      type="number"
                      min={5}
                      max={10080}
                      className="form-input tabular-nums"
                      value={intervalMinutes}
                      onChange={(e) => setIntervalMinutes(e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Max Snapshots Retained (1 to 500)</label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      className="form-input tabular-nums"
                      value={maxSnapshots}
                      onChange={(e) => setMaxSnapshots(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setIsFormOpen(false);
                      setEditingTarget(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary-gold">
                    {editingTarget ? "Save Target" : "Create Backup Target"}
                  </button>
                </div>
              </div>
            </form>
          )}

          {targets.length === 0 ? (
            <div className="surface-panel">
              <div className="surface-panel-body" style={{ textAlign: "center", padding: "28px 16px" }}>
                <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--text-primary)" }}>
                  No local backup targets configured yet
                </div>
                <p className="form-helper">
                  Add folders across secondary internal drives, USB drives, or local NAS mounts for redundant BLAKE3 verified vault snapshots.
                </p>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {targets.map((target) => {
                const snapshots = snapshotsByTarget[target.id] ?? [];
                const isExpanded = expandedTargetId === target.id;

                return (
                  <div key={target.id} className="surface-panel">
                    <div className="surface-panel-body" style={{ gap: "10px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: "10px",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={target.isEnabled}
                            aria-label={`Toggle ${target.label}`}
                            className={`fluent-switch ${target.isEnabled ? "is-on" : ""}`}
                            onClick={() => {
                              void updateTarget({
                                id: target.id,
                                label: target.label,
                                targetPath: target.targetPath,
                                isEnabled: !target.isEnabled,
                                intervalMinutes: target.intervalMinutes,
                                maxSnapshots: target.maxSnapshots,
                              }).catch((err) => setLocalError(extractErrorMessage(err)));
                            }}
                          >
                            <span className="fluent-switch-thumb" />
                          </button>

                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)" }}>
                                {target.label}
                              </span>
                              <span
                                className="meta-badge"
                                style={{
                                  padding: "1px 7px",
                                  fontSize: "10.5px",
                                  backgroundColor:
                                    target.lastStatus === "verified"
                                      ? "rgba(45, 199, 112, 0.16)"
                                      : target.lastStatus === "failed"
                                        ? "rgba(242, 63, 67, 0.16)"
                                        : "var(--bg-input)",
                                  color:
                                    target.lastStatus === "verified"
                                      ? "var(--success)"
                                      : target.lastStatus === "failed"
                                        ? "var(--danger)"
                                        : "var(--text-secondary)",
                                }}
                              >
                                {target.lastStatus.toUpperCase()}
                              </span>
                            </div>
                            <div style={{ fontSize: "12px", fontFamily: "var(--font-mono)", color: "var(--text-muted)", wordBreak: "break-all" }}>
                              {target.targetPath}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <button
                            type="button"
                            className="composer-mini-btn"
                            disabled={isRunningBackup}
                            onClick={() => {
                              void runTargetNow(target.id);
                            }}
                          >
                            <PlayIcon size={12} />
                            <span>Backup Now</span>
                          </button>

                          <button
                            type="button"
                            className="composer-mini-btn"
                            onClick={() => toggleSnapshotsDrawer(target.id)}
                          >
                            <span>{isExpanded ? "Hide History" : "Snapshots"}</span>
                          </button>

                          <button
                            type="button"
                            className="icon-action-btn"
                            title="Edit Backup Target"
                            onClick={() => openEditTargetForm(target)}
                          >
                            <EditIcon size={14} />
                          </button>

                          <button
                            type="button"
                            className="icon-action-btn is-danger"
                            title="Remove Backup Target"
                            onClick={() => {
                              requestDeleteConfirm({
                                title: "Remove Backup Target?",
                                targetName: `${target.label} (${target.targetPath})`,
                                description:
                                  "Removes this backup target from scheduled snapshots in SaveThePlan. Existing verified snapshots already stored in that folder remain untouched on disk.",
                                confirmLabel: "Remove Target",
                                severity: "standard",
                                onConfirm: () =>
                                  deleteTarget(target.id).catch((err) =>
                                    setLocalError(extractErrorMessage(err)),
                                  ),
                              });
                            }}
                          >
                            <TrashIcon size={14} />
                          </button>
                        </div>
                      </div>

                      <div
                        className="tabular-nums"
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "14px",
                          fontSize: "11.5px",
                          color: "var(--text-muted)",
                        }}
                      >
                        <span>Every {target.intervalMinutes} min</span>
                        <span>·</span>
                        <span>Retains {target.maxSnapshots} snapshots</span>
                        <span>·</span>
                        <span>Last verified: {formatTime(target.lastVerifiedAt)}</span>
                      </div>

                      {target.lastError && (
                        <div className="form-error">{target.lastError}</div>
                      )}

                      {isExpanded && (
                        <div
                          style={{
                            marginTop: "6px",
                            paddingTop: "10px",
                            borderTop: "1px solid var(--border-subtle)",
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                          }}
                        >
                          <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)" }}>
                            Verified Snapshot History
                          </div>
                          {snapshots.length === 0 ? (
                            <div className="form-helper">
                              No snapshots recorded yet for this target. Click Backup Now to create the first verified snapshot.
                            </div>
                          ) : (
                            snapshots.map((snap) => (
                              <div
                                key={snap.id}
                                className="tabular-nums"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  flexWrap: "wrap",
                                  gap: "8px",
                                  padding: "8px 10px",
                                  borderRadius: "var(--radius-sm)",
                                  backgroundColor: "var(--bg-elevated)",
                                  border: "1px solid var(--border-subtle)",
                                  fontSize: "12px",
                                }}
                              >
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  {snap.isHashVerified && (
                                    <span className="badge-green-local" style={{ fontSize: "10px", padding: "1px 6px" }}>
                                      BLAKE3 OK
                                    </span>
                                  )}
                                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600 }}>
                                    {snap.snapshotFolderName}
                                  </span>
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--text-muted)" }}>
                                  <span>
                                    {snap.filesCopiedCount} copied / {snap.filesReusedCount} reused
                                  </span>
                                  <span>·</span>
                                  <span>{formatBytes(snap.totalBytes)}</span>
                                  <span>·</span>
                                  <span style={{ fontFamily: "var(--font-mono)" }}>
                                    {snap.manifestBlake3Hash.slice(0, 12)}...
                                  </span>
                                  <span>·</span>
                                  <span>{formatTime(snap.createdAt)}</span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={closeBackupModal}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
