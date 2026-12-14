import { afterEach, describe, expect, test } from "bun:test";
import { AiError, type AiConnection, requestAi } from "../client";
import { getRequestSize } from "../images";
import { narrateWithAi } from "../narrate";
import { normalizeBaseUrl } from "../providers";
import { splitIntoPhrases, splitLongAudio } from "@/transcription/audio-pieces";
import { encodeWav, readSegments, transcribeWithAi } from "../speech";
import { getAiConnection } from "../store";
import { readNumberedLines, translateLines } from "../translate";

const RATE = 16000;
const realFetch = globalThis.fetch;
const CONNECTION: AiConnection = {
	name: "Test",
	baseUrl: "https://ai.test/v1",
	key: "test-key",
	model: "whisper-1",
};

interface Call {
	url: string;
	init: RequestInit;
}

function mockFetch(answer: (call: Call, index: number) => Response): Call[] {
	const calls: Call[] = [];
	globalThis.fetch = Object.assign(
		async (url: RequestInfo | URL, init: RequestInit = {}) => {
			const call = { url: String(url), init };
			calls.push(call);
			return answer(call, calls.length - 1);
		},
		{ preconnect: realFetch.preconnect },
	);
	return calls;
}

function readForm({ init }: Call): FormData {
	if (!(init.body instanceof FormData)) throw new Error("Not a form");
	return init.body;
}

/** Seconds of tone (true) and silence (false). */
function buildAudio(parts: [boolean, number][]): Float32Array {
	return Float32Array.from(
		parts.flatMap(([isLoud, seconds]) =>
			Array.from({ length: seconds * RATE }, (_, at) =>
				isLoud ? Math.sin(at / 5) * 0.4 : 0,
			),
		),
	);
}

afterEach(() => {
	globalThis.fetch = realFetch;
});

describe("setup", () => {
	test("tidies addresses", () => {
		const cases: [string, string | null][] = [
			["https://a.com/v1/", "https://a.com/v1"],
			["a.com/v1/chat/completions", "https://a.com/v1"],
			["localhost:8080/v1", "http://localhost:8080/v1"],
			["", null],
			["javascript://x", null],
		];
		for (const [input, expected] of cases)
			expect(normalizeBaseUrl({ input })).toBe(expected);
	});

	test("needs a key, except on your own server", () => {
		const off = { provider: null, model: "" };
		const settings = {
			tasks: {
				speech: { provider: "groq" as const, model: "w" },
				voice: { provider: null, model: "" },
				text: { provider: "custom" as const, model: "m" },
				image: off,
			},
			keys: {},
			customUrl: "localhost:1/v1",
		};
		expect(getAiConnection({ settings, task: "speech" })).toBeNull();
		expect(getAiConnection({ settings, task: "image" })).toBeNull();
		expect(getAiConnection({ settings, task: "text" })?.baseUrl).toBe(
			"http://localhost:1/v1",
		);
		expect(
			getAiConnection({
				settings: { ...settings, keys: { groq: " k " } },
				task: "speech",
			})?.key,
		).toBe("k");
	});
});

describe("requests", () => {
	test("explains a rejected key and doesn't retry", async () => {
		const calls = mockFetch(() => new Response("{}", { status: 401 }));
		const request = requestAi({ server: CONNECTION, path: "/models" });
		expect(request).rejects.toThrow("didn't accept the key");
		await request.catch(() => {});
		expect(calls).toHaveLength(1);
		expect(new Headers(calls[0].init.headers).get("authorization")).toBe(
			"Bearer test-key",
		);
	});

	test("waits and retries when the service is busy, not when out of credit", async () => {
		const busy = mockFetch((_, index) =>
			index === 0
				? new Response("{}", {
						status: 429,
						headers: { "retry-after": "0.01" },
					})
				: Response.json({ ok: 1 }),
		);
		expect(
			await requestAi({ server: CONNECTION, path: "/x", body: {} }),
		).toEqual({ ok: 1 });
		expect(busy).toHaveLength(2);

		const broke = mockFetch(() =>
			Response.json(
				{ error: { code: "insufficient_quota", message: "Pay up" } },
				{ status: 429 },
			),
		);
		const error = await requestAi({ server: CONNECTION, path: "/x" }).catch(
			(caught: unknown) => caught,
		);
		expect(error).toBeInstanceOf(AiError);
		expect(String(error)).toContain("Pay up");
		expect(broke).toHaveLength(1);
	});
});

