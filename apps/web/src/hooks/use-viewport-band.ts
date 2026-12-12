import { useCallback, useSyncExternalStore } from "react";

import { resolveViewportBand, type ViewportBand } from "@/lib/breakpoints";

const subscribe = (listener: () => void) => {
	window.addEventListener("resize", listener);
	return () => window.removeEventListener("resize", listener);
};

/**
 * The current viewport band, shared by every Workbench region so components
 * stop testing viewport width against their own literals.
 *
 * Built on `useSyncExternalStore` for the same reason `usePaneWidth` is: the
 * narrow band renders the mobile sidebar sheet, and its open/closed state
 * lives in `SidebarProvider`. A deferred state update would render one frame
 * of the desktop tree at a mobile width (and vice versa) on every resize.
 */
export function useViewportBand(): ViewportBand {
	const getSnapshot = useCallback(
		() => resolveViewportBand(window.innerWidth),
		[],
	);
	return useSyncExternalStore(subscribe, getSnapshot, () => "wide");
}
