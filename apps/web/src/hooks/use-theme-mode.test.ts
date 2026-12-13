import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

type MediaQueryListener = (event: MediaQueryListEvent) => void;

function mockPrefersDark(prefersDark: boolean) {
	let listeners: MediaQueryListener[] = [];
	Object.defineProperty(window, "matchMedia", {
		configurable: true,
		writable: true,
		value: vi.fn().mockImplementation((query: string) => ({
			matches: query === "(prefers-color-scheme: dark)" ? prefersDark : false,
			media: query,
			onchange: null,
			addEventListener: (_e: string, listener: MediaQueryListener) => {
				listeners.push(listener);
			},
			removeEventListener: (_e: string, listener: MediaQueryListener) => {
				listeners = listeners.filter((l) => l !== listener);
			},
			dispatchEvent: () => true,
		})),
	});
	return {
		emitChange(next: boolean) {
			prefersDark = next;
			const event = {
				matches: next,
				media: "(prefers-color-scheme: dark)",
			} as MediaQueryListEvent;
			for (const listener of listeners) listener(event);
		},
	};
}

import { useThemeMode } from "./use-theme-mode";

const root = () => document.documentElement;

describe("useThemeMode resolution", () => {
	beforeEach(() => {
		localStorage.clear();
		root().className = "";
		root().removeAttribute("data-theme");
		root().style.colorScheme = "";
		mockPrefersDark(false);
	});

	it("applies the light class and data-theme at the root", () => {
		const { result } = renderHook(() => useThemeMode());
		act(() => result.current.set("light"));

		expect(result.current.resolvedMode).toBe("light");
		expect(root()).toHaveClass("light");
		expect(root()).not.toHaveClass("dark");
		expect(root()).toHaveAttribute("data-theme", "light");
		expect(root().style.colorScheme).toBe("light");
	});

	it("applies the dark class and data-theme at the root", () => {
		const { result } = renderHook(() => useThemeMode());
		act(() => result.current.set("dark"));

		expect(result.current.resolvedMode).toBe("dark");
		expect(root()).toHaveClass("dark");
		expect(root()).not.toHaveClass("light");
		expect(root()).toHaveAttribute("data-theme", "dark");
		expect(root().style.colorScheme).toBe("dark");
	});

	it("resolves system mode from the OS preference and leaves data-theme unset", () => {
		mockPrefersDark(true);
		const { result } = renderHook(() => useThemeMode());
		act(() => result.current.set("auto"));

		expect(result.current.mode).toBe("auto");
		expect(result.current.resolvedMode).toBe("dark");
		expect(root()).toHaveClass("dark");
		expect(root()).not.toHaveAttribute("data-theme", /.+/);
	});

	it("resolves system mode to light when the OS prefers light", () => {
		mockPrefersDark(false);
		const { result } = renderHook(() => useThemeMode());
		act(() => result.current.set("auto"));

		expect(result.current.resolvedMode).toBe("light");
		expect(root()).toHaveClass("light");
	});
});
