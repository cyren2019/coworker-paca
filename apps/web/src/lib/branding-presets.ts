// A curated set of light/dark accent-color pairs for the admin branding
// picker, rather than a free-form color picker — keeps every option
// pre-vetted for contrast (foreground text color is still auto-computed at
// render time, see branding-effects.tsx) and avoids admins landing on
// something illegible.
//
// Blue leads: it is the shipped default accent (ADR-0003). A stored color on
// an existing instance keeps winning; this only decides what a fresh
// instance reads as and where the picker starts.
export const COLOR_PRESETS = [
	{ key: "blue", light: "#2563eb", dark: "#60a5fa" },
	{ key: "green", light: "#5a9e1c", dark: "#9ed957" },
	{ key: "teal", light: "#0d9488", dark: "#2dd4bf" },
	{ key: "indigo", light: "#4f46e5", dark: "#818cf8" },
	{ key: "purple", light: "#7c3aed", dark: "#a78bfa" },
	{ key: "pink", light: "#db2777", dark: "#f472b6" },
	{ key: "red", light: "#dc2626", dark: "#f87171" },
	{ key: "orange", light: "#ea580c", dark: "#fb923c" },
] as const;

/**
 * The shipped accent for each mode. The two CSS roots in `src/index.css`
 * carry it (`--primary: #2563eb` light / `#60a5fa` dark); this mirrors it for
 * callers that cannot read a CSS variable (a canvas widget, a test). Named in
 * one place so component code never hardcodes an accent hex of its own —
 * rule 2 of `docs/guides/design-system.md`.
 */
export const DEFAULT_ACCENT = {
	light: COLOR_PRESETS[0].light,
	dark: COLOR_PRESETS[0].dark,
} as const;
