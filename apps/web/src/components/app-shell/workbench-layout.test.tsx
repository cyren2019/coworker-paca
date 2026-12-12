import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { WorkbenchLayout } from "./workbench-layout";

function renderLayout(
	overrides: Partial<React.ComponentProps<typeof WorkbenchLayout>> = {},
) {
	return render(
		<WorkbenchLayout
			band="wide"
			activityBar={<nav aria-label="activity" />}
			sidebar={<aside aria-label="primary sidebar" />}
			statusBar={<footer />}
			panel={<div>conversation surface</div>}
			panelOpen
			panelHeight={320}
			onTogglePanel={() => {}}
			{...overrides}
		>
			<p>routed content</p>
		</WorkbenchLayout>,
	);
}

describe("WorkbenchLayout", () => {
	it("renders every region: activity bar, primary sidebar, content, status bar", () => {
		renderLayout();
		expect(screen.getByTestId("workbench")).toBeInTheDocument();
		expect(screen.getByTestId("workbench-activity-bar")).toBeInTheDocument();
		expect(screen.getByTestId("workbench-primary-sidebar")).toBeInTheDocument();
		expect(screen.getByTestId("workbench-content")).toBeInTheDocument();
		expect(screen.getByTestId("workbench-status-bar")).toBeInTheDocument();
		expect(screen.getByText("routed content")).toBeInTheDocument();
	});

	it("docks the bottom panel on a wide viewport", () => {
		renderLayout({ band: "wide" });
		expect(screen.getByTestId("workbench-bottom-panel")).toHaveAttribute(
			"data-placement",
			"docked",
		);
	});

	it("overlays the bottom panel in the middle band", () => {
		renderLayout({ band: "medium" });
		expect(screen.getByTestId("workbench-bottom-panel")).toHaveAttribute(
			"data-placement",
			"overlay",
		);
	});

	it("does not render the panel on the narrow band", () => {
		renderLayout({ band: "narrow" });
		expect(
			screen.queryByTestId("workbench-bottom-panel"),
		).not.toBeInTheDocument();
	});

	it("does not render the panel when it is closed", () => {
		renderLayout({ panelOpen: false });
		expect(
			screen.queryByTestId("workbench-bottom-panel"),
		).not.toBeInTheDocument();
	});

	it("keeps today's chrome off the narrow band", () => {
		renderLayout({ band: "narrow" });
		expect(
			screen.queryByTestId("workbench-activity-bar"),
		).not.toBeInTheDocument();
		expect(
			screen.queryByTestId("workbench-status-bar"),
		).not.toBeInTheDocument();
	});
});

describe("WorkbenchLayout panel sizing", () => {
	it("exposes the sticky panel height as a CSS variable for the region", () => {
		renderLayout({ panelHeight: 420, band: "wide" });
		const panel = screen.getByTestId("workbench-bottom-panel");
		expect(panel.getAttribute("style")).toContain(
			"--paca-bottom-panel-height: 420px",
		);
	});

	it("offers a resize handle only while the panel is docked", () => {
		const wide = renderLayout({ panelHeight: 420, band: "wide" });
		expect(screen.queryByTestId("panel-resize-handle")).toBeInTheDocument();
		wide.unmount();

		// The middle band overlays a fixed-height panel; there is nothing to
		// resize against the content column.
		renderLayout({ panelHeight: 420, band: "medium" });
		expect(screen.queryByTestId("panel-resize-handle")).not.toBeInTheDocument();
	});
});
