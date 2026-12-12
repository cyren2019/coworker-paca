import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
	const listeners = new Map<string, Set<() => void>>();
	const socket = {
		connected: false,
		on: vi.fn((event: string, listener: () => void) => {
			if (!listeners.has(event)) listeners.set(event, new Set());
			listeners.get(event)?.add(listener);
		}),
		off: vi.fn((event: string, listener: () => void) => {
			listeners.get(event)?.delete(listener);
		}),
	};
	return {
		socket,
		listeners,
		getSocket: vi.fn(() => socket as unknown),
		reconnectSocketIfDown: vi.fn(),
	};
});

vi.mock("@/lib/socket-client", () => ({
	getSocket: mocks.getSocket,
	reconnectSocketIfDown: mocks.reconnectSocketIfDown,
}));

import {
	retryRealtimeConnection,
	useRealtimeConnected,
} from "./use-realtime-connected";

describe("useRealtimeConnected", () => {
	beforeEach(() => {
		mocks.listeners.clear();
		mocks.socket.connected = false;
		mocks.getSocket.mockClear();
		mocks.reconnectSocketIfDown.mockClear();
	});

	it("reports a connected socket", () => {
		mocks.socket.connected = true;
		const { result } = renderHook(() => useRealtimeConnected());
		expect(result.current).toBe(true);
	});

	it("reports disconnected when the socket has dropped", () => {
		mocks.socket.connected = false;
		const { result } = renderHook(() => useRealtimeConnected());
		expect(result.current).toBe(false);
	});

	it("reports disconnected when no socket exists yet", () => {
		mocks.getSocket.mockReturnValueOnce(null);
		const { result } = renderHook(() => useRealtimeConnected());
		expect(result.current).toBe(false);
	});

	it("retry nudges a socket that is down", () => {
		retryRealtimeConnection();
		expect(mocks.reconnectSocketIfDown).toHaveBeenCalledTimes(1);
	});
});
