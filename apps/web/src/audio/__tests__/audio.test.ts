import { describe, expect, test } from "bun:test";
import { findBeats, getBeatTimes } from "../beats";
import { makeRandom, shiftPitch } from "../blocks";
import {
	enhanceVoice,
	joinEqualChannels,
	keepPart,
	reduceNoise,
} from "../clean";
import { findActivity, planDucking } from "../ducking";
import { getLevel, getPeak, measureLoudness } from "../loudness";
import { Pacer } from "../pacer";
import { cleanSound, getFadeGain, needsRendering, omitFade } from "../settings";
import { processSpectrum } from "../spectrum";
import { applyVoice, VOICE_EFFECTS } from "../voices";

const RATE = 48000;
const pacer = () => new Pacer();
const tone = (hz: number, seconds: number, size = 0.3) =>
	Float32Array.from(
		{ length: Math.round(seconds * RATE) },
		(_, i) => size * Math.sin((2 * Math.PI * hz * i) / RATE),
	);
const rms = (data: Float32Array, from = 0, to = data.length) => {
	let sum = 0;
	for (let i = Math.round(from); i < to; i++) sum += data[i] ** 2;
	return Math.sqrt(sum / (to - from));
};
const db = (ratio: number) => 20 * Math.log10(ratio + 1e-12);
/** How strong one frequency is, as the size of its wave. */
const strengthAt = (data: Float32Array, hz: number) => {
	let re = 0;
	let im = 0;
	const from = Math.round(data.length * 0.2);
	const to = Math.round(data.length * 0.8);
	for (let i = from; i < to; i++) {
		const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - from)) / (to - from));
		re += w * data[i] * Math.cos((2 * Math.PI * hz * i) / RATE);
		im += w * data[i] * Math.sin((2 * Math.PI * hz * i) / RATE);
	}
	return (4 * Math.hypot(re, im)) / (to - from);
};
/** Something like a held vowel: many harmonics with a hump of their own. */
const vowel = (hz: number, hump: number, seconds: number) => {
	const data = new Float32Array(Math.round(seconds * RATE));
	for (let n = 1; n * hz < 6000; n++) {
		const size = 0.1 * Math.exp(-(((n * hz - hump) / 350) ** 2)) + 0.004;
		for (let i = 0; i < data.length; i++) {
			data[i] += size * Math.sin((2 * Math.PI * hz * n * i) / RATE + n);
		}
	}
	return data;
};
/** A second of nothing, then a second of syllables, and so on. */
const speech = (seconds: number) =>
	vowel(140, 700, seconds).map((sample, i) => {
		const time = i / RATE;
		if (Math.floor(time) % 2 === 0) return 0;
		return sample * Math.abs(Math.sin(time * Math.PI * 4)) ** 1.5;
	});
const noise = (seconds: number, size: number, seed = 3) => {
	const random = makeRandom(seed);
	return Float32Array.from(
		{ length: Math.round(seconds * RATE) },
		() => (random() * 2 - 1) * size,
	);
};

describe("spectrum", () => {
	test("comes back the same when nothing is changed", async () => {
		const channels = [noise(0.5, 0.4, 1), noise(0.5, 0.4, 2)];
		const output = await processSpectrum({
			channels,
			size: 2048,
			onFrame: () => {},
			pacer: pacer(),
		});
		for (const [i, data] of output.entries()) {
			const error = data.map((sample, at) => sample - channels[i][at]);
			expect(db(rms(error) / rms(channels[i]))).toBeLessThan(-90);
		}
	});
});

describe("loudness", () => {
	test("matches the reference tone", () => {
		// A full-scale 997 Hz tone on one of two channels is -3.01 LUFS.
		const silent = new Float32Array(RATE * 4);
		const loudness = measureLoudness({
			channels: [tone(997, 4, 1), silent],
			sampleRate: RATE,
		});
		expect(loudness).toBeCloseTo(-3.01, 0);
		expect(
			measureLoudness({ channels: [silent], sampleRate: RATE }),
		).toBeNull();
	});

	test("brings sounds to the same loudness", () => {
		for (const size of [0.02, 0.2, 0.9]) {
			const data = tone(440, 3, size);
			const gain =
				10 ** (getLevel({ channels: [data], sampleRate: RATE }) / 20);
			expect(
				measureLoudness({
					channels: [data.map((sample) => sample * gain)],
					sampleRate: RATE,
				}),
			).toBeCloseTo(-14, 0);
		}
	});
});

