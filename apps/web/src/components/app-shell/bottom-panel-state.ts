import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import {
	activeConversationsQueryOptions,
	globalConversationsQueryOptions,
} from "@/lib/agent-api";
import type { ViewportBand } from "@/lib/breakpoints";

const RUNNING_STATUSES: readonly string[] = ["queued", "running"];

/** Wide viewports dock the panel; the middle band overlays it (ADR-0002). */
export function resolvePanelPlacement(
	band: ViewportBand,
): "docked" | "overlay" {
	return band === "wide" ? "docked" : "overlay";
}

/** The Bottom Panel is part of the workbench chrome only above the narrow
 *  threshold; below it the floating chat is the conversation surface. */
export function isPanelAvailable(band: ViewportBand): boolean {
	return band !== "narrow";
}

/**
 * Counts the agent conversations currently running (queued or running)
 * among the caller's own global-chat conversations. One page is enough for
 * "is an agent active" without turning the status bar into a second list;
 * the shared list query keeps it live through the same realtime
 * invalidation the Conversations page uses. Degrades quietly to zero while
 * loading or when the endpoint is unavailable.
 */
export function useRunningConversationCount(projectId?: string | null): number {
	// Inside a project, count that project's queued and running
	// conversations; outside one, the caller's own global-chat ones. Both
	// hooks are always called and gated by `enabled`, so the scope can
	// change on navigation without breaking the hooks order.
	const project = useQuery({
		...activeConversationsQueryOptions(projectId ?? ""),
		enabled: !!projectId,
	});
	const global = useInfiniteQuery({
		...globalConversationsQueryOptions({ statuses: ["queued", "running"] }),
		enabled: !projectId,
	});

	if (projectId) {
		return (
			project.data?.items.filter((conversation) =>
				RUNNING_STATUSES.includes(conversation.status),
			).length ?? 0
		);
	}
	const items = global.data?.pages.flatMap((page) => page.items) ?? [];
	return items.filter((conversation) =>
		RUNNING_STATUSES.includes(conversation.status),
	).length;
}

/** Translation helper so components that only need the panel labels do not
 *  reach into the appShell namespace themselves. */
export function usePanelLabels() {
	const { t } = useTranslation("appShell");
	return {
		label: t("bottomPanel.label"),
		collapse: t("bottomPanel.collapse"),
		expand: t("bottomPanel.expand"),
		openConversations: t("bottomPanel.openConversations"),
	};
}

/** Storage key for whether the Bottom Panel is open. */
export const BOTTOM_PANEL_OPEN_KEY = "paca:bottom-panel-open";

/** How the conversation surface is presented for a viewport band. The
 *  narrow band uses the floating chat (today's behaviour); every wider band
 *  uses the Bottom Panel, docked or overlaying the content. */
export type ConversationPresentation = "float" | "panel";

export function resolveConversationPresentation(
	band: ViewportBand,
): ConversationPresentation {
	return band === "narrow" ? "float" : "panel";
}
