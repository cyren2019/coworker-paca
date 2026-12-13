/**
 * The Workbench's breakpoint bands, in CSS pixels of viewport width.
 *
 * - `narrow` (< 768): the pre-workbench single-sidebar layout with the
 *   floating chat.
 * - `medium` (768–1279): the collapsible Primary Sidebar and an overlaying
 *   Bottom Panel.
 * - `wide` (>= 1280): the full Workbench chrome with a docked Bottom Panel.
 *
 * Keep these numbers and `resolveViewportBand` as the one source of truth for
 * viewport-dependent layout decisions; components should consume the band
 * rather than testing `window.innerWidth` against their own literals.
 */
export const BREAKPOINTS = {
	/** Below this width the narrow layout applies. */
	narrow: 768,
	/** At or above this width the full Workbench chrome applies. */
	wide: 1280,
} as const;

export type ViewportBand = "narrow" | "medium" | "wide";

/** Maps a viewport width to the band whose layout rules apply. */
export function resolveViewportBand(viewportWidth: number): ViewportBand {
	if (viewportWidth < BREAKPOINTS.narrow) return "narrow";
	if (viewportWidth < BREAKPOINTS.wide) return "medium";
	return "wide";
}
