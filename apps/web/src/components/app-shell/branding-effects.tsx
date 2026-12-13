import { useEffect } from "react";
import { useBranding } from "@/hooks/use-branding";
import { useThemeMode } from "@/hooks/use-theme-mode";

const FAVICON_LINK_ID = "app-favicon";
const DEFAULT_FAVICON_HREF = "/favicon.ico";
// Exported so useDocumentTitle (see hooks/use-document-title.ts) can prefix
// the same base title with an unread count/project name without hardcoding
// it a second time.
export const DEFAULT_TITLE = "Coworker";

// The product name shown in the title and every wordmark: an admin-configured
// brand name wins, otherwise the built-in default. One resolver so a rename
// is a single edit rather than a hunt for stray literals.
export function resolveBrandName(
	brandName: string | null | undefined,
): string {
	return brandName || DEFAULT_TITLE;
}

// Exported for unit testing (see branding-effects.test.ts) — otherwise only
// used within this module.
export function hexToRgb(hex: string): [number, number, number] | null {
	const match = /^#([0-9a-f]{6})$/i.exec(hex);
	if (!match) return null;
	const int = parseInt(match[1], 16);
	return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}

export function rgbToHex([r, g, b]: [number, number, number]): string {
	const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
	return `#${[r, g, b].map((c) => clamp(c).toString(16).padStart(2, "0")).join("")}`;
}

// The two foregrounds an admin accent may take: the palette's deep ground
// and white. White is the default (a missing/invalid accent is treated as a
// dark one). These mirror the CSS roots in `src/index.css` and the pre-CSS
// no-flash script in `index.html` — `index.html` is the canonical source for
// the two ground colours, because it has to paint them before any stylesheet
// loads; change the three together.
const DARK_FOREGROUND = "#0a0f1a";
const LIGHT_FOREGROUND = "#ffffff";

function linearChannel(channel: number): number {
	const c = channel / 255;
	return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
	return (
		0.2126 * linearChannel(r) +
		0.7152 * linearChannel(g) +
		0.0722 * linearChannel(b)
	);
}

function contrastRatio(a: number, b: number): number {
	const [hi, lo] = a > b ? [a, b] : [b, a];
	return (hi + 0.05) / (lo + 0.05);
}

/** Picks the foreground (deep ground or white) that actually contrasts
 *  better with an admin-set accent — a WCAG contrast comparison rather than a
 *  brightness threshold, so mid-tone accents (teal, orange) keep readable
 *  button/icon text too. The near-black is the palette's own deep ground so
 *  it sits in the blue theme rather than a stale pure black. */
export function foregroundFor(hex: string): string {
	const rgb = hexToRgb(hex);
	if (!rgb) return LIGHT_FOREGROUND;
	const accentLuminance = relativeLuminance(rgb);
	const withDark = contrastRatio(
		accentLuminance,
		relativeLuminance([0x0a, 0x0f, 0x1a]),
	);
	const withLight = contrastRatio(
		accentLuminance,
		relativeLuminance([255, 255, 255]),
	);
	return withDark >= withLight ? DARK_FOREGROUND : LIGHT_FOREGROUND;
}

/** Darkens hex toward black by `amount` (0-1) — used for the hover-state
 * shade of a configured accent (one step darker than the base link colour),
 * mirroring the relationship the built-in palette has between its accent
 * and its hover shade. */
export function darken(hex: string, amount: number): string {
	const rgb = hexToRgb(hex);
	if (!rgb) return hex;
	return rgbToHex(rgb.map((c) => c * (1 - amount)) as [number, number, number]);
}

// index.css ties every one of these to the exact same hex as --primary in
// both light and dark mode by default (the sidebar's active nav item, focus
// rings, the app-wide default link color, and a couple of decorative accents
// are all meant to read as one brand color, not independently-styled ones) —
// so an admin-set color needs to override the whole family together, or the
// app keeps showing the old hardcoded green everywhere these are used
// instead of --primary directly: the sidebar, every <a> link (index.css's
// `@layer base` sets `color: var(--primary)` globally), the login hero's
// feature icons, and the rich-text editor's dark-mode text-selection
// highlight.
const DIRECT_VARS = [
	"--primary",
	"--sidebar-primary",
	"--ring",
	"--sidebar-ring",
	"--bn-colors-selected-background",
];
const FOREGROUND_VARS = [
	"--primary-foreground",
	"--sidebar-primary-foreground",
	"--bn-colors-selected-text",
];
const DARKEN_AMOUNT = 0.25;

/**
 * No visual output — applies fetched instance branding (primary color CSS
 * variables, favicon) to the document. Mounted once in routes/__root.tsx so
 * it runs for both authenticated and public (login) pages alike.
 */
export function BrandingEffects() {
	const branding = useBranding();
	const { resolvedMode } = useThemeMode();

	const colorLight = branding?.primary_color_light;
	const colorDark = branding?.primary_color_dark;

	useEffect(() => {
		const root = document.documentElement;
		const color = resolvedMode === "dark" ? colorDark : colorLight;

		if (color) {
			const foreground = foregroundFor(color);
			for (const v of DIRECT_VARS) root.style.setProperty(v, color);
			for (const v of FOREGROUND_VARS) root.style.setProperty(v, foreground);
			root.style.setProperty("--accent-hover", darken(color, DARKEN_AMOUNT));
		} else {
			for (const v of [...DIRECT_VARS, ...FOREGROUND_VARS, "--accent-hover"]) {
				root.style.removeProperty(v);
			}
		}
	}, [colorLight, colorDark, resolvedMode]);

	const faviconUrl = branding?.favicon_thumb_url ?? branding?.favicon_url;

	useEffect(() => {
		const link = document.getElementById(
			FAVICON_LINK_ID,
		) as HTMLLinkElement | null;
		if (!link) return;

		if (faviconUrl) {
			link.href = faviconUrl;
			link.type = "image/png";
		} else {
			link.href = DEFAULT_FAVICON_HREF;
			link.type = "image/x-icon";
		}
	}, [faviconUrl]);

	const title = resolveBrandName(branding?.brand_name);

	useEffect(() => {
		document.title = title;
	}, [title]);

	return null;
}
