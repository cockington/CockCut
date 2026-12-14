import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import { getCroppedSize } from "./geometry";
import type { Crop } from "./types";

interface CroppedPicture {
	source: CanvasImageSource;
	width: number;
	height: number;
}

interface CachedCrop {
	key: string;
	timestamp: number | undefined;
	canvas: OffscreenCanvas;
	context: OffscreenCanvasRenderingContext2D;
}

/** Two halves of a clip can show one picture with different crops at once. */
const MAX_CROPS = 4;
const crops = new WeakMap<object, CachedCrop[]>();

/**
 * What is left of a picture. The same canvas comes back for the same picture
 * and crop, so renderers can tell that there is nothing new to draw.
 */
export function cropPicture({
	source,
	width,
	height,
	crop,
	timestamp,
}: CroppedPicture & {
	crop: Crop | undefined;
	/** Of a video frame, as decoders draw over their canvases. */
	timestamp?: number;
}): CroppedPicture {
	if (!crop) return { source, width, height };
	const size = getCroppedSize({ crop, width, height });
	const key = [crop.x, crop.y, crop.width, crop.height, width, height].join();
	const known = crops.get(source) ?? [];
	let entry = known.find((other) => other.key === key);
	if (!entry || entry.timestamp !== timestamp) {
		entry ??= { key, timestamp, ...createCanvasSurface(size) };
		entry.timestamp = timestamp;
		entry.context.clearRect(0, 0, size.width, size.height);
		entry.context.drawImage(
			source,
			crop.x * width,
			crop.y * height,
			crop.width * width,
			crop.height * height,
			0,
			0,
			size.width,
			size.height,
		);
	}
	crops.set(
		source,
		[entry, ...known.filter((other) => other !== entry)].slice(0, MAX_CROPS),
	);
	return { source: entry.canvas, ...size };
}
