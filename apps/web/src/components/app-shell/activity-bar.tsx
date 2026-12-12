import { Link, useRouterState } from "@tanstack/react-router";
import {
	FolderKanban,
	HardDrive,
	Home,
	ListChecks,
	MessageSquare,
	Settings2,
} from "lucide-react";
import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";

import { usePermissions } from "@/hooks/use-permissions";
import { cn } from "@/lib/utils";
import {
	type RailActivity,
	resolveRailActivities,
} from "@/lib/workbench-navigation";

const ACTIVITY_ICONS: Record<RailActivity["id"], ComponentType<{ className?: string }>> =
	{
		home: Home,
		myWork: ListChecks,
		conversations: MessageSquare,
		files: HardDrive,
		projects: FolderKanban,
		admin: Settings2,
	};

/**
 * The Workbench's Activity Bar: the narrow icon rail at the far left that
 * selects which view the Primary Sidebar shows (ADR-0002).
 *
 * Global destinations only — the project's own pages stay in the Primary
 * Sidebar. Destinations the principal cannot reach are not rendered at all,
 * so the rail never offers a door that is locked.
 */
export function ActivityBar({ projectId }: { projectId?: string | null }) {
	const { t } = useTranslation("appShell");
	const { hasPermission } = usePermissions();
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const activities = resolveRailActivities({
		hasAction: hasPermission,
		projectId,
	});

	return (
		<nav
			aria-label={t("activityBar.label")}
			data-testid="activity-bar"
			className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-sidebar-border bg-sidebar py-2"
		>
			{activities.map((activity) => {
				const Icon = ACTIVITY_ICONS[activity.id];
				const isActive = isPathActive(pathname, activity);
				const label = t(activity.labelKey);
				return (
					<Link
						key={activity.id}
						to={activity.to}
						aria-label={label}
						title={label}
						aria-current={isActive ? "page" : undefined}
						data-testid={`activity-${activity.id}`}
						className={cn(
							"relative flex size-10 items-center justify-center rounded-md transition-colors",
							isActive
								? "bg-primary/10 text-primary before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
								: "text-sidebar-foreground/60 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
						)}
					>
						<Icon className="size-5" />
					</Link>
				);
			})}
		</nav>
	);
}

function isPathActive(pathname: string, activity: RailActivity): boolean {
	switch (activity.id) {
		case "projects":
			return pathname === activity.to || pathname.startsWith(`${activity.to}/`);
		case "admin":
			return pathname === "/admin" || pathname.startsWith("/admin/");
		case "files":
			return pathname === "/files" || pathname.startsWith("/files/");
		case "home":
			return pathname === "/home";
		case "myWork":
			return pathname === "/my-work" || pathname.startsWith("/my-work/");
		case "conversations":
			return (
				pathname === "/conversations" || pathname.startsWith("/conversations/")
			);
	}
}
