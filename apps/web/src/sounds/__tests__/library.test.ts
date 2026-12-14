import { describe, expect, test } from "bun:test";
import { findBeats } from "@/audio/beats";
import { getPeak, measureLoudness } from "@/audio/loudness";
import { Pacer } from "@/audio/pacer";
import { LIBRARY_SOUNDS } from "../library/effects";
import { getTrackSeconds, LIBRARY_TRACKS, makeTrack } from "../library/music";
import { LIBRARY_RATE, makeSound } from "../library/synth";

describe("library", () => {
	test("every key is there once", () => {
		const keys = [...LIBRARY_SOUNDS, ...LIBRARY_TRACKS].map(({ key }) => key);
		expect(new Set(keys).size).toBe(keys.length);
	});

	test("every effect can be heard and ends quietly", () => {
		for (const { key, recipe } of LIBRARY_SOUNDS) {
			const channels = makeSound(recipe);
			const isSound = channels.every((data) => data.every(Number.isFinite));
			expect([key, isSound]).toEqual([key, true]);
			expect(getPeak({ channels })).toBeCloseTo(0.89, 1);
			const loudness = measureLoudness({ channels, sampleRate: LIBRARY_RATE });
			expect([key, (loudness ?? -99) > -45]).toEqual([key, true]);
			expect(Math.abs(channels[0].at(-1) ?? 1)).toBeLessThan(0.01);
		}
	}, 120_000);

	test("every track is as long and loud as it should be", async () => {
		const missed: string[] = [];
		const offBeat: string[] = [];
		for (const track of LIBRARY_TRACKS) {
			const channels = await makeTrack({ track, pacer: new Pacer() });
			const length = Math.round(getTrackSeconds(track) * LIBRARY_RATE);
			expect(channels[0].length).toBe(length);
			expect(getPeak({ channels })).toBeCloseTo(0.89, 1);
			const loudness =
				measureLoudness({ channels, sampleRate: LIBRARY_RATE }) ?? -99;
			expect([track.key, loudness > -24 && loudness < -6]).toEqual([
				track.key,
				true,
			]);
			const found = await findBeats({
				channels,
				sampleRate: LIBRARY_RATE,
				pacer: new Pacer(),
			});
			// Half and double are the same beat, counted differently.
			const ratio = Math.log2((found?.bpm ?? 1) / track.style.bpm);
			if (Math.abs(ratio - Math.round(ratio)) > 0.02) {
				missed.push(`${track.key} ${track.style.bpm} ${found?.bpm.toFixed(1)}`);
				continue;
			}
			// Every track starts on a beat, so they have to fall on this grid.
			const beat =
				(60 / track.style.bpm) * 2 ** Math.min(0, -Math.round(ratio));
			const wrong = (found?.beats ?? []).filter((time) => {
				const off = time / beat;
				return Math.abs(off - Math.round(off)) * beat > 0.05;
			});
			if (wrong.length > 0) {
				offBeat.push(`${track.key} ${wrong.length}/${found?.beats.length}`);
			}
		}
		if (process.env.SHOW) console.log(missed, offBeat);
		expect(missed.length).toBeLessThanOrEqual(3);
		expect(offBeat.length).toBeLessThanOrEqual(2);
	}, 240_000);
});
