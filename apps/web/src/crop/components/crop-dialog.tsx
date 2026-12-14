"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { findCuttable } from "@/cutout/job";
import { getSourcePicture } from "@/cutout/source-picture";
import { useEditor } from "@/editor/use-editor";
import { closeClipDialog } from "@/timeline/clip-dialog-store";
import type { ElementRef } from "@/timeline/types";
import { cn } from "@/utils/ui";
import {
	type CropHandle,
	cleanCrop,
	FULL_CROP,
	getCroppedSize,
	moveCrop,
	resizeCrop,
	shapeCrop,
} from "../geometry";
import type { Crop } from "../types";

const MAX_AREA = { width: 640, height: 380 };

const SHAPES: { label: string; ratio: number | "free" | "original" }[] = [
	{ label: "Free", ratio: "free" },
	{ label: "Original", ratio: "original" },
	{ label: "16:9", ratio: 16 / 9 },
	{ label: "9:16", ratio: 9 / 16 },
	{ label: "1:1", ratio: 1 },
	{ label: "4:5", ratio: 4 / 5 },
	{ label: "4:3", ratio: 4 / 3 },
	{ label: "3:4", ratio: 3 / 4 },
	{ label: "2.35:1", ratio: 2.35 },
];

const HANDLES: { handle: CropHandle; cursor: string; name: string }[] = [
	{ handle: { x: 0, y: -1 }, cursor: "ns-resize", name: "Top edge" },
	{ handle: { x: 0, y: 1 }, cursor: "ns-resize", name: "Bottom edge" },
	{ handle: { x: -1, y: 0 }, cursor: "ew-resize", name: "Left edge" },
	{ handle: { x: 1, y: 0 }, cursor: "ew-resize", name: "Right edge" },
	{ handle: { x: -1, y: -1 }, cursor: "nwse-resize", name: "Top left" },
	{ handle: { x: 1, y: 1 }, cursor: "nwse-resize", name: "Bottom right" },
	{ handle: { x: 1, y: -1 }, cursor: "nesw-resize", name: "Top right" },
	{ handle: { x: -1, y: 1 }, cursor: "nesw-resize", name: "Bottom left" },
];

const ARROWS: Record<string, [number, number]> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
};

const percent = (value: number) => `${value * 100}%`;

