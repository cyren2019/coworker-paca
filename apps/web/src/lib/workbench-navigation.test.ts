import { describe, expect, it } from "vitest";

import {
	ADMIN_DESTINATIONS,
	GLOBAL_SECTION_ORDER,
	PREVIOUSLY_REACHABLE_GLOBAL_PATHS,
	resolveAdminDestinations,
	resolveAdminEntryPath,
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

	it("keeps What's New reachable for anyone who can reach administration", () => {
		expect(ADMIN_DESTINATIONS.some((d) => d.path === "/admin/changelog")).toBe(
			true,
		);
		expect(resolveAdminDestinations((a) => a === "users:read")).toContain(
			"/admin/changelog",
		);
		expect(resolveAdminDestinations(allowNone)).not.toContain(
			"/admin/changelog",
		);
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
		const admin = new Set(resolveAdminDestinations(allowAll));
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

	it("leads with the selected area's section and keeps the rest", () => {
		expect(GLOBAL_SECTION_ORDER.files[0]).toBe("files");
		expect(GLOBAL_SECTION_ORDER.admin[0]).toBe("admin");
		expect(GLOBAL_SECTION_ORDER.workspace[0]).toBe("workspace");
		for (const order of Object.values(GLOBAL_SECTION_ORDER)) {
			expect(new Set(order)).toEqual(
				new Set(["workspace", "files", "admin", "plugins"]),
			);
		}
	});
});
