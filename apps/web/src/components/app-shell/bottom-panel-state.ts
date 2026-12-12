import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import type { AgentConversation } from "@/lib/agent-api";
import { globalConversationsQueryOptions } from "@/lib/agent-api";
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
export function useRunningConversationCount(): number {
	const { data } = useQuery({
		...globalConversationsQueryOptions({ statuses: ["queued", "running"] }),
		select: (result: { pages: { items: AgentConversation[] }[] }) =>
			result.pages
				.flatMap((page) => page.items)
				.filter((conversation) =>
					RUNNING_STATUSES.includes(conversation.status),
				).length,
	});
	return data ?? 0;
}

/** Translation helper re-exported so components that only need the panel
 *  labels do not import i18n directly. */
export function usePanelLabels() {
	const { t } = useTranslation("appShell");
	return {
		label: t("bottomPanel.label"),
		collapse: t("bottomPanel.collapse"),
		expand: t("bottomPanel.expand"),
		openConversations: t("bottomPanel.openConversations"),
	};
}
