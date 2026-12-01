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
import { extractErrorMessage } from "../../ipc/tauriClient";
import { useProjectStore } from "../../stores/useProjectStore";
import { useStreamStore } from "../../stores/useStreamStore";
import { hexToRgba } from "../../theme/applyThemeVariables";
import { METADATA_COLOR_CHOICES } from "../../theme/colorPresets";
import { CloseIcon } from "../icons/LocalIcons";

export const MetadataManagerModal: React.FC = () => {
  const modalKind = useStreamStore((s) => s.metadataModalKind);
  const closeMetadataModal = useStreamStore((s) => s.closeMetadataModal);
  const createAndSelectContext = useStreamStore((s) => s.createAndSelectContext);
  const createAndSelectEntryType = useStreamStore(
    (s) => s.createAndSelectEntryType,
  );
  const activeProjectId = useProjectStore((s) => s.activeProjectId);

  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [selectedColorId, setSelectedColorId] = useState("amber");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (modalKind) {
      setName("");
      setSymbol("");
      setSelectedColorId(modalKind === "context" ? "amber" : "teal");
      setLocalError(null);
    }
  }, [modalKind]);

  if (!modalKind) {
    return null;
  }

  const isContext = modalKind === "context";
  const activeColor =
    METADATA_COLOR_CHOICES.find((c) => c.id === selectedColorId) ??
    METADATA_COLOR_CHOICES[0];

  const derivedSymbol = deriveMetadataSymbol(name, symbol);
  const previewLabel = name.trim() || (isContext ? "Architecture" : "Decision");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setLocalError(
        isContext
          ? "Context Name cannot be empty"
          : "Type Name cannot be empty",
      );
      return;
    }

    setIsSubmitting(true);
    setLocalError(null);
    try {
      const finalSymbol = deriveMetadataSymbol(trimmedName, symbol);
      if (isContext) {
        await createAndSelectContext({
          projectId: activeProjectId,
          name: trimmedName,
          symbol: finalSymbol,
          colorPreset: activeColor.id,
          colorHex: activeColor.hex,
        });
      } else {
        await createAndSelectEntryType({
          projectId: activeProjectId,
          name: trimmedName,
          symbol: finalSymbol,
          colorPreset: activeColor.id,
          colorHex: activeColor.hex,
        });
      }
    } catch (err) {
      setLocalError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={closeMetadataModal}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={isContext ? "Create Context" : "Create Type"}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">
            {isContext ? "Create Context" : "Create Type"}
          </h2>
          <button
            type="button"
            className="icon-action-btn"
            aria-label="Close"
            onClick={closeMetadataModal}
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {localError && <div className="form-error">{localError}</div>}

            <div className="form-field">
              <label className="form-label" htmlFor="meta_name_input">
                {isContext ? "Context Name" : "Type Name"}
              </label>
              <input
                id="meta_name_input"
                type="text"
                className="form-input"
                placeholder={isContext ? "Architecture, Client, Sprint" : "Milestone, Decision, Question"}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="meta_symbol_input">
                Symbol (Optional)
              </label>
              <input
                id="meta_symbol_input"
                type="text"
                className="form-input"
                maxLength={4}
                placeholder="Otherwise generated from name"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
              />
            </div>

            <div className="form-field">
              <span className="form-label">Color</span>
              <div className="color-preset-grid">
                {METADATA_COLOR_CHOICES.map((choice) => {
                  const selected = choice.id === selectedColorId;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      className={`color-preset-card ${selected ? "is-selected" : ""}`}
                      onClick={() => setSelectedColorId(choice.id)}
                    >
                      <span
                        className="color-swatch-dot"
                        style={{ backgroundColor: choice.hex }}
                      />
                      <span>{choice.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-field">
              <span className="form-label">Live Preview</span>
              <div className="live-preview-bar">
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  Entry Badge Preview
                </span>
                <span
                  className="meta-badge"
                  style={{
                    backgroundColor: hexToRgba(activeColor.hex, 0.16),
                    borderColor: hexToRgba(activeColor.hex, 0.45),
                    color: activeColor.hex,
                  }}
                >
                  <span>{derivedSymbol}</span>
                  <span>{previewLabel}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={closeMetadataModal}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary-gold"
              disabled={isSubmitting}
            >
              Create and Select
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

function deriveMetadataSymbol(rawName: string, rawSymbol: string): string {
  const cleanSymbol = rawSymbol.trim();
  if (cleanSymbol) {
    return Array.from(cleanSymbol).slice(0, 3).join("");
  }
  const cleanName = rawName.trim();
  for (const ch of cleanName) {
    if (/[A-Za-z0-9\u00C0-\u024F]/.test(ch)) {
      return ch.toUpperCase();
    }
  }
  return "@";
}
