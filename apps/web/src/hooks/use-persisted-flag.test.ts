import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { usePersistedFlag } from "./use-persisted-flag";

describe("usePersistedFlag", () => {
	beforeEach(() => localStorage.clear());

	it("starts from the default when nothing is stored", () => {
		const { result } = renderHook(() =>
			usePersistedFlag("paca:test-flag", false),
		);
		expect(result.current[0]).toBe(false);
	});

	it("reads a stored true back on mount", () => {
		localStorage.setItem("paca:test-flag", "true");
		const { result } = renderHook(() =>
			usePersistedFlag("paca:test-flag", false),
		);
		expect(result.current[0]).toBe(true);
	});

	it("persists the next value so a remount sees it", () => {
		const first = renderHook(() => usePersistedFlag("paca:test-flag", false));
		act(() => first.result.current[1](true));
		expect(localStorage.getItem("paca:test-flag")).toBe("true");

		const second = renderHook(() => usePersistedFlag("paca:test-flag", false));
		expect(second.result.current[0]).toBe(true);
	});

	it("falls back to the default when storage throws", () => {
		const original = localStorage.getItem;
		localStorage.getItem = () => {
			throw new Error("blocked");
		};
		try {
			const { result } = renderHook(() =>
				usePersistedFlag("paca:test-flag", true),
			);
			expect(result.current[0]).toBe(true);
		} finally {
			localStorage.getItem = original;
		}
	});
});