describe("cleaning", () => {
	test("takes the noise away and leaves the voice", async () => {
		const hiss = noise(6, 0.03);
		const voice = speech(6);
		const [output] = await reduceNoise({
			channels: [voice.map((sample, i) => sample + hiss[i])],
			amount: 1,
			pacer: pacer(),
		});
		const pause = [RATE * 2.3, RATE * 2.7] as const;
		expect(db(rms(output, ...pause) / rms(hiss, ...pause))).toBeLessThan(-22);
		const loud = [RATE * 3.2, RATE * 3.8] as const;
		expect(
			Math.abs(db(rms(output, ...loud) / rms(voice, ...loud))),
		).toBeLessThan(1.5);
	});

	test("leaves a clean sound alone", async () => {
		const voice = speech(4);
		const [output] = await reduceNoise({
			channels: [voice],
			amount: 1,
			pacer: pacer(),
		});
		const loud = [RATE * 1.2, RATE * 1.8] as const;
		expect(
			Math.abs(db(rms(output, ...loud) / rms(voice, ...loud))),
		).toBeLessThan(0.5);
	});

	test("parts the middle from the sides", async () => {
		const voice = tone(600, 2, 0.3);
		const guitar = tone(1500, 2, 0.3);
		const channels = [
			voice.map((sample, i) => sample + guitar[i]),
			voice.slice(),
		];
		const args = { channels, sampleRate: RATE, pacer: pacer() };
		const [sung] = await keepPart({ ...args, part: "voice" });
		expect(db(strengthAt(sung, 600) / 0.3)).toBeGreaterThan(-1);
		expect(db(strengthAt(sung, 1500) / 0.3)).toBeLessThan(-25);
		const [played] = await keepPart({ ...args, part: "music" });
		expect(db(strengthAt(played, 600) / 0.3)).toBeLessThan(-25);
		expect(db(strengthAt(played, 1500) / 0.3)).toBeGreaterThan(-1);
	});

	test("evens out quiet and loud words", () => {
		const data = vowel(150, 800, 4).map((s, i) => (i < RATE * 2 ? s * 0.3 : s));
		const gap = (x: Float32Array) =>
			db(rms(x, RATE * 3, RATE * 4) / rms(x, RATE, RATE * 2));
		const [output] = enhanceVoice({
			channels: [data],
			sampleRate: RATE,
			amount: 1,
		});
		expect(gap(output)).toBeLessThan(gap(data) - 3);
	});
});

describe("voices", () => {
	test("moves the pitch without moving the time", async () => {
		for (const semitones of [-12, -5, 4, 12]) {
			const [output] = await shiftPitch({
				channels: [tone(440, 2)],
				sampleRate: RATE,
				semitones,
				pacer: pacer(),
			});
			expect(output.length).toBe(RATE * 2);
			const hz = 440 * 2 ** (semitones / 12);
			expect(db(strengthAt(output, hz) / 0.3)).toBeGreaterThan(-2);
			expect(db(strengthAt(output, 440) / 0.3)).toBeLessThan(-25);
		}
	});

	test("keeps the size of the speaker apart from the pitch", async () => {
		const getHump = (data: Float32Array, hz: number) => {
			let best = 0;
			let place = 0;
			for (let n = 1; n * hz < 4000; n++) {
				const size = strengthAt(data, n * hz);
				if (size > best) {
					best = size;
					place = n * hz;
				}
			}
			return place;
		};
		const channels = [vowel(100, 1200, 2)];
		const args = { channels, sampleRate: RATE, semitones: 7, pacer: pacer() };
		const hz = 100 * 2 ** (7 / 12);
		const [plain] = await shiftPitch(args);
		expect(getHump(plain, hz)).toBeGreaterThan(1600);
		const [kept] = await shiftPitch({ ...args, size: 1 });
		expect(Math.abs(getHump(kept, hz) - 1200)).toBeLessThan(160);
		const [small] = await shiftPitch({ ...args, size: 1.3 });
		expect(Math.abs(getHump(small, hz) - 1560)).toBeLessThan(180);
	});

	test("every effect works, stays as loud and is its own", async () => {
		const voice = vowel(130, 700, 1.5);
		const seen = new Set<string>();
		const before =
			measureLoudness({ channels: [voice], sampleRate: RATE }) ?? 0;
		for (const { key, blocks } of VOICE_EFFECTS) {
			expect(seen.has(key)).toBe(false);
			seen.add(key);
			expect(blocks.length).toBeGreaterThan(0);
			const output = await applyVoice({
				channels: [voice],
				sampleRate: RATE,
				voice: { key, amount: 1 },
				pacer: pacer(),
			});
			expect(output[0].length).toBe(voice.length);
			expect(output.every((data) => data.every(Number.isFinite))).toBe(true);
			expect(getPeak({ channels: output })).toBeLessThanOrEqual(1.001);
			const after =
				measureLoudness({ channels: output, sampleRate: RATE }) ?? -99;
			expect([key, Math.abs(after - before) < 1.5]).toEqual([key, true]);
			const change = output[0].map((sample, i) => sample - voice[i]);
			expect([key, db(rms(change) / rms(voice)) > -20]).toEqual([key, true]);
		}
	}, 60_000);
});

