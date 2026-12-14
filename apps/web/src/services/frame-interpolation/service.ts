import type { SlowMotionSmoothing } from "@/timeline";
import { FrameInterpolator } from "./renderer";

interface Picture {
	canvas: OffscreenCanvas;
	context: OffscreenCanvasRenderingContext2D;
	shows: string;
}

/** As many clips as may be in slow motion at once. */
const MAX_PICTURES = 6;
/** This close to a real picture, that one is used. */
const CLOSE = 0.02;

export interface VideoFrame {
	canvas: HTMLCanvasElement | OffscreenCanvas;
	timestamp: number;
}

const interpolator = new FrameInterpolator();
const pictures = new Map<string, Picture>();

/** Slow motion runs out of pictures once it shows fewer than the project does. */
export function needsMoreFrames({
	rate,
	frameDuration,
	fps,
}: {
	rate: number;
	frameDuration: number;
	fps: number;
}): boolean {
	return frameDuration > 0 && rate / frameDuration < fps * 0.99;
}

/** The picture between two frames of a video, at `time`. */
export function interpolateFrames({
	clipKey,
	mediaId,
	from,
	to,
	time,
	smoothing,
}: {
	/** Every clip gets its own canvas, as all are on screen together. */
	clipKey: string;
	mediaId: string;
	from: VideoFrame;
	to: VideoFrame;
	time: number;
	smoothing: SlowMotionSmoothing;
}): VideoFrame {
	const share = (time - from.timestamp) / (to.timestamp - from.timestamp);
	if (!(share > CLOSE)) return from;
	if (share > 1 - CLOSE) return to;

	const { width, height } = from.canvas;
	const pair = `${mediaId}:${from.timestamp}:${to.timestamp}`;
	const shows = `${pair}:${share}:${smoothing}`;
	const picture = getPicture({ clipKey });
	if (picture.shows !== shows) {
		const result = interpolator.render({
			pair: { key: pair, from: from.canvas, to: to.canvas, width, height },
			share,
			smoothing,
		});
		const { canvas, context } = picture;
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width;
			canvas.height = height;
		}
		context.globalCompositeOperation = "copy";
		context.drawImage(result, 0, 0);
		picture.shows = shows;
	}
	return { canvas: picture.canvas, timestamp: time };
}

function getPicture({ clipKey }: { clipKey: string }): Picture {
	let picture = pictures.get(clipKey);
	if (!picture) {
		const [oldest] = pictures.keys();
		const reused =
			pictures.size >= MAX_PICTURES ? pictures.get(oldest) : undefined;
		if (reused) pictures.delete(oldest);
		const canvas = reused?.canvas ?? new OffscreenCanvas(1, 1);
		const context = reused?.context ?? canvas.getContext("2d");
		if (!context) throw new Error("Could not create a canvas");
		picture = { canvas, context, shows: "" };
	} else {
		pictures.delete(clipKey);
	}
	pictures.set(clipKey, picture);
	return picture;
}
