import { describe, expect, test } from "bun:test";
import { pasteAttributes, listAttributes } from "@/clipboard/attributes";
import { getSourceTimeAtClipTime } from "@/retime";
import type {
	AudioElement,
	ImageElement,
	SceneTracks,
	TimelineElement,
	VideoElement,
} from "@/timeline";
import { buildFrozenElement, findFreezable } from "@/timeline/freeze-frame";
import { insertBetween } from "@/timeline/insert-between";
import { buildReplacement, canReplaceWith } from "@/timeline/replace-media";
import { mediaTime, ZERO_MEDIA_TIME } from "@/wasm";

const SECOND = 120_000;
const at = (seconds: number) =>
	mediaTime({ ticks: Math.round(seconds * SECOND) });

const buildClip = (overrides: Partial<VideoElement> = {}): VideoElement => ({
	id: "clip",
	type: "video",
	name: "clip",
	startTime: at(0),
	duration: at(4),
	trimStart: at(1),
	trimEnd: at(1),
	sourceDuration: at(6),
	mediaId: "old",
	params: { opacity: 0.5, "transform.positionX": 10 },
	...overrides,
});

const buildTracks = (elements: VideoElement[]): SceneTracks => ({
	overlay: [],
	main: {
		id: "main",
		type: "video",
		name: "Main",
		muted: false,
		hidden: false,
		elements,
	},
	audio: [],
});

const key = (id: string, time: number, value: number) => ({
	id,
	time: at(time),
	value,
	segmentToNext: "linear" as const,
	tangentMode: "flat" as const,
});

describe("insertBetween", () => {
	test("moves what comes after and takes over the transition", () => {
		const transitionIn = { type: "fade", duration: at(1) };
		const { elements } = insertBetween({
			tracks: buildTracks([
				buildClip({ id: "a" }),
				buildClip({ id: "b", startTime: at(4), transitionIn }),
				buildClip({ id: "c", startTime: at(9) }),
			]),
			trackId: "main",
			element: buildClip({ id: "new", startTime: at(4), duration: at(3) }),
		}).main;
		expect(
			elements.map(({ id, startTime }) => [id, startTime / SECOND]),
		).toEqual([
			["a", 0],
			["b", 7],
			["c", 12],
			["new", 4],
		]);
		expect((elements[1] as VideoElement).transitionIn).toBeUndefined();
		expect((elements[3] as VideoElement).transitionIn).toEqual(transitionIn);
	});
});

describe("findFreezable", () => {
	const tracks = buildTracks([
		buildClip({ id: "a" }),
		buildClip({ id: "b", startTime: at(4) }),
	]);
	const find = (time: number, selected?: string) =>
		findFreezable({
			tracks,
			time: at(time),
			selected: selected ? [{ trackId: "main", elementId: selected }] : [],
		})?.element.id;

	test("takes the clip at the playhead", () => {
		expect(find(0)).toBe("a");
		expect(find(4)).toBe("b");
		expect(find(4, "a")).toBe("a");
		expect(find(1, "b")).toBe("a");
		expect(find(8)).toBe("b");
		expect(find(9)).toBeUndefined();
	});
});

describe("buildFrozenElement", () => {
	test("looks the way the clip does at that moment", () => {
		const still = buildFrozenElement({
			element: buildClip({
				crop: { x: 0, y: 0, width: 0.5, height: 1 },
				animations: {
					"transform.positionX": { keys: [key("a", 0, 0), key("b", 4, 100)] },
				},
				effects: [{ id: "e", type: "x", params: { amount: 3 }, enabled: true }],
			}),
			mediaId: "still",
			matte: undefined,
			clipTime: at(2),
			startTime: at(2),
		});
		expect(still.type).toBe("image");
		expect(still.params["transform.positionX"]).toBeCloseTo(50);
		expect(still.params.opacity).toBe(0.5);
		expect(still.crop?.width).toBe(0.5);
		expect(still.effects?.[0].params).toEqual({ amount: 3 });
		expect(still.effects?.[0].id).not.toBe("e");
		expect(still.animations).toBeUndefined();
	});
});

