import { describe, expect, test } from "bun:test";
import { joinSpeech, splitForReading, trimSilence } from "../text";

describe("splitForReading", () => {
	test("keeps sentences whole and every word", () => {
		const text =
			"Olá! Tudo bem com você? Este vídeo mostra como editar. Vamos começar agora.\nOutra linha aqui";
		const pieces = splitForReading({ text, maxLength: 40 });
		expect(pieces.every((piece) => piece.length <= 40)).toBe(true);
		expect(pieces.join(" ")).toBe(text.replace("\n", " "));
		expect(pieces[0]).toBe("Olá! Tudo bem com você?");
	});

	test("cuts sentences and words that are too long", () => {
		const long = `${"palavra ".repeat(60)}${"x".repeat(450)}`;
		const pieces = splitForReading({ text: long, maxLength: 190 });
		expect(pieces.every((piece) => piece.length <= 190)).toBe(true);
		expect(pieces.join("").replaceAll(" ", "")).toBe(long.replaceAll(" ", ""));
	});

	test("finds nothing in nothing", () => {
		expect(splitForReading({ text: " \n\n ", maxLength: 190 })).toEqual([]);
	});
});

describe("joining speech", () => {
	const sampleRate = 1000;
	const spoken = new Float32Array(1000).fill(0.5, 400, 600);

	test("takes the silence off both ends", () => {
		const trimmed = trimSilence({ piece: spoken, sampleRate });
		expect(trimmed.length).toBe(320);
	});

	test("puts pieces after each other with a pause", () => {
		const joined = joinSpeech({ pieces: [spoken, spoken], sampleRate });
		expect(joined.length).toBe(2 * (320 + 280));
		expect(joined[60]).toBeCloseTo(0.5);
		expect(joined[600 + 60]).toBeCloseTo(0.5);
		expect(joined[500]).toBe(0);
	});
});
