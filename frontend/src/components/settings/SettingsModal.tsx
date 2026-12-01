// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React, { useEffect, useRef, useState } from "react";
import { useBackupStore } from "../../stores/useBackupStore";
import { useDeleteConfirmStore } from "../../stores/useDeleteConfirmStore";
import { useProjectStore } from "../../stores/useProjectStore";
import { useSecurityStore } from "../../stores/useSecurityStore";
import { useSettingsStore } from "../../stores/useSettingsStore";
import { useThemeStore } from "../../stores/useThemeStore";
import {
  AlertTriangleIcon,
  BackupDriveIcon,
  CloseIcon,
  FolderVaultIcon,
  PaletteIcon,
  SettingsGearIcon,
  ShieldLockIcon,
} from "../icons/LocalIcons";

const STUDIO_WEBSITE_URL = "https://www.dllusion.com";
const STUDIO_YOUTUBE_URL =
  "https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg";
const STUDIO_GITHUB_URL =
  "https://github.com/OpenforEveryone-Fu-The-Corpos/SaveThePlan";

export const SettingsModal: React.FC = () => {
  const isOpen = useSettingsStore((s) => s.isSettingsOpen);
  const closeSettings = useSettingsStore((s) => s.closeSettings);

  const vaultStatus = useProjectStore((s) => s.vaultStatus);
  const openVaultInExplorer = useProjectStore((s) => s.openVaultInExplorer);
  const themeSettings = useThemeStore((s) => s.settings);
  const updateThemeSettings = useThemeStore((s) => s.updateThemeSettings);
  const openThemeStudio = useThemeStore((s) => s.openThemeStudio);
  const openBackupModal = useBackupStore((s) => s.openBackupModal);
  const openSecurityModal = useSecurityStore((s) => s.openSecurityModal);

  const suppressDeleteWarnings = useDeleteConfirmStore(
    (s) => s.suppressForSession,
  );
  const setSuppressDeleteWarnings = useDeleteConfirmStore(
    (s) => s.setSuppressForSession,
  );

  const [copiedLink, setCopiedLink] = useState<
    "youtube" | "github" | "website" | null
  >(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const copyStudioUrl = async (
    kind: "youtube" | "github" | "website",
    url: string,
  ): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(kind);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedLink(null);
        copyTimerRef.current = null;
      }, 1800);
    } catch {
      /* Clipboard unavailable in restricted context */
    }
  };

  if (!isOpen) {
    return null;
  }

  const handleToggleCategoryColorTheme = () => {
    void updateThemeSettings({
      ...themeSettings,
      categoryColorThemeEnabled: !themeSettings.categoryColorThemeEnabled,
    });
  };

  return (
    <div className="modal-backdrop" onClick={closeSettings}>
      <div
        className="modal-card"
        style={{ maxWidth: "490px" }}
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <SettingsGearIcon size={15} />
            <h2 className="modal-title">Settings</h2>
          </div>

          <button
            type="button"
            className="icon-action-btn"
            aria-label="Close Settings"
            onClick={closeSettings}
          >
            <CloseIcon size={15} />
          </button>
        </div>

        <div className="modal-body" style={{ gap: "10px" }}>
          <div className="surface-panel">
            <div className="surface-panel-body" style={{ gap: "10px", padding: "10px 12px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                  <span style={{ marginTop: "2px", color: "var(--accent)" }}>
                    <PaletteIcon size={15} />
                  </span>
                  <div>
                    <div style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--text-primary)" }}>
                      Category &amp; Channel Color Themes
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", lineHeight: 1.35 }}>
                      Automatically tint workspace surfaces, gradients, and accents with the selected category or channel color (Default: On)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={themeSettings.categoryColorThemeEnabled}
                  className={`fluent-switch ${themeSettings.categoryColorThemeEnabled ? "is-on" : ""}`}
                  onClick={handleToggleCategoryColorTheme}
                >
                  <span className="fluent-switch-thumb" />
                </button>
              </div>

              <div style={{ height: "1px", backgroundColor: "var(--border-subtle)" }} />

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                  <span
                    style={{
                      marginTop: "2px",
                      color: suppressDeleteWarnings ? "var(--warning)" : "var(--accent)",
                    }}
                  >
                    <AlertTriangleIcon size={15} />
                  </span>
                  <div>
                    <div style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--text-primary)" }}>
                      Delete Confirmation Warnings
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", lineHeight: 1.35 }}>
                      {suppressDeleteWarnings
                        ? "Muted for this session — click switch to ask before deletions again"
                        : "Always ask before deleting servers, categories, channels, tasks, or entries"}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!suppressDeleteWarnings}
                  className={`fluent-switch ${!suppressDeleteWarnings ? "is-on" : ""}`}
                  onClick={() => setSuppressDeleteWarnings(!suppressDeleteWarnings)}
                >
                  <span className="fluent-switch-thumb" />
                </button>
              </div>
            </div>
          </div>

          <div className="surface-panel">
            <div className="surface-panel-body" style={{ gap: "8px", padding: "10px 12px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <PaletteIcon size={15} />
                  <div>
                    <div style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--text-primary)" }}>
                      Server &amp; Global Appearance Studio
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                      Per-server designs, 20 palettes, corners, gradients, and text size
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ height: "26px", padding: "0 10px" }}
                  onClick={() => {
                    closeSettings();
                    openThemeStudio("project");
                  }}
                >
                  Open
                </button>
              </div>

              <div style={{ height: "1px", backgroundColor: "var(--border-subtle)" }} />

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <BackupDriveIcon size={15} />
                  <div>
                    <div style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--text-primary)" }}>
                      Multi Path Backups and Vault
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                      BLAKE3 verified snapshots and portable vault relocation
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ height: "26px", padding: "0 10px" }}
                  onClick={() => {
                    closeSettings();
                    void openBackupModal();
                  }}
                >
                  Open
                </button>
              </div>

              <div style={{ height: "1px", backgroundColor: "var(--border-subtle)" }} />

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <ShieldLockIcon size={15} />
                  <div>
                    <div style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--text-primary)" }}>
                      Workspace Lock and Privacy
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                      Password lock (no disk encryption), window shield, and decoy data
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ height: "26px", padding: "0 10px" }}
                  onClick={() => {
                    closeSettings();
                    void openSecurityModal();
                  }}
                >
                  Open
                </button>
              </div>
            </div>
          </div>

          <div className="surface-panel">
            <div className="surface-panel-body" style={{ gap: "6px", padding: "10px 12px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                }}
              >
                <span style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--text-secondary)" }}>
                  Active Local Vault
                </span>
                <button
                  type="button"
                  className="composer-mini-btn"
                  style={{ height: "22px", fontSize: "11px" }}
                  onClick={() => {
                    void openVaultInExplorer();
                  }}
                >
                  <FolderVaultIcon size={12} />
                  <span>Explorer</span>
                </button>
              </div>
              <div
                style={{
                  fontSize: "11px",
                  fontFamily: "var(--font-mono)",
                  color: "var(--text-muted)",
                  wordBreak: "break-all",
                }}
              >
                {vaultStatus?.activeVaultDir ?? "Local Vault"}
              </div>
            </div>
          </div>

          <div className="surface-panel">
            <div className="surface-panel-body" style={{ gap: "7px", padding: "10px 12px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "3px 9px",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: "#0E1016",
                    border: "1px solid #2C3140",
                  }}
                  aria-label="Studio DLLusion founded by .keng"
                >
                  <span
                    style={{
                      fontSize: "9.5px",
                      fontFamily: "var(--font-mono)",
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      color: "#9FA6B5",
                    }}
                  >
                    STUDIO
                  </span>
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 900,
                      letterSpacing: "-0.01em",
                    }}
                  >
                    <span style={{ color: "#FFFFFF" }}>DLL</span>
                    <span style={{ color: "#FF2A32" }}>usion</span>
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontFamily: "var(--font-mono)",
                      fontWeight: 700,
                      color: "#D5DAE3",
                    }}
                  >
                    · .keng
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="composer-mini-btn"
                    style={{ height: "22px", fontSize: "11px" }}
                    title={STUDIO_WEBSITE_URL}
                    onClick={() => {
                      void copyStudioUrl("website", STUDIO_WEBSITE_URL);
                    }}
                  >
                    <span>
                      {copiedLink === "website" ? "Copied Website" : "Copy Website"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="composer-mini-btn"
                    style={{ height: "22px", fontSize: "11px" }}
                    title={STUDIO_YOUTUBE_URL}
                    onClick={() => {
                      void copyStudioUrl("youtube", STUDIO_YOUTUBE_URL);
                    }}
                  >
                    <span>
                      {copiedLink === "youtube" ? "Copied YouTube" : "Copy YouTube"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="composer-mini-btn"
                    style={{ height: "22px", fontSize: "11px" }}
                    title={STUDIO_GITHUB_URL}
                    onClick={() => {
                      void copyStudioUrl("github", STUDIO_GITHUB_URL);
                    }}
                  >
                    <span>
                      {copiedLink === "github" ? "Copied GitHub" : "Copy GitHub"}
                    </span>
                  </button>
                </div>
              </div>

              <div style={{ fontSize: "11px", color: "var(--text-muted)", lineHeight: 1.45 }}>
                Free for everyone, never for corporate profit · www.dllusion.com · PolyForm Noncommercial 1.0.0 · © 2026{" "}
                <strong style={{ color: "var(--text-secondary)" }}>DLLusion / .keng</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn-secondary"
            style={{ height: "28px" }}
            onClick={closeSettings}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
