import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import {
	activeConversationsQueryOptions,
	globalConversationsQueryOptions,
} from "@/lib/agent-api";

const RUNNING_STATUSES: readonly string[] = ["queued", "running"];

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
