import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
	CatchBoundary,
	createFileRoute,
	Outlet,
	redirect,
	useParams,
	useRouterState,
} from "@tanstack/react-router";
import { type CSSProperties, lazy, Suspense, useEffect } from "react";
import { useTranslation } from "react-i18next";

import { ActivityBar } from "@/components/app-shell/activity-bar";
import { AppSidebar } from "@/components/app-shell/app-sidebar";
import {
	BOTTOM_PANEL_OPEN_KEY,
	resolveConversationPresentation,
} from "@/components/app-shell/bottom-panel-state";
import { GlobalSearchDialog } from "@/components/app-shell/global-search";
import { NotificationBell } from "@/components/app-shell/notification-bell";
import { StatusBar } from "@/components/app-shell/status-bar";
import { WorkbenchLayout } from "@/components/app-shell/workbench-layout";
import { RouteErrorComponent } from "@/components/route-error-boundary";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useNotificationCatchUp } from "@/hooks/use-notification-catch-up";
import { usePersistedFlag } from "@/hooks/use-persisted-flag";
import { useViewportBand } from "@/hooks/use-viewport-band";
import { onTokenRefreshed } from "@/lib/api-client";
import { isPasswordChangeRequired } from "@/lib/api-error";
import { currentUserQueryOptions } from "@/lib/auth-api";
import { isDoNotDisturbActive } from "@/lib/do-not-disturb";
import { playNotificationSound } from "@/lib/notification-sound";
import {
	BOTTOM_PANEL_PANE,
	SIDEBAR_PANE,
	usePaneWidth,
} from "@/lib/pane-width";
import { PluginRegistryProvider } from "@/lib/plugins/registry";
import { type PushSettings, pushSettingsQueryOptions } from "@/lib/push-api";
import { ShortcutProvider } from "@/lib/shortcuts/provider";
import {
	connectSocket,
	disconnectSocket,
	getSocket,
	reconnectSocketIfDown,
} from "@/lib/socket-client";
import { cn } from "@/lib/utils";

// Lazy: pulls in the chat thread and the agent/conversation stack, which
// is otherwise dead weight on every authenticated page (dashboard, admin,
// settings, ...) since the panel starts closed and most loads never open it.
const GlobalAIChatFloat = lazy(() =>
	import("@/components/projects/ai-chat-float-global").then((m) => ({
		default: m.GlobalAIChatFloat,
	})),
);

// Same reasoning as the float above: the Bottom Panel starts closed, and most
// loads never open it, so its conversation surface (which pulls in the chat
// thread and the agent/conversation stack) stays out of the entry chunk.
const BottomPanelConversations = lazy(() =>
	import("@/components/app-shell/bottom-panel-conversations").then((m) => ({
		default: m.BottomPanelConversations,
	})),
);

const PROJECT_ROUTE_RE = /^\/projects\/[^/]+/;
// The global Conversations page (and its nested $conversationId route) has
// its own dedicated "new conversation" entry point (see
// routes/_authenticated/conversations/index.tsx's NewConversationThread) —
// same reasoning as the project-scoped conversations page hiding its own
// AIChatFloat in routes/_authenticated/projects/$projectId.tsx, just via a
// pathname check here instead of useMatches()/routeId since this layout
// sits above the project/non-project split rather than inside one project.
const CONVERSATIONS_ROUTE_RE = /^\/conversations(\/|$)/;

