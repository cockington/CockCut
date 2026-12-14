"use client";

import { useRef } from "react";
import { useEditor } from "@/editor/use-editor";
import type { AudioElement, VideoElement } from "@/timeline";
import { cn } from "@/utils/ui";
import { TICKS_PER_SECOND } from "@/wasm";
import { setSound } from "../actions";
import { getBeatTimes } from "../beats";

/** Dots along the bottom of a clip, where its beats are. */
export function BeatMarks({
	element,
	pixelsPerSecond,
}: {
	element: AudioElement | VideoElement;
	pixelsPerSecond: number;
}) {
	if (!element.beats) return null;
	return (
		<div className="pointer-events-none absolute inset-0 overflow-hidden">
			{getBeatTimes(element).map((time) => (
				<span
					key={time}
					className="absolute bottom-0.5 size-1 -translate-x-1/2 rounded-full bg-yellow-300 ring-1 ring-black/50"
					style={{
						left:
							((time - element.startTime) / TICKS_PER_SECOND) * pixelsPerSecond,
					}}
				/>
			))}
		</div>
	);
}

/** The slopes at both ends of a sound, and the knobs that pull them. */
export function FadeHandles({
	element,
	trackId,
	pixelsPerSecond,
}: {
	element: AudioElement;
	trackId: string;
	pixelsPerSecond: number;
}) {
	const toPixels = (ticks: number) =>
		(ticks / TICKS_PER_SECOND) * pixelsPerSecond;
	const width = toPixels(element.duration);
	// On a tiny clip the knobs would cover everything else.
	if (width < 40) return null;
	return (
		<>
			{(["in", "out"] as const).map((side) => (
				<FadeHandle
					key={side}
					side={side}
					element={element}
					trackId={trackId}
					toPixels={toPixels}
					width={width}
				/>
			))}
		</>
	);
}

function FadeHandle({
	side,
	element,
	trackId,
	toPixels,
	width,
}: {
	side: "in" | "out";
	element: AudioElement;
	trackId: string;
	toPixels: (ticks: number) => number;
	width: number;
}) {
	const editor = useEditor();
	const drag = useRef<{ x: number; fade: number; next: number } | null>(null);
	const key = side === "in" ? "fadeIn" : "fadeOut";
	const fade = Math.min(element.duration, element.sound?.[key] ?? 0);
	const size = Math.min(width, toPixels(fade));
	const ref = { editor, trackId, elementId: element.id };

	const finish = (shouldKeep: boolean) => {
		const { current } = drag;
		drag.current = null;
		if (!current) return;
		if (shouldKeep && current.next !== current.fade) {
			setSound({ ...ref, changes: { [key]: current.next } });
		} else {
			editor.timeline.discardPreview();
		}
	};

	return (
		<>
			{size > 1 && (
				<svg
					className={cn(
						"pointer-events-none absolute inset-y-0",
						side === "in" ? "left-0" : "right-0 -scale-x-100",
					)}
					style={{ width: size }}
					width={size}
					height="100%"
					viewBox="0 0 100 100"
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					<path d="M0 0H100L0 100Z" className="fill-black/35" />
					<path
						d="M0 100L100 0"
						className="stroke-white/70"
						vectorEffect="non-scaling-stroke"
					/>
				</svg>
			)}
			{/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the same fade is a slider in the Audio tab */}
			<div
				data-fade={side}
				title={side === "in" ? "Drag to fade in" : "Drag to fade out"}
				className={cn(
					"pointer-events-auto absolute top-0.5 z-10 size-2.5 cursor-ew-resize touch-none rounded-full border border-black/40 bg-white opacity-0 group-hover/audio:opacity-100",
					fade > 0 && "opacity-80",
				)}
				// Kept off the edge, which is for trimming.
				style={{
					[side === "in" ? "left" : "right"]: Math.min(
						width - 20,
						Math.max(12, size - 5),
					),
				}}
				onClick={(event) => event.stopPropagation()}
				onMouseDown={(event) => event.stopPropagation()}
				onPointerDown={(event) => {
					if (event.button !== 0) return;
					event.preventDefault();
					event.stopPropagation();
					event.currentTarget.setPointerCapture(event.pointerId);
					drag.current = { x: event.clientX, fade, next: fade };
				}}
				onPointerMove={(event) => {
					const { current } = drag;
					if (!current) return;
					const moved = (event.clientX - current.x) * (side === "in" ? 1 : -1);
					const ticks = (moved / width) * element.duration;
					current.next = Math.round(
						Math.max(0, Math.min(element.duration, current.fade + ticks)),
					);
					setSound({
						...ref,
						changes: { [key]: current.next },
						isPreview: true,
					});
				}}
				onPointerUp={() => finish(true)}
				onPointerCancel={() => finish(false)}
			/>
		</>
	);
}
