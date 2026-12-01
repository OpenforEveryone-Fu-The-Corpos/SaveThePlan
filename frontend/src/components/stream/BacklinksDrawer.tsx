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
import { useProjectStore } from "../../stores/useProjectStore";
import { useStreamStore } from "../../stores/useStreamStore";
import { CloseIcon } from "../icons/LocalIcons";

export const BacklinksDrawer: React.FC = () => {
  const backlinks = useStreamStore((s) => s.backlinks);
  const closeSideDrawer = useStreamStore((s) => s.closeSideDrawer);
  const selectCategory = useProjectStore((s) => s.selectCategory);

  return (
    <aside className="side-drawer" aria-label="Incoming Backlinks">
      <div className="side-drawer-header">
        <span>Backlinks ({backlinks.length})</span>
        <button
          type="button"
          className="icon-action-btn"
          aria-label="Close Backlinks"
          onClick={closeSideDrawer}
        >
          <CloseIcon size={15} />
        </button>
      </div>

      <div className="side-drawer-body">
        {backlinks.length === 0 ? (
          <p className="form-helper">
            No incoming [[Category]] mentions yet. Mention this category from any
            other channel to create an automatic backlink.
          </p>
        ) : (
          backlinks.map((link) => (
            <button
              key={link.id}
              type="button"
              className="drawer-card"
              onClick={() => selectCategory(link.sourceCategoryId)}
            >
              <div
                style={{
                  fontSize: "11.5px",
                  fontWeight: 700,
                  color: "var(--accent)",
                  marginBottom: "4px",
                }}
              >
                From # {link.sourceCategoryName ?? "Category"}
              </div>
              <div style={{ fontSize: "12.5px", color: "var(--text-secondary)" }}>
                {link.sourceEntryExcerpt ?? ""}
              </div>
            </button>
          ))
        )}
      </div>
    </aside>
  );
};
