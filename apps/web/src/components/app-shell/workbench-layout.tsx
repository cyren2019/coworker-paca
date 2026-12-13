import type { CSSProperties, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { PanelResizeHandle } from "@/components/shared/panel-resize-handle";
import type { ViewportBand } from "@/lib/breakpoints";
import { BOTTOM_PANEL_PANE, usePaneWidth } from "@/lib/pane-width";
import { cn } from "@/lib/utils";

/**
 * The Workbench's fixed region nesting (ADR-0002): the Activity Bar at the
 * far left, the Primary Sidebar beside it, a content column (routed content
 * above the Bottom Panel), and the Status Bar spanning the full width.
 *
 * The region frames are pure layout: callers supply what each one renders.
 * The narrow band keeps today's presentation (the sidebar owns the whole
 * width and there is no rail or docked panel), so the workbench never breaks
 * the phone experience.
 */
export function WorkbenchLayout({
	band,
	activityBar,
	sidebar,
	statusBar,
	panel,
	panelOpen,
	panelPane,
	onTogglePanel,
	children,
}: {
	band: ViewportBand;
	activityBar: ReactNode;
	sidebar: ReactNode;
	statusBar: ReactNode;
	panel: ReactNode;
	panelOpen: boolean;
	/** The live panel pane, when the caller already owns one. It is the one
	 *  source of the panel's height — the frame does not accept a separate
	 *  height, so the resizable handle and the rendered height cannot
	 *  disagree. */
	panelPane?: ReturnType<typeof usePaneWidth>;
	onTogglePanel: () => void;
	children: ReactNode;
}) {
	const { t } = useTranslation("appShell");
	const ownPanelPane = usePaneWidth(BOTTOM_PANEL_PANE);
	const activePane = panelPane ?? ownPanelPane;
	const height = activePane.width;
	const narrow = band === "narrow";
	const placement = band === "wide" ? "docked" : "overlay";

	return (
		<div
			data-testid="workbench"
			data-band={band}
			className="flex h-svh min-h-0 w-full flex-col overflow-hidden bg-background"
		>
			<div className="flex min-h-0 flex-1">
				{!narrow && (
					<div data-testid="workbench-activity-bar" className="shrink-0">
						{activityBar}
					</div>
				)}
				<div
					data-testid="workbench-primary-sidebar"
					className="flex min-h-0 shrink-0"
				>
					{sidebar}
				</div>
				<div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
					<main
						data-testid="workbench-content"
						className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
					>
						{children}
					</main>
					{panelOpen && !narrow && (
						<PanelRegion
							placement={placement}
							height={height}
							pane={activePane}
							resizable={placement === "docked"}
							onToggle={onTogglePanel}
							label={t("bottomPanel.label")}
							collapseLabel={t("bottomPanel.collapse")}
						>
							{panel}
						</PanelRegion>
					)}
				</div>
			</div>
			{!narrow && (
				<div data-testid="workbench-status-bar" className="shrink-0">
					{statusBar}
				</div>
			)}
		</div>
	);
}

function PanelRegion({
	placement,
	height,
	pane,
	resizable,
	onToggle,
	label,
	collapseLabel,
	children,
}: {
	placement: "docked" | "overlay";
	height: number;
	pane: ReturnType<typeof usePaneWidth>;
	resizable: boolean;
	onToggle: () => void;
	label: string;
	collapseLabel: string;
	children: ReactNode;
}) {
	return (
		<section
			data-testid="workbench-bottom-panel"
			data-placement={placement}
			aria-label={label}
			style={
				{
					"--paca-bottom-panel-height": `${height}px`,
					height: `${height}px`,
				} as CSSProperties
			}
			className={cn(
				"relative flex min-h-0 shrink-0 flex-col border-border bg-background",
				placement === "docked"
					? "border-t"
					: "absolute inset-x-0 bottom-0 z-30 border-t shadow-[0_-12px_32px_-16px_color-mix(in_oklab,var(--foreground)_28%,transparent)]",
			)}
		>
			{resizable && (
				<PanelResizeHandle
					config={BOTTOM_PANEL_PANE}
					pane={pane}
					label={label}
					testId="panel-resize-handle"
				/>
			)}
			<div className="flex h-9 shrink-0 items-center justify-between border-b border-border/60 px-3">
				<span className="text-xs font-medium text-muted-foreground">
					{label}
				</span>
				<button
					type="button"
					onClick={onToggle}
					className="rounded px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
				>
					{collapseLabel}
				</button>
			</div>
			<div className="min-h-0 flex-1 overflow-hidden">{children}</div>
		</section>
	);
}
