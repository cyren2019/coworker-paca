import { describe, expect, it } from "vitest";

import { COLOR_PRESETS } from "./branding-presets";

describe("brand color presets", () => {
	it("leads with blue", () => {
		expect(COLOR_PRESETS[0]?.key).toBe("blue");
	});

	it("keeps every preset a light/dark pair", () => {
		for (const preset of COLOR_PRESETS) {
			expect(preset.light).toMatch(/^#[0-9a-f]{6}$/i);
			expect(preset.dark).toMatch(/^#[0-9a-f]{6}$/i);
		}
	});

	it("keeps the remaining presets available", () => {
		expect(COLOR_PRESETS.map((p) => p.key).sort()).toEqual(
			[
				"blue",
				"green",
				"indigo",
				"orange",
				"pink",
				"purple",
				"red",
				"teal",
			].sort(),
		);
	});
});
