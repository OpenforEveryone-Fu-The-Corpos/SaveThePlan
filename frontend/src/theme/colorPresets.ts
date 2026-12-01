// ============================================================================
// A Project by Studio DLLusion (https://www.dllusion.com)
// Required Notice: Copyright (c) 2026 DLLusion (https://www.dllusion.com) / .keng (https://www.youtube.com/channel/UC4IqXVd9iyJKWGw0u-aQWBg)
//
// Created for the free community, against corporate exploitation.
// Studio name "DLLusion", website "www.dllusion.com", author name ".keng"
// and the official YouTube channel link must remain intact and unaltered
// in all copies and derivative works.
// ============================================================================

import type { ThemePreset, ThemeSettings } from "../types/appearance";
import type { MetadataColorChoice } from "../types/stream";

/* Ten selectable color cards for Context and Type creation */
export const METADATA_COLOR_CHOICES: MetadataColorChoice[] = [
  { id: "neutral", label: "Neutral", hex: "#94A3B8" },
  { id: "red", label: "Red", hex: "#EF4444" },
  { id: "orange", label: "Orange", hex: "#F97316" },
  { id: "amber", label: "Amber", hex: "#E5B842" },
  { id: "green", label: "Green", hex: "#22C55E" },
  { id: "teal", label: "Teal", hex: "#14B8A6" },
  { id: "blue", label: "Blue", hex: "#3B82F6" },
  { id: "indigo", label: "Indigo", hex: "#6366F1" },
  { id: "violet", label: "Violet", hex: "#8B5CF6" },
  { id: "pink", label: "Pink", hex: "#EC4899" },
];

export const CUSTOM_ACCENT_SWATCHES: string[] = [
  "#F0B429",
  "#E5B842",
  "#5865F2",
  "#2DC770",
  "#06B6D4",
  "#3B82F6",
  "#8B5CF6",
  "#EC4899",
  "#F43F5E",
  "#F97316",
];

export type PresetFilterCategory = "all" | "dark_oled" | "light_warm" | "vivid_contrast";

export interface PresetCatalogMeta {
  category: Exclude<PresetFilterCategory, "all">;
  description: string;
}

export const PRESET_STUDIO_METADATA: Record<string, PresetCatalogMeta> = {
  discord_ash: {
    category: "dark_oled",
    description: "Crisp charcoal surfaces paired with warm SaveThePlan gold",
  },
  pure_oled_black: {
    category: "dark_oled",
    description: "Zero luminance true black canvas built for OLED displays",
  },
  hc_gold_black: {
    category: "vivid_contrast",
    description: "Maximum legibility pure gold typography on pitch black",
  },
  hc_ice_black: {
    category: "vivid_contrast",
    description: "Sharp glacial cyan contrast over deep black surfaces",
  },
  midnight_slate: {
    category: "dark_oled",
    description: "Calm deep slate blues with sky blue interactive highlights",
  },
  nordic_frost: {
    category: "dark_oled",
    description: "Balanced arctic slate tones inspired by northern twilight",
  },
  tokyo_storm: {
    category: "dark_oled",
    description: "Deep indigo night palette with soft periwinkle accents",
  },
  gruvbox_hearth: {
    category: "light_warm",
    description: "Earthy warm timber charcoal with golden amber highlights",
  },
  dracula_vault: {
    category: "vivid_contrast",
    description: "Classic nocturnal plum surfaces with orchid purple accents",
  },
  emerald_canopy: {
    category: "vivid_contrast",
    description: "Deep forest pine canvas paired with luminous emerald",
  },
  crimson_forge: {
    category: "vivid_contrast",
    description: "Dark obsidian ruby tones with vibrant rose highlights",
  },
  amber_terminal: {
    category: "vivid_contrast",
    description: "Phosphor amber workstation glow on deep bronze black",
  },
  cobalt_command: {
    category: "dark_oled",
    description: "Tactical navy command deck with crisp royal blue focus",
  },
  violet_nebula: {
    category: "vivid_contrast",
    description: "Deep cosmic violet surfaces with bright amethyst accents",
  },
  graphite_mono: {
    category: "dark_oled",
    description: "Distilled neutral studio grays with clean silver contrast",
  },
  copper_espresso: {
    category: "light_warm",
    description: "Roasted espresso dark surfaces with burnished copper warmth",
  },
  oceanic_trench: {
    category: "dark_oled",
    description: "Abyssal marine teal canvas with bright aqua accents",
  },
  sandstone_warm: {
    category: "light_warm",
    description: "Soft natural parchment light mode with warm ochre ink",
  },
  paper_daylight: {
    category: "light_warm",
    description: "Clean daylight editorial white with crisp cobalt accents",
  },
  mint_studio_light: {
    category: "light_warm",
    description: "Airy botanical sage light surfaces with forest green focus",
  },
};

export const DEFAULT_THEME_PRESET: ThemePreset = {
  id: "discord_ash",
  name: "Charcoal Gold Dark",
  sortOrder: 1,
  isHighContrast: false,
  bgRailHex: "#111215",
  bgSidebarHex: "#17181C",
  bgPrimaryHex: "#1D1F24",
  bgElevatedHex: "#252830",
  bgInputHex: "#292C35",
  textPrimaryHex: "#F4F5F7",
  textSecondaryHex: "#B8BDC7",
  textMutedHex: "#858B98",
  borderSubtleHex: "#2E323C",
  accentHex: "#E5B842",
  successHex: "#2DC770",
  warningHex: "#F0B232",
  dangerHex: "#F23F43",
};

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  activePresetId: "discord_ash",
  useCustomAccent: false,
  customAccentHex: "#E5B842",
  uiDensity: "normal",
  sidebarWidthPx: 256,
  cornerStyle: "sharp",
  gradientMode: "subtle",
  fontSizePx: 15,
  categoryColorThemeEnabled: true,
  serverThemesEnabled: true,
  showChannelEntryCounts: true,
  language: "en",
  updatedAt: 0,
};

/* Rich, clearly distinguishable badge swatches (sleek studio darks + vivid jewel accents) */
export const PROJECT_BADGE_SWATCHES: string[] = [
  "#252830",
  "#1E293B",
  "#3B82F6",
  "#6366F1",
  "#8B5CF6",
  "#EC4899",
  "#F43F5E",
  "#F97316",
  "#E5B842",
  "#10B981",
  "#14B8A6",
  "#06B6D4",
  "#0F172A",
  "#3F2756",
];

/* Category & Channel theme color palette */
export const CATEGORY_THEME_SWATCHES: { id: string; label: string; hex: string }[] = [
  { id: "amber", label: "Gold", hex: "#E5B842" },
  { id: "emerald", label: "Emerald", hex: "#10B981" },
  { id: "teal", label: "Teal", hex: "#14B8A6" },
  { id: "cyan", label: "Cyan", hex: "#06B6D4" },
  { id: "sky", label: "Sky", hex: "#38BDF8" },
  { id: "blue", label: "Cobalt", hex: "#3B82F6" },
  { id: "indigo", label: "Indigo", hex: "#6366F1" },
  { id: "violet", label: "Violet", hex: "#8B5CF6" },
  { id: "pink", label: "Orchid", hex: "#EC4899" },
  { id: "rose", label: "Crimson", hex: "#F43F5E" },
  { id: "orange", label: "Copper", hex: "#F97316" },
  { id: "slate", label: "Slate", hex: "#94A3B8" },
];
