import { describe, expect, test } from "bun:test";
import type { MediaAsset } from "@/media/types";
import { findUnusedMattes, MATTE_NAME } from "../matte-files";
import { getModelSize } from "../models";
import { OUTLINES } from "../outlines";
import {
	cleanCutout,
	findScreenColor,
	getMatteTime,
	getUsableMatte,
	hasCutout,
	startsEmpty,
} from "../settings";
import { findSubject, steadyMatte } from "../steady";
import type { CutoutMatte } from "../types";

const matte: CutoutMatte = {
	model: "people",
	assetId: "matte",
	mediaId: "clip",
	start: 0,
	end: 10,
};
const stroke = { size: 0.1, softness: 0, points: [0.5, 0.5] };

describe("settings", () => {
	test("leaves out what does nothing", () => {
		expect(
			cleanCutout({ grow: 0, feather: 0, strokes: [], isOff: true }),
		).toBeUndefined();
		expect(cleanCutout({ matte, isOff: true })).toEqual({ matte, isOff: true });
	});

	test("edges alone don't cut anything", () => {
		expect(hasCutout(undefined)).toBe(false);
		expect(hasCutout({ feather: 0.5 })).toBe(false);
		expect(hasCutout({ matte, isOff: true })).toBe(false);
		expect(hasCutout({ matte })).toBe(true);
	});

	test("painting what to keep starts from nothing", () => {
		expect(startsEmpty({ strokes: [{ ...stroke, mode: "keep" }] })).toBe(true);
		expect(startsEmpty({ strokes: [{ ...stroke, mode: "erase" }] })).toBe(
			false,
		);
		expect(startsEmpty({ matte, strokes: [{ ...stroke, mode: "keep" }] })).toBe(
			false,
		);
	});

	test("a matte of another file isn't used", () => {
		expect(getUsableMatte({ cutout: { matte }, mediaId: "clip" })).toBe(matte);
		expect(getUsableMatte({ cutout: { matte }, mediaId: "new" })).toBeNull();
	});

	test("holds the nearest picture outside the matte", () => {
		const at = (seconds: number) => getMatteTime({ seconds, start: 2, end: 5 });
		expect(at(1)).toBeCloseTo(0, 2);
		expect(at(3)).toBeCloseTo(1, 2);
		expect(at(9)).toBeLessThan(3);
		expect(at(9)).toBeGreaterThan(2.99);
	});

	test("finds the screen behind someone", () => {
		const [width, height] = [40, 30];
		const data = new Uint8ClampedArray(width * height * 4);
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				const isPerson = x > 12 && x < 28 && y > 6;
				data.set(
					isPerson ? [200, 150, 120, 255] : [20, 200, 40, 255],
					(y * width + x) * 4,
				);
			}
		}
		expect(findScreenColor({ data, width, height })).toBe("#14c828");
	});
});

describe("mattes", () => {
	test("takes out what flickers but not what moves", () => {
		const of = (...values: number[]) => new Uint8ClampedArray(values);
		expect([
			...steadyMatte({
				before: of(255, 0, 0, 255),
				matte: of(0, 0, 0, 120),
				after: of(255, 0, 255, 0),
			}),
		]).toEqual([255, 0, 0, 120]);
	});

	test("finds the subject", () => {
		const matte = new Uint8ClampedArray(100 * 100);
		expect(findSubject({ matte, width: 100, height: 100 })).toBeNull();
		for (let y = 40; y < 60; y++) matte.fill(255, y * 100 + 70, y * 100 + 90);
		const found = findSubject({ matte, width: 100, height: 100 });
		expect(found?.x).toBeCloseTo(0.656);
		expect(found?.width).toBeCloseTo(0.288);
	});

	test("models get sizes they can read", () => {
		expect(
			getModelSize({ model: "people", width: 1920, height: 1080 }),
		).toEqual({ width: 896, height: 512 });
		const tall = getModelSize({ model: "people", width: 100, height: 4000 });
		expect(tall.height % 32).toBe(0);
		expect(tall.height).toBeLessThanOrEqual(1024);
	});

	test("only tidies up mattes that nothing uses", () => {
		const asset = (id: string, name: string, ephemeral = true) =>
			({ id, name, ephemeral }) as MediaAsset;
		expect(
			findUnusedMattes({
				assets: [
					asset("used", `${MATTE_NAME}.mp4`),
					asset("old", `${MATTE_NAME}.mp4`),
					asset("other", "recording.wav"),
					asset("import", `${MATTE_NAME}.mp4`, false),
				],
				scenes: [{ cutout: { matte: { assetId: "used" } } }],
			}),
		).toEqual(["old"]);
	});
});

test("outlines keep their place, as projects and the shader go by it", () => {
	expect(OUTLINES.map(({ key }) => key)).toEqual([
		"solid",
		"double",
		"triple",
		"dashed",
		"dotted",
		"sketch",
		"glow",
		"neon",
		"sticker",
		"offset",
		"shadow",
		"rainbow",
		"torn",
		"spiky",
	]);
});
