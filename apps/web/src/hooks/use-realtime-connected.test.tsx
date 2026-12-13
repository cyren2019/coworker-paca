import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
	let listeners = new Map<string, Set<() => void>>();
	let socket: {
		connected: boolean;
		on: (event: string, listener: () => void) => void;
		off: (event: string, listener: () => void) => void;
	};
	function freshSocket() {
		listeners = new Map();
		socket = {
			connected: false,
			on: vi.fn((event: string, listener: () => void) => {
				if (!listeners.has(event)) listeners.set(event, new Set());
				listeners.get(event)?.add(listener);
			}),
			off: vi.fn((event: string, listener: () => void) => {
				listeners.get(event)?.delete(listener);
			}),
		};
	}
	freshSocket();
	return {
		get socket() {
			return socket;
		},
		get listeners() {
			return listeners;
		},
		freshSocket,
		getSocket: vi.fn(() => socket as unknown),
		reconnectSocketIfDown: vi.fn(),
	};
});

vi.mock("@/lib/socket-client", () => ({
	getSocket: mocks.getSocket,
	onSocketFirstConnect: vi.fn(() => () => {}),
	reconnectSocketIfDown: mocks.reconnectSocketIfDown,
}));

import {
	retryRealtimeConnection,
	useRealtimeConnectionState,
} from "./use-realtime-connected";

function fire(event: string) {
	act(() => {
		for (const listener of mocks.listeners.get(event) ?? []) listener();
	});
}

describe("useRealtimeConnectionState", () => {
	beforeEach(() => {
		mocks.freshSocket();
		mocks.getSocket.mockImplementation(() => mocks.socket as unknown);
		mocks.getSocket.mockClear();
		mocks.reconnectSocketIfDown.mockClear();
	});

	it("reports a connected socket", () => {
		mocks.socket.connected = true;
		const { result } = renderHook(() => useRealtimeConnectionState());
		expect(result.current).toBe("connected");
	});

	it("reports connecting while no socket exists yet", () => {
		mocks.getSocket.mockReturnValue(null);
		const { result } = renderHook(() => useRealtimeConnectionState());
		expect(result.current).toBe("connecting");
	});

	it("reports connecting until the socket has connected once", () => {
		// The authenticated layout connects the socket on mount; a not-yet-
		// connected socket is a normal connect, not a dropped connection.
		const { result } = renderHook(() => useRealtimeConnectionState());
		expect(result.current).toBe("connecting");
	});

	it("reports disconnected after a connection drops", () => {
		mocks.socket.connected = true;
		const { result } = renderHook(() => useRealtimeConnectionState());
		expect(result.current).toBe("connected");

		mocks.socket.connected = false;
		fire("disconnect");
		expect(result.current).toBe("disconnected");
	});

	it("returns to connected when the socket reconnects", () => {
		mocks.socket.connected = true;
		const { result } = renderHook(() => useRealtimeConnectionState());
		mocks.socket.connected = false;
		fire("disconnect");
		expect(result.current).toBe("disconnected");

		mocks.socket.connected = true;
		fire("connect");
		expect(result.current).toBe("connected");
	});

	it("retry nudges a socket that is down", () => {
		retryRealtimeConnection();
		expect(mocks.reconnectSocketIfDown).toHaveBeenCalledTimes(1);
	});
});
