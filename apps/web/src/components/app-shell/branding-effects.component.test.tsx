import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	branding: null as null | {
		primary_color_light?: string | null;
		primary_color_dark?: string | null;
		brand_name?: string | null;
	},
	mode: "light" as "light" | "dark",
}));

vi.mock("@/hooks/use-branding", () => ({
	useBranding: () => mocks.branding,
}));

vi.mock("@/hooks/use-theme-mode", () => ({
	useThemeMode: () => ({ resolvedMode: mocks.mode }),
}));

import { BrandingEffects } from "./branding-effects";

const STYLE_VARS = [
	"--primary",
	"--sidebar-primary",
	"--ring",
	"--sidebar-ring",
	"--bn-colors-selected-background",
	"--primary-foreground",
	"--sidebar-primary-foreground",
	"--bn-colors-selected-text",
	"--accent-hover",
];

function clearRoot() {
	for (const v of STYLE_VARS) document.documentElement.style.removeProperty(v);
}

describe("BrandingEffects", () => {
	beforeEach(() => {
		clearRoot();
		mocks.branding = null;
		mocks.mode = "light";
	});

	afterEach(() => clearRoot());

	it("leaves the blue defaults alone when no accent is configured", () => {
		mocks.branding = {};
		render(<BrandingEffects />);
		expect(document.documentElement.style.getPropertyValue("--primary")).toBe(
			"",
		);
	});

	it("applies a stored admin colour to the whole accent family", () => {
		mocks.branding = {
			primary_color_light: "#dc2626",
			primary_color_dark: "#f87171",
		};
		mocks.mode = "light";
		render(<BrandingEffects />);

		const style = document.documentElement.style;
		for (const v of STYLE_VARS) {
			expect(style.getPropertyValue(v), v).not.toBe("");
		}
		expect(style.getPropertyValue("--primary")).toBe("#dc2626");
		expect(style.getPropertyValue("--sidebar-primary")).toBe("#dc2626");
		expect(style.getPropertyValue("--ring")).toBe("#dc2626");
		expect(style.getPropertyValue("--bn-colors-selected-background")).toBe(
			"#dc2626",
		);
	});

	it("uses the dark-mode colour when the theme resolves dark", () => {
		mocks.branding = {
			primary_color_light: "#dc2626",
			primary_color_dark: "#f87171",
		};
		mocks.mode = "dark";
		render(<BrandingEffects />);
		expect(document.documentElement.style.getPropertyValue("--primary")).toBe(
			"#f87171",
		);
	});

	it("titles the document with the Coworker default when no brand is set", () => {
		mocks.branding = {};
		render(<BrandingEffects />);
		expect(document.title).toBe("Coworker");
	});

	it("keeps an admin-configured brand name as the document title", () => {
		mocks.branding = { brand_name: "Acme" };
		render(<BrandingEffects />);
		expect(document.title).toBe("Acme");
	});

	it("picks readable text for the configured accent", () => {
		mocks.branding = {
			primary_color_light: "#facc15",
			primary_color_dark: "#facc15",
		};
		render(<BrandingEffects />);
		expect(
			document.documentElement.style.getPropertyValue("--primary-foreground"),
		).toBe("#0a0f1a");
	});
});
