// The product name shown wherever branding is not configured — the browser
// tab title and every wordmark. Mirrors services/api's
// settingsdom.DefaultBrandName, so both runtimes read the same concept.
//
// A rename touches four places that cannot all import this constant:
// this file, `apps/web/index.html`'s <title> (plain HTML painted before any
// bundle loads), `apps/web/public/sw.js` (a service worker served outside the
// bundle), and services/api's DefaultBrandName (a separate Go runtime).
// Change them together.
export const DEFAULT_BRAND_NAME = "Coworker";

// An admin-configured brand name wins; otherwise the built-in default.
export function resolveBrandName(
	brandName: string | null | undefined,
): string {
	return brandName || DEFAULT_BRAND_NAME;
}
