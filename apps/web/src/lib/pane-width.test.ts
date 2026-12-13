import { beforeEach, describe, expect, it } from "vitest";
import {
	BOTTOM_PANEL_PANE,
	clampPaneWidth,
	GANTT_TASK_PANE,
	readStoredPaneWidth,
	SIDEBAR_PANE,
	storePaneWidth,
} from "./pane-width";

describe("pane width", () => {
	beforeEach(() => localStorage.clear());

	it("clamps to the min and to the viewport-relative max", () => {
		expect(clampPaneWidth(SIDEBAR_PANE, 10, 1600)).toBe(SIDEBAR_PANE.minWidth);
		expect(clampPaneWidth(SIDEBAR_PANE, 9999, 1600)).toBe(
			SIDEBAR_PANE.maxWidth,
		);
		expect(clampPaneWidth(SIDEBAR_PANE, 9999, 800)).toBe(320);
	});

	it("falls back to the default when nothing valid is stored", () => {
		expect(readStoredPaneWidth(GANTT_TASK_PANE, 1600)).toBe(280);
		localStorage.setItem(GANTT_TASK_PANE.storageKey, "junk");
		expect(readStoredPaneWidth(GANTT_TASK_PANE, 1600)).toBe(280);
	});

	it("round-trips a stored width and clears it at the default", () => {
		storePaneWidth(GANTT_TASK_PANE, 400);
		expect(readStoredPaneWidth(GANTT_TASK_PANE, 1600)).toBe(400);
		storePaneWidth(GANTT_TASK_PANE, GANTT_TASK_PANE.defaultWidth);
		expect(localStorage.getItem(GANTT_TASK_PANE.storageKey)).toBeNull();
	});
});

describe("bottom panel pane", () => {
	beforeEach(() => localStorage.clear());

	it("clamps the panel height between its min and the viewport ratio", () => {
		expect(clampPaneWidth(BOTTOM_PANEL_PANE, 10, 1600)).toBe(
			BOTTOM_PANEL_PANE.minWidth,
		);
		expect(clampPaneWidth(BOTTOM_PANEL_PANE, 9999, 1600)).toBe(
			BOTTOM_PANEL_PANE.maxWidth,
		);
	});

	it("round-trips a stored panel height and clears it at the default", () => {
		storePaneWidth(BOTTOM_PANEL_PANE, 420);
		expect(readStoredPaneWidth(BOTTOM_PANEL_PANE, 1600)).toBe(420);
		storePaneWidth(BOTTOM_PANEL_PANE, BOTTOM_PANEL_PANE.defaultWidth);
		expect(localStorage.getItem(BOTTOM_PANEL_PANE.storageKey)).toBeNull();
	});

	it("uses a storage key distinct from the sidebar's", () => {
		expect(BOTTOM_PANEL_PANE.storageKey).not.toBe(SIDEBAR_PANE.storageKey);
	});
});
