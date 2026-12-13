import { describe, expect, it } from "vitest";

import { BREAKPOINTS, resolveViewportBand } from "./breakpoints";

describe("resolveViewportBand", () => {
	it("treats anything below the narrow threshold as the narrow band", () => {
		expect(resolveViewportBand(0)).toBe("narrow");
		expect(resolveViewportBand(BREAKPOINTS.narrow - 1)).toBe("narrow");
	});

	it("treats the narrow threshold itself as the medium band", () => {
		expect(resolveViewportBand(BREAKPOINTS.narrow)).toBe("medium");
		expect(resolveViewportBand(BREAKPOINTS.wide - 1)).toBe("medium");
	});

	it("treats the wide threshold as the wide band", () => {
		expect(resolveViewportBand(BREAKPOINTS.wide)).toBe("wide");
		expect(resolveViewportBand(BREAKPOINTS.wide + 500)).toBe("wide");
	});

	it("fixes the documented thresholds at 768 and 1280", () => {
		expect(BREAKPOINTS).toEqual({ narrow: 768, wide: 1280 });
	});
});
