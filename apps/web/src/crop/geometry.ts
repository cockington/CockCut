import type { BrushStroke, Cutout } from "@/cutout/types";
import type { Crop } from "./types";

export const FULL_CROP: Crop = { x: 0, y: 0, width: 1, height: 1 };

/** The least that can be left of a side. */
export const MIN_CROP = 0.05;

/** Which sides a handle moves: -1 is left or top, 1 right or bottom. */
export interface CropHandle {
	x: -1 | 0 | 1;
	y: -1 | 0 | 1;
}

interface Size {
	width: number;
	height: number;
}

const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value * 100_000) / 100_000;

/** Undefined when nothing is cut off. */
export function cleanCrop(crop: Crop | undefined): Crop | undefined {
	if (!crop) return undefined;
	const width = clamp(crop.width, MIN_CROP, 1);
	const height = clamp(crop.height, MIN_CROP, 1);
	if (width > 0.999 && height > 0.999) return undefined;
	return {
		x: round(clamp(crop.x, 0, 1 - width)),
		y: round(clamp(crop.y, 0, 1 - height)),
		width: round(width),
		height: round(height),
	};
}

export function getCroppedSize({
	crop,
	width,
	height,
}: Size & { crop?: Crop }): Size {
	return {
		width: Math.max(1, Math.round(width * (crop?.width ?? 1))),
		height: Math.max(1, Math.round(height * (crop?.height ?? 1))),
	};
}

export function moveCrop({
	crop,
	dx,
	dy,
}: {
	crop: Crop;
	dx: number;
	dy: number;
}): Crop {
	return {
		...crop,
		x: clamp(crop.x + dx, 0, 1 - crop.width),
		y: clamp(crop.y + dy, 0, 1 - crop.height),
	};
}

/**
 * Drags an edge or a corner; what is across from it stays where it is.
 * `ratio` is the width over the height, both as parts of the picture.
 */
export function resizeCrop({
	crop,
	handle,
	dx,
	dy,
	ratio,
}: {
	crop: Crop;
	handle: CropHandle;
	dx: number;
	dy: number;
	ratio: number | null;
}): Crop {
	const fit = ({
		start,
		size,
		side,
	}: {
		start: number;
		size: number;
		side: number;
	}) => {
		if (side > 0) return { anchor: start, most: 1 - start };
		if (side < 0) return { anchor: start + size, most: start + size };
		const anchor = start + size / 2;
		return { anchor, most: 2 * Math.min(anchor, 1 - anchor) };
	};
	const across = fit({ start: crop.x, size: crop.width, side: handle.x });
	const down = fit({ start: crop.y, size: crop.height, side: handle.y });
	let width = crop.width + dx * handle.x;
	let height = crop.height + dy * handle.y;
	if (ratio === null) {
		width = clamp(width, Math.min(MIN_CROP, across.most), across.most);
		height = clamp(height, Math.min(MIN_CROP, down.most), down.most);
	} else {
		if (handle.x === 0) width = height * ratio;
		else if (handle.y !== 0) width = Math.max(width, height * ratio);
		const least = Math.max(MIN_CROP, MIN_CROP * ratio);
		const most = Math.min(across.most, down.most * ratio);
		width = clamp(width, Math.min(least, most), most);
		height = width / ratio;
	}
	const place = (anchor: number, size: number, side: number) =>
		side > 0 ? anchor : side < 0 ? anchor - size : anchor - size / 2;
	return {
		x: place(across.anchor, width, handle.x),
		y: place(down.anchor, height, handle.y),
		width,
		height,
	};
}

/** The largest of a shape that fits, as near as can be to the same place. */
export function shapeCrop({
	crop,
	ratio,
}: {
	crop: Crop;
	ratio: number;
}): Crop {
	const width = Math.min(1, ratio);
	const height = width / ratio;
	return {
		x: clamp(crop.x + crop.width / 2 - width / 2, 0, 1 - width),
		y: clamp(crop.y + crop.height / 2 - height / 2, 0, 1 - height),
		width,
		height,
	};
}

/** A place in what is left of the picture, on the whole of it. */
export const toWholePicture = ({
	crop = FULL_CROP,
	point,
}: {
	crop?: Crop;
	point: { x: number; y: number };
}) => ({
	x: crop.x + point.x * crop.width,
	y: crop.y + point.y * crop.height,
});

/** Strokes are kept on the whole picture; this moves them to what is left. */
export function cropStrokes({
	strokes,
	crop,
	width,
	height,
}: Size & { strokes: BrushStroke[]; crop: Crop }): BrushStroke[] {
	const scale =
		Math.min(width, height) /
		Math.min(width * crop.width, height * crop.height);
	return strokes.map((stroke) => ({
		...stroke,
		size: stroke.size * scale,
		points: stroke.points.map((value, index) =>
			index % 2 === 0
				? (value - crop.x) / crop.width
				: (value - crop.y) / crop.height,
		),
	}));
}

const croppedCutouts = new WeakMap<Cutout, { key: string; cutout: Cutout }>();

/** The same object for as long as nothing changes, as renderers go by that. */
export function cropCutout({
	cutout,
	crop,
	width,
	height,
}: Size & { cutout: Cutout; crop?: Crop }): Cutout {
	if (!crop || !cutout.strokes?.length) return cutout;
	const key = JSON.stringify([crop, width, height]);
	const known = croppedCutouts.get(cutout);
	if (known?.key === key) return known.cutout;
	const cropped = {
		...cutout,
		strokes: cropStrokes({ strokes: cutout.strokes, crop, width, height }),
	};
	croppedCutouts.set(cutout, { key, cutout: cropped });
	return cropped;
}
