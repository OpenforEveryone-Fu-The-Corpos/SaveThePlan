// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import { create } from "zustand";
import { extractErrorMessage, tauriClient } from "../ipc/tauriClient";
import type {
  AmbientSeedSummary,
  SecuritySettings,
  SentinelEndpointRecord,
} from "../types/security";

interface SecurityStoreState {
  securitySettings: SecuritySettings | null;
  sentinelNodes: SentinelEndpointRecord[];
  lastSeedSummary: AmbientSeedSummary | null;
  isSecurityModalOpen: boolean;
  securityError: string | null;

  initializeSecurity: () => Promise<SecuritySettings | null>;
  refreshSecuritySettings: () => Promise<SecuritySettings | null>;
  openSecurityModal: () => Promise<void>;
  closeSecurityModal: () => void;

  toggleScreenProtection: (enabled: boolean) => Promise<void>;
  /* The App Password Lock only hides the UI; files and the database on disk stay unencrypted */
  setAppPassword: (currentPassword: string | null, newPassword: string) => Promise<void>;
  removeAppPassword: (currentPassword: string) => Promise<void>;
  /* Rejects with the backend text, including the wait after repeated wrong passwords */
  unlockApp: (password: string) => Promise<SecuritySettings>;
  lockAppNow: () => Promise<void>;

  /* Synthetic decoy data: two fictional archived demo projects plus fake cache log files */
  applyAmbientSeed: () => Promise<AmbientSeedSummary>;
  removeAmbientSeed: () => Promise<void>;

  /* Decoy AI agent workspaces: fake files written into an empty folder; no agent or process runs */
  deploySentinelNode: (label: string, targetPath: string) => Promise<SentinelEndpointRecord>;
  refreshSentinelNode: (targetPath: string) => Promise<void>;
  /* Resolves to a notice when only the list entry could be removed, otherwise to null */
  removeSentinelNode: (targetPath: string) => Promise<string | null>;
}

export const useSecurityStore = create<SecurityStoreState>()((set) => ({
  securitySettings: null,
  sentinelNodes: [],
  lastSeedSummary: null,
  isSecurityModalOpen: false,
  securityError: null,

  initializeSecurity: async () => {
    try {
      const securitySettings = await tauriClient.getSecuritySettings();
      let sentinelNodes: SentinelEndpointRecord[] = [];
      if (!securitySettings.isAppLocked) {
        sentinelNodes = await tauriClient.listSentinelNodes();
      }
      set({ securitySettings, sentinelNodes, securityError: null });
      return securitySettings;
    } catch (err) {
      set({ securityError: extractErrorMessage(err) });
      return null;
    }
  },

  refreshSecuritySettings: async () => {
    try {
      const securitySettings = await tauriClient.getSecuritySettings();
      set({ securitySettings });
      return securitySettings;
    } catch {
      return null;
    }
  },

  openSecurityModal: async () => {
    set({ isSecurityModalOpen: true, securityError: null });
    try {
      const securitySettings = await tauriClient.getSecuritySettings();
      const sentinelNodes = securitySettings.isAppLocked
        ? []
        : await tauriClient.listSentinelNodes();
      set({ securitySettings, sentinelNodes });
    } catch (err) {
      set({ securityError: extractErrorMessage(err) });
    }
  },

  closeSecurityModal: () => set({ isSecurityModalOpen: false }),

  toggleScreenProtection: async (enabled: boolean) => {
    try {
      const securitySettings = await tauriClient.setScreenCaptureProtection(enabled);
      set({ securitySettings, securityError: null });
    } catch (err) {
      set({ securityError: extractErrorMessage(err) });
    }
  },

  setAppPassword: async (currentPassword: string | null, newPassword: string) => {
    const securitySettings = await tauriClient.setAppPassword(
      currentPassword,
      newPassword,
    );
    set({ securitySettings, securityError: null });
  },

  removeAppPassword: async (currentPassword: string) => {
    const securitySettings = await tauriClient.removeAppPassword(currentPassword);
    set({ securitySettings, securityError: null });
  },

  unlockApp: async (password: string) => {
    const securitySettings = await tauriClient.unlockApp(password);
    const sentinelNodes = await tauriClient.listSentinelNodes();
    set({ securitySettings, sentinelNodes, securityError: null });
    return securitySettings;
  },

  lockAppNow: async () => {
    try {
      const securitySettings = await tauriClient.lockAppNow();
      set({
        securitySettings,
        isSecurityModalOpen: false,
        securityError: null,
      });
    } catch (err) {
      set({ securityError: extractErrorMessage(err) });
    }
  },

  applyAmbientSeed: async () => {
    const summary = await tauriClient.applyAmbientWorkspaceSeed();
    const securitySettings = await tauriClient.getSecuritySettings();
    set({
      lastSeedSummary: summary,
      securitySettings,
      securityError: null,
    });
    return summary;
  },

  removeAmbientSeed: async () => {
    const securitySettings = await tauriClient.removeAmbientWorkspaceSeed();
    set({
      lastSeedSummary: null,
      securitySettings,
      securityError: null,
    });
  },

  deploySentinelNode: async (label: string, targetPath: string) => {
    const created = await tauriClient.deploySentinelNode(label, targetPath);
    const sentinelNodes = await tauriClient.listSentinelNodes();
    set({ sentinelNodes, securityError: null });
    return created;
  },

  refreshSentinelNode: async (targetPath: string) => {
    await tauriClient.refreshSentinelNode(targetPath);
    const sentinelNodes = await tauriClient.listSentinelNodes();
    set({ sentinelNodes, securityError: null });
  },

  removeSentinelNode: async (targetPath: string) => {
    const notice = await tauriClient.removeSentinelNode(targetPath);
    const sentinelNodes = await tauriClient.listSentinelNodes();
    set({ sentinelNodes, securityError: null });
    return notice ?? null;
  },
}));
