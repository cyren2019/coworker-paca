import { useRef } from "react";

import type { PaneWidth, PaneWidthConfig } from "@/lib/pane-width";
import { cn } from "@/lib/utils";

interface PanelResizeHandleProps {
	config: PaneWidthConfig;
	pane: PaneWidth;
	label: string;
	testId?: string;
	className?: string;
}

/** Keyboard-accessible horizontal splitter for the Bottom Panel (WAI-ARIA
 *  window splitter pattern). Dragging up grows the panel; double-click or
 *  Enter resets it to its default height. Mirrors PaneResizeHandle for a
 *  horizontal edge. */
export function PanelResizeHandle({
	config,
	pane,
	label,
	testId,
	className,
}: PanelResizeHandleProps) {
	const dragRef = useRef<{ startY: number; startWidth: number } | null>(null);

	function endDrag() {
		if (!dragRef.current) return;
		dragRef.current = null;
		pane.setDragging(false);
		pane.commit();
	}

	return (
		// biome-ignore lint/a11y/useSemanticElements: draggable splitter
		<div
			role="separator"
			aria-orientation="horizontal"
			aria-label={label}
			aria-valuemin={config.minWidth}
			aria-valuemax={pane.maxWidth}
			aria-valuenow={pane.width}
			tabIndex={0}
			data-testid={testId}
			className={cn(
				"group/handle absolute inset-x-0 -top-1 z-40 h-2 cursor-row-resize touch-none select-none transition-colors hover:bg-primary/30 focus-visible:bg-primary/40 focus-visible:outline-none active:bg-primary/40",
				className,
			)}
			onPointerDown={(e) => {
				if (e.button !== 0) return;
				e.currentTarget.setPointerCapture(e.pointerId);
				dragRef.current = { startY: e.clientY, startWidth: pane.width };
				pane.setDragging(true);
			}}
			onPointerMove={(e) => {
				const drag = dragRef.current;
				// Dragging up (a smaller clientY) grows a bottom-anchored panel.
				if (drag) pane.setWidth(drag.startWidth + (drag.startY - e.clientY));
			}}
			onPointerUp={endDrag}
			onPointerCancel={endDrag}
			onLostPointerCapture={endDrag}
			onDoubleClick={pane.reset}
			onKeyDown={(e) => {
				let next: number;
				if (e.key === "ArrowUp") next = pane.width + config.keyStep;
				else if (e.key === "ArrowDown") next = pane.width - config.keyStep;
				else if (e.key === "Home") next = config.minWidth;
				else if (e.key === "End") next = Number.POSITIVE_INFINITY;
				else if (e.key === "Enter") {
					e.preventDefault();
					pane.reset();
					return;
				} else return;
				e.preventDefault();
				pane.setWidth(next);
			}}
			onKeyUp={(e) => {
				if (["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key))
					pane.commit();
			}}
		>
			<span
				aria-hidden
				className="pointer-events-none absolute inset-x-2 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-muted-foreground/30 transition-colors group-hover/handle:bg-primary group-focus-visible/handle:bg-primary group-active/handle:bg-primary"
			/>
		</div>
	);
}
