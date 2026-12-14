import type { ColorKey, Cutout, CutoutMatte, CutoutOutline } from "./types";

export const DEFAULT_KEY: Omit<ColorKey, "color"> = {
	strength: 0.35,
	softness: 0.25,
	spill: 0.6,
};

export const DEFAULT_OUTLINE: Omit<CutoutOutline, "style"> = {
	color: "#ffffff",
	width: 0.3,
	distance: 0,
	opacity: 1,
};

/** Leaves out whatever does nothing. Undefined when that is all of it. */
export function cleanCutout(cutout: Cutout): Cutout | undefined {
	const clean: Cutout = {};
	if (cutout.matte) clean.matte = cutout.matte;
	if (cutout.key) clean.key = cutout.key;
	if (cutout.strokes?.length) clean.strokes = cutout.strokes;
	if (cutout.grow) clean.grow = cutout.grow;
	if (cutout.feather) clean.feather = cutout.feather;
	if (cutout.isInverted) clean.isInverted = true;
	if (cutout.outline) clean.outline = cutout.outline;
	if (Object.keys(clean).length === 0) return undefined;
	if (cutout.isOff) clean.isOff = true;
	return clean;
}

/** Whether the picture comes out any different. */
export function hasCutout(cutout: Cutout | undefined): cutout is Cutout {
	return (
		cutout !== undefined &&
		!cutout.isOff &&
		Boolean(
			cutout.matte || cutout.key || cutout.strokes?.length || cutout.outline,
		)
	);
}

/** Painting on a whole picture takes parts away, unless it starts with "keep". */
export const startsEmpty = ({ matte, key, strokes }: Cutout): boolean =>
	!matte && !key && strokes?.[0]?.mode === "keep";

/** The matte, if it's still of this file. */
export const getUsableMatte = ({
	cutout,
	mediaId,
}: {
	cutout?: Cutout;
	mediaId: string;
}): CutoutMatte | null =>
	cutout?.matte?.mediaId === mediaId ? cutout.matte : null;

/** Where in the matte's file a moment of the source is, in seconds. */
export function getMatteTime({
	seconds,
	start,
	end,
}: {
	seconds: number;
	/** In seconds. */
	start: number;
	end: number;
}): number {
	// Half a millisecond, because files round the time of their pictures.
	return Math.max(0, Math.min(seconds - start, end - start - 0.002)) + 0.0005;
}

export function hexToRgb(hex: string): [number, number, number] {
	const value = Number.parseInt(hex.replace("#", "").slice(0, 6), 16) || 0;
	return [
		((value >> 16) & 255) / 255,
		((value >> 8) & 255) / 255,
		(value & 255) / 255,
	];
}

/**
 * The color all around the edge of a picture, which is the screen more often
 * than not. Wants the pixels of a small copy.
 */
export function findScreenColor({
	data,
	width,
	height,
}: {
	data: Uint8ClampedArray;
	width: number;
	height: number;
}): string {
	const votes = new Map<number, { count: number; sum: number[] }>();
	const rim = Math.max(1, Math.round(Math.min(width, height) * 0.08));
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			// People stand on the ground, so the bottom edge says little.
			const isRim = y < rim || x < rim || x >= width - rim;
			if (!isRim) continue;
			const at = (y * width + x) * 4;
			if (data[at + 3] < 200) continue;
			const [r, g, b] = [data[at], data[at + 1], data[at + 2]];
			const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
			const vote = votes.get(key) ?? { count: 0, sum: [0, 0, 0] };
			// A strong color is more likely to be a screen than a gray wall.
			const weight = 1 + (Math.max(r, g, b) - Math.min(r, g, b)) / 64;
			vote.count += weight;
			vote.sum[0] += r * weight;
			vote.sum[1] += g * weight;
			vote.sum[2] += b * weight;
			votes.set(key, vote);
		}
	}
	const best = [...votes.values()].sort((a, b) => b.count - a.count)[0];
	if (!best) return "#00ff00";
	return `#${best.sum
		.map((value) =>
			Math.round(value / best.count)
				.toString(16)
				.padStart(2, "0"),
		)
		.join("")}`;
}
