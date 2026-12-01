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
import { useDeleteConfirmStore } from "../../stores/useDeleteConfirmStore";
import { useSecurityStore } from "../../stores/useSecurityStore";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  CpuNodeIcon,
  EyeOffShieldIcon,
  FolderVaultIcon,
  LockClosedIcon,
  PlusIcon,
  RefreshIcon,
  ShieldLockIcon,
  TrashIcon,
} from "../icons/LocalIcons";

/* Matches the backend rule for new passwords, counted in Unicode characters */
const MIN_PASSWORD_CHARS = 8;

export const SecurityCenterModal: React.FC = () => {
  const isOpen = useSecurityStore((s) => s.isSecurityModalOpen);
  const securitySettings = useSecurityStore((s) => s.securitySettings);
  const sentinelNodes = useSecurityStore((s) => s.sentinelNodes);
  const lastSeedSummary = useSecurityStore((s) => s.lastSeedSummary);
  const securityError = useSecurityStore((s) => s.securityError);

  const closeSecurityModal = useSecurityStore((s) => s.closeSecurityModal);
  const toggleScreenProtection = useSecurityStore((s) => s.toggleScreenProtection);
  const setAppPassword = useSecurityStore((s) => s.setAppPassword);
  const removeAppPassword = useSecurityStore((s) => s.removeAppPassword);
  const lockAppNow = useSecurityStore((s) => s.lockAppNow);
  const applyAmbientSeed = useSecurityStore((s) => s.applyAmbientSeed);
  const removeAmbientSeed = useSecurityStore((s) => s.removeAmbientSeed);
  const deploySentinelNode = useSecurityStore((s) => s.deploySentinelNode);
  const refreshSentinelNode = useSecurityStore((s) => s.refreshSentinelNode);
  const removeSentinelNode = useSecurityStore((s) => s.removeSentinelNode);
  const requestDeleteConfirm = useDeleteConfirmStore((s) => s.requestDeleteConfirm);

  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdStatusNotice, setPwdStatusNotice] = useState<string | null>(null);

  const [showExternalFolders, setShowExternalFolders] = useState(false);
  const [nodeLabel, setNodeLabel] = useState("");
  const [nodePath, setNodePath] = useState("");
  const [busyAction, setBusyAction] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [nodeNotice, setNodeNotice] = useState<string | null>(null);

  if (!isOpen) {
    return null;
  }

  const isShieldEnabled = Boolean(securitySettings?.screenProtectionEnabled);
  const isLiveProtected = Boolean(securitySettings?.isWindowProtectedLive);
  const isPasswordEnabled = Boolean(securitySettings?.passwordLockEnabled);
  const isAmbientSeedActive = Boolean(securitySettings?.ambientSeedEnabled);

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setPwdStatusNotice(null);

    if (Array.from(newPwd).length < MIN_PASSWORD_CHARS) {
      setLocalError(`New password must be at least ${MIN_PASSWORD_CHARS} characters long`);
      return;
    }
    if (newPwd !== confirmPwd) {
      setLocalError("New password and confirmation do not match");
      return;
    }
    if (isPasswordEnabled && !currentPwd) {
      setLocalError("Enter your current password to update it");
      return;
    }

    setBusyAction(true);
    try {
      await setAppPassword(isPasswordEnabled ? currentPwd : null, newPwd);
      setCurrentPwd("");
      setNewPwd("");
      setConfirmPwd("");
      setPwdStatusNotice(
        isPasswordEnabled
          ? "Workspace password updated with fresh Argon2id salt"
          : "Workspace password lock enabled",
      );
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setBusyAction(false);
    }
  };

  const handleRemovePassword = async () => {
    setLocalError(null);
    setPwdStatusNotice(null);
    if (!currentPwd) {
      setLocalError("Enter your current password to remove the lock");
      return;
    }

    setBusyAction(true);
    try {
      await removeAppPassword(currentPwd);
      setCurrentPwd("");
      setNewPwd("");
      setConfirmPwd("");
      setPwdStatusNotice("Workspace password lock removed");
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setBusyAction(false);
    }
  };

  const handleRunAmbientSeed = async () => {
    setLocalError(null);
    setBusyAction(true);
    try {
      await applyAmbientSeed();
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setBusyAction(false);
    }
  };

  const handleClearAmbientSeed = async () => {
    setLocalError(null);
    setBusyAction(true);
    try {
      await removeAmbientSeed();
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setBusyAction(false);
    }
  };

  const handleRefreshNode = async (targetPath: string) => {
    setLocalError(null);
    setNodeNotice(null);
    setBusyAction(true);
    try {
      await refreshSentinelNode(targetPath);
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setBusyAction(false);
    }
  };

  const handleRemoveNode = async (targetPath: string) => {
    setLocalError(null);
    setNodeNotice(null);
    setBusyAction(true);
    try {
      setNodeNotice(await removeSentinelNode(targetPath));
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setBusyAction(false);
    }
  };

  const handleBrowseNodeFolder = async () => {
    try {
      const chosen = await tauriClient.pickLocalFolder(
        "Select an Empty Folder for the Decoy AI Agent Workspace",
      );
      if (chosen) {
        setNodePath(chosen);
        setLocalError(null);
      }
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    }
  };

  const handleDeployNode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNodeNotice(null);
    const cleanLabel = nodeLabel.trim();
    const cleanPath = nodePath.trim();

    if (!cleanLabel || !cleanPath) {
      setLocalError("Enter a label and choose an empty folder for the decoy workspace");
      return;
    }

    setBusyAction(true);
    try {
      await deploySentinelNode(cleanLabel, cleanPath);
      setNodeLabel("");
      setNodePath("");
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setBusyAction(false);
    }
  };

  const formatTime = (epochMs: number): string =>
    new Date(epochMs).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="modal-backdrop" onClick={closeSecurityModal}>
      <div
        className="modal-card is-xl"
        role="dialog"
        aria-modal="true"
        aria-label="Workspace Lock and Privacy"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <ShieldLockIcon size={18} />
            <h2 className="modal-title">Workspace Lock and Privacy</h2>
          </div>
          <button
            type="button"
            className="icon-action-btn"
            aria-label="Close"
            onClick={closeSecurityModal}
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ gap: "16px" }}>
          {(localError || securityError) && (
            <div className="form-error">{localError ?? securityError}</div>
          )}

          {/* 1. Optional User Configurable App Password Lock */}
          <div className="surface-panel">
            <div className="surface-panel-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <LockClosedIcon size={15} />
                <span className="surface-panel-title">
                  App Password Lock (hides the app, no disk encryption)
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {isPasswordEnabled && (
                  <button
                    type="button"
                    className="composer-mini-btn"
                    onClick={() => {
                      void lockAppNow();
                    }}
                  >
                    <LockClosedIcon size={12} />
                    <span>Lock Now</span>
                  </button>
                )}

                <span
                  className="badge-green-local"
                  style={
                    isPasswordEnabled
                      ? undefined
                      : {
                          backgroundColor: "var(--bg-elevated)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-muted)",
                        }
                  }
                >
                  {isPasswordEnabled ? "PASSWORD LOCK ACTIVE" : "OPTIONAL"}
                </span>
              </div>
            </div>

            <div className="surface-panel-body" style={{ gap: "12px" }}>
              <p className="form-helper" style={{ lineHeight: 1.5 }}>
                Requires your password on startup and whenever you trigger Lock Now. Only a
                salted Argon2id hash of the password is stored, and repeated wrong attempts are
                slowed down with a growing wait.
              </p>

              <div className="form-warning" role="note">
                <strong>Not encryption.</strong> This lock only hides your workspace inside
                SaveThePlan. Notes, attachments, the database and backups stay unencrypted on
                disk. Use BitLocker or EFS to encrypt them.
              </div>

              {pwdStatusNotice && (
                <div
                  style={{
                    fontSize: "12px",
                    color: "var(--success)",
                    fontWeight: 600,
                  }}
                >
                  {pwdStatusNotice}
                </div>
              )}

              <form
                onSubmit={handleSavePassword}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: isPasswordEnabled
                      ? "repeat(3, minmax(0, 1fr))"
                      : "repeat(2, minmax(0, 1fr))",
                    gap: "10px",
                  }}
                >
                  {isPasswordEnabled && (
                    <div className="form-field">
                      <label className="form-label">Current Password</label>
                      <input
                        type="password"
                        className="form-input"
                        placeholder="Current password"
                        value={currentPwd}
                        onChange={(e) => setCurrentPwd(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="form-field">
                    <label className="form-label">
                      {isPasswordEnabled ? "New Password" : "Set Password"}
                    </label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder={`Minimum ${MIN_PASSWORD_CHARS} characters`}
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Confirm Password</label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder="Repeat password"
                      value={confirmPwd}
                      onChange={(e) => setConfirmPwd(e.target.value)}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "8px",
                  }}
                >
                  {isPasswordEnabled && (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={busyAction}
                      style={{ color: "var(--danger)" }}
                      onClick={() => {
                        void handleRemovePassword();
                      }}
                    >
                      Remove Password
                    </button>
                  )}

                  <button
                    type="submit"
                    className="btn-primary-gold"
                    disabled={busyAction}
                  >
                    {isPasswordEnabled ? "Change Password" : "Enable Password Lock"}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* 2. Universal Win32 Window Capture Protection */}
          <div className="surface-panel">
            <div className="surface-panel-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <EyeOffShieldIcon size={16} />
                <span className="surface-panel-title">
                  Window Capture Protection (All Open Windows)
                </span>
              </div>

              <span
                className="badge-green-local"
                style={
                  isLiveProtected
                    ? undefined
                    : {
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-muted)",
                      }
                }
              >
                {isLiveProtected ? "LIVE OS SHIELD ACTIVE" : "STANDARD VISIBILITY"}
              </span>
            </div>

            <div className="surface-panel-body">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "16px",
                }}
              >
                <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                  Applies native Windows compositor exclusion via SetWindowDisplayAffinity across
                  both the main workspace window and any open Project Plan window so screen
                  recorders and capture hooks only receive a black frame.
                </p>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isShieldEnabled}
                  aria-label="Toggle Window Capture Protection"
                  className={`fluent-switch ${isShieldEnabled ? "is-on" : ""}`}
                  onClick={() => {
                    void toggleScreenProtection(!isShieldEnabled);
                  }}
                >
                  <span className="fluent-switch-thumb" />
                </button>
              </div>
            </div>
          </div>

          {/* 3. Ambient Workspace Seed: synthetic decoy projects and fake cache files */}
          <div className="surface-panel">
            <div className="surface-panel-header">
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <FolderVaultIcon size={16} />
                <span className="surface-panel-title">
                  Ambient Workspace Seed (synthetic decoy data)
                </span>
              </div>

              <span
                className="badge-green-local"
                style={
                  isAmbientSeedActive
                    ? undefined
                    : {
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-muted)",
                      }
                }
              >
                {isAmbientSeedActive ? "DECOY DATA PRESENT" : "NO DECOY DATA"}
              </span>
            </div>

            <div className="surface-panel-body" style={{ gap: "12px" }}>
              <p className="form-helper" style={{ lineHeight: 1.5 }}>
                Creates two fictional, archived demo projects with made-up notes and completed
                Project Plan tasks, plus synthetic index-maintenance log files in the app's
                cache folder. None of it reflects real activity. Clear Seeded Archive removes
                exactly these projects and files.
              </p>

              {(lastSeedSummary || securitySettings?.lastAmbientSeedAt) && (
                <div
                  className="tabular-nums"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "10px",
                    fontSize: "11.5px",
                    color: "var(--text-secondary)",
                  }}
                >
                  {lastSeedSummary && (
                    <>
                      <span>{lastSeedSummary.projectsSeeded} fictional projects</span>
                      <span>·</span>
                      <span>{lastSeedSummary.entriesSeeded} made-up notes</span>
                      <span>·</span>
                      <span>{lastSeedSummary.tasksSeeded} completed demo tasks</span>
                      <span>·</span>
                      <span>{lastSeedSummary.footprintFilesWritten} synthetic cache files</span>
                      <span>·</span>
                    </>
                  )}
                  {securitySettings?.lastAmbientSeedAt && (
                    <span>
                      Generated: {formatTime(securitySettings.lastAmbientSeedAt)}
                    </span>
                  )}
                </div>
              )}

              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn-primary-gold"
                  disabled={busyAction}
                  onClick={() => {
                    void handleRunAmbientSeed();
                  }}
                >
                  <RefreshIcon size={14} />
                  <span>
                    {isAmbientSeedActive
                      ? "Refresh Decoy Data"
                      : "Create Decoy Demo Projects"}
                  </span>
                </button>

                {isAmbientSeedActive && (
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={busyAction}
                    onClick={() => {
                      requestDeleteConfirm({
                        title: "Clear Seeded Decoy Archive?",
                        targetName: "Ambient Workspace Seed",
                        description:
                          "Deletes the synthetic decoy demo projects and fake cache log files generated by SaveThePlan. Your real projects remain untouched.",
                        confirmLabel: "Clear Decoy Data",
                        severity: "standard",
                        onConfirm: () => handleClearAmbientSeed(),
                      });
                    }}
                  >
                    <TrashIcon size={13} />
                    <span>Clear Seeded Archive</span>
                  </button>
                )}
              </div>

              <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "10px" }}>
                <button
                  type="button"
                  className="composer-mini-btn"
                  aria-expanded={showExternalFolders}
                  onClick={() => setShowExternalFolders((prev) => !prev)}
                >
                  {showExternalFolders ? (
                    <ChevronDownIcon size={12} />
                  ) : (
                    <ChevronRightIcon size={12} />
                  )}
                  <CpuNodeIcon size={13} />
                  <span>
                    Decoy AI Agent Workspaces ({sentinelNodes.length})
                  </span>
                </button>

                {showExternalFolders && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                      marginTop: "10px",
                    }}
                  >
                    <p className="form-helper" style={{ lineHeight: 1.5 }}>
                      Writes a fake autonomous AI agent workspace into an empty folder you
                      choose: a lock file with a random fake process ID, a config naming a named
                      pipe that is never created, synthetic SQLite stores, and fabricated log
                      lines. No agent, process, pipe, or model runs. Removing a decoy workspace
                      deletes only the files SaveThePlan generated.
                    </p>

                    {nodeNotice && (
                      <div
                        role="status"
                        style={{
                          fontSize: "12px",
                          lineHeight: 1.5,
                          color: "var(--text-secondary)",
                          padding: "8px 10px",
                          borderRadius: "var(--radius-md)",
                          border: "1px solid var(--border-subtle)",
                        }}
                      >
                        {nodeNotice}
                      </div>
                    )}

                    <form
                      onSubmit={handleDeployNode}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                        padding: "12px",
                        borderRadius: "var(--radius-md)",
                        backgroundColor: "var(--bg-elevated)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1.6fr",
                          gap: "10px",
                        }}
                      >
                        <div className="form-field">
                          <label className="form-label">Decoy Workspace Label</label>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Decoy agent workspace"
                            aria-label="Decoy workspace label"
                            value={nodeLabel}
                            onChange={(e) => setNodeLabel(e.target.value)}
                          />
                        </div>

                        <div className="form-field">
                          <label className="form-label">
                            Empty Folder for the Fake Files
                          </label>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <input
                              type="text"
                              className="form-input"
                              style={{ flex: 1 }}
                              placeholder="C:\Users\Public\DecoyAgentWorkspace"
                              aria-label="Empty folder for the decoy workspace files"
                              value={nodePath}
                              onChange={(e) => setNodePath(e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() => {
                                void handleBrowseNodeFolder();
                              }}
                            >
                              Browse
                            </button>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button
                          type="submit"
                          className="btn-secondary"
                          disabled={busyAction}
                        >
                          <PlusIcon size={14} />
                          <span>Create Decoy Workspace</span>
                        </button>
                      </div>
                    </form>

                    {sentinelNodes.map((node) => (
                      <div
                        key={node.nodeId}
                        style={{
                          padding: "10px 12px",
                          borderRadius: "var(--radius-md)",
                          backgroundColor: "var(--bg-elevated)",
                          border: "1px solid var(--border-subtle)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: "8px",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "13px", fontWeight: 700 }}>
                            {node.label}
                          </div>
                          <div
                            style={{
                              fontSize: "11.5px",
                              fontFamily: "var(--font-mono)",
                              color: "var(--text-secondary)",
                            }}
                          >
                            {node.targetPath}
                          </div>
                          <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                            Decoy only · {node.fileCount} fake files generated by SaveThePlan
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            className="composer-mini-btn"
                            disabled={busyAction}
                            aria-label={`Regenerate fake files of decoy workspace ${node.label}`}
                            onClick={() => {
                              void handleRefreshNode(node.targetPath);
                            }}
                          >
                            <RefreshIcon size={12} />
                            <span>Regenerate Fake Files</span>
                          </button>
                          <button
                            type="button"
                            className="composer-mini-btn"
                            disabled={busyAction}
                            style={{ color: "var(--danger)" }}
                            aria-label={`Remove decoy files of ${node.label}`}
                            onClick={() => {
                              requestDeleteConfirm({
                                title: "Remove Decoy Workspace?",
                                targetName: `${node.label} (${node.targetPath})`,
                                description:
                                  "Deletes the synthetic AI agent decoy files generated by SaveThePlan inside this folder.",
                                confirmLabel: "Remove Decoy Files",
                                severity: "standard",
                                onConfirm: () => handleRemoveNode(node.targetPath),
                              });
                            }}
                          >
                            <TrashIcon size={12} />
                            <span>Remove Decoy Files</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn-secondary"
            onClick={closeSecurityModal}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
