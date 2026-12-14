"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useEditor } from "@/editor/use-editor";
import { usePreviewViewport } from "@/preview/components/preview-viewport";
import {
	type ElementBounds,
	getVisibleElementsWithBounds,
} from "@/preview/element-bounds";
import { cropPicture } from "@/crop/crop-picture";
import { FULL_CROP, toWholePicture } from "@/crop/geometry";
import type { TimelineElement } from "@/timeline";
import { type CuttableElement, setCutout } from "../job";
import { DEFAULT_KEY } from "../settings";
import { getSourcePicture } from "../source-picture";
import { type CutoutTool, useCutoutToolStore } from "../tool-store";
import type { BrushStroke } from "../types";

/** Closer than this, a point adds nothing to a stroke. */
const MIN_STEP = 0.004;

interface Point {
	x: number;
	y: number;
}

/** Where on what is seen of a picture a point of the canvas is, from 0 to 1. */
export function canvasToPicture({
	point,
	bounds: { cx, cy, width, height, rotation },
}: {
	point: Point;
	bounds: ElementBounds;
}): Point {
	const angle = (-rotation * Math.PI) / 180;
	const dx = point.x - cx;
	const dy = point.y - cy;
	// The width of a mirrored clip is negative, which mirrors this as well.
	return {
		x: (dx * Math.cos(angle) - dy * Math.sin(angle)) / width + 0.5,
		y: (dx * Math.sin(angle) + dy * Math.cos(angle)) / height + 0.5,
	};
}

const round = (value: number) => Math.round(value * 10_000) / 10_000;

/** Lets the pointer paint on a clip or pick a color from it. */
export function CutoutOverlay({
	trackId,
	element,
	tool,
}: {
	trackId: string;
	element: TimelineElement;
	tool: CutoutTool;
}) {
	const editor = useEditor();
	const viewport = usePreviewViewport();
	const { size, softness } = useCutoutToolStore();
	const tracks = useEditor((e) => e.scenes.getActiveScene().tracks);
	const currentTime = useEditor((e) => e.playback.getCurrentTime());
	const mediaAssets = useEditor((e) => e.media.getAssets());
	const canvasSize = useEditor(
		(e) => e.project.getActive().settings.canvasSize,
	);
	const strokeRef = useRef<BrushStroke | null>(null);
	const frameRef = useRef<number | null>(null);
	const areaRef = useRef<HTMLDivElement>(null);
	const [pointer, setPointer] = useState<Point | null>(null);

	const bounds = getVisibleElementsWithBounds({
		tracks,
		currentTime,
		canvasSize,
		mediaAssets,
	}).find(({ elementId }) => elementId === element.id)?.bounds;

	useEffect(() => {
		const leave = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			event.stopPropagation();
			useCutoutToolStore.setState({ active: null });
		};
		window.addEventListener("keydown", leave, { capture: true });
		return () => {
			window.removeEventListener("keydown", leave, { capture: true });
			if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
			// A stroke that never ended.
			if (strokeRef.current) editor.timeline.discardPreview();
		};
	}, [editor]);

	if ((element.type !== "video" && element.type !== "image") || !bounds) {
		return null;
	}
	const ref = { editor, trackId, elementId: element.id };
	const center = viewport.canvasToOverlay({
		canvasX: bounds.cx,
		canvasY: bounds.cy,
	});
	const crop = element.crop ?? FULL_CROP;
	const scale = viewport.getDisplayScale().x;
	const shown = {
		width: Math.abs(bounds.width) * scale,
		height: Math.abs(bounds.height) * scale,
	};

	const getPoint = (event: {
		clientX: number;
		clientY: number;
	}): Point | null => {
		const point = viewport.screenToCanvas(event);
		return (
			point &&
			toWholePicture({ crop, point: canvasToPicture({ point, bounds }) })
		);
	};
	const getStrokes = () => {
		const stroke = strokeRef.current;
		const strokes = element.cutout?.strokes ?? [];
		return stroke
			? [...strokes, { ...stroke, points: [...stroke.points] }]
			: strokes;
	};
	const addPoint = ({ x, y }: Point) => {
		const points = strokeRef.current?.points;
		if (!points) return;
		const isFar =
			points.length === 0 ||
			Math.hypot(x - points[points.length - 2], y - points[points.length - 1]) >
				MIN_STEP;
		if (isFar) points.push(round(x), round(y));
	};
	const preview = () => {
		frameRef.current ??= requestAnimationFrame(() => {
			frameRef.current = null;
			if (!strokeRef.current) return;
			setCutout({
				...ref,
				changes: { strokes: getStrokes() },
				isPreview: true,
			});
		});
	};

	const handleDown = (event: React.PointerEvent) => {
		if (viewport.handlePanPointerDown({ event })) return;
		const point = getPoint(event);
		if (event.button !== 0 || !point) return;
		if (tool === "pick") {
			void pickColor({ ...ref, element, point });
			return;
		}
		event.currentTarget.setPointerCapture(event.pointerId);
		strokeRef.current = { mode: tool, size, softness, points: [] };
		addPoint(point);
		preview();
	};
	const handleMove = (event: React.PointerEvent) => {
		if (viewport.handlePanPointerMove({ event })) return;
		const rect = areaRef.current?.getBoundingClientRect();
		if (rect) {
			setPointer({ x: event.clientX - rect.left, y: event.clientY - rect.top });
		}
		if (!strokeRef.current) return;
		const native = event.nativeEvent;
		const moves = native.getCoalescedEvents?.() ?? [];
		for (const move of moves.length > 0 ? moves : [native]) {
			const point = getPoint(move);
			if (point) addPoint(point);
		}
		preview();
	};
	const handleUp = (event: React.PointerEvent) => {
		if (viewport.handlePanPointerUp({ event })) return;
		if (!strokeRef.current) return;
		const strokes = getStrokes();
		strokeRef.current = null;
		setCutout({ ...ref, changes: { strokes, isOff: false } });
	};
	const handleCancel = () => {
		if (!strokeRef.current) return;
		strokeRef.current = null;
		editor.timeline.discardPreview();
	};

	const diameter =
		size * Math.min(shown.width / crop.width, shown.height / crop.height);
	return (
		<div
			ref={areaRef}
			className="absolute inset-0 touch-none overflow-hidden"
			role="application"
			aria-label={tool === "pick" ? "Pick a color" : "Paint the cutout"}
			style={{ cursor: tool === "pick" ? "crosshair" : "none" }}
			onPointerDown={handleDown}
			onPointerMove={handleMove}
			onPointerUp={handleUp}
			onPointerCancel={handleCancel}
			onPointerLeave={() => setPointer(null)}
		>
			<div
				className="pointer-events-none absolute border border-dashed border-white/70"
				style={{
					left: center.x,
					top: center.y,
					...shown,
					transform: `translate(-50%, -50%) rotate(${bounds.rotation}deg)`,
				}}
			>
				{tool !== "erase" && (
					<Ghost
						element={element}
						currentTime={currentTime}
						isMirrored={{ x: bounds.width < 0, y: bounds.height < 0 }}
						isFaint={tool === "keep"}
					/>
				)}
			</div>
			{pointer && tool !== "pick" && (
				<div
					className="pointer-events-none absolute -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#000]"
					style={{
						left: pointer.x,
						top: pointer.y,
						width: diameter,
						height: diameter,
						background:
							tool === "keep" ? "rgb(34 197 94 / 25%)" : "rgb(239 68 68 / 25%)",
					}}
				/>
			)}
		</div>
	);
}

