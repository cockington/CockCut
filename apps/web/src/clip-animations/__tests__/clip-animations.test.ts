import { describe, expect, test } from "bun:test";
import {
	buildClipAnimation,
	CLIP_ANIMATIONS,
	findNearestClip,
	getActiveClipAnimation,
	getAnimationDurations,
	getMaxAnimationDuration,
	omitAnimation,
	searchClipAnimations,
} from "@/clip-animations";
import { buildClipAnimationShader } from "@/clip-animations/shader";
import { mediaTimeFromSeconds } from "@/wasm";

const ticks = (seconds: number) => mediaTimeFromSeconds({ seconds });
const animation = (seconds: number) => ({
	type: "fade",
	duration: ticks(seconds),
});

describe("animation catalog", () => {
	test.each(["in", "out"] as const)(
		"types and names are unique: %s",
		(side) => {
			for (const key of ["type", "name"] as const) {
				const values = CLIP_ANIMATIONS[side].map((entry) => entry[key]);
				expect(new Set(values).size).toBe(values.length);
			}
		},
	);

	test.each(["in", "out"] as const)("no two look the same: %s", (side) => {
		const looks = CLIP_ANIMATIONS[side].map(({ shader, clipIs, range }) =>
			[clipIs, range, shader].join(),
		);
		expect(new Set(looks).size).toBe(looks.length);
	});

	test("every animation has a duration and a shader", () => {
		for (const entry of [...CLIP_ANIMATIONS.in, ...CLIP_ANIMATIONS.out]) {
			expect(entry.defaultDurationSeconds).toBeGreaterThan(0);
			expect(buildClipAnimationShader(entry)).toContain("vec4 transition(");
		}
	});

	test("search is per side and matches categories", () => {
		const find = (side: "in" | "out", query: string) =>
			searchClipAnimations({ side, query }).map(({ type }) => type);
		expect(find("in", "tv on")).toContain("tv-on");
		expect(find("out", "tv on")).not.toContain("tv-on");
		expect(find("in", "glitch").length).toBeGreaterThan(10);
		expect(find("in", "zzzz")).toEqual([]);
	});

	test("unknown types can't be added", () => {
		expect(() => buildClipAnimation({ side: "in", type: "nope" })).toThrow();
	});
});

describe("animation timing", () => {
	const clip = {
		duration: ticks(10),
		animationIn: animation(1),
		animationOut: animation(2),
	};

	test("plays at both ends and not in between", () => {
		const at = (seconds: number) =>
			getActiveClipAnimation({ clip, clipTime: ticks(seconds) });
		expect(at(0)).toEqual({ side: "in", type: "fade", progress: 0 });
		expect(at(0.5)?.progress).toBeCloseTo(0.5);
		expect(at(1)).toBeNull();
		expect(at(5)).toBeNull();
		expect(at(9)).toMatchObject({ side: "out" });
		expect(at(9)?.progress).toBeCloseTo(0.5);
	});

	test("a transition's overhang shifts them to where the clip shows", () => {
		const at = (seconds: number) =>
			getActiveClipAnimation({
				clip,
				clipTime: seconds * ticks(1),
				before: ticks(0.5),
				after: ticks(0.5),
			});
		expect(at(-0.5)?.progress).toBe(0);
		expect(at(0.5)).toBeNull();
		expect(at(8.4)).toBeNull();
		expect(at(9.5)?.progress).toBeCloseTo(0.5);
	});

	test("both shrink when the clip is too short", () => {
		const short = { ...clip, duration: ticks(1.5) };
		expect(getAnimationDurations(short)).toEqual({
			in: ticks(0.5),
			out: ticks(1),
		});
	});

	test("one side can grow up to the other", () => {
		expect(getMaxAnimationDuration({ side: "in", clip })).toBe(ticks(8));
		expect(getMaxAnimationDuration({ side: "out", clip })).toBe(ticks(9));
	});

	test("removing one side keeps the other", () => {
		const trimmed = omitAnimation({ element: clip, side: "in" });
		expect(trimmed).not.toHaveProperty("animationIn");
		expect(trimmed.animationOut).toEqual(clip.animationOut);
	});

	test("finds the clip under a time, or the closest one", () => {
		const tracks = [
			{ id: "a", elements: [{ id: "1", startTime: 0, duration: 10 }] },
			{ id: "b", elements: [{ id: "2", startTime: 20, duration: 10 }] },
		];
		const at = (time: number) => findNearestClip({ tracks, time })?.clip.id;
		expect(at(5)).toBe("1");
		expect(at(13)).toBe("1");
		expect(at(25)).toBe("2");
		expect(at(99)).toBe("2");
		expect(findNearestClip({ tracks: [], time: 0 })).toBeNull();
	});
});
