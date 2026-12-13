import { useCallback, useState } from "react";

/**
 * A boolean UI preference persisted in localStorage, e.g. whether the
 * Workbench's Bottom Panel is open. Starts from the stored value so a reload
 * does not flash the panel closed; a storage failure degrades to the default
 * rather than throwing.
 *
 * This is deliberately the only boolean-preference helper: callers with a
 * pane-shaped preference (the Bottom Panel's open flag, `paca:bottom-panel-
 * open`) could not ride the numeric pane-width store in `lib/pane-width.ts`
 * without teaching every width clamp and storage round-trip about a boolean,
 * so the preference is persisted here instead of adding a second mechanism
 * there. See `BOTTOM_PANEL_OPEN_KEY` in `components/app-shell/bottom-panel-
 * state.ts`.
 */
export function usePersistedFlag(
	storageKey: string,
	defaultValue = false,
): [boolean, (next: boolean) => void] {
	const [value, setValue] = useState(() => {
		try {
			const stored = localStorage.getItem(storageKey);
			return stored === null ? defaultValue : stored === "true";
		} catch {
			return defaultValue;
		}
	});

	const set = useCallback(
		(next: boolean) => {
			setValue(next);
			try {
				localStorage.setItem(storageKey, String(next));
			} catch {
				// Persisting the preference is best-effort.
			}
		},
		[storageKey],
	);

	return [value, set];
}
