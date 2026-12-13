import { describe, expect, it } from "vitest";
import { SUPPORTED_LANGUAGES } from "./config";

// Same glob pattern config.ts uses to build i18next resources, so this test
// sees exactly the files that ship to the app.
const localeModules = import.meta.glob("./locales/*/*.json", {
	eager: true,
}) as Record<string, { default: Record<string, unknown> }>;

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

// i18next resolves pluralized keys (e.g. "count_one", "count_other") via
// Intl.PluralRules for the active locale, so which suffixes legitimately
// exist varies by language - e.g. Russian needs "_few"/"_many" in addition to
// "_one"/"_other". Strip a trailing CLDR plural suffix so those keys compare
// as their shared base ("count") instead of tripping a false mismatch.
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

// Flattens an object to a sorted, deduplicated list of dotted key paths, e.g.
// { a: { b: 1 }, c: 2 } -> ["a.b", "c"]. Arrays and primitives are leaves,
// so a key that changes from an object to a string (or vice versa) between
// locales shows up as a different path rather than being silently ignored.
function collectKeyPaths(value: Json, prefix = ""): string[] {
	if (value === null || typeof value !== "object" || Array.isArray(value)) {
		return [prefix.replace(PLURAL_SUFFIX, "")];
	}
	const paths = Object.keys(value).flatMap((key) =>
		collectKeyPaths(value[key], prefix ? `${prefix}.${key}` : key),
	);
	return [...new Set(paths)].sort();
}

function parseLocalePath(modulePath: string): {
	lang: string;
	namespace: string;
} {
	const match = modulePath.match(/\.\/locales\/([^/]+)\/([^/]+)\.json$/);
	if (!match) {
		throw new Error(`Unexpected locale module path: ${modulePath}`);
	}
	const [, lang, namespace] = match;
	return { lang, namespace };
}

const localesByLang: Record<string, Record<string, Json>> = {};
for (const [modulePath, mod] of Object.entries(localeModules)) {
	const { lang, namespace } = parseLocalePath(modulePath);
	localesByLang[lang] ??= {};
	localesByLang[lang][namespace] = mod.default as Json;
}

const baseLang = "en";
const namespaces = Object.keys(localesByLang[baseLang]).sort();
const otherLanguages = SUPPORTED_LANGUAGES.filter((lang) => lang !== baseLang);

describe("locale JSON structure", () => {
	it("has exactly one set of locale files per supported language, no more, no less", () => {
		expect(Object.keys(localesByLang).sort()).toEqual(
			[...SUPPORTED_LANGUAGES].sort(),
		);
	});

	describe("pluralized keys", () => {
		// The status bar's running-conversation count is the plural key this
		// shell adds. i18next selects a suffix through Intl.PluralRules for
		// the active locale, so a language whose rules pick "few"/"many"
		// (Russian: 2–4 and 5+) renders the raw key without those forms and
		// the count falls back to English. Every category the locale defines
		// must have its own form.
		for (const lang of SUPPORTED_LANGUAGES) {
			it(`${lang} has a statusBar.running form for every plural category`, () => {
				const statusBar = (
					localesByLang[lang]?.appShell as Record<string, unknown> | undefined
				)?.statusBar as Record<string, unknown> | undefined;
				expect(statusBar).toBeDefined();

				const categories = new Intl.PluralRules(lang).resolvedOptions()
					.pluralCategories;
				for (const category of categories) {
					expect(
						statusBar?.[`running_${category}`],
						`${lang} is missing statusBar.running_${category}`,
					).toEqual(expect.any(String));
				}
			});
		}
	});

	for (const lang of otherLanguages) {
		describe(lang, () => {
			it(`has the same namespace files as "${baseLang}"`, () => {
				expect(Object.keys(localesByLang[lang]).sort()).toEqual(namespaces);
			});

			for (const namespace of namespaces) {
				it(`"${namespace}" has the same keys as "${baseLang}"`, () => {
					const baseKeys = collectKeyPaths(localesByLang[baseLang][namespace]);
					const langKeys = collectKeyPaths(localesByLang[lang][namespace]);
					expect(langKeys).toEqual(baseKeys);
				});
			}
		});
	}
});

// The create-agent dialog's type hints are how a user learns that pi, OpenCode
// and dsh live under ACP rather than Provider CLI. English is asserted in the
// component test; this guards the copy in every other locale, where a missed
// translation would otherwise only show up when someone switches language.
describe("create-agent dialog type hints", () => {
	const createDialogFor = (lang: string) =>
		((localesByLang[lang]?.projects as Record<string, unknown> | undefined)
			?.agents as Record<string, unknown> | undefined)?.createDialog as
			| Record<string, string>
			| undefined;

	for (const lang of SUPPORTED_LANGUAGES) {
		it(`${lang} names OpenCode, pi and dsh under ACP, and points Provider CLI at ACP for them`, () => {
			const createDialog = createDialogFor(lang);
			expect(createDialog, `${lang} has no agents.createDialog`).toBeDefined();

			const acpHint = createDialog?.agentTypeACPHint ?? "";
			expect(acpHint).toContain("OpenCode");
			expect(acpHint).toMatch(/\bpi\b/);
			expect(acpHint).toMatch(/\bdsh\b/);

			const providerCliHint = createDialog?.agentTypeProviderCLIHint ?? "";
			expect(providerCliHint).toContain("ACP");
			expect(providerCliHint).toContain("OpenCode");
			expect(providerCliHint).toMatch(/\bpi\b/);
			expect(providerCliHint).toMatch(/\bdsh\b/);

			const guidance = createDialog?.acpGuidance ?? "";
			expect(guidance).toContain("OpenCode");
			expect(guidance).toMatch(/\bpi\b/);
			expect(guidance).toMatch(/\bdsh\b/);
		});
	}
});
