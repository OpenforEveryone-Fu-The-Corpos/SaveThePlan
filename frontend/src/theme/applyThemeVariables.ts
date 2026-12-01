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
import { DEFAULT_THEME_PRESET } from "./colorPresets";

/* Applies live Appearance Engine CSS variables, atmospheric gradients, and layout attributes to :root */
export function applyThemeVariables(
  presets: ThemePreset[],
  settings: ThemeSettings,
): void {
  const root = document.documentElement;
  const activePreset =
    presets.find((p) => p.id === settings.activePresetId) ?? DEFAULT_THEME_PRESET;

  const effectiveAccent = settings.useCustomAccent
    ? settings.customAccentHex
    : activePreset.accentHex;

  root.style.setProperty("--bg-rail", activePreset.bgRailHex);
  root.style.setProperty("--bg-sidebar", activePreset.bgSidebarHex);
  root.style.setProperty("--bg-primary", activePreset.bgPrimaryHex);
  root.style.setProperty("--bg-elevated", activePreset.bgElevatedHex);
  root.style.setProperty("--bg-input", activePreset.bgInputHex);

  root.style.setProperty("--text-primary", activePreset.textPrimaryHex);
  root.style.setProperty("--text-secondary", activePreset.textSecondaryHex);
  root.style.setProperty("--text-muted", activePreset.textMutedHex);
  root.style.setProperty("--border-subtle", activePreset.borderSubtleHex);

  root.style.setProperty("--accent", effectiveAccent);
  root.style.setProperty("--accent-soft", hexToRgba(effectiveAccent, 0.16));
  root.style.setProperty("--accent-border", hexToRgba(effectiveAccent, 0.44));
  root.style.setProperty(
    "--accent-contrast",
    pickReadableForeground(effectiveAccent),
  );

  root.style.setProperty("--success", activePreset.successHex);
  root.style.setProperty("--warning", activePreset.warningHex);
  root.style.setProperty("--danger", activePreset.dangerHex);

  const gradMode = settings.gradientMode ?? "subtle";
  if (gradMode === "flat") {
    root.style.setProperty("--grad-topbar", activePreset.bgRailHex);
    root.style.setProperty("--grad-rail", activePreset.bgRailHex);
    root.style.setProperty("--grad-sidebar", activePreset.bgSidebarHex);
    root.style.setProperty("--grad-stage", activePreset.bgPrimaryHex);
    root.style.setProperty("--grad-card", activePreset.bgElevatedHex);
    root.style.setProperty("--grad-column", activePreset.bgSidebarHex);
    root.style.setProperty("--grad-accent", effectiveAccent);
    root.style.setProperty("--card-top-highlight", "transparent");
  } else {
    const isRich = gradMode === "rich";
    const accentGlowAlpha = isRich ? 0.13 : 0.065;
    const cardSheenAlpha = isRich ? 0.08 : 0.04;
    const accentBright = shiftHexLightness(effectiveAccent, isRich ? 24 : 14);
    const accentDeep = shiftHexLightness(effectiveAccent, isRich ? -18 : -10);
    const elevatedLift = shiftHexLightness(activePreset.bgElevatedHex, isRich ? 10 : 5);
    const sidebarDeep = shiftHexLightness(activePreset.bgSidebarHex, isRich ? -8 : -4);

    root.style.setProperty(
      "--grad-topbar",
      `linear-gradient(90deg, ${activePreset.bgRailHex} 0%, ${mixHex(activePreset.bgRailHex, effectiveAccent, isRich ? 0.14 : 0.07)} 55%, ${activePreset.bgRailHex} 100%)`,
    );
    root.style.setProperty(
      "--grad-rail",
      `linear-gradient(180deg, ${mixHex(activePreset.bgRailHex, effectiveAccent, isRich ? 0.1 : 0.04)} 0%, ${activePreset.bgRailHex} 42%, ${shiftHexLightness(activePreset.bgRailHex, -4)} 100%)`,
    );
    root.style.setProperty(
      "--grad-sidebar",
      `linear-gradient(180deg, ${mixHex(activePreset.bgSidebarHex, effectiveAccent, isRich ? 0.07 : 0.03)} 0%, ${activePreset.bgSidebarHex} 38%, ${sidebarDeep} 100%)`,
    );
    root.style.setProperty(
      "--grad-stage",
      `radial-gradient(ellipse 85% 42% at 50% 0%, ${hexToRgba(effectiveAccent, accentGlowAlpha)} 0%, transparent 72%), ${activePreset.bgPrimaryHex}`,
    );
    root.style.setProperty(
      "--grad-card",
      `linear-gradient(180deg, ${elevatedLift} 0%, ${activePreset.bgElevatedHex} 100%)`,
    );
    root.style.setProperty(
      "--grad-column",
      `linear-gradient(180deg, ${mixHex(activePreset.bgSidebarHex, activePreset.bgElevatedHex, 0.35)} 0%, ${activePreset.bgSidebarHex} 100%)`,
    );
    root.style.setProperty(
      "--grad-accent",
      `linear-gradient(135deg, ${accentBright} 0%, ${effectiveAccent} 52%, ${accentDeep} 100%)`,
    );
    root.style.setProperty(
      "--card-top-highlight",
      `rgba(255, 255, 255, ${cardSheenAlpha})`,
    );
  }

  const clampedFontPx = Math.min(72, Math.max(8, Math.round(settings.fontSizePx)));
  root.style.setProperty("--content-font-size", `${clampedFontPx}px`);

  root.dataset.density = settings.uiDensity;
  root.dataset.sidebarWidth = settings.sidebarWidth;
  root.dataset.corners = settings.cornerStyle;
  root.dataset.gradients = gradMode;
}

export function buildProjectBadgeGradient(baseHex: string): string {
  const top = shiftHexLightness(baseHex, 16);
  const bottom = shiftHexLightness(baseHex, -12);
  return `linear-gradient(145deg, ${top} 0%, ${baseHex} 55%, ${bottom} 100%)`;
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseRgbTuple(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function parseRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) {
    return [229, 184, 66];
  }
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return [229, 184, 66];
  }
  return [r, g, b];
}

function toHexByte(val: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(val)));
  return clamped.toString(16).padStart(2, "0").toUpperCase();
}

function shiftHexLightness(hex: string, delta: number): string {
  const [r, g, b] = parseRgbTuple(hex);
  return `#${toHexByte(r + delta)}${toHexByte(g + delta)}${toHexByte(b + delta)}`;
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = parseRgbTuple(hexA);
  const [r2, g2, b2] = parseRgbTuple(hexB);
  const wA = 1 - weightB;
  return `#${toHexByte(r1 * wA + r2 * weightB)}${toHexByte(g1 * wA + g2 * weightB)}${toHexByte(b1 * wA + b2 * weightB)}`;
}

function pickReadableForeground(hex: string): string {
  const [r, g, b] = parseRgbTuple(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.56 ? "#121316" : "#FFFFFF";
}