/** Cuts off the edges of a clip. Nothing changes until it's applied. */
export function CropDialog({ trackId, elementId }: ElementRef) {
	const editor = useEditor();
	const [element] = useState(() =>
		findCuttable({ editor, trackId, elementId }),
	);
	const [crop, setCrop] = useState<Crop>(element?.crop ?? FULL_CROP);
	const [shape, setShape] = useState("Free");
	const [clipTime, setClipTime] = useState(() =>
		element
			? Math.min(
					element.duration - 1,
					Math.max(0, editor.playback.getCurrentTime() - element.startTime),
				)
			: 0,
	);
	const [picture, setPicture] = useState<{
		width: number;
		height: number;
	} | null>(null);
	const [hasFailed, setHasFailed] = useState(false);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const areaRef = useRef<HTMLDivElement>(null);
	const dragRef = useRef<{
		handle: CropHandle | null;
		crop: Crop;
		x: number;
		y: number;
	} | null>(null);
	const asset = editor.media
		.getAssets()
		.find(({ id }) => id === element?.mediaId);

	useEffect(() => {
		if (!element) return;
		let isCurrent = true;
		getSourcePicture({ editor, element, clipTime, maxSide: 1280 })
			.then((source) => {
				const canvas = canvasRef.current;
				if (!isCurrent || !canvas) return;
				if (!source) {
					setHasFailed(true);
					return;
				}
				canvas.width = source.width;
				canvas.height = source.height;
				canvas.getContext("2d")?.drawImage(source, 0, 0);
				setPicture({ width: source.width, height: source.height });
			})
			.catch((error) => {
				console.error("No picture to crop:", error);
				if (isCurrent) setHasFailed(true);
			});
		return () => {
			isCurrent = false;
		};
	}, [editor, element, clipTime]);

	const pictureRatio = picture ? picture.width / picture.height : 1;
	/** Of the crop, as parts of the picture. */
	const getRatio = (label: string) => {
		const ratio = SHAPES.find((other) => other.label === label)?.ratio;
		if (ratio === undefined || ratio === "free") return null;
		return ratio === "original" ? 1 : ratio / pictureRatio;
	};
	const scale = picture
		? Math.min(MAX_AREA.width / picture.width, MAX_AREA.height / picture.height)
		: 0;
	const size = getCroppedSize({
		crop,
		width: asset?.width ?? picture?.width ?? 1,
		height: asset?.height ?? picture?.height ?? 1,
	});

	const startDrag = (event: React.PointerEvent, handle: CropHandle | null) => {
		if (event.button !== 0) return;
		event.stopPropagation();
		event.currentTarget.setPointerCapture(event.pointerId);
		dragRef.current = { handle, crop, x: event.clientX, y: event.clientY };
	};
	const drag = (event: React.PointerEvent) => {
		const start = dragRef.current;
		const area = areaRef.current?.getBoundingClientRect();
		if (!start || !area) return;
		const change = {
			crop: start.crop,
			dx: (event.clientX - start.x) / area.width,
			dy: (event.clientY - start.y) / area.height,
		};
		setCrop(
			start.handle
				? resizeCrop({
						...change,
						handle: start.handle,
						ratio: getRatio(shape),
					})
				: moveCrop(change),
		);
	};
	const endDrag = () => {
		dragRef.current = null;
	};
	const nudge = (event: React.KeyboardEvent, handle: CropHandle | null) => {
		const arrow = ARROWS[event.key];
		if (!arrow) return;
		event.preventDefault();
		event.stopPropagation();
		const step = event.shiftKey ? 0.05 : 0.005;
		const change = { crop, dx: arrow[0] * step, dy: arrow[1] * step };
		setCrop(
			handle
				? resizeCrop({ ...change, handle, ratio: getRatio(shape) })
				: moveCrop(change),
		);
	};

	const apply = () => {
		if (findCuttable({ editor, trackId, elementId })) {
			editor.timeline.updateElements({
				updates: [{ trackId, elementId, patch: { crop: cleanCrop(crop) } }],
			});
		}
		closeClipDialog();
	};

	return (
		<DialogContent className="max-w-3xl">
			<DialogHeader>
				<DialogTitle>Crop</DialogTitle>
				<DialogDescription>
					Drag the edges to choose what stays in the picture.
				</DialogDescription>
			</DialogHeader>
			<DialogBody>
				<div
					className="bg-accent flex items-center justify-center rounded-md p-4"
					style={{ minHeight: MAX_AREA.height + 32 }}
				>
					{hasFailed && (
						<p className="text-muted-foreground text-sm">
							This picture can't be shown.
						</p>
					)}
					<div
						ref={areaRef}
						className={cn("relative touch-none", !picture && "hidden")}
						style={{
							width: (picture?.width ?? 0) * scale,
							height: (picture?.height ?? 0) * scale,
						}}
					>
						<canvas ref={canvasRef} className="size-full rounded-none" />
						<div className="pointer-events-none absolute inset-0 overflow-hidden">
							<div
								className="absolute shadow-[0_0_0_9999px_rgb(0_0_0/60%)]"
								style={{
									left: percent(crop.x),
									top: percent(crop.y),
									width: percent(crop.width),
									height: percent(crop.height),
								}}
							/>
						</div>
						{/* biome-ignore lint/a11y/useSemanticElements: a button can't hold the handles */}
						<div
							role="button"
							tabIndex={0}
							aria-label="Move the crop"
							className="absolute cursor-move border-2 border-white outline-1 outline-black/50 focus-visible:outline-2 focus-visible:outline-primary"
							style={{
								left: percent(crop.x),
								top: percent(crop.y),
								width: percent(crop.width),
								height: percent(crop.height),
							}}
							onPointerDown={(event) => startDrag(event, null)}
							onPointerMove={drag}
							onPointerUp={endDrag}
							onPointerCancel={endDrag}
							onKeyDown={(event) => nudge(event, null)}
						>
							<div className="pointer-events-none absolute inset-y-0 left-1/3 w-1/3 border-x border-white/40" />
							<div className="pointer-events-none absolute inset-x-0 top-1/3 h-1/3 border-y border-white/40" />
							{HANDLES.map(({ handle, cursor, name }) => (
								<button
									key={name}
									type="button"
									aria-label={name}
									className="absolute flex size-5 -translate-1/2 items-center justify-center"
									style={{
										left: `${50 + handle.x * 50}%`,
										top: `${50 + handle.y * 50}%`,
										cursor,
									}}
									onPointerDown={(event) => startDrag(event, handle)}
									onPointerMove={drag}
									onPointerUp={endDrag}
									onPointerCancel={endDrag}
									onKeyDown={(event) => nudge(event, handle)}
								>
									<span className="size-3 rounded-full border border-black/40 bg-white" />
								</button>
							))}
						</div>
					</div>
				</div>
				{element?.type === "video" && (
					<Slider
						aria-label="Moment of the clip"
						min={0}
						max={Math.max(1, element.duration - 1)}
						step={1}
						value={[clipTime]}
						onValueChange={([next]) => setClipTime(next)}
					/>
				)}
				<div className="flex flex-wrap items-center gap-1.5">
					{SHAPES.map(({ label }) => (
						<Button
							key={label}
							variant={shape === label ? "default" : "secondary"}
							size="sm"
							aria-pressed={shape === label}
							onClick={() => {
								setShape(label);
								const ratio = getRatio(label);
								if (ratio !== null) setCrop(shapeCrop({ crop, ratio }));
							}}
						>
							{label}
						</Button>
					))}
					<span className="text-muted-foreground ml-auto text-xs tabular-nums">
						{size.width} × {size.height}
					</span>
				</div>
			</DialogBody>
			<DialogFooter>
				<Button
					variant="text"
					className="sm:mr-auto"
					onClick={() => {
						setShape("Free");
						setCrop(FULL_CROP);
					}}
				>
					<RotateCcw className="size-3.5" />
					Reset
				</Button>
				<Button variant="outline" onClick={closeClipDialog}>
					Cancel
				</Button>
				<Button disabled={!picture} onClick={apply}>
					Apply
				</Button>
			</DialogFooter>
		</DialogContent>
	);
}
