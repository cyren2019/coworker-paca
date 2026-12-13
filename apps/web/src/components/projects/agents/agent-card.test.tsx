import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	pathname: "/agents",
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
	useRouterState: ({ select }: { select: (s: unknown) => unknown }) =>
		select({ location: { pathname: mocks.pathname } }),
}));

import type { Agent } from "@/lib/agent-api";
import { AgentCard } from "./agent-card";

function agent(overrides: Partial<Agent> = {}): Agent {
	return {
		id: "agent-1",
		agent_scope: "project",
		name: "Builder",
		handle: "builder",
		description: "",
		agent_type: "acp",
		llm_provider: "",
		llm_model: "",
		llm_base_url: "",
		acp_provider: "dsh",
		has_acp_bridge_token: false,
		has_mcp_api_key: false,
		system_prompt: "",
		git_committer_name: "",
		git_committer_email: "",
		docker_enabled: false,
		parallelism_limit: 1,
		assigned_comment_trigger: false,
		assigned_comment_window_minutes: 0,
		...overrides,
	} as Agent;
}

function renderCard(agentData: Agent) {
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false, enabled: false } },
	});
	function Wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		);
	}
	return render(
		<AgentCard agent={agentData} projectId="p1" canWrite={false} />,
		{ wrapper: Wrapper },
	);
}

describe("AgentCard experimental marker", () => {
	beforeEach(() => {
		mocks.pathname = "/agents";
	});

	it("marks an experimental provider (dsh) in the agent list", () => {
		renderCard(agent({ acp_provider: "dsh" }));
		expect(screen.getByTestId("agent-card-experimental")).toHaveTextContent(
			"Experimental",
		);
	});

	it("does not mark a settled provider", () => {
		renderCard(agent({ acp_provider: "pi" }));
		expect(
			screen.queryByTestId("agent-card-experimental"),
		).not.toBeInTheDocument();
	});
});