describe("speech", () => {
	test("finds phrases between pauses", () => {
		const samples = buildAudio([
			[false, 1],
			[true, 2],
			[false, 1],
			[true, 1],
			[false, 1],
		]);
		const phrases = splitIntoPhrases({ samples, sampleRate: RATE });
		expect(phrases).toHaveLength(2);
		expect(phrases[0].start / RATE).toBeCloseTo(0.85, 1);
		expect(phrases[0].end / RATE).toBeCloseTo(3.15, 1);
		expect(phrases[1].start / RATE).toBeCloseTo(3.85, 1);
	});

	test("silence has no phrases, and long speech is cut without gaps", () => {
		expect(
			splitIntoPhrases({ samples: buildAudio([[false, 3]]), sampleRate: RATE }),
		).toEqual([]);
		const phrases = splitIntoPhrases({
			samples: buildAudio([[true, 30]]),
			sampleRate: RATE,
		});
		expect(phrases.length).toBeGreaterThan(3);
		phrases.forEach(({ start, end }, index) => {
			expect((end - start) / RATE).toBeLessThanOrEqual(8.4);
			if (index > 0) expect(start).toBe(phrases[index - 1].end);
		});
	});

	test("splits long audio to fit the upload limit, covering all of it", () => {
		const samples = new Float32Array(RATE * 1500);
		const pieces = splitLongAudio({ samples, sampleRate: RATE });
		expect(pieces[0].start).toBe(0);
		expect(pieces.at(-1)?.end).toBe(samples.length);
		for (const { start, end } of pieces)
			expect((end - start) * 2 + 44).toBeLessThan(25_000_000);
	});

	test("writes a playable WAV header", async () => {
		const wav = encodeWav({ samples: new Float32Array(10), sampleRate: RATE });
		const view = new DataView(await wav.arrayBuffer());
		expect(view.byteLength).toBe(64);
		expect(view.getUint32(24, true)).toBe(RATE);
		expect(view.getUint32(40, true)).toBe(20);
	});

	test("moves segments into place and drops made-up ones", () => {
		const answer = {
			segments: [
				{ text: " Hi ", start: 1, end: 2 },
				{
					text: "Thanks for watching",
					start: 3,
					end: 4,
					no_speech_prob: 0.9,
					avg_logprob: -1.5,
				},
				{ text: "", start: 5, end: 6 },
			],
		};
		expect(readSegments({ answer, offset: 10 })).toEqual([
			{ text: "Hi", start: 11, end: 12 },
		]);
		expect(readSegments({ answer: { text: "Hi" }, offset: 0 })).toBeNull();
	});

	test("uses the service's times when it gives them", async () => {
		const calls = mockFetch(() =>
			Response.json({ segments: [{ text: "Hi", start: 0, end: 1 }] }),
		);
		expect(
			await transcribeWithAi({
				connection: CONNECTION,
				samples: buildAudio([[true, 2]]),
				sampleRate: RATE,
				language: "pt",
			}),
		).toEqual([{ text: "Hi", start: 0, end: 1 }]);
		expect(calls).toHaveLength(1);
		expect(readForm(calls[0]).get("language")).toBe("pt");
		expect(readForm(calls[0]).get("response_format")).toBe("verbose_json");
	});

	test("times plain-text answers by phrase", async () => {
		const audio = buildAudio([
			[true, 1],
			[false, 1],
			[true, 1],
		]);
		const calls = mockFetch((_, index) =>
			Response.json({ text: index === 0 ? "One" : "Two" }),
		);
		const segments = await transcribeWithAi({
			connection: { ...CONNECTION, model: "gpt-transcribe" },
			samples: audio,
			sampleRate: RATE,
			language: "pt",
		});
		expect(segments.map(({ text }) => text)).toEqual(["One", "Two"]);
		expect(segments[1].start).toBeCloseTo(1.85, 1);
		expect(readForm(calls[0]).get("languages[]")).toBe("pt");
		expect(readForm(calls[0]).has("language")).toBe(false);

		// A server that rejects the timed format gets asked again by phrase.
		const fallback = mockFetch((call) =>
			readForm(call).get("response_format") === "verbose_json"
				? new Response("{}", { status: 400 })
				: Response.json({ text: "Ok" }),
		);
		expect(
			await transcribeWithAi({
				connection: CONNECTION,
				samples: audio,
				sampleRate: RATE,
				language: "auto",
			}),
		).toHaveLength(2);
		expect(fallback).toHaveLength(3);
	});
});

