import { describe, expect, it } from "vitest";

import { resolveConversationPresentation } from "./bottom-panel-state";

describe("resolveConversationPresentation", () => {
	it("keeps the floating chat on the narrow band", () => {
		expect(resolveConversationPresentation("narrow")).toBe("float");
	});

	it("uses the bottom panel from the middle band up", () => {
		expect(resolveConversationPresentation("medium")).toBe("panel");
		expect(resolveConversationPresentation("wide")).toBe("panel");
	});
});
