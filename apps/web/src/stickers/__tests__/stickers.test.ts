import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getStickerLayout, isAnimatedSticker } from "../animated";
import {
	type EmojiEntry,
	pickTone,
	rateMatch,
	searchEmojis,
	toPlainText,
} from "../emoji-index";
import { motionStickers } from "../motion";

const FOLDER = join(import.meta.dir, "../../../public/stickers");
const emojis: EmojiEntry[] = JSON.parse(
	readFileSync(join(FOLDER, "emoji.json"), "utf8"),
);
const find = (query: string) =>
	searchEmojis({ emojis, query }).map(({ e }) => e);

describe("emoji search", () => {
	test("finds by name in English and Portuguese, with or without accents", () => {
		expect(find("pizza")[0]).toBe("🍕");
		expect(find("coração vermelho")[0]).toBe("❤️");
		expect(find("coracao vermelho")[0]).toBe("❤️");
		expect(find("banana")).toContain("🍌");
	});

	test("finds the beginnings of words, not their middles", () => {
		expect(rateMatch({ query: "fog", name: "Fire", tags: "fogo" })).toBe(1);
		expect(rateMatch({ query: "ogo", name: "Fire", tags: "fogo" })).toBe(0);
	});

	test("finds an emoji by itself", () => {
		expect(find("🔥")).toEqual(["🔥"]);
		expect(find("❤")).toContain("❤️");
	});

	test("finds nothing for nonsense", () => {
		expect(find("xyzzyq")).toEqual([]);
	});

	test("plain text has no accents", () => {
		expect(toPlainText(" Grátis É ")).toBe("gratis e");
	});
});

test("every listed emoji has its files", () => {
	const missing = emojis.flatMap(({ i, s = [], a, b = [] }) => [
		...[i, ...s]
			.filter((file) => file !== undefined)
			.filter((file) => !existsSync(join(FOLDER, "emoji", `${file}.webp`))),
		...[a, ...b]
			.filter((file) => file !== undefined)
			.filter(
				(file) =>
					!existsSync(join(FOLDER, "animated", `${file}.webp`)) ||
					!existsSync(join(FOLDER, "animated", `${file}.anim`)),
			),
	]);
	expect(missing).toEqual([]);
});

test("a skin tone only changes emojis that come in it", () => {
	const inTones = ["a1", "a2", "a3", "a4", "a5"];
	expect(pickTone({ file: "a", inTones, tone: 0 })).toBe("a");
	expect(pickTone({ file: "a", inTones, tone: 5 })).toBe("a5");
	expect(pickTone({ file: "a", tone: 3 })).toBe("a");
});

describe("drawn stickers", () => {
	test("have keys of their own", () => {
		const keys = motionStickers.map(({ key }) => key);
		expect(new Set(keys).size).toBe(keys.length);
	});

	test("last a whole number of frames, so that rounds meet", () => {
		for (const { key, seconds } of motionStickers) {
			expect([
				key,
				Math.abs(seconds * 60 - Math.round(seconds * 60)) < 1e-6,
			]).toEqual([key, true]);
		}
	});
});

test("only new kinds of sticker get a layout of their own", () => {
	expect(getStickerLayout("flags:BR")).toBeNull();
	expect(getStickerLayout("emoji:1f600")).toEqual({
		width: 512,
		height: 512,
		scale: 0.35,
	});
	expect(getStickerLayout("motion:subscribe")?.width).toBeCloseTo(512 * 3.4);
	expect(isAnimatedSticker("emoji:1f600")).toBe(false);
	expect(isAnimatedSticker("animated-emoji:1f600")).toBe(true);
});
