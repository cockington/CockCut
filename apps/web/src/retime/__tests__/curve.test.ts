import { describe, expect, test } from "bun:test";
import {
	getClipTimeAtSourceTime,
	getCurveRateAt,
	getEffectiveRateAt,
	getSourceTimeAtClipTime,
	getTimelineDurationForSourceSpan,
	getVisiblePoints,
	normalizePoints,
	scaleRetime,
	splitRetimeAtClipTime,
} from "@/retime";
import { SPEED_PRESETS } from "@/speed/presets";
import type { RetimeConfig } from "@/timeline";
import { stretchAlong } from "../follow-curve";

const SPAN = 1_200_000;
const withPoints = (points: RetimeConfig["curve"]): RetimeConfig => ({
	rate: 1,
	curve: points,
});
const hero = withPoints({
	points: SPEED_PRESETS[1].points,
	span: SPAN,
	offset: 0,
});

describe("speed curves", () => {
	test("a flat curve is the same as one speed", () => {
		const points = [
			{ at: 0, rate: 2 },
			{ at: 1, rate: 2 },
		];
		const retime = withPoints({ points, span: SPAN, offset: 0 });
		for (const clipTime of [-5000, 0, 1234, 300_000, 900_000]) {
			expect(getSourceTimeAtClipTime({ clipTime, retime })).toBeCloseTo(
				clipTime * 2,
				3,
			);
		}
	});

	test("both directions agree, outside of the clip too", () => {
		for (const { points } of SPEED_PRESETS) {
			const retime = withPoints({ points, span: SPAN, offset: 200_000 });
			for (let sourceTime = -300_000; sourceTime < SPAN; sourceTime += 70_000) {
				const clipTime = getClipTimeAtSourceTime({ sourceTime, retime });
				expect(getSourceTimeAtClipTime({ clipTime, retime })).toBeCloseTo(
					sourceTime,
					2,
				);
			}
		}
	});

	test("presets are in order, within reach and have their ends", () => {
		const keys = new Set(SPEED_PRESETS.map(({ key }) => key));
		expect(keys.size).toBe(SPEED_PRESETS.length);
		for (const { points } of SPEED_PRESETS) {
			expect(normalizePoints({ points })).toEqual(points);
		}
	});

	test("splitting changes neither what plays when, nor for how long", () => {
		const total = getTimelineDurationForSourceSpan({
			sourceSpan: SPAN,
			retime: hero,
		});
		const splitClipTime = total * 0.4;
		const span = getSourceTimeAtClipTime({
			clipTime: splitClipTime,
			retime: hero,
		});
		const { left, right } = splitRetimeAtClipTime({
			retime: hero,
			splitClipTime,
		});
		expect(left).toBe(hero);
		for (const later of [0, 1000, total * 0.3]) {
			expect(
				span + getSourceTimeAtClipTime({ clipTime: later, retime: right }),
			).toBeCloseTo(
				getSourceTimeAtClipTime({
					clipTime: splitClipTime + later,
					retime: hero,
				}),
				2,
			);
		}
		expect(
			getTimelineDurationForSourceSpan({
				sourceSpan: SPAN - span,
				retime: right,
			}),
		).toBeCloseTo(total - splitClipTime, 2);
	});

	test("works the same in seconds", () => {
		const inSeconds = scaleRetime({ retime: hero, by: 1 / 120_000 });
		expect(
			getSourceTimeAtClipTime({ clipTime: 2, retime: inSeconds }),
		).toBeCloseTo(
			getSourceTimeAtClipTime({ clipTime: 240_000, retime: hero }) / 120_000,
			6,
		);
	});

	test("tells the speed at a moment", () => {
		expect(getEffectiveRateAt({ clipTime: 0, retime: hero })).toBeCloseTo(4.5);
		const middle = getClipTimeAtSourceTime({
			sourceTime: SPAN / 2,
			retime: hero,
		});
		expect(getEffectiveRateAt({ clipTime: middle, retime: hero })).toBeCloseTo(
			0.4,
		);
	});

	test("shows the part of a curve that a trimmed clip has", () => {
		const curve = { ...hero.curve!, offset: SPAN / 2 };
		const points = getVisiblePoints({ curve, sourceSpan: SPAN / 2 });
		expect(points[0].at).toBe(0);
		expect(points[0].rate).toBeCloseTo(0.4);
		expect(points.at(-1)).toEqual({ at: 1, rate: 4.5 });
		expect(getCurveRateAt({ points, at: 0.5 })).toBeCloseTo(
			getCurveRateAt({ points: curve.points, at: 0.75 }),
			3,
		);
	});
});

describe("stretching along a curve", () => {
	const RATE = 16_000;
	const tone = Float32Array.from(
		{ length: RATE * 4 },
		(_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / RATE),
	);
	const countCycles = (data: Float32Array) => {
		let count = 0;
		for (let i = 1; i < data.length; i++) {
			if (data[i - 1] < 0 && data[i] >= 0) count++;
		}
		return count;
	};

	for (const rate of [0.4, 1, 3]) {
		test(`keeps the pitch and the loudness at ${rate}x`, async () => {
			const length = Math.floor((RATE * 3) / rate);
			const [result] = await stretchAlong({
				channels: [tone],
				sampleRate: RATE,
				length,
				targetRate: RATE,
				getSourceTime: (time) => time * rate,
			});
			const heard = countCycles(result) / (length / RATE);
			expect(Math.abs(heard - 440)).toBeLessThan(9);
			const power = result.reduce((sum, x) => sum + x * x, 0) / length;
			expect(Math.sqrt(power)).toBeGreaterThan(0.3);
			expect(Math.sqrt(power)).toBeLessThan(0.38);
		});
	}
});
