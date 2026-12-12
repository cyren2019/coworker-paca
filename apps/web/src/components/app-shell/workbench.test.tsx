import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	permissions: ["roles:read", "users:read", "settings:write"],
	pathname: "/home",
	band: "wide" as "narrow" | "medium" | "wide",
}));

vi.mock("@tanstack/react-router", () => ({
	useNavigate: () => () => {},
	Link: ({
		to,
		children,
		...rest
	}: { to: string; children: ReactNode } & Record<string, unknown>) => (
		<a href={to} {...rest}>
			{children}
		</a>
	),
	useRouterState: ({ select }: { select: (s: unknown) => unknown }) =>
		select({ location: { pathname: mocks.pathname } }),
	useParams: () => ({}),
}));

vi.mock("@/hooks/use-permissions", () => ({
	usePermissions: () => ({
		hasPermission: (action: string) => mocks.permissions.includes(action),
	}),
}));

vi.mock("@/hooks/use-viewport-band", () => ({
	useViewportBand: () => mocks.band,
}));

vi.mock("@/components/projects/agents/conversation-view", () => ({
	ConversationView: ({ conversationId }: { conversationId: string }) => (
		<div data-testid="conversation-view">{conversationId}</div>
	),
}));

vi.mock("@/components/projects/agents/new-conversation-thread", () => ({
	NewConversationThread: () => <div data-testid="new-conversation" />,
}));

import { ActivityBar } from "./activity-bar";
import { BottomPanelConversations } from "./bottom-panel-conversations";
import { StatusBar } from "./status-bar";
import { WorkbenchLayout } from "./workbench-layout";

/**
 * The authenticated-layout seam: the regions render, the rail hides
 * destinations the principal cannot reach, and the panel picks its
 * presentation from the viewport band. Everything below these components is
 * covered by its own suite; this file only asserts the shell's contract.
 */
function renderWorkbench(overrides: { panelOpen?: boolean } = {}) {
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false, enabled: false } },
	});
	function Wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		);
	}
	return render(
		<WorkbenchLayout
			band={mocks.band}
			activityBar={<ActivityBar />}
			sidebar={<aside data-testid="primary-sidebar" />}
			statusBar={<StatusBar />}
			panel={<BottomPanelConversations projectId="p1" />}
			panelOpen={overrides.panelOpen ?? true}
			onTogglePanel={() => {}}
		>
			<div data-testid="routed">routed</div>
		</WorkbenchLayout>,
		{ wrapper: Wrapper },
	);
}

describe("authenticated workbench", () => {
	beforeEach(() => {
		mocks.permissions = ["roles:read", "users:read", "settings:write"];
		mocks.pathname = "/home";
		mocks.band = "wide";
	});

	it("renders every workbench region", () => {
		const { getByTestId } = renderWorkbench();
		expect(getByTestId("workbench-activity-bar")).toBeInTheDocument();
		expect(getByTestId("primary-sidebar")).toBeInTheDocument();
		expect(getByTestId("routed")).toBeInTheDocument();
		expect(getByTestId("status-bar")).toBeInTheDocument();
	});

	it("hides the admin rail destination from a principal without admin access", () => {
		mocks.permissions = [];
		const { queryByTestId } = renderWorkbench();
		expect(queryByTestId("activity-admin")).toBeNull();
	});

	it("shows the admin rail destination to an administrator", () => {
		const { getByTestId } = renderWorkbench();
		expect(getByTestId("activity-admin")).toHaveAttribute(
			"href",
			"/admin/global-roles",
		);
	});

	it("docks the bottom panel on a wide viewport", () => {
		const { getByTestId } = renderWorkbench();
		expect(getByTestId("workbench-bottom-panel")).toHaveAttribute(
			"data-placement",
			"docked",
		);
	});

	it("overlays the bottom panel in the middle band", () => {
		mocks.band = "medium";
		const { getByTestId } = renderWorkbench();
		expect(getByTestId("workbench-bottom-panel")).toHaveAttribute(
			"data-placement",
			"overlay",
		);
	});

	it("does not render the panel on the narrow band", () => {
		mocks.band = "narrow";
		const { queryByTestId } = renderWorkbench();
		expect(queryByTestId("workbench-bottom-panel")).toBeNull();
	});

	it("keeps today's presentation on the narrow band", () => {
		mocks.band = "narrow";
		const { queryByTestId, getByTestId } = renderWorkbench();
		expect(queryByTestId("workbench-activity-bar")).toBeNull();
		expect(queryByTestId("status-bar")).toBeNull();
		expect(getByTestId("routed")).toBeInTheDocument();
	});
});
