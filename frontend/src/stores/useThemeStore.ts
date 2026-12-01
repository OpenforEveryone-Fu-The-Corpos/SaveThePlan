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
import { applyThemeVariables } from "../theme/applyThemeVariables";
import {
  DEFAULT_THEME_PRESET,
  DEFAULT_THEME_SETTINGS,
} from "../theme/colorPresets";
import type {
  ThemePreset,
  ThemeSettings,
  UpdateThemeSettingsInput,
} from "../types/appearance";

interface ThemeStoreState {
  presets: ThemePreset[];
  settings: ThemeSettings;
  isStudioOpen: boolean;
  themeError: string | null;

  initializeTheme: () => Promise<void>;
  openThemeStudio: () => void;
  closeThemeStudio: () => void;
  updateThemeSettings: (input: UpdateThemeSettingsInput) => Promise<void>;
}

export const useThemeStore = create<ThemeStoreState>()((set, get) => ({
  presets: [DEFAULT_THEME_PRESET],
  settings: DEFAULT_THEME_SETTINGS,
  isStudioOpen: false,
  themeError: null,

  initializeTheme: async () => {
    applyThemeVariables([DEFAULT_THEME_PRESET], DEFAULT_THEME_SETTINGS);
    try {
      const bundle = await tauriClient.getThemeStudioBundle();
      applyThemeVariables(bundle.presets, bundle.settings);
      set({
        presets: bundle.presets,
        settings: bundle.settings,
        themeError: null,
      });
    } catch (err) {
      set({ themeError: extractErrorMessage(err) });
    }
  },

  openThemeStudio: () => set({ isStudioOpen: true, themeError: null }),
  closeThemeStudio: () => set({ isStudioOpen: false }),

  updateThemeSettings: async (input: UpdateThemeSettingsInput) => {
    try {
      const saved = await tauriClient.updateThemeSettings(input);
      applyThemeVariables(get().presets, saved);
      set({ settings: saved, themeError: null });
    } catch (err) {
      set({ themeError: extractErrorMessage(err) });
    }
  },
}));
