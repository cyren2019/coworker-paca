import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { useRunningConversationCount } from "@/components/app-shell/bottom-panel-state";
import {
	retryRealtimeConnection,
	useRealtimeConnected,
} from "@/hooks/use-realtime-connected";
import type { ThemeMode } from "@/hooks/use-theme-mode";
import { useThemeMode } from "@/hooks/use-theme-mode";
import { projectQueryOptions } from "@/lib/project-api";
import { cn } from "@/lib/utils";
import { versionQueryOptions } from "@/lib/version-api";

const THEME_MODES: readonly {
	mode: ThemeMode;
	labelKey: "theme.light" | "theme.dark" | "theme.auto";
}[] = [
	{ mode: "light", labelKey: "theme.light" },
	{ mode: "dark", labelKey: "theme.dark" },
	{ mode: "auto", labelKey: "theme.auto" },
];

/**
 * The thin strip along the bottom of the Workbench (GLOSSARY: Status Bar).
 * Each item is independent and degrades quietly when its data is unavailable:
 * connection state from the realtime socket, the current project derived
 * from the route, the running agent-conversation count, the theme control,
 * and the running version.
 */
export function StatusBar() {
	const connected = useRealtimeConnected();
	const { projectId } = useParams({ strict: false });
	const running = useRunningConversationCount(projectId);

	return (
		<footer
			data-testid="status-bar"
			className="flex h-7 min-w-0 items-center gap-4 overflow-hidden border-t border-border/60 bg-sidebar px-3 text-xs text-muted-foreground"
		>
			<ConnectionItem connected={connected} />
			{projectId ? <ProjectItem projectId={projectId} /> : null}
			<RunningItem count={running} />
			<div className="ml-auto flex shrink-0 items-center gap-4">
				<ThemeItem />
				<VersionItem />
			</div>
		</footer>
	);
}

function ConnectionItem({ connected }: { connected: boolean }) {
	const { t } = useTranslation("appShell");
	return (
		<button
			type="button"
			data-testid="status-connection"
			data-state={connected ? "connected" : "disconnected"}
			title={connected ? t("statusBar.connected") : t("statusBar.reconnect")}
			onClick={() => {
				if (!connected) retryRealtimeConnection();
			}}
			className={cn(
				"flex items-center gap-1.5 transition-colors",
				connected ? "text-muted-foreground" : "text-destructive",
			)}
		>
			<span
				aria-hidden="true"
				className={cn(
					"size-1.5 rounded-full",
					connected ? "bg-success" : "bg-destructive",
				)}
			/>
			<span>
				{connected ? t("statusBar.connected") : t("statusBar.disconnected")}
			</span>
		</button>
	);
}

function ProjectItem({ projectId }: { projectId: string }) {
	const { t } = useTranslation("appShell");
	const { data: project } = useQuery({
		...projectQueryOptions(projectId),
		retry: false,
	});
	if (!project) return null;
	return (
		<span
			data-testid="status-project"
			className="hidden truncate sm:inline"
			title={t("statusBar.project", { name: project.name })}
		>
			{t("statusBar.project", { name: project.name })}
		</span>
	);
}

function RunningItem({ count }: { count: number }) {
	const { t } = useTranslation("appShell");
	if (count <= 0) return null;
	return (
		<span data-testid="status-running" className="flex items-center gap-1.5">
			<span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
			{t("statusBar.running", { count })}
		</span>
	);
}

function ThemeItem() {
	const { t } = useTranslation("appShell");
	const { mode, set } = useThemeMode();
	return (
		<fieldset
			data-testid="status-theme"
			className="flex items-center gap-1 border-0 p-0"
			aria-label={t("theme.label")}
		>
			{THEME_MODES.map(({ mode: m, labelKey }) => (
				<button
					key={m}
					type="button"
					onClick={() => set(m)}
					aria-pressed={mode === m}
					title={t(labelKey)}
					className={cn(
						"rounded px-1.5 py-0.5 transition-colors",
						mode === m
							? "bg-sidebar-accent text-sidebar-accent-foreground"
							: "hover:text-foreground",
					)}
				>
					{t(labelKey)}
				</button>
			))}
		</fieldset>
	);
}

function VersionItem() {
	const { t } = useTranslation("appShell");
	const { data } = useQuery(versionQueryOptions());
	if (!data?.current) return null;
	return (
		<span
			data-testid="status-version"
			className="hidden sm:inline"
			title={t("statusBar.version")}
		>
			v{data.current}
		</span>
	);
}
