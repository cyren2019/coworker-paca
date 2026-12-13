import { describe, expect, it } from "vitest";

import {
	ADMIN_DESTINATIONS,
	isActivityActive,
	PREVIOUSLY_REACHABLE_GLOBAL_PATHS,
	reachableAdminDestinations,
	resolveAdminEntryPath,
	resolveGlobalSidebarEntries,
	resolveRailActivities,
	resolveWorkbenchArea,
} from "./workbench-navigation";

const allowAll = (_action: string) => true;
const allowNone = (_action: string) => false;

describe("resolveRailActivities", () => {
	it("always offers Home, My work and Conversations", () => {
		const ids = resolveRailActivities({ hasAction: allowNone }).map(
			(item) => item.id,
		);
		expect(ids).toEqual(["home", "myWork", "conversations"]);
	});

	it("hides Files without files:read", () => {
		const denied = resolveRailActivities({ hasAction: allowNone }).map(
			(item) => item.id,
		);
		expect(denied).not.toContain("files");

		const allowed = resolveRailActivities({
			hasAction: (action) => action === "files:read",
		}).map((item) => item.id);
		expect(allowed).toContain("files");
	});

	it("shows the admin rail entry only when the principal can reach an admin page", () => {
		expect(
			resolveRailActivities({ hasAction: allowNone }).some(
				(item) => item.id === "admin",
			),
		).toBe(false);

		expect(
			resolveRailActivities({
				hasAction: (action) => action === "users:read",
			}).find((item) => item.id === "admin")?.to,
		).toBe("/admin/users");
	});

	it("adds a Projects entry only inside a project", () => {
		const outside = resolveRailActivities({ hasAction: allowAll });
		expect(outside.some((item) => item.id === "projects")).toBe(false);

		const inside = resolveRailActivities({
			hasAction: allowAll,
			projectId: "proj-1",
		});
		expect(inside.find((item) => item.id === "projects")?.to).toBe(
			"/projects/proj-1",
		);
	});
});

describe("resolveAdminEntryPath", () => {
	it("returns null when no admin page is reachable", () => {
		expect(resolveAdminEntryPath(allowNone)).toBeNull();
	});

	it("prefers the first reachable admin destination in list order", () => {
		expect(resolveAdminEntryPath((action) => action === "settings:write")).toBe(
			"/admin/settings",
		);
		expect(
			resolveAdminEntryPath(
				(action) => action === "users:read" || action === "roles:read",
			),
		).toBe("/admin/global-roles");
	});
});

describe("reachableAdminDestinations", () => {
	it("returns every page the principal can reach, in list order", () => {
		const paths = reachableAdminDestinations((action) =>
			["users:read", "settings:write"].includes(action),
		).map((destination) => destination.path);
		expect(paths).toEqual([
			"/admin/users",
			"/admin/settings",
			"/admin/changelog",
		]);
	});

	it("keeps What's New reachable for anyone who can reach administration", () => {
		expect(ADMIN_DESTINATIONS.some((d) => d.path === "/admin/changelog")).toBe(
			true,
		);
		expect(reachableAdminDestinations((a) => a === "users:read")).toContainEqual(
			expect.objectContaining({ path: "/admin/changelog" }),
		);
		expect(reachableAdminDestinations(allowNone)).toEqual([]);
	});
});

describe("navigation parity", () => {
	it("covers every previously reachable global destination", () => {
		// What the pre-workbench global sidebar exposed: the three workspace
		// links, the workspace Files section, and the administration entries
		// (including What's New). This list is the guard: dropping any of them
		// from the rail or sidebar fails this test.
		const rail = new Set(
			resolveRailActivities({
				hasAction: allowAll,
				projectId: "proj-1",
			}).map((item) => item.to),
		);
		const admin = new Set(
			reachableAdminDestinations(allowAll).map((d) => d.path),
		);
		const files = new Set([
			"/files",
			"/files/recent",
			"/files/starred",
			"/files/trash",
		]);

		for (const path of PREVIOUSLY_REACHABLE_GLOBAL_PATHS) {
			expect(
				rail.has(path) || admin.has(path) || files.has(path),
				`${path} is no longer reachable`,
			).toBe(true);
		}
	});
});

describe("resolveWorkbenchArea", () => {
	it("keeps every project page in the project area", () => {
		expect(resolveWorkbenchArea("/projects/p1/tasks/x", "p1")).toBe("project");
	});

	it("separates the files and admin areas from the workspace area", () => {
		expect(resolveWorkbenchArea("/files/recent")).toBe("files");
		expect(resolveWorkbenchArea("/admin/users")).toBe("admin");
		expect(resolveWorkbenchArea("/home")).toBe("workspace");
		expect(resolveWorkbenchArea("/my-work")).toBe("workspace");
	});

	it("derives the area from the route so deep links select the right view", () => {
		// A deep link to a nested admin page lands in the admin area even
		// though the rail's own entry points at its first page.
		expect(resolveWorkbenchArea("/admin/settings/security")).toBe("admin");
		expect(resolveWorkbenchArea("/files/trash")).toBe("files");
	});

	it("does not treat a lookalike prefix as the area", () => {
		expect(resolveWorkbenchArea("/administrators")).toBe("workspace");
		expect(resolveWorkbenchArea("/filesystem")).toBe("workspace");
	});
});

describe("isActivityActive", () => {
	const admin = {
		id: "admin" as const,
		to: "/admin/users",
		labelKey: "activityBar.admin" as const,
	};
	const files = {
		id: "files" as const,
		to: "/files",
		labelKey: "activityBar.files" as const,
	};

	it("selects the area for any page inside it, however deep the link", () => {
		expect(isActivityActive("/admin/settings/security", admin)).toBe(true);
		expect(isActivityActive("/files/trash", files)).toBe(true);
	});

	it("does not select an area for a lookalike path", () => {
		expect(isActivityActive("/administrators", admin)).toBe(false);
		expect(isActivityActive("/filesystem", files)).toBe(false);
	});

	it("never selects a global area while inside a project", () => {
		expect(
			isActivityActive("/projects/p1/files", files, "p1"),
		).toBe(false);
	});
});

describe("resolveGlobalSidebarEntries", () => {
	it("selects only the active area's section above the narrow band", () => {
		expect(resolveGlobalSidebarEntries("workspace", "wide")).toEqual([
			"workspace",
			"extension",
		]);
		expect(resolveGlobalSidebarEntries("files", "medium")).toEqual([
			"files",
			"extension",
		]);
		expect(resolveGlobalSidebarEntries("admin", "wide")).toEqual([
			"admin",
			"plugins",
			"extension",
		]);
	});

	it("keeps the pre-workbench single scrolling sidebar on the narrow band", () => {
		// Every global section, in the order the old sidebar rendered them —
		// the narrow band must not inherit the Activity Bar selection
		// (spec #2 Out of Scope, story 14).
		const legacy = ["workspace", "files", "extension", "admin", "plugins"];
		expect(resolveGlobalSidebarEntries("workspace", "narrow")).toEqual(legacy);
		expect(resolveGlobalSidebarEntries("files", "narrow")).toEqual(legacy);
		expect(resolveGlobalSidebarEntries("admin", "narrow")).toEqual(legacy);
	});
});
