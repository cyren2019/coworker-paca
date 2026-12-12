import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	pages: { items: [] as { id: string; title: string; status: string }[] },
}));

vi.mock("@/lib/agent-api", async () => {
	const actual =
		await vi.importActual<typeof import("@/lib/agent-api")>("@/lib/agent-api");
	return {
		...actual,
		conversationsQueryOptions: (projectId: string) => ({
			queryKey: ["projects", projectId, "conversations", {}],
			queryFn: async () => mocks.pages,
			initialPageParam: undefined,
			getNextPageParam: () => undefined,
		}),
		globalConversationsQueryOptions: () => ({
			queryKey: ["global-chat", "conversations", {}],
			queryFn: async () => mocks.pages,
			initialPageParam: undefined,
			getNextPageParam: () => undefined,
		}),
	};
});

vi.mock("@/components/projects/agents/conversation-view", () => ({
	ConversationView: ({ conversationId }: { conversationId: string }) => (
		<div data-testid="conversation-view">{conversationId}</div>
	),
}));

vi.mock("@/components/projects/agents/new-conversation-thread", () => ({
	NewConversationThread: () => <div data-testid="new-conversation" />,
}));

import { BottomPanelConversations } from "./bottom-panel-conversations";

function renderPanel(projectId?: string) {
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	function Wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		);
	}
	return render(<BottomPanelConversations projectId={projectId} />, {
		wrapper: Wrapper,
	});
}

describe("BottomPanelConversations", () => {
	beforeEach(() => {
		mocks.pages = { items: [] };
	});

	it("shows the new-conversation composer when nothing is selected", async () => {
		renderPanel("p1");
		expect(await screen.findByTestId("new-conversation")).toBeInTheDocument();
	});

	it("lists the conversations and opens the first by default", async () => {
		mocks.pages = {
			items: [
				{ id: "c1", title: "First", status: "running" },
				{ id: "c2", title: "Second", status: "finished" },
			],
		};
		renderPanel("p1");
		expect(await screen.findByText("First")).toBeInTheDocument();
		expect(screen.getByText("Second")).toBeInTheDocument();
		expect(await screen.findByTestId("conversation-view")).toHaveTextContent(
			"c1",
		);
	});

	it("switches to a conversation when its row is selected", async () => {
		mocks.pages = {
			items: [
				{ id: "c1", title: "First", status: "finished" },
				{ id: "c2", title: "Second", status: "running" },
			],
		};
		renderPanel("p1");
		const row = (await screen.findByText("Second")).closest("button");
		expect(row).not.toBeNull();
		if (row) fireEvent.click(row);
		expect(await screen.findByTestId("conversation-view")).toHaveTextContent(
			"c2",
		);
	});
});
