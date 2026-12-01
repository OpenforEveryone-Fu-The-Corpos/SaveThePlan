// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import React, { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useI18n } from "../../i18n";
import { tauriClient } from "../../ipc/tauriClient";
import { useProjectStore } from "../../stores/useProjectStore";
import { useSearchStore } from "../../stores/useSearchStore";
import { useSecurityStore } from "../../stores/useSecurityStore";
import {
  CloseIcon,
  ExternalWindowIcon,
  HistoryIcon,
  LockClosedIcon,
  MaximizeWindowIcon,
  MinimizeWindowIcon,
  RestoreWindowIcon,
  SearchIcon,
} from "../icons/LocalIcons";

interface WindowTopBarProps {
  isProjectPlanWindow: boolean;
  isAppLocked: boolean;
}

export const WindowTopBar: React.FC<WindowTopBarProps> = ({
  isProjectPlanWindow,
  isAppLocked,
}) => {
  const { t } = useI18n();
  const projects = useProjectStore((s) => s.projects);
  const activeProjectId = useProjectStore((s) => s.activeProjectId);
  const selectProject = useProjectStore((s) => s.selectProject);
  const openProjectPlanWindow = useProjectStore((s) => s.openProjectPlanWindow);
  const openSearchModal = useSearchStore((s) => s.openSearchModal);

  const securitySettings = useSecurityStore((s) => s.securitySettings);
  const lockAppNow = useSecurityStore((s) => s.lockAppNow);

  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const appWindow = getCurrentWindow();
    let unlistenResize: (() => void) | null = null;

    const syncMaximized = async () => {
      try {
        const max = await appWindow.isMaximized();
        setIsMaximized(max);
      } catch {
        /* Ignore outside Tauri shell */
      }
    };

    void syncMaximized();
    void appWindow
      .onResized(() => {
        void syncMaximized();
      })
      .then((fn) => {
        unlistenResize = fn;
      });

    return () => {
      if (unlistenResize) {
        unlistenResize();
      }
    };
  }, []);

  const handleMinimize = () => {
    void getCurrentWindow().minimize();
  };

  const handleToggleMaximize = async () => {
    const win = getCurrentWindow();
    await win.toggleMaximize();
    const max = await win.isMaximized();
    setIsMaximized(max);
  };

  const handleClose = () => {
    void tauriClient.closeCurrentWindow().catch(() => {
      void getCurrentWindow().destroy();
    });
  };

  const canLockNow =
    !isAppLocked && Boolean(securitySettings?.passwordLockEnabled);

  return (
    <header className="app-topbar" data-tauri-drag-region>
      <div className="topbar-brand" data-tauri-drag-region>
        <span className="topbar-badge-s" data-tauri-drag-region>
          S
        </span>
        <span className="topbar-title" data-tauri-drag-region>
          {isProjectPlanWindow ? t("topbar.planWindowTitle") : "SaveThePlan"}
        </span>
      </div>

      <div className="topbar-right-cluster">
        {!isAppLocked && (
          <div className="topbar-actions">
            {isProjectPlanWindow ? (
              projects.length > 0 && (
                <select
                  className="topbar-project-select"
                  aria-label={t("topbar.activeProjectPlan")}
                  value={activeProjectId ?? ""}
                  onChange={(e) => {
                    if (e.target.value) {
                      void selectProject(e.target.value);
                    }
                  }}
                >
                  {projects.map((proj) => (
                    <option key={proj.id} value={proj.id}>
                      {proj.name}
                    </option>
                  ))}
                </select>
              )
            ) : (
              <>
                {activeProjectId && (
                  <button
                    type="button"
                    className="topbar-btn"
                    title={t("topbar.planWindowTooltip")}
                    onClick={() => {
                      void openProjectPlanWindow(activeProjectId);
                    }}
                  >
                    <ExternalWindowIcon size={13} />
                    <span>{t("topbar.planWindowBtn")}</span>
                  </button>
                )}

                <button
                  type="button"
                  className="topbar-btn"
                  onClick={() => openSearchModal("history")}
                >
                  <HistoryIcon size={14} />
                  <span>{t("topbar.history")}</span>
                </button>

                <button
                  type="button"
                  className="topbar-btn"
                  onClick={() => openSearchModal("search")}
                >
                  <SearchIcon size={14} />
                  <span>{t("topbar.searchEverything")}</span>
                  <kbd className="topbar-kbd">Ctrl K</kbd>
                </button>
              </>
            )}

            {canLockNow && (
              <button
                type="button"
                className="topbar-btn"
                title={t("topbar.lockTooltip")}
                onClick={() => {
                  void lockAppNow();
                }}
              >
                <LockClosedIcon size={13} />
                <span>{t("topbar.lockNow")}</span>
              </button>
            )}
          </div>
        )}

        <div className="topbar-window-controls">
          <button
            type="button"
            className="win-ctrl-btn"
            aria-label={t("topbar.minimize")}
            title={t("topbar.minimize")}
            onClick={handleMinimize}
          >
            <MinimizeWindowIcon size={11} />
          </button>

          <button
            type="button"
            className="win-ctrl-btn"
            aria-label={isMaximized ? t("topbar.restore") : t("topbar.maximize")}
            title={isMaximized ? t("topbar.restore") : t("topbar.maximize")}
            onClick={() => {
              void handleToggleMaximize();
            }}
          >
            {isMaximized ? (
              <RestoreWindowIcon size={11} />
            ) : (
              <MaximizeWindowIcon size={11} />
            )}
          </button>

          <button
            type="button"
            className="win-ctrl-btn is-close"
            aria-label={t("topbar.close")}
            title={t("topbar.close")}
            onClick={handleClose}
          >
            <CloseIcon size={13} />
          </button>
        </div>
      </div>
    </header>
  );
};
