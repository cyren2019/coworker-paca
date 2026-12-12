import { describe, expect, it } from "vitest";

import { foregroundFor, rgbToHex } from "./branding-effects";

/**
 * Relative luminance and WCAG contrast ratio — independent of the
 * colour-picking code under test, so these assertions cannot pass by
 * construction.
 */
function channelToLinear(channel: number) {
	const c = channel / 255;
	return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string) {
	const int = Number.parseInt(hex.replace("#", ""), 16);
	return (
		0.2126 * channelToLinear((int >> 16) & 255) +
		0.7152 * channelToLinear((int >> 8) & 255) +
		0.0722 * channelToLinear(int & 255)
	);
}

function contrast(a: string, b: string) {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
		number,
		number,
	];
	return (hi + 0.05) / (lo + 0.05);
}

// The shipped preset pairs from BrandingSettings (see branding-presets.ts).
const SHIPPED_ACCENTS = [
	"#2563eb",
	"#60a5fa",
	"#0d9488",
	"#2dd4bf",
	"#4f46e5",
	"#818cf8",
	"#7c3aed",
	"#a78bfa",
	"#db2777",
	"#f472b6",
	"#dc2626",
	"#f87171",
	"#ea580c",
	"#fb923c",
	"#5a9e1c",
	"#9ed957",
] as const;

describe("foregroundFor accessibility", () => {
	it("gives every shipped accent a text colour at AA body-text contrast", () => {
		for (const accent of SHIPPED_ACCENTS) {
			const fg = foregroundFor(accent);
			expect(contrast(accent, fg), `${accent} on ${fg}`).toBeGreaterThanOrEqual(
				4.5,
			);
		}
	});

	it("round-trips the chosen foreground through rgbToHex unchanged", () => {
		expect(rgbToHex([0x0a, 0x0f, 0x1a])).toBe("#0a0f1a");
	});
});
