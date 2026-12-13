import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const brandingMock = vi.hoisted(() => ({ brandName: null as string | null }));

vi.mock("@/hooks/use-branding", () => ({
	useBranding: () => ({ brand_name: brandingMock.brandName }),
}));

// The pages reach these through their route definition at module load, so the
// factory has to produce the shape the component reads (`Route.options` and,
// for set-password, `Route.useSearch`). Everything else is the real module,
// because the router plugin's code-splitting transform also injects
// `lazyRouteComponent` and friends into the route file.
vi.mock("@tanstack/react-router", async (importOriginal) => {
	const actual =
		await importOriginal<typeof import("@tanstack/react-router")>();
	return {
		...actual,
		createFileRoute: () => (options: Record<string, unknown>) => ({
			options,
			useSearch: () => ({ token: "test-token" }),
		}),
		redirect: vi.fn(),
		useRouter: () => ({ navigate: vi.fn() }),
		Link: () => null,
	};
});

import { Route as ChangePasswordRoute } from "./change-password";
import { Route as SetPasswordRoute } from "./set-password";

const pages: Array<[string, ComponentType]> = [
	[
		"change-password",
		ChangePasswordRoute.options.component as ComponentType,
	],
	["set-password", SetPasswordRoute.options.component as ComponentType],
];

async function renderPage(Page: ComponentType) {
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	// The route file is code-split by the router plugin, so the component
	// suspends on its virtual lazy module; await the act so the suspension
	// resolves before assertions run.
	await act(async () => {
		render(
			<QueryClientProvider client={client}>
				<Page />
			</QueryClientProvider>,
		);
	});
}

describe.each(pages)("%s wordmark", (_name, Page) => {
	beforeEach(() => {
		brandingMock.brandName = null;
	});

	it("renders the Coworker default when no brand is configured", async () => {
		await renderPage(Page);
		expect(
			(await screen.findAllByText("Coworker", undefined, { timeout: 5000 }))
				.length,
		).toBeGreaterThan(0);
	});

	it("renders the configured brand_name instead", async () => {
		brandingMock.brandName = "Acme";
		await renderPage(Page);
		expect(
			(await screen.findAllByText("Acme", undefined, { timeout: 5000 })).length,
		).toBeGreaterThan(0);
		expect(screen.queryByText("Coworker")).toBeNull();
	});
});
