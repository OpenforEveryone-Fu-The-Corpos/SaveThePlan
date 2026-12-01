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
import { useStreamStore } from "../../stores/useStreamStore";
import { CloseIcon, PinIcon } from "../icons/LocalIcons";

export const PinnedEntriesDrawer: React.FC = () => {
  const pinnedEntries = useStreamStore((s) => s.pinnedEntries);
  const togglePinEntry = useStreamStore((s) => s.togglePinEntry);
  const closeSideDrawer = useStreamStore((s) => s.closeSideDrawer);

  return (
    <aside className="side-drawer" aria-label="Pinned Entries">
      <div className="side-drawer-header">
        <span>Pinned ({pinnedEntries.length})</span>
        <button
          type="button"
          className="icon-action-btn"
          aria-label="Close Pinned"
          onClick={closeSideDrawer}
        >
          <CloseIcon size={15} />
        </button>
      </div>

      <div className="side-drawer-body">
        {pinnedEntries.length === 0 ? (
          <p className="form-helper">
            No pinned entries in this category yet. Click the pin icon on any
            entry to keep key decisions handy.
          </p>
        ) : (
          pinnedEntries.map((entry) => (
            <div key={entry.id} className="drawer-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "6px",
                }}
              >
                <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                  {new Date(entry.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
                <button
                  type="button"
                  className="icon-action-btn is-pinned"
                  title="Unpin Entry"
                  onClick={() => {
                    void togglePinEntry(entry);
                  }}
                >
                  <PinIcon size={13} />
                </button>
              </div>
              <div
                style={{
                  fontSize: "12.5px",
                  color: "var(--text-primary)",
                  whiteSpace: "pre-wrap",
                }}
              >
                {entry.bodyMarkdown}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
