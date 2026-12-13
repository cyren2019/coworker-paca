import {
	QueryClient,
	QueryClientProvider,
	queryOptions,
} from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	permissions: [] as string[],
	pathname: "/home",
	band: "wide" as "narrow" | "medium" | "wide",
}));

vi.mock("@tanstack/react-router", () => ({
	Link: ({
		to,
		children,
		...rest
	}: { to: string; children: ReactNode } & Record<string, unknown>) => (
		<a href={to} {...rest}>
			{children}
		</a>
	),
	useNavigate: () => () => {},
	useParams: () => ({}),
	useRouterState: ({ select }: { select: (s: unknown) => unknown }) =>
		select({ location: { pathname: mocks.pathname } }),
}));

vi.mock("@/hooks/use-permissions", () => ({
	usePermissions: () => ({
		permissions: mocks.permissions,
		hasPermission: (action: string) => mocks.permissions.includes(action),
		hasAnyPermission: (actions: string[]) =>
			actions.some((a) => mocks.permissions.includes(a)),
		isLoading: false,
	}),
}));

vi.mock("@/hooks/use-project-permissions", () => ({
	useProjectPermissions: () => ({
		hasProjectPermission: () => false,
		isLoading: false,
	}),
}));

vi.mock("@/hooks/use-viewport-band", () => ({
	useViewportBand: () => mocks.band,
}));

vi.mock("@/hooks/use-branding", () => ({
	useBranding: () => ({ brand_name: "paca" }),
}));

vi.mock("@/lib/auth-api", async () => {
	const actual =
		await vi.importActual<typeof import("@/lib/auth-api")>("@/lib/auth-api");
	return {
		...actual,
		currentUserQueryOptions: queryOptions({
			queryKey: ["auth", "me"],
			queryFn: async () => ({
				id: "u1",
				username: "ada",
				full_name: "Ada",
				roles: [],
				must_change_password: false,
				created_at: "2026-01-01T00:00:00.000Z",
			}),
		}),
	};
});

vi.mock("@/lib/files-api", async () => {
	const actual =
		await vi.importActual<typeof import("@/lib/files-api")>("@/lib/files-api");
	return {
		...actual,
		fileRootsQueryOptions: queryOptions({
			queryKey: ["files", "roots"],
			queryFn: async () => [{ kind: "general", name: "Files" }],
		}),
	};
});

vi.mock("@/lib/version-api", async () => {
	const actual =
		await vi.importActual<typeof import("@/lib/version-api")>(
			"@/lib/version-api",
		);
	return {
		...actual,
		versionQueryOptions: () =>
			queryOptions({
				queryKey: ["version"],
				queryFn: async () => null,
			}),
	};
});

import { SidebarProvider } from "@/components/ui/sidebar";
import {
	ADMIN_DESTINATIONS,
	PREVIOUSLY_REACHABLE_GLOBAL_PATHS,
} from "@/lib/workbench-navigation";
import { ActivityBar } from "./activity-bar";
import { AppSidebar } from "./app-sidebar";
import { StatusBar } from "./status-bar";
import { WorkbenchLayout } from "./workbench-layout";

const EVERY_PERMISSION = [
	...new Set([
		"projects:create",
		"files:read",
		"docs:read",
		...ADMIN_DESTINATIONS.flatMap((d) => d.actions),
	]),
];

function renderWorkbench() {
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false, enabled: false } },
	});
	function Wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={client}>
				<SidebarProvider>{children}</SidebarProvider>
			</QueryClientProvider>
		);
	}
	return render(
		<WorkbenchLayout
			band={mocks.band}
			activityBar={<ActivityBar />}
			sidebar={<AppSidebar embedded />}
			statusBar={<StatusBar />}
			panel={null}
			panelOpen={false}
			onTogglePanel={() => {}}
		>
			<div data-testid="routed">routed</div>
		</WorkbenchLayout>,
		{ wrapper: Wrapper },
	);
}

/**
 * Navigation parity at the shell seam (spec #2 Testing, finding 14): every
 * global destination the pre-workbench sidebar exposed must still be
 * reachable from the Activity Bar or the Primary Sidebar.
 *
 * The Activity Bar selects one area at a time, so a sidebar rendered for one
 * route cannot list the other areas' pages by itself — but the rail always
 * offers the way in. Parity is therefore checked per area: on each area's
 * entry route, the rail plus the selected sidebar reach every page of that
 * area, and `/home` lists the whole workspace area.
 */
function renderedGlobalPaths(): Set<string> {
	const paths = new Set<string>();
	for (const region of ["activity-bar", "primary-sidebar"]) {
		const root = screen.queryByTestId(region);
		if (!root) continue;
		for (const link of within(root).queryAllByRole("link")) {
			const href = link.getAttribute("href");
			if (href?.startsWith("/")) paths.add(href);
		}
	}
	return paths;
}

/** The area each previously reachable path belongs to, and the route that
 *  selects it. */
const AREA_ROUTES: readonly { area: string; at: string; paths: string[] }[] = [
	{
		area: "workspace",
		at: "/home",
		paths: ["/home", "/my-work", "/conversations"],
	},
	{
		area: "files",
		at: "/files",
		paths: ["/files", "/files/recent", "/files/starred", "/files/trash"],
	},
	{
		area: "admin",
		at: "/admin/users",
		paths: ADMIN_DESTINATIONS.map((d) => d.path),
	},
];

describe("workbench navigation parity", () => {
	beforeEach(() => {
		mocks.permissions = EVERY_PERMISSION;
		mocks.pathname = "/home";
		mocks.band = "wide";
	});

	for (const { area, at, paths } of AREA_ROUTES) {
		it(`reaches every ${area} destination from the rail or the selected sidebar`, async () => {
			mocks.pathname = at;
			const view = renderWorkbench();
			// The Files section waits on its roots query; every section here
			// renders synchronously except that one.
			await waitFor(() => {
				const rendered = renderedGlobalPaths();
				expect(paths.filter((path) => !rendered.has(path))).toEqual([]);
			});
			view.unmount();
		});
	}

	it("covers every previously reachable path with an area check", () => {
		const covered = new Set(AREA_ROUTES.flatMap((r) => r.paths));
		const uncovered = PREVIOUSLY_REACHABLE_GLOBAL_PATHS.filter(
			(path) => !covered.has(path),
		);
		expect(uncovered).toEqual([]);
	});

	it("renders the Administration area on a deep link into it", () => {
		mocks.pathname = "/admin/users";
		renderWorkbench();
		const sidebar = screen.getByTestId("primary-sidebar");
		expect(
			within(sidebar).getByRole("link", { name: "Users" }),
		).toBeInTheDocument();
		// A page in another area is not in the selected area's sidebar…
		expect(
			within(sidebar).queryByRole("link", { name: "Home" }),
		).not.toBeInTheDocument();
		// …but the rail still offers it (no destination is lost).
		expect(
			within(screen.getByTestId("activity-bar")).getByRole("link", {
				name: "Home",
			}),
		).toBeInTheDocument();
	});

	it("hides the admin destination from the rail when the action is absent", () => {
		mocks.permissions = ["files:read"];
		renderWorkbench();
		const rail = screen.getByTestId("activity-bar");
		expect(
			within(rail).queryByTestId("activity-admin"),
		).not.toBeInTheDocument();
	});
});
