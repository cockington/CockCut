import { describe, expect, test } from "bun:test";
import { getSourceTimeAtClipTime } from "@/retime";
import { SPEED_PRESETS } from "@/speed/presets";
import type { RetimeConfig, SceneTracks, VideoElement } from "@/timeline";
import { computeGroupResize } from "@/timeline/group-resize";
import { mediaTime, ZERO_MEDIA_TIME } from "@/wasm";
import { changeSpeed } from "../change-speed";

const SECOND = 120_000;
const at = (seconds: number) =>
	mediaTime({ ticks: Math.round(seconds * SECOND) });

const buildClip = (
	id: string,
	start: number,
	duration: number,
	overrides: Partial<VideoElement> = {},
): VideoElement => ({
	id,
	type: "video",
	name: id,
	startTime: at(start),
	duration: at(duration),
	trimStart: ZERO_MEDIA_TIME,
	trimEnd: ZERO_MEDIA_TIME,
	sourceDuration: at(duration),
	mediaId: "media",
	params: {},
	...overrides,
});

const change = (
	clips: VideoElement[],
	retime: RetimeConfig,
	closeGaps?: boolean,
) => {
	const tracks: SceneTracks = {
		overlay: [],
		main: {
			id: "main",
			type: "video",
			name: "Main",
			muted: false,
			hidden: false,
			elements: clips,
		},
		audio: [],
	};
	return changeSpeed({
		tracks,
		trackId: "main",
		elementId: clips[0].id,
		retime,
		minDuration: at(1 / 30),
		closeGaps,
	}).main.elements.map(({ startTime, duration }) => [
		startTime / SECOND,
		duration / SECOND,
	]);
};

describe("changing the speed of a clip", () => {
	const touching = [
		buildClip("a", 0, 4),
		buildClip("b", 4, 2),
		buildClip("c", 8, 1),
	];

	test("pushes what comes after it when it gets longer", () => {
		expect(change(touching, { rate: 0.5 })).toEqual([
			[0, 8],
			[8, 2],
			[12, 1],
		]);
	});

	test("keeps the next clip attached when it gets shorter", () => {
		expect(change(touching, { rate: 2 })).toEqual([
			[0, 2],
			[2, 2],
			[6, 1],
		]);
		expect(change(touching, { rate: 2 }, false)).toEqual([
			[0, 2],
			[4, 2],
			[8, 1],
		]);
	});

	test("leaves clips alone that aren't in the way", () => {
		const apart = [buildClip("a", 0, 2), buildClip("b", 6, 2)];
		expect(change(apart, { rate: 0.5 })[1]).toEqual([6, 2]);
		expect(change(apart, { rate: 0.25 })[1]).toEqual([8, 2]);
	});

	test("never makes a clip shorter than a frame", () => {
		const [[, duration]] = change([buildClip("a", 0, 1)], { rate: 100 });
		expect(duration).toBeCloseTo(1 / 30, 4);
	});
});

describe("trimming a clip with a speed curve", () => {
	const retime: RetimeConfig = {
		rate: 1,
		curve: { points: SPEED_PRESETS[1].points, span: 12 * SECOND, offset: 0 },
	};
	const [[, duration]] = change([buildClip("a", 0, 12)], retime);
	const clip = buildClip("a", 10, duration, {
		sourceDuration: at(12),
		retime,
	});
	const resize = (member: VideoElement, side: "left" | "right", by: number) =>
		computeGroupResize({
			members: [
				{
					...member,
					trackId: "main",
					elementId: member.id,
					leftNeighborBound: null,
					rightNeighborBound: null,
				},
			],
			side,
			deltaTime: at(by),
			fps: { numerator: 30, denominator: 1 },
		}).updates[0].patch;

	test("the start moves along the curve, and back", () => {
		const trimmed = resize(clip, "left", 1);
		expect(trimmed.trimStart / SECOND).toBeCloseTo(4.04, 1);
		for (const later of [0, 0.5, 2]) {
			expect(
				trimmed.trimStart +
					getSourceTimeAtClipTime({
						clipTime: later * SECOND,
						retime: trimmed.retime,
					}),
			).toBeCloseTo(
				getSourceTimeAtClipTime({ clipTime: (1 + later) * SECOND, retime }),
				-1,
			);
		}
		const restored = resize({ ...clip, ...trimmed }, "left", -5);
		expect(restored.trimStart).toBe(ZERO_MEDIA_TIME);
		expect(Math.abs(restored.duration - clip.duration)).toBeLessThan(3);
	});

	test("the end can't go past the footage", () => {
		const trimmed = resize(clip, "right", -1);
		expect(trimmed.retime).toBeUndefined();
		const restored = resize({ ...clip, ...trimmed }, "right", 5);
		expect(Math.abs(restored.duration - clip.duration)).toBeLessThan(3);
		expect(restored.trimEnd).toBeLessThan(3);
	});
});
