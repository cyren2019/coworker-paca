import { useInfiniteQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ConversationView } from "@/components/projects/agents/conversation-view";
import { NewConversationThread } from "@/components/projects/agents/new-conversation-thread";
import { Button } from "@/components/ui/button";
import {
	CONVERSATION_STATUS_LABELS,
	conversationsQueryOptions,
	globalConversationsQueryOptions,
} from "@/lib/agent-api";
import { cn } from "@/lib/utils";

/**
 * The Bottom Panel's contents: the Agent Conversation surface, docked under
 * the routed content. It shares the same components the full Conversations
 * page and the floating chat use (`ConversationView`, `NewConversationThread`)
 * rather than forking them — the panel only decides which conversation it is
 * looking at.
 *
 * Environment terminals are deliberately not part of this panel (ADR-0002).
 */
export function BottomPanelConversations({
	projectId,
}: {
	/** Absent outside a project: the panel then lists the caller's own
	 *  global-chat conversations, exactly like the global Conversations page. */
	projectId?: string | null;
}) {
	const { t } = useTranslation("appShell");
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [composing, setComposing] = useState(false);

	const { data } = useInfiniteQuery(
		projectId
			? conversationsQueryOptions(projectId)
			: globalConversationsQueryOptions(),
	);
	const conversations = data?.pages.flatMap((page) => page.items) ?? [];
	const activeId = selectedId ?? conversations[0]?.id ?? null;

	return (
		<div className="flex h-full min-h-0">
			<div className="flex w-64 shrink-0 flex-col border-r border-border/60">
				<div className="flex h-9 shrink-0 items-center justify-between px-2">
					<span className="text-xs font-semibold text-muted-foreground">
						{t("bottomPanel.conversations")}
					</span>
					<Button
						size="icon-sm"
						variant="ghost"
						aria-label={t("bottomPanel.newConversation")}
						onClick={() => {
							setComposing(true);
							setSelectedId(null);
						}}
					>
						<Plus className="size-3.5" />
					</Button>
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto p-1">
					{conversations.length === 0 ? (
						<p className="px-2 py-3 text-xs text-muted-foreground">
							{t("bottomPanel.noConversations")}
						</p>
					) : (
						conversations.map((conversation) => (
							<button
								key={conversation.id}
								type="button"
								data-testid="panel-conversation"
								data-active={
									!composing && conversation.id === activeId
										? "true"
										: undefined
								}
								onClick={() => {
									setComposing(false);
									setSelectedId(conversation.id);
								}}
								className={cn(
									"flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted",
									!composing && conversation.id === activeId
										? "bg-muted text-foreground"
										: "text-muted-foreground",
								)}
							>
								<span className="truncate">
									{conversation.title || t("bottomPanel.untitledConversation")}
								</span>
								<span className="shrink-0 text-[10px] uppercase tracking-wide">
									{CONVERSATION_STATUS_LABELS[conversation.status]}
								</span>
							</button>
						))
					)}
				</div>
			</div>
			<div className="flex min-h-0 min-w-0 flex-1 flex-col">
				{composing || !activeId ? (
					<NewConversationThread projectId={projectId ?? undefined} />
				) : (
					<ConversationView
						key={activeId}
						projectId={projectId ?? undefined}
						conversationId={activeId}
					/>
				)}
			</div>
		</div>
	);
}
