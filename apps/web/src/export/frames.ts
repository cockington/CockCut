import type { FrameRate } from "opencut-wasm";
import { frameRateToFloat } from "@/fps/utils";
import type { CanvasRenderer } from "@/services/renderer/canvas-renderer";
import type { RootNode } from "@/services/renderer/nodes/root-node";
import { TICKS_PER_SECOND } from "@/wasm";
import type { ExportRange } from "./index";

export class ExportCancelled extends Error {}

export interface ExportJob {
	isCancelled: () => boolean;
	/** From 0 to 1. */
	onProgress: (progress: number) => void;
}

export interface ExportFrames {
	renderer: CanvasRenderer;
	rootNode: RootNode;
	range: ExportRange;
	/** Takes the place of the first frame. */
	cover: HTMLCanvasElement | null;
}

export function getTicksPerFrame(fps: FrameRate): number {
	return Math.round((TICKS_PER_SECOND * fps.denominator) / fps.numerator);
}

/** Draws one frame after another, handing each over before starting the next. */
export async function renderFrames({
	frames: { renderer, rootNode, range, cover },
	job,
	onFrame,
}: {
	frames: ExportFrames;
	job: ExportJob;
	onFrame: (frame: {
		picture: HTMLCanvasElement;
		index: number;
		/** Seconds from the start of the file. */
		time: number;
		duration: number;
	}) => Promise<void> | void;
}): Promise<void> {
	const ticksPerFrame = getTicksPerFrame(renderer.fps);
	const count = Math.max(
		1,
		Math.floor((range.end - range.start) / ticksPerFrame),
	);
	const duration = 1 / frameRateToFloat(renderer.fps);
	for (let index = 0; index < count; index++) {
		if (job.isCancelled()) throw new ExportCancelled();
		const offset = index * ticksPerFrame;
		let picture = cover;
		if (index > 0 || !picture) {
			await renderer.render({ node: rootNode, time: range.start + offset });
			picture = renderer.getOutputCanvas();
		}
		await onFrame({
			picture,
			index,
			time: offset / TICKS_PER_SECOND,
			duration,
		});
		job.onProgress((index + 1) / count);
	}
}