export const Route = createFileRoute("/_authenticated")({
	beforeLoad: async ({ context: { queryClient }, location }) => {
		const user = await queryClient
			.fetchQuery(currentUserQueryOptions)
			.catch((err: unknown) => {
				if (isPasswordChangeRequired(err)) {
					throw redirect({ to: "/change-password" });
				}
				return null;
			});

		// Every authenticated route, project routes included, needs a signed-in
		// user: there are no public projects.
		if (!user) {
			// Carry the page the user was heading to through sign-in, so a
			// deep link — notably a plugin callback such as a GitHub App
			// installation return, whose one-time parameters can't be
			// reproduced — survives a fully expired session.
			throw redirect({
				to: "/",
				search:
					location.pathname === "/home" ? {} : { redirect: location.href },
			});
		}

		if (user?.must_change_password) {
			throw redirect({ to: "/change-password" });
		}

		return { user };
	},
	component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
	const { t } = useTranslation("appShell");
	const queryClient = useQueryClient();
	const { data: user } = useQuery(currentUserQueryOptions);
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	// Mirrors AppSidebar/useDocumentTitle: read the active project id from
	// whatever route is mounted instead of parsing the pathname.
	const { projectId: routeProjectId } = useParams({ strict: false });
	// Each pane is read once here and threaded down as props: the embedded
	// sidebar's resize handle and the workbench frame's panel handle must
	// share the same live width, and the narrow band has neither pane.
	const sidebarPane = usePaneWidth(SIDEBAR_PANE);
	const panelPane = usePaneWidth(BOTTOM_PANEL_PANE);
	const band = useViewportBand();
	// The narrow band keeps today's presentation: the single mobile sidebar
	// sheet and the floating chat. Wider bands get the Workbench chrome.
	const isNarrow = band === "narrow";
	const presentation = resolveConversationPresentation(band);
	const [panelOpen, setPanelOpen] = usePersistedFlag(
		BOTTOM_PANEL_OPEN_KEY,
		false,
	);
	// Global agent chat is available everywhere except inside a project
	// (project pages already mount their own project-scoped AIChatFloat, see
	// routes/_authenticated/projects/$projectId.tsx) or on the global
	// Conversations page itself (see CONVERSATIONS_ROUTE_RE above).
	// Keeps Do Not Disturb in the cache, so the chime below can honour it the
	// moment a notification arrives.
	useQuery({
		...pushSettingsQueryOptions,
		enabled: !!user,
		staleTime: 5 * 60_000,
	});
	const onProjectRoute = PROJECT_ROUTE_RE.test(pathname);
	const showGlobalChat =
		!!user &&
		presentation === "float" &&
		!onProjectRoute &&
		!CONVERSATIONS_ROUTE_RE.test(pathname);
	// The Bottom Panel holds agent conversations above the narrow band. It is
	// hidden on the Conversations page itself, which already owns the full
	// conversation UI.
	const panelProjectId = onProjectRoute ? (routeProjectId ?? null) : null;
	const canShowPanel =
		presentation === "panel" &&
		!!user &&
		!CONVERSATIONS_ROUTE_RE.test(pathname);

	useEffect(() => {
		if (!user) return;

		const socket = connectSocket();

		const handleNotification = ({ type }: { type: string }) => {
			if (type === "notification.created") {
				queryClient.invalidateQueries({ queryKey: ["notifications"] });
				// Do Not Disturb silences the chime; the bell still counts the
				// notification.
				const dnd = queryClient.getQueryData<PushSettings>(
					pushSettingsQueryOptions.queryKey,
				)?.do_not_disturb;
				if (isDoNotDisturbActive(dnd)) return;
				playNotificationSound();
			}
		};
		socket.on("notification", handleNotification);

		// The realtime service's socket auth reads the access_token cookie only
		// once, at connect time (see services/realtime/src/server.ts's io.use
		// middleware), and reuses that same token for every subsequent "join"
		// call for as long as the WebSocket connection stays up — which, unlike
		// a plain HTTP request, has no natural expiry of its own. Once the
		// token expires, every "join" from then on (e.g. a project route
		// re-mounting) silently 401s, leaving the socket in zero rooms.
		// api-client already refreshes the cookie whenever a real HTTP call
		// 401s (e.g. the chat heartbeat ping while a conversation is open) —
		// piggyback on that same event to reconnect the socket, so its next
		// auth handshake picks up the freshly refreshed cookie.
		// useProjectRealtime's "connect" handler then re-joins the current
		// project automatically, exactly as it already does for a real
		// network drop.
		const unsubscribe = onTokenRefreshed(() => {
			const current = getSocket();
			if (current?.connected) {
				current.disconnect().connect();
			} else {
				// A socket whose handshake was refused (expired cookie) never
				// retries by itself; the cookie is fresh now.
				reconnectSocketIfDown();
			}
		});

		return () => {
			unsubscribe();
			socket.off("notification", handleNotification);
			disconnectSocket();
		};
	}, [queryClient, user]);

	// After the effect above so the socket it connects already exists.
	useNotificationCatchUp(!!user);

	return (
		<PluginRegistryProvider>
			<ShortcutProvider>
				<SidebarProvider
					className={cn(
						"h-svh",
						// Follow the pointer 1:1 while dragging the sidebar edge.
						sidebarPane.dragging &&
							"[&_[data-slot=sidebar-container]]:transition-none [&_[data-slot=sidebar-gap]]:transition-none",
					)}
					style={
						{ "--sidebar-width": `${sidebarPane.width}px` } as CSSProperties
					}
				>
					<WorkbenchLayout
						band={band}
						activityBar={<ActivityBar projectId={panelProjectId} />}
						sidebar={
							<AppSidebar embedded={!isNarrow} sidebarPane={sidebarPane} />
						}
						statusBar={<StatusBar />}
						panel={
							<Suspense fallback={null}>
								<BottomPanelConversations projectId={panelProjectId} />
							</Suspense>
						}
						panelOpen={canShowPanel && panelOpen}
						panelPane={panelPane}
						onTogglePanel={() => setPanelOpen(!panelOpen)}
					>
						<header className="flex h-12 shrink-0 items-center gap-2 bg-background border-b border-border/60 px-4 sticky top-0 z-10">
							<SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground transition-colors" />
							{canShowPanel && !panelOpen ? (
								<button
									type="button"
									onClick={() => setPanelOpen(true)}
									className="rounded px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
								>
									{t("bottomPanel.openConversations")}
								</button>
							) : null}
							{user && (
								<div className="ml-auto">
									<NotificationBell />
								</div>
							)}
						</header>
						<div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
							{/* Wraps only the routed content, not AppSidebar/header above —
							    a plain `errorComponent` on this route (or root's own, which
							    this falls back to today) would catch a descendant's failure
							    by replacing this route's *entire* rendered output, sidebar
							    included, since a route's errorComponent boundary wraps its
							    own component, not just its own <Outlet/>. Reset on pathname
							    change so navigating to a different page — including via the
							    sidebar itself, still rendered outside this boundary — gets a
							    fresh attempt instead of showing the previous page's error. */}
							<CatchBoundary
								getResetKey={() => pathname}
								errorComponent={RouteErrorComponent}
							>
								<Outlet />
							</CatchBoundary>
						</div>
					</WorkbenchLayout>
					{user && <GlobalSearchDialog />}
					{showGlobalChat && (
						<Suspense fallback={null}>
							<GlobalAIChatFloat />
						</Suspense>
					)}
				</SidebarProvider>
			</ShortcutProvider>
		</PluginRegistryProvider>
	);
}
