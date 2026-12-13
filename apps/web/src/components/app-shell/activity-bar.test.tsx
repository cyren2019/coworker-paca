import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	permissions: [] as string[],
	pathname: "/home",
}));

vi.mock("@tanstack/react-router", () => ({
	Link: ({
		to,
		children,
		...rest
	}: {
		to: string;
		children: ReactNode;
	} & Record<string, unknown>) => (
		<a href={to} {...rest}>
			{children}
		</a>
	),
	useRouterState: ({ select }: { select: (s: unknown) => unknown }) =>
		select({ location: { pathname: mocks.pathname } }),
}));

vi.mock("@/hooks/use-permissions", () => ({
	usePermissions: () => ({
		hasPermission: (action: string) => mocks.permissions.includes(action),
	}),
}));

import { ActivityBar } from "./activity-bar";

function railLabels() {
	return screen
		.getAllByRole("link")
		.map((link) => link.getAttribute("aria-label"));
}

describe("ActivityBar", () => {
	beforeEach(() => {
		mocks.permissions = [];
		mocks.pathname = "/home";
	});

	it("offers the always-available global destinations", () => {
		render(<ActivityBar />);
		expect(screen.getByTestId("activity-bar")).toBeInTheDocument();
		expect(railLabels()).toEqual(["Home", "My work", "Conversations"]);
	});

	it("hides Files when the principal cannot read files", () => {
		render(<ActivityBar />);
		expect(screen.queryByTestId("activity-files")).not.toBeInTheDocument();
	});

	it("shows Files when the principal can read files", () => {
		mocks.permissions = ["files:read"];
		render(<ActivityBar />);
		expect(screen.getByTestId("activity-files")).toHaveAttribute(
			"href",
			"/files",
		);
	});

	it("hides the admin entry without an admin permission", () => {
		mocks.permissions = ["tasks:write"];
		render(<ActivityBar />);
		expect(screen.queryByTestId("activity-admin")).not.toBeInTheDocument();
	});

	it("points the admin entry at the first reachable admin page", () => {
		mocks.permissions = ["users:read"];
		render(<ActivityBar />);
		expect(screen.getByTestId("activity-admin")).toHaveAttribute(
			"href",
			"/admin/users",
		);
	});

	it("adds the current project as a destination inside a project", () => {
		render(<ActivityBar projectId="proj-1" />);
		expect(screen.getByTestId("activity-projects")).toHaveAttribute(
			"href",
			"/projects/proj-1",
		);
	});

	it("marks the destination for the current page as active", () => {
		mocks.pathname = "/admin/users";
		mocks.permissions = ["users:read"];
		render(<ActivityBar />);
		expect(screen.getByTestId("activity-admin")).toHaveAttribute(
			"aria-current",
			"page",
		);
		expect(screen.getByTestId("activity-home")).not.toHaveAttribute(
			"aria-current",
		);
	});

	it("keeps the area active on a deep-linked page beneath it", () => {
		mocks.pathname = "/admin/settings/security";
		mocks.permissions = ["users:read"];
		render(<ActivityBar />);
		expect(screen.getByTestId("activity-admin")).toHaveAttribute(
			"aria-current",
			"page",
		);
	});

	it("does not treat a lookalike path as a destination", () => {
		mocks.pathname = "/filesystem";
		render(<ActivityBar />);
		expect(screen.queryByTestId("activity-files")).not.toBeInTheDocument();
		expect(screen.getByTestId("activity-home")).not.toHaveAttribute(
			"aria-current",
		);
	});
});
