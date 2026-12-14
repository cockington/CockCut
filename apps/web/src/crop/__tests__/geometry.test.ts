import { describe, expect, test } from "bun:test";
import type { Cutout } from "@/cutout/types";
import {
	cleanCrop,
	cropCutout,
	cropStrokes,
	FULL_CROP,
	getCroppedSize,
	MIN_CROP,
	moveCrop,
	resizeCrop,
	shapeCrop,
	toWholePicture,
} from "../geometry";

const half = { x: 0.25, y: 0.25, width: 0.5, height: 0.5 };
const right = { x: 1, y: 0 } as const;
const corner = { x: 1, y: 1 } as const;

describe("crop", () => {
	test("is nothing when it keeps everything", () => {
		expect(cleanCrop(FULL_CROP)).toBeUndefined();
		expect(cleanCrop(undefined)).toBeUndefined();
		expect(cleanCrop({ ...half, x: 0.9 })?.x).toBe(0.5);
	});

	test("gives the size of what is left", () => {
		expect(getCroppedSize({ crop: half, width: 1920, height: 1080 })).toEqual({
			width: 960,
			height: 540,
		});
		expect(getCroppedSize({ width: 10, height: 20 })).toEqual({
			width: 10,
			height: 20,
		});
	});

	test("stays in the picture when moved", () => {
		expect(moveCrop({ crop: half, dx: 9, dy: -9 })).toEqual({
			...half,
			x: 0.5,
			y: 0,
		});
	});

	test("resizes one side and keeps the other in place", () => {
		const wide = resizeCrop({
			crop: half,
			handle: right,
			dx: 9,
			dy: 0,
			ratio: null,
		});
		expect(wide).toEqual({ ...half, width: 0.75 });
		const thin = resizeCrop({
			crop: half,
			handle: { x: -1, y: 0 },
			dx: 9,
			dy: 0,
			ratio: null,
		});
		expect(thin.width).toBeCloseTo(MIN_CROP);
		expect(thin.x + thin.width).toBeCloseTo(0.75);
	});

	test("keeps its shape and stays inside", () => {
		for (const ratio of [0.3, 1, 2.4]) {
			const start = shapeCrop({ crop: half, ratio });
			for (const handle of [right, corner, { x: 0, y: -1 } as const]) {
				for (const by of [-2, -0.1, 0.1, 2]) {
					const crop = resizeCrop({
						crop: start,
						handle,
						dx: by,
						dy: by,
						ratio,
					});
					expect(crop.width / crop.height).toBeCloseTo(ratio);
					expect(crop.x).toBeGreaterThanOrEqual(-1e-9);
					expect(crop.y).toBeGreaterThanOrEqual(-1e-9);
					expect(crop.x + crop.width).toBeLessThanOrEqual(1 + 1e-9);
					expect(crop.y + crop.height).toBeLessThanOrEqual(1 + 1e-9);
				}
			}
		}
	});

	test("moves strokes to where they are on what is left", () => {
		const [stroke] = cropStrokes({
			strokes: [{ mode: "keep", size: 0.1, softness: 0, points: [0.5, 0.25] }],
			crop: half,
			width: 200,
			height: 100,
		});
		expect(stroke.points).toEqual([0.5, 0]);
		expect(stroke.size).toBeCloseTo(0.2);
		expect(toWholePicture({ crop: half, point: { x: 0.5, y: 0 } })).toEqual({
			x: 0.5,
			y: 0.25,
		});
	});

	test("gives the same cutout until something changes", () => {
		const cutout: Cutout = {
			strokes: [{ mode: "erase", size: 0.1, softness: 0, points: [0, 0] }],
		};
		const size = { width: 20, height: 10 };
		expect(cropCutout({ cutout, ...size })).toBe(cutout);
		const once = cropCutout({ cutout, crop: half, ...size });
		expect(cropCutout({ cutout, crop: { ...half }, ...size })).toBe(once);
		expect(cropCutout({ cutout, crop: { ...half, x: 0 }, ...size })).not.toBe(
			once,
		);
	});
});