/** The whole picture over the cutout, to see what can be brought back. */
function Ghost({
	element,
	currentTime,
	isMirrored,
	isFaint,
}: {
	element: CuttableElement;
	currentTime: number;
	isMirrored: { x: boolean; y: boolean };
	isFaint: boolean;
}) {
	const editor = useEditor();
	const mountRef = useRef<HTMLDivElement>(null);
	const { mediaId, crop } = element;
	const time = element.type === "video" ? currentTime : 0;
	const elementRef = useRef(element);
	elementRef.current = element;

	// biome-ignore lint/correctness/useExhaustiveDependencies: another moment or file is another picture
	useEffect(() => {
		let isCurrent = true;
		getSourcePicture({ editor, element: elementRef.current })
			.then((picture) => {
				const mount = mountRef.current;
				if (!isCurrent || !picture || !mount) return;
				const canvas = document.createElement("canvas");
				const { width, height } = picture;
				const cropped = cropPicture({ source: picture, width, height, crop });
				canvas.width = cropped.width;
				canvas.height = cropped.height;
				canvas.className = "size-full";
				canvas.getContext("2d")?.drawImage(cropped.source, 0, 0);
				mount.replaceChildren(canvas);
			})
			.catch((error) => console.warn("No picture to paint on:", error));
		return () => {
			isCurrent = false;
		};
	}, [editor, mediaId, time, crop]);

	return (
		<div
			ref={mountRef}
			className="size-full"
			style={{
				opacity: isFaint ? 0.4 : 1,
				transform: `scale(${isMirrored.x ? -1 : 1}, ${isMirrored.y ? -1 : 1})`,
			}}
		/>
	);
}

async function pickColor({
	element,
	point,
	...ref
}: Pick<Parameters<typeof setCutout>[0], "editor" | "trackId" | "elementId"> & {
	element: CuttableElement;
	point: Point;
}): Promise<void> {
	const { x, y } = point;
	if (x < 0 || x > 1 || y < 0 || y > 1) return;
	try {
		const picture = await getSourcePicture({ editor: ref.editor, element });
		const context = picture?.getContext("2d");
		if (!picture || !context) return;
		// A few pixels, as one alone can be noise.
		const side = 5;
		const { data } = context.getImageData(
			Math.max(0, Math.min(picture.width - side, x * picture.width - 2)),
			Math.max(0, Math.min(picture.height - side, y * picture.height - 2)),
			side,
			side,
		);
		const sum = [0, 0, 0];
		for (let i = 0; i < data.length; i += 4) {
			for (let channel = 0; channel < 3; channel++) {
				sum[channel] += data[i + channel];
			}
		}
		const color = `#${sum
			.map((value) =>
				Math.round(value / side ** 2)
					.toString(16)
					.padStart(2, "0"),
			)
			.join("")}`;
		setCutout({
			...ref,
			changes: {
				key: { ...DEFAULT_KEY, ...element.cutout?.key, color },
				isOff: false,
			},
		});
		useCutoutToolStore.setState({ active: null });
	} catch (error) {
		console.error("Picking a color failed:", error);
		toast.error("Couldn't read a color there");
	}
}
