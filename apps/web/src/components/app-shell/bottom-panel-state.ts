import type { ViewportBand } from "@/lib/breakpoints";

/**
 * How the conversation surface is presented for a viewport band. The narrow
 * band uses the floating chat (today's behaviour); every wider band uses the
 * Bottom Panel, docked or overlaying the content.
 */
export type ConversationPresentation = "float" | "panel";

export function resolveConversationPresentation(
	band: ViewportBand,
): ConversationPresentation {
	return band === "narrow" ? "float" : "panel";
}

/**
 * Whether the Bottom Panel is open by default and persisted across reloads.
 *
 * Finding 17: panel open/closed is a UI preference, not viewport geometry, so
 * it cannot ride the pane-width state in `lib/pane-width.ts` (that store is
 * a numeric width per pane, keyed for resize handling, and adding a boolean
 * `open` flag to it would make every width clamp and storage round-trip also
 * carry panel state). It is persisted through the shared
 * `usePersistedFlag` helper instead, which is deliberately the only boolean
 * preference helper in the app: there is no third persistence mechanism, and
 * the key lives in `BOTTOM_PANEL_OPEN_KEY` next to the pane config.
 */
export const BOTTOM_PANEL_OPEN_KEY = "paca:bottom-panel-open";
