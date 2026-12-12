import type { Locator, Page } from "@playwright/test";

/**
 * Page Object Model for the authenticated Workbench shell (ADR-0002).
 *
 * The shell's structural regions carry stable `data-testid` hooks; the
 * Activity Bar duplicates some navigation labels the Primary Sidebar also
 * shows, so specs must scope their queries to a region rather than searching
 * the whole page. Keep every shell selector in one place so a layout change
 * is a one-file fix.
 */
export class WorkbenchPage {
	readonly page: Page;

	constructor(page: Page) {
		this.page = page;
	}

	/** The far-left icon rail. Absent on the narrow band. */
	get activityBar(): Locator {
		return this.page.getByTestId("activity-bar");
	}

	/** The Primary Sidebar: the embedded column on wide/middle bands, the
	 *  modal sheet on the narrow band (only present while it is open). */
	get primarySidebar(): Locator {
		return this.page.getByTestId("primary-sidebar");
	}

	/** The bottom strip carrying connection state, project, theme, version. */
	get statusBar(): Locator {
		return this.page.getByTestId("status-bar");
	}

	/** The docked/overlaid agent-conversation panel, when open. */
	get bottomPanel(): Locator {
		return this.page.getByTestId("workbench-bottom-panel");
	}

	/** A navigation link inside the Primary Sidebar, scoped so the Activity
	 *  Bar's duplicate label never matches instead. */
	sidebarLink(name: string): Locator {
		return this.primarySidebar.getByRole("link", { name, exact: true });
	}

	/** A destination inside the Activity Bar. */
	railLink(name: string): Locator {
		return this.activityBar.getByRole("link", { name });
	}

	/** The segmented Light/Dark/Auto control inside the sidebar footer. */
	sidebarThemeButton(name: "Light" | "Dark" | "Auto"): Locator {
		return this.page
			.getByTestId("sidebar-theme")
			.getByRole("button", { name, exact: true });
	}

	/** The theme control in the Status Bar. */
	statusThemeButton(name: "Light" | "Dark" | "Auto"): Locator {
		return this.statusBar.getByRole("button", { name, exact: true });
	}

	/** The header's sidebar collapse/expand trigger, inside the content area. */
	get sidebarTrigger(): Locator {
		return this.page
			.getByRole("main")
			.getByRole("button", { name: "Toggle Sidebar" });
	}
}