/** Kicks on the beat, hats between, and a louder first of every bar. */
function drums(bpm: number, seconds: number, start: number): Float32Array {
	const data = noise(seconds, 0.002);
	const beat = 60 / bpm;
	const random = makeRandom(5);
	for (let n = 0; start + (n * beat) / 2 < seconds; n++) {
		const at = Math.round((start + (n * beat) / 2) * RATE);
		const isKick = n % 2 === 0;
		const size = n % 8 === 0 ? 0.9 : 0.45;
		for (let i = 0; i < RATE * 0.12 && at + i < data.length; i++) {
			data[at + i] += isKick
				? size *
					Math.sin((2 * Math.PI * 60 * i) / RATE) *
					Math.exp(-i / (RATE * 0.04))
				: 0.1 * (random() * 2 - 1) * Math.exp(-i / (RATE * 0.01));
		}
	}
	return data;
}

describe("beats", () => {
	test("finds them where they are", async () => {
		for (const bpm of [84, 100, 128, 140]) {
			const start = 0.37;
			const found = await findBeats({
				channels: [drums(bpm, 20, start)],
				sampleRate: RATE,
				pacer: pacer(),
			});
			expect(Math.abs((found?.bpm ?? 0) - bpm)).toBeLessThan(1);
			const beat = 60 / bpm;
			const errors = (found?.beats ?? [])
				.filter((time) => time > 1 && time < 19)
				.map((time) => {
					const at = (time - start) / beat;
					return (at - Math.round(at)) * beat;
				});
			expect(errors.length).toBeGreaterThan(17 / beat);
			for (const error of errors) expect(Math.abs(error)).toBeLessThan(0.025);
			for (const time of found?.strong ?? []) {
				const bar = (time - start) / (beat * 4);
				expect(Math.abs(bar - Math.round(bar)) * beat * 4).toBeLessThan(0.03);
			}
		}
	});

	test("silence has none", async () => {
		const channels = [new Float32Array(RATE * 5)];
		expect(
			await findBeats({ channels, sampleRate: RATE, pacer: pacer() }),
		).toBeNull();
	});
});

describe("ducking", () => {
	test("goes down before the voice and up after it", () => {
		const points = planDucking({
			stretches: [
				{ start: 2, end: 4 },
				{ start: 4.3, end: 5 },
			],
			duration: 10,
			volume: -3,
			reduction: 12,
			fade: 0.3,
		});
		expect(points).toEqual([
			{ time: 1.7, volume: -3 },
			{ time: 2, volume: -15 },
			{ time: 5, volume: -15 },
			{ time: 5.3, volume: -3 },
		]);
		expect(
			planDucking({
				stretches: [{ start: -1, end: 20 }],
				duration: 10,
				volume: 0,
				reduction: 10,
				fade: 0.3,
			}),
		).toEqual([{ time: 0, volume: -10 }]);
	});

	test("hears when someone talks", () => {
		const data = vowel(140, 700, 5).map((s, i) =>
			i > RATE * 1 && i < RATE * 3 ? s : s * 0.001,
		);
		const [stretch, ...others] = findActivity({
			channels: [data],
			sampleRate: RATE,
		});
		expect(others).toEqual([]);
		expect(stretch.start).toBeCloseTo(1, 0);
		expect(stretch.end).toBeCloseTo(3, 0);
	});
});

describe("settings", () => {
	test("nothing set means nothing saved or rendered", () => {
		expect(
			cleanSound({ fadeIn: 0, denoise: 0, voice: undefined }),
		).toBeUndefined();
		expect(needsRendering({ fadeIn: 100, level: 3 })).toBe(false);
		expect(needsRendering({ denoise: 0.5 })).toBe(true);
	});

	test("fades", () => {
		const at = (time: number, duration = 1000) =>
			getFadeGain({ sound: { fadeIn: 200, fadeOut: 400 }, time, duration });
		expect(at(0)).toBe(0);
		expect(at(100)).toBeCloseTo(Math.SQRT1_2);
		expect(at(400)).toBe(1);
		expect(at(1000)).toBeCloseTo(0);
		// Too short for both: they share it.
		expect(at(100, 300)).toBeCloseTo(1);
	});

	test("equal channels are one", () => {
		const data = tone(300, 0.1);
		expect(joinEqualChannels([data, data.slice()]).length).toBe(1);
		expect(joinEqualChannels([data, tone(400, 0.1)]).length).toBe(2);
	});
});