describe("buildReplacement", () => {
	const video = { id: "new", type: "video", name: "new.mp4" } as const;
	const size = { width: 1920, height: 1080 };

	test("plays as much of a longer file, from where it's told", () => {
		const patch = buildReplacement({
			element: buildClip({ beats: [1] }),
			asset: { ...video, duration: 10 },
			start: 3,
		});
		expect(patch).toMatchObject({
			mediaId: "new",
			trimStart: at(3),
			trimEnd: at(3),
			duration: at(4),
			sourceDuration: at(10),
			params: { opacity: 0.5 },
		});
		expect(patch).toHaveProperty("beats", undefined);
		const late = buildReplacement({
			element: buildClip(),
			asset: { ...video, duration: 10 },
			start: 9,
		});
		expect(late.trimStart).toBe(at(6));
	});

	test("gets shorter with a shorter file, at the same speed", () => {
		const patch = buildReplacement({
			element: buildClip({ retime: { rate: 2 }, duration: at(2) }),
			asset: { ...video, duration: 3 },
		});
		expect(patch.duration).toBe(at(1.5));
		expect(patch.trimEnd).toBe(ZERO_MEDIA_TIME);
	});

	test("turns into a photo and back", () => {
		const photo = buildReplacement({
			element: buildClip({ retime: { rate: 2 } }),
			asset: { id: "p", type: "image", name: "p.jpg" },
		});
		expect(photo).toMatchObject({ type: "image", trimStart: 0 });
		expect(photo).toHaveProperty("retime", undefined);
		expect("duration" in photo).toBe(false);
		const image = { ...buildClip(), ...photo } as ImageElement;
		expect(
			buildReplacement({ element: image, asset: { ...video, duration: 9 } }),
		).toMatchObject({ type: "video", duration: at(4), trimEnd: at(5) });
	});

	test("keeps the shape of the crop and drops what was found", () => {
		const patch = buildReplacement({
			element: buildClip({
				// A square of a wide picture.
				crop: { x: 0, y: 0, width: 0.5625, height: 1 },
				cutout: {
					matte: {
						model: "people",
						assetId: "m",
						mediaId: "old",
						start: 0,
						end: 9,
					},
					key: { color: "#00ff00", strength: 1, softness: 0, spill: 0 },
				},
			}),
			asset: { ...video, duration: 9, width: 1080, height: 1920 },
			previous: size,
		}) as Partial<VideoElement>;
		expect(patch.crop?.width).toBe(1);
		expect(patch.crop?.height).toBeCloseTo(0.5625);
		expect(Object.keys(patch.cutout ?? {})).toEqual(["key"]);
	});

	test("doesn't mix sounds and pictures", () => {
		const element = buildClip();
		expect(canReplaceWith({ element, asset: { type: "image" } })).toBe(true);
		expect(canReplaceWith({ element, asset: { type: "audio" } })).toBe(false);
		expect(
			canReplaceWith({ element, asset: { type: "image", ephemeral: true } }),
		).toBe(false);
	});
});

describe("pasteAttributes", () => {
	const effect = { id: "e", type: "x", params: { amount: 1 }, enabled: true };
	const path = "effects.e.params.amount";
	const source = buildClip({
		id: "source",
		effects: [effect],
		grade: { adjust: { exposure: 20 } } as VideoElement["grade"],
		crop: { x: 0, y: 0, width: 0.5, height: 1 },
		animations: {
			[path]: { keys: [key("a", 0, 0), key("b", 4, 1)] },
			opacity: { keys: [key("c", 0, 0)] },
		},
	});
	const paste = (
		target: TimelineElement,
		keys: Parameters<typeof pasteAttributes>[0]["keys"],
		from: TimelineElement = source,
	) =>
		pasteAttributes({
			tracks: buildTracks([
				target as VideoElement,
				buildClip({ id: "next", startTime: at(4) }),
			]),
			source: from,
			targets: [{ trackId: "main", elementId: target.id }],
			keys,
			minDuration: at(0.1),
			closeGaps: true,
		}).main.elements as VideoElement[];

	test("gives only what was asked for", () => {
		const [clip] = paste(
			buildClip({
				params: { opacity: 1, "transform.positionX": 99 },
				animations: { "transform.positionX": { keys: [key("d", 0, 5)] } },
			}),
			["effects", "adjust"],
		);
		expect(clip.params).toEqual({ opacity: 1, "transform.positionX": 99 });
		expect(clip.crop).toBeUndefined();
		expect(clip.grade).toEqual(source.grade);
		const id = clip.effects?.[0].id;
		expect(id).not.toBe("e");
		expect(Object.keys(clip.animations ?? {}).sort()).toEqual([
			`effects.${id}.params.amount`,
			"transform.positionX",
		]);
	});

	test("leaves alone what the copied clip doesn't have", () => {
		const masks = [{ id: "m" }] as unknown as VideoElement["masks"];
		const [clip] = paste(buildClip({ masks }), ["masks", "effects"]);
		expect(clip.masks).toEqual(masks);
		expect(clip.effects).toHaveLength(1);
	});

	test("stretches a speed curve over the other clip", () => {
		const { points } = {
			points: [
				{ at: 0, rate: 2 },
				{ at: 1, rate: 2 },
			],
		};
		const fast = buildClip({
			retime: { rate: 1, curve: { points, span: at(8), offset: 0 } },
			trimStart: at(0),
			trimEnd: at(0),
			sourceDuration: at(8),
		});
		const [clip, next] = paste(buildClip(), ["speed"], fast);
		expect(clip.duration / SECOND).toBeCloseTo(2, 2);
		expect(next.startTime).toBe(clip.duration);
		expect(
			getSourceTimeAtClipTime({
				clipTime: clip.duration,
				retime: clip.retime,
			}) / SECOND,
		).toBeCloseTo(4, 2);
	});

	test("lists what both can have", () => {
		const list = (target: Partial<AudioElement> | VideoElement) =>
			listAttributes({ source, targets: [target as TimelineElement] }).map(
				(entry) => entry.key,
			);
		expect(list(buildClip())).toEqual([
			"adjust",
			"effects",
			"blending",
			"crop",
			"transform",
		]);
		expect(list({ type: "audio", params: {} })).toEqual([]);
	});

	test("keeps the matte a clip already had", () => {
		const matte = {
			model: "people",
			assetId: "m",
			mediaId: "old",
			start: 0,
			end: 9,
		} as const;
		const outline = {
			style: "solid",
			color: "#fff",
			width: 1,
			distance: 0,
			opacity: 1,
		} as never;
		const [clip] = paste(
			buildClip({ cutout: { matte } }),
			["cutout"],
			buildClip({
				cutout: { outline, strokes: [], matte: { ...matte, assetId: "x" } },
			}),
		);
		expect(clip.cutout).toEqual({ matte, outline });
	});
});
