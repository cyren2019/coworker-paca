import { useViewportBand } from "@/hooks/use-viewport-band";
import { resolveViewportBand } from "@/lib/breakpoints";

/**
 * Whether the viewport is in the narrow band (below the shared 768px
 * threshold). `SidebarProvider` reads it for the mobile sheet's open state;
 * the predicate itself comes from the shared `useViewportBand`, so this and
 * every other workbench region cannot drift.
 */
export function useIsMobile(): boolean {
	return useViewportBand() === "narrow";
}

/** The narrow-band predicate for a width, routed through the shared
 *  `resolveViewportBand` so there is one threshold. */
export function isNarrowViewport(viewportWidth: number): boolean {
	return resolveViewportBand(viewportWidth) === "narrow";
}
