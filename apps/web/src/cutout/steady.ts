/** How close two values have to be to count as the same, out of 255. */
const ALIKE = 26;
const FLICKER = 26;

/**
 * Takes out what appears or disappears for a single picture: where the one
 * before and the one after agree, the one between should too.
 */
export function steadyMatte({
	before,
	matte,
	after,
}: {
	before: Uint8ClampedArray;
	matte: Uint8ClampedArray;
	after: Uint8ClampedArray;
}): Uint8ClampedArray<ArrayBuffer> {
	const steady = new Uint8ClampedArray(matte);
	for (let i = 0; i < steady.length; i++) {
		if (
			Math.abs(before[i] - after[i]) <= ALIKE &&
			Math.abs(matte[i] - before[i]) > FLICKER &&
			Math.abs(matte[i] - after[i]) > FLICKER
		) {
			steady[i] = (before[i] + after[i]) / 2;
		}
	}
	return steady;
}

/** Where there is anything, from 0 to 1, with some room around. Or null. */
export function findSubject({
	matte,
	width,
	height,
}: {
	matte: Uint8ClampedArray;
	width: number;
	height: number;
}): { x: number; y: number; width: number; height: number } | null {
	let [left, right, top, bottom] = [width, -1, height, -1];
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			if (matte[y * width + x] < 40) continue;
			left = Math.min(left, x);
			right = Math.max(right, x);
			top = Math.min(top, y);
			bottom = Math.max(bottom, y);
		}
	}
	if (right < 0) return null;
	const roomX = (right - left + 1) * 0.12 + 2;
	const roomY = (bottom - top + 1) * 0.12 + 2;
	const x = Math.max(0, left - roomX) / width;
	const y = Math.max(0, top - roomY) / height;
	return {
		x,
		y,
		width: Math.min(1, (right + 1 + roomX) / width) - x,
		height: Math.min(1, (bottom + 1 + roomY) / height) - y,
	};
}
