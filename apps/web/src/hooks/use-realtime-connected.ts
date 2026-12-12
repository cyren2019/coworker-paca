import { useSyncExternalStore } from "react";

import { getSocket, reconnectSocketIfDown } from "@/lib/socket-client";

const EVENTS = ["connect", "disconnect", "connect_error"] as const;

function subscribe(listener: () => void) {
	const socket = getSocket();
	if (!socket) return () => {};
	for (const event of EVENTS) socket.on(event, listener);
	return () => {
		const current = getSocket();
		if (!current) return;
		for (const event of EVENTS) current.off(event, listener);
	};
}

/**
 * Whether the shared realtime socket is connected right now. The Status Bar
 * reads it so a dropped connection is visible before the user notices
 * missing updates. Subscribes directly to the socket's own connection events
 * rather than polling, and reflects a socket that is not yet created as
 * "disconnected" (the authenticated layout connects it on mount).
 */
export function useRealtimeConnected(): boolean {
	return useSyncExternalStore(
		subscribe,
		() => getSocket()?.connected ?? false,
		() => false,
	);
}

/** Nudge a socket that is down to reconnect, for the status bar's retry
 *  affordance; a no-op while connected or already retrying. */
export function retryRealtimeConnection(): void {
	reconnectSocketIfDown();
}
