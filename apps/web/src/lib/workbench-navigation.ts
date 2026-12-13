import type { ViewportBand } from "./breakpoints";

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
	labelKey:
		| "activityBar.home"
		| "activityBar.myWork"
		| "activityBar.conversations"
		| "activityBar.files"
		| "activityBar.project"
		| "activityBar.admin";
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
 * One row per administration page the old sidebar listed, with the actions
 * that make it reachable. Order is the order the rail resolves its default
 * destination in, so it mirrors the old sidebar's own order.
 */
export interface AdminDestination {
	path: string;
	labelKey:
		| "nav.globalRoles"
		| "nav.users"
		| "nav.agents"
		| "nav.serviceAccounts"
		| "nav.plugins"
		| "nav.settings"
		| "nav.changelog";
	/** Any one of these actions makes the page reachable. */
	actions: readonly string[];
	/** Match only the exact path: a deeper route below this segment (a plugin's
	 *  own admin page) has its own nav item, so this one must not also light
	 *  up for it. */
	exact?: boolean;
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
		exact: true,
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

/** Whether `pathname` names `to` or a page nested beneath it. One predicate
 *  for every active-navigation check, so a lookalike sibling segment
 *  (`/administrators` for `/admin`) never counts as active. */
export function isPathWithin(pathname: string, to: string): boolean {
	return pathname === to || pathname.startsWith(`${to}/`);
}

/** Whether one administration page is reachable for the principal. */
export function isAdminDestinationReachable(
	destination: AdminDestination,
	hasAction: HasAction,
): boolean {
	return (
		destination.actions.length > 0 &&
		destination.actions.some((action) => hasAction(action))
	);
}

/** Whether the principal can reach any administration page at all. */
export function canReachAdministration(hasAction: HasAction): boolean {
	return ADMIN_DESTINATIONS.some((d) => isAdminDestinationReachable(d, hasAction));
}

/** The administration pages the principal can reach, in list order. Pages
 *  that need no specific action (What's New) are reachable exactly when the
 *  principal can reach administration at all — the same rule the old sidebar
 *  applied when it rendered the whole section. */
export function reachableAdminDestinations(
	hasAction: HasAction,
): AdminDestination[] {
	if (!canReachAdministration(hasAction)) return [];
	return ADMIN_DESTINATIONS.filter(
		(d) => d.actions.length === 0 || isAdminDestinationReachable(d, hasAction),
	);
}

/** The admin page the rail's Administration entry opens: the first reachable
 *  destination on a permission-gated page, or null when administration is
 *  out of reach. What's New never drives the entry (it is not the reason the
 *  section appears). */
export function resolveAdminEntryPath(hasAction: HasAction): string | null {
	const destination = ADMIN_DESTINATIONS.find((d) =>
		isAdminDestinationReachable(d, hasAction),
	);
	return destination?.path ?? null;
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

/**
 * The section of the Primary Sidebar a pathname belongs to. Project pages
 * keep their own navigation (ADR-0002), so any project path resolves to
 * `project` regardless of the deeper segment.
 */
export type WorkbenchArea = "project" | "workspace" | "files" | "admin";

/** The areas the global (outside-a-project) sidebar can select. */
export type GlobalArea = Exclude<WorkbenchArea, "project">;

export function resolveWorkbenchArea(
	pathname: string,
	projectId?: string | null,
): WorkbenchArea {
	if (projectId) return "project";
	if (isPathWithin(pathname, "/admin")) return "admin";
	if (isPathWithin(pathname, "/files")) return "files";
	return "workspace";
}

/** Whether an activity is the one the current route belongs to. The rail's
 *  Administration and Files entries lead to one page inside their area, so
 *  membership is decided by the resolved area — a deep link to
 *  `/admin/settings/security` still selects Administration. The workspace
 *  activities each own a single route. */
export function isActivityActive(
	pathname: string,
	activity: RailActivity,
	projectId?: string | null,
): boolean {
	switch (activity.id) {
		case "admin":
			return resolveWorkbenchArea(pathname, projectId) === "admin";
		case "files":
			return resolveWorkbenchArea(pathname, projectId) === "files";
		default:
			return isPathWithin(pathname, activity.to);
	}
}

/** A block of the global Primary Sidebar. The `extension` entry is the
 *  plugin-contributed general section, kept explicitly in the order so a
 *  plugin's section keeps its position. */
export type GlobalSidebarSection =
	| "workspace"
	| "files"
	| "admin"
	| "plugins"
	| "extension";

/** The pre-workbench sidebar rendered every global section in this order, in
 *  one scrolling column. The narrow band keeps exactly that (spec #2 Out of
 *  Scope, story 14). */
export const LEGACY_GLOBAL_SIDEBAR_ORDER: readonly GlobalSidebarSection[] = [
	"workspace",
	"files",
	"extension",
	"admin",
	"plugins",
];

/** The sections the Primary Sidebar shows, in order. Above the narrow band
 *  the Activity Bar selects the area, so only that area's contents render
 *  (ADR-0002); below it the legacy single scrolling column is unchanged. */
export function resolveGlobalSidebarEntries(
	area: GlobalArea,
	band: ViewportBand,
): GlobalSidebarSection[] {
	if (band === "narrow") return [...LEGACY_GLOBAL_SIDEBAR_ORDER];
	switch (area) {
		case "files":
			return ["files", "extension"];
		case "admin":
			return ["admin", "plugins", "extension"];
		default:
			return ["workspace", "extension"];
	}
}
