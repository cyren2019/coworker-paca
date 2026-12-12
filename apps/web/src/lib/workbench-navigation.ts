import type { ComponentType } from "react";

/**
 * The Activity Bar's global destinations (ADR-0002: global only — a project's
 * own pages stay in the Primary Sidebar). Kept as data so the rail's
 * visibility rules and the navigation-parity test share one source of truth
 * rather than re-deriving the same permission checks.
 */
export interface RailActivity {
	id: "home" | "myWork" | "conversations" | "files" | "projects" | "admin";
	/** Route the Activity Bar item navigates to. */
	to: string;
	/** Translation key for the item's label/tooltip (appShell namespace). */
	labelKey: string;
}

const WORKSPACE_ACTIVITIES: readonly RailActivity[] = [
	{ id: "home", to: "/home", labelKey: "activityBar.home" },
	{ id: "myWork", to: "/my-work", labelKey: "activityBar.myWork" },
	{
		id: "conversations",
		to: "/conversations",
		labelKey: "activityBar.conversations",
	},
];

/**
 * One row per administration page the old sidebar listed, with the action
 * that makes it reachable. Order is the order the rail resolves its default
 * destination in, so it mirrors the old sidebar's own order.
 */
export interface AdminDestination {
	path: string;
	labelKey: string;
	/** Any one of these actions makes the page reachable. */
	actions: readonly string[];
}

export const ADMIN_DESTINATIONS: readonly AdminDestination[] = [
	{
		path: "/admin/global-roles",
		labelKey: "nav.globalRoles",
		actions: ["roles:read", "roles:write"],
	},
	{
		path: "/admin/users",
		labelKey: "nav.users",
		actions: ["users:read", "users:write"],
	},
	{
		path: "/admin/agents",
		labelKey: "nav.agents",
		actions: ["agents:read", "agents:write"],
	},
	{
		path: "/admin/service-accounts",
		labelKey: "nav.serviceAccounts",
		actions: ["service_accounts:read", "service_accounts:write"],
	},
	{
		path: "/admin/plugins",
		labelKey: "nav.plugins",
		actions: ["plugins:write"],
	},
	{
		path: "/admin/settings",
		labelKey: "nav.settings",
		actions: [
			"settings:write",
			"settings.sso:write",
			"settings.security:write",
		],
	},
	// Reachable by any authenticated user once they are in administration at
	// all; it is never the reason the entry appears.
	{
		path: "/admin/changelog",
		labelKey: "nav.changelog",
		actions: [],
	},
];

export type HasAction = (action: string) => boolean;

function canReachAdminDestination(
	destination: AdminDestination,
	hasAction: HasAction,
): boolean {
	return (
		destination.actions.length > 0 &&
		destination.actions.some((action) => hasAction(action))
	);
}

/** The admin page the rail's Administration entry opens: the first reachable
 *  destination in list order, or null when administration is out of reach. */
export function resolveAdminEntryPath(hasAction: HasAction): string | null {
	const destination = ADMIN_DESTINATIONS.find((d) =>
		canReachAdminDestination(d, hasAction),
	);
	return destination?.path ?? null;
}

/** Whether the principal can reach any administration page at all. */
export function canReachAdministration(hasAction: HasAction): boolean {
	return ADMIN_DESTINATIONS.some((d) => canReachAdminDestination(d, hasAction));
}

/**
 * The Activity Bar's items for the principal and current location. Global
 * destinations only; a project adds the project itself, whose sidebar shows
 * the project-internal pages.
 */
export function resolveRailActivities({
	hasAction,
	projectId,
}: {
	hasAction: HasAction;
	projectId?: string | null;
}): RailActivity[] {
	const activities: RailActivity[] = [];

	if (projectId) {
		activities.push({
			id: "projects",
			to: `/projects/${projectId}`,
			labelKey: "activityBar.project",
		});
	}

	activities.push(...WORKSPACE_ACTIVITIES);

	if (hasAction("files:read")) {
		activities.push({
			id: "files",
			to: "/files",
			labelKey: "activityBar.files",
		});
	}

	const adminPath = resolveAdminEntryPath(hasAction);
	if (adminPath) {
		activities.push({
			id: "admin",
			to: adminPath,
			labelKey: "activityBar.admin",
		});
	}

	return activities;
}

/**
 * Every global destination the pre-workbench sidebar exposed. The
 * navigation-parity test walks this list so the restructure cannot silently
 * drop a page.
 */
export const PREVIOUSLY_REACHABLE_GLOBAL_PATHS: readonly string[] = [
	"/home",
	"/my-work",
	"/conversations",
	"/files",
	"/files/recent",
	"/files/starred",
	"/files/trash",
	...ADMIN_DESTINATIONS.map((d) => d.path),
];

/** The rail's icon per activity. Kept here so the data above and the
 *  component that draws it cannot drift apart. */
export type RailIcon = ComponentType<{ className?: string }>;

/**
 * The section of the Primary Sidebar a pathname belongs to. Project pages
 * keep their own navigation (ADR-0002), so any project path resolves to
 * `project` regardless of the deeper segment.
 */
export type WorkbenchArea = "project" | "workspace" | "files" | "admin";

export function resolveWorkbenchArea(
	pathname: string,
	projectId?: string | null,
): WorkbenchArea {
	if (projectId) return "project";
	if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
	if (pathname === "/files" || pathname.startsWith("/files/")) return "files";
	return "workspace";
}

/**
 * The order the Primary Sidebar's global sections appear in for an area.
 * The selected area's section leads; every other section stays present so no
 * destination is lost and the narrow band can fall back to today's order.
 */
export const GLOBAL_SECTION_ORDER: Record<
	Exclude<WorkbenchArea, "project">,
	readonly ("workspace" | "files" | "admin" | "plugins")[]
> = {
	workspace: ["workspace", "files", "admin", "plugins"],
	files: ["files", "workspace", "admin", "plugins"],
	admin: ["admin", "plugins", "workspace", "files"],
};
