import { useSyncExternalStore } from "react";

import {
	getSocket,
	onSocketFirstConnect,
	reconnectSocketIfDown,
} from "@/lib/socket-client";

const EVENTS = ["connect", "disconnect", "connect_error"] as const;

/**
 * The Status Bar's three connection states. `connecting` is the normal state
 * of a page load (the authenticated layout connects the socket on mount);
 * `disconnected` means a connection that had succeeded has since dropped
 * (story 15); `connected` is a live socket.
 */
export type RealtimeConnectionState =
	| "connecting"
	| "connected"
	| "disconnected";

/**
 * Sockets observed connected at least once. Scoped to the socket instance so
 * a socket created after sign-in starts out "connecting" rather than
 * inheriting an earlier connection's liveness.
 */
const connectedOnce = new WeakSet<object>();

/** Whether a socket has connected; also remembers it for later snapshots. */
function isLive(socket: NonNullable<ReturnType<typeof getSocket>>): boolean {
	if (socket.connected) connectedOnce.add(socket);
	return socket.connected;
}

function subscribe(listener: () => void) {
	let offSocket: (() => void) | undefined;
	let offFirstConnect: (() => void) | undefined;

	const attach = () => {
		const socket = getSocket();
		if (!socket) return false;
		isLive(socket);
		for (const event of EVENTS) socket.on(event, listener);
		offSocket = () => {
			for (const event of EVENTS) socket.off(event, listener);
		};
		return true;
	};

	// The socket may not exist yet: the authenticated layout creates it in
	// its own mount effect, which runs after this child's. Wait for the first
	// successful connection, then listen to the live socket from then on.
	if (!attach()) {
		offFirstConnect = onSocketFirstConnect(() => {
			offFirstConnect = undefined;
			attach();
			listener();
		});
	}

	return () => {
		offFirstConnect?.();
		offSocket?.();
	};
}

function getSnapshot(): RealtimeConnectionState {
	const socket = getSocket();
	if (!socket) return "connecting";
	if (isLive(socket)) return "connected";
	// A refused first handshake (`connect_error`) also lands here; only a
	// socket that has connected before reads as a dropped connection.
	return connectedOnce.has(socket) ? "disconnected" : "connecting";
}

/**
 * The shared realtime socket's connection state, for the Status Bar. The
 * layout connects the socket on mount, so a socket that has never connected
 * is "connecting", not "disconnected" — only a connection that drops after
 * succeeding reports the red retry state.
 */
export function useRealtimeConnectionState(): RealtimeConnectionState {
	return useSyncExternalStore(
		subscribe,
		getSnapshot,
		() => "connecting" as const,
	);
}

/** Nudge a socket that is down to reconnect, for the status bar's retry
 *  affordance; a no-op while connected or already retrying. */
export function retryRealtimeConnection(): void {
	reconnectSocketIfDown();
}
