import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useViewportBand } from "./use-viewport-band";

function setViewportWidth(width: number) {
	Object.defineProperty(window, "innerWidth", {
		configurable: true,
		writable: true,
		value: width,
	});
}

describe("useViewportBand", () => {
	it("reports the band for the current viewport width", () => {
		setViewportWidth(390);
		const narrow = renderHook(() => useViewportBand());
		expect(narrow.result.current).toBe("narrow");

		setViewportWidth(1024);
		const medium = renderHook(() => useViewportBand());
		expect(medium.result.current).toBe("medium");

		setViewportWidth(1600);
		const wide = renderHook(() => useViewportBand());
		expect(wide.result.current).toBe("wide");
	});

	it("follows a viewport resize into a different band", () => {
		setViewportWidth(1600);
		const { result } = renderHook(() => useViewportBand());
		expect(result.current).toBe("wide");

		act(() => {
			setViewportWidth(900);
			window.dispatchEvent(new Event("resize"));
		});

		expect(result.current).toBe("medium");
	});

	it("stops listening after unmount", () => {
		setViewportWidth(1600);
		const removeSpy = vi.spyOn(window, "removeEventListener");
		const { unmount } = renderHook(() => useViewportBand());

		unmount();

		expect(removeSpy).toHaveBeenCalledWith("resize", expect.any(Function));
		removeSpy.mockRestore();
	});
});
