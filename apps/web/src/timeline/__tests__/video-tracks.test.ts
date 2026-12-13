import { describe, expect, test } from "bun:test";
import { findSlotAfterClip } from "@/timeline/video-tracks";
import { mediaTimeFromSeconds } from "@/wasm";

const seconds = (value: number) => mediaTimeFromSeconds({ seconds: value });
const clip = (start: number, length: number) => ({
	startTime: seconds(start),
	duration: seconds(length),
});

describe("dropping a clip on another one", () => {
	const elements = [clip(0, 2), clip(3, 2), clip(9, 1)];

	test("lands right after it when there is room", () => {
		const slot = { elements, time: seconds(1) };
		expect(findSlotAfterClip({ ...slot, duration: seconds(1) })).toBe(
			seconds(2),
		);
	});

	test("skips spaces that are too short", () => {
		const slot = { elements, time: seconds(1) };
		expect(findSlotAfterClip({ ...slot, duration: seconds(3) })).toBe(
			seconds(5),
		);
		expect(findSlotAfterClip({ ...slot, duration: seconds(6) })).toBe(
			seconds(10),
		);
	});

	test("does nothing over empty space", () => {
		expect(
			findSlotAfterClip({ elements, time: seconds(2.5), duration: seconds(1) }),
		).toBeNull();
	});
});
