import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	connection: "connecting" as "connecting" | "connected" | "disconnected",
	running: 0,
	params: {} as { projectId?: string },
	project: null as { id: string; name: string } | null,
	version: null as { current: string } | null,
	themeMode: "auto" as "light" | "dark" | "auto",
	setTheme: vi.fn(),
	retry: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
	useParams: () => mocks.params,
}));

vi.mock("@/hooks/use-realtime-connected", () => ({
	useRealtimeConnectionState: () => mocks.connection,
	retryRealtimeConnection: mocks.retry,
}));

vi.mock("@/hooks/use-running-conversation-count", () => ({
	useRunningConversationCount: () => mocks.running,
}));

vi.mock("@/hooks/use-theme-mode", () => ({
	useThemeMode: () => ({ mode: mocks.themeMode, set: mocks.setTheme }),
}));

vi.mock("@/lib/project-api", async () => {
	const actual =
		await vi.importActual<typeof import("@/lib/project-api")>(
			"@/lib/project-api",
		);
	return {
		...actual,
		projectQueryOptions: (id: string) => ({
			queryKey: ["project", id],
			queryFn: async () => mocks.project,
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
		versionQueryOptions: () => ({
			queryKey: ["version"],
			queryFn: async () => mocks.version,
		}),
	};
});

import { StatusBar } from "./status-bar";

function renderStatusBar(withProject = false) {
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	function Wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		);
	}
	if (withProject) mocks.params = { projectId: "p1" };
	return render(<StatusBar />, { wrapper: Wrapper });
}

describe("StatusBar", () => {
	beforeEach(() => {
		mocks.connection = "connecting";
		mocks.running = 0;
		mocks.params = {};
		mocks.project = null;
		mocks.version = null;
		mocks.themeMode = "auto";
		vi.clearAllMocks();
	});

	it("shows a connected state from the realtime socket", async () => {
		mocks.connection = "connected";
		renderStatusBar();
		const item = screen.getByTestId("status-connection");
		expect(item).toHaveTextContent("Connected");
		expect(item).toHaveAttribute("data-state", "connected");

		// Nothing to retry while connected.
		await userEvent.click(item);
		expect(mocks.retry).not.toHaveBeenCalled();
	});

	it("shows a neutral connecting state until the socket has connected", async () => {
		// A normal page load must not paint "Disconnected" (story 15 is about
		// a dropped connection, not a not-yet-established one).
		mocks.connection = "connecting";
		renderStatusBar();
		const item = screen.getByTestId("status-connection");
		expect(item).toHaveTextContent("Connecting");
		expect(item).toHaveAttribute("data-state", "connecting");

		await userEvent.click(item);
		expect(mocks.retry).not.toHaveBeenCalled();
	});

	it("shows a disconnected state and retries on click", async () => {
		mocks.connection = "disconnected";
		renderStatusBar();
		const item = screen.getByTestId("status-connection");
		expect(item).toHaveTextContent("Disconnected");
		expect(item).toHaveAttribute("data-state", "disconnected");

		await userEvent.click(item);
		expect(mocks.retry).toHaveBeenCalledTimes(1);
	});

	it("shows the current project derived from the route", async () => {
		mocks.project = { id: "p1", name: "Apollo" };
		renderStatusBar(true);
		expect(await screen.findByTestId("status-project")).toHaveTextContent(
			"Apollo",
		);
	});

	it("hides the project item outside a project", () => {
		renderStatusBar();
		expect(screen.queryByTestId("status-project")).not.toBeInTheDocument();
	});

	it("shows the running conversation count when there is one", () => {
		mocks.running = 2;
		renderStatusBar();
		expect(screen.getByTestId("status-running")).toHaveTextContent("2");
	});

	it("hides the running count when nothing is running", () => {
		renderStatusBar();
		expect(screen.queryByTestId("status-running")).not.toBeInTheDocument();
	});

	it("offers the theme control and switches modes", async () => {
		mocks.themeMode = "light";
		renderStatusBar();
		const dark = screen.getByRole("button", { name: "Dark" });
		await userEvent.click(dark);
		expect(mocks.setTheme).toHaveBeenCalledWith("dark");
	});

	it("shows the running version when it is available", async () => {
		mocks.version = { current: "1.4.2" };
		renderStatusBar();
		expect(await screen.findByTestId("status-version")).toHaveTextContent(
			"v1.4.2",
		);
	});
});
