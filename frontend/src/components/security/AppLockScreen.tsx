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
import { extractErrorMessage } from "../../ipc/tauriClient";
import { useSecurityStore } from "../../stores/useSecurityStore";
import { ShieldLockIcon } from "../icons/LocalIcons";

interface AppLockScreenProps {
  onUnlocked: () => void;
}

export const AppLockScreen: React.FC<AppLockScreenProps> = ({ onUnlocked }) => {
  const unlockApp = useSecurityStore((s) => s.unlockApp);

  const [password, setPassword] = useState("");
  const [errorText, setErrorText] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setErrorText("Enter your workspace password");
      return;
    }

    setSubmitting(true);
    setErrorText(null);
    try {
      await unlockApp(password);
      setPassword("");
      onUnlocked();
    } catch (err) {
      setErrorText(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="lock-screen-stage" aria-label="Workspace Locked">
      <div className="lock-card">
        <div className="lock-card-badge">
          <ShieldLockIcon size={22} />
        </div>
        <h1 className="lock-card-title">Workspace Locked</h1>
        <p className="lock-card-desc">
          Enter your local SaveThePlan password to unlock your projects and Project Plan boards.
        </p>
        <p className="form-warning" role="note">
          <strong>Not encryption.</strong> This lock only hides your workspace inside
          SaveThePlan. Notes, attachments, the database and backups stay unencrypted on disk.
          Use BitLocker or EFS to encrypt them.
        </p>

        <form onSubmit={handleSubmit} className="lock-card-form">
          {/* Backend refusals, including the wait after repeated wrong passwords */}
          {errorText && (
            <div className="form-error" role="alert">
              {errorText}
            </div>
          )}

          <input
            type="password"
            className="form-input"
            placeholder="Workspace password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />

          <button
            type="submit"
            className="btn-primary-gold"
            style={{ width: "100%", justifyContent: "center" }}
            disabled={submitting}
          >
            Unlock Workspace
          </button>
        </form>
      </div>
    </main>
  );
};
