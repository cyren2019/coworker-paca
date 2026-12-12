import { describe, expect, it } from "vitest";

import { isPanelAvailable, resolvePanelPlacement } from "./bottom-panel-state";

describe("resolvePanelPlacement", () => {
	it("docks the panel on wide viewports only", () => {
		expect(resolvePanelPlacement("wide")).toBe("docked");
	});

	it("overlays the panel in the middle band", () => {
		expect(resolvePanelPlacement("medium")).toBe("overlay");
	});
});

describe("isPanelAvailable", () => {
	it("is part of the chrome above the narrow threshold", () => {
		expect(isPanelAvailable("wide")).toBe(true);
		expect(isPanelAvailable("medium")).toBe(true);
	});

	it("is absent on the narrow band, where the floating chat applies", () => {
		expect(isPanelAvailable("narrow")).toBe(false);
	});
});