describe("narration", () => {
	test("gets a file for every piece, in order", async () => {
		const calls = mockFetch(
			() =>
				new Response(new Uint8Array([1, 2, 3]), {
					headers: { "content-type": "audio/wav" },
				}),
		);
		const files = await narrateWithAi({
			connection: CONNECTION,
			pieces: ["One.", "Two."],
			voice: "troy",
		});
		expect(files.map(({ size }) => size)).toEqual([3, 3]);
		const bodies = calls.map(({ init }) => JSON.parse(String(init.body)));
		expect(bodies.map(({ input }) => input)).toEqual(["One.", "Two."]);
		expect(calls[0].url).toBe("https://ai.test/v1/audio/speech");
		expect(bodies[0]).toMatchObject({
			voice: "troy",
			response_format: "wav",
		});
	});

	test("doesn't take a web page for sound", async () => {
		mockFetch(
			() =>
				new Response("<html>", { headers: { "content-type": "text/html" } }),
		);
		const error = await narrateWithAi({
			connection: CONNECTION,
			pieces: ["One."],
			voice: "troy",
		}).catch((error: unknown) => error);
		expect(error).toBeInstanceOf(AiError);
	});
});

describe("translation", () => {
	const reply = (content: string) =>
		Response.json({ choices: [{ message: { content } }] });

	test("reads answers wrapped in other text", () => {
		const lines = readNumberedLines({
			reply: '<think>{"1":"no"}</think>Sure:\n```json\n{"1":"Olá","2":""}\n```',
		});
		expect([...lines]).toEqual([[1, "Olá"]]);
		expect(readNumberedLines({ reply: "no" }).size).toBe(0);
	});

	test("asks again only for missing lines", async () => {
		const calls = mockFetch((_, index) =>
			reply(index === 0 ? '{"1":"um"}' : '{"2":"dois"}'),
		);
		expect(
			await translateLines({
				connection: CONNECTION,
				lines: ["one", "two"],
				language: "Portuguese",
			}),
		).toEqual(["um", "dois"]);
		expect(calls).toHaveLength(2);
		expect(String(calls[1].init.body)).not.toContain('\\"1\\"');
	});

	test("gives up rather than leaving a mix of languages", () => {
		mockFetch(() => reply("sorry"));
		expect(
			translateLines({
				connection: CONNECTION,
				lines: ["one"],
				language: "French",
			}),
		).rejects.toThrow("nothing was changed");
	});
});

describe("pictures", () => {
	test("asks for sizes the models accept", () => {
		const shapes = [
			[1920, 1080],
			[1080, 1920],
			[1, 1],
			[10000, 100],
			[100, 10000],
			[16, 9],
		];
		for (const [width, height] of shapes) {
			const size = getRequestSize({
				model: "gpt-image-2.6-sunburst",
				width,
				height,
			});
			const [wide, tall] = (size ?? "").split("x").map(Number);
			expect(wide % 16 === 0 && tall % 16 === 0).toBe(true);
			expect(wide / tall).toBeLessThanOrEqual(3);
			expect(wide / tall).toBeGreaterThanOrEqual(1 / 3);
			expect(wide * tall).toBeGreaterThan(655_360);
			expect(Math.max(wide, tall)).toBeLessThanOrEqual(3840);
		}
		expect(
			getRequestSize({ model: "my-model", width: 1, height: 1 }),
		).toBeNull();
	});
});
