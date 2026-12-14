import { describe, expect, test } from "bun:test";
import { getExportFilename } from "../index";
import { BlobCollector } from "../blob-target";
import { GifEncoder } from "../gif-encoder";
import {
	clampRange,
	formatBytes,
	formatTimeLeft,
	getExportSize,
	getVideoBitrate,
} from "../settings";

/** Plays a GIF back, as a viewer would: the whole picture after each frame. */
function decodeGif(bytes: Uint8Array) {
	const short = (at: number) => bytes[at] | (bytes[at + 1] << 8);
	const width = short(6);
	const height = short(8);
	let canvas = new Uint8Array(width * height * 4);
	const frames: { pixels: Uint8Array; delay: number }[] = [];
	let at = 13;
	let delay = 0;
	let disposal = 0;
	while (bytes[at] !== 0x3b) {
		if (bytes[at] === 0x21) {
			if (bytes[at + 1] === 0xf9) {
				disposal = (bytes[at + 3] >> 2) & 7;
				delay = short(at + 4);
			}
			at += 2;
			while (bytes[at]) at += bytes[at] + 1;
			at++;
			continue;
		}
		const [x, y, w, h] = [1, 3, 5, 7].map((offset) => short(at + offset));
		const palette = bytes.subarray(at + 10, at + 10 + 768);
		at += 10 + 768 + 1;
		const data: number[] = [];
		while (bytes[at]) {
			data.push(...bytes.subarray(at + 1, at + 1 + bytes[at]));
			at += bytes[at] + 1;
		}
		at++;
		const indexes = unpack(data);
		expect(indexes.length).toBe(w * h);
		for (const [i, index] of indexes.entries()) {
			if (index === 0) continue;
			const pixel = (y + Math.floor(i / w)) * width + x + (i % w);
			canvas.set(palette.subarray(index * 3, index * 3 + 3), pixel * 4);
			canvas[pixel * 4 + 3] = 255;
		}
		frames.push({ pixels: canvas.slice(), delay });
		if (disposal === 2) canvas = new Uint8Array(canvas.length);
	}
	return { width, height, frames };
}

function unpack(data: number[]): number[] {
	const out: number[] = [];
	let table: number[][] = [];
	let size = 9;
	let previous: number[] | null = null;
	let [bits, count, at] = [0, 0, 0];
	const reset = () => {
		table = Array.from({ length: 258 }, (_, i) => [i]);
		size = 9;
		previous = null;
	};
	reset();
	for (;;) {
		while (count < size) {
			if (at >= data.length) throw new Error("No end code");
			bits |= data[at++] << count;
			count += 8;
		}
		const code = bits & ((1 << size) - 1);
		bits >>>= size;
		count -= size;
		if (code === 256) {
			reset();
			continue;
		}
		if (code === 257) return out;
		const entry: number[] | undefined =
			table[code] ?? (previous && [...previous, previous[0]]);
		if (!entry) throw new Error(`Bad code ${code}`);
		for (const index of entry) out.push(index);
		if (previous && table.length < 4096) {
			table.push([...previous, entry[0]]);
			if (table.length === 1 << size && size < 12) size++;
		}
		previous = entry;
	}
}

async function readGif(encoder: GifEncoder) {
	return decodeGif(new Uint8Array(await encoder.finish().arrayBuffer()));
}

function picture(
	width: number,
	height: number,
	color: (x: number, y: number) => number[],
) {
	const pixels = new Uint8ClampedArray(width * height * 4);
	for (let i = 0; i < width * height; i++) {
		pixels.set(color(i % width, Math.floor(i / width)), i * 4);
	}
	return pixels;
}

describe("GIF", () => {
	test("keeps few colours exactly", async () => {
		const encoder = new GifEncoder({
			width: 20,
			height: 10,
			isTransparent: false,
		});
		const pixels = picture(20, 10, (x) =>
			x < 10 ? [250, 200, 7, 255] : [3, 2, 1, 255],
		);
		encoder.addFrame({ pixels, delay: 7 });
		const { width, height, frames } = await readGif(encoder);
		expect([width, height]).toEqual([20, 10]);
		expect(frames).toHaveLength(1);
		expect(frames[0].delay).toBe(7);
		expect([...frames[0].pixels]).toEqual([...pixels]);
	});

	test("survives a picture with more codes than fit in one table", async () => {
		const size = 200;
		const encoder = new GifEncoder({
			width: size,
			height: size,
			isTransparent: false,
		});
		let seed = 1;
		const random = () => {
			seed = (seed * 16807) % 2147483647;
			return seed % 256;
		};
		const pixels = picture(size, size, () => [random(), random(), 0, 255]);
		encoder.addFrame({ pixels, delay: 4 });
		const { frames } = await readGif(encoder);
		let error = 0;
		for (let i = 0; i < pixels.length; i++) {
			error += Math.abs(pixels[i] - frames[0].pixels[i]);
		}
		expect(error / (size * size)).toBeLessThan(25);
	});

	test("every length ends well", async () => {
		for (let width = 1; width < 700; width += 3) {
			const encoder = new GifEncoder({
				width,
				height: 1,
				isTransparent: false,
			});
			const pixels = picture(width, 1, (x) => [
				(x * 88) % 256,
				(x * x * 8) % 256,
				0,
				255,
			]);
			encoder.addFrame({ pixels, delay: 4 });
			expect((await readGif(encoder)).frames).toHaveLength(1);
		}
	});

	test("stores a still picture once and makes it last longer", async () => {
		const encoder = new GifEncoder({
			width: 8,
			height: 8,
			isTransparent: false,
		});
		const pixels = picture(8, 8, () => [9, 9, 9, 255]);
		encoder.addFrame({ pixels, delay: 4 });
		encoder.addFrame({ pixels, delay: 5 });
		const moved = pixels.slice();
		moved.set([200, 0, 0, 255], 4 * (8 * 3 + 2));
		encoder.addFrame({ pixels: moved, delay: 6 });
		const { frames } = await readGif(encoder);
		expect(frames.map(({ delay }) => delay)).toEqual([9, 6]);
		expect([...frames[1].pixels]).toEqual([...moved]);
	});

	test("transparent pixels come and go", async () => {
		const encoder = new GifEncoder({
			width: 6,
			height: 1,
			isTransparent: true,
		});
		const dot = (at: number) =>
			picture(6, 1, (x) => (x === at ? [0, 200, 0, 255] : [0, 0, 0, 0]));
		for (const at of [0, 3, 9]) {
			encoder.addFrame({ pixels: dot(at), delay: 10 });
		}
		const { frames } = await readGif(encoder);
		expect(frames.map(({ pixels }) => [...pixels])).toEqual(
			[0, 3, 9].map((at) => [...dot(at)]),
		);
	});
});

describe("export size", () => {
	test("scales the shorter side and stays even", () => {
		const portrait = { width: 1080, height: 1920 };
		expect(getExportSize({ canvasSize: portrait })).toEqual(portrait);
		expect(getExportSize({ canvasSize: portrait, resolution: 2160 })).toEqual({
			width: 2160,
			height: 3840,
		});
		expect(getExportSize({ canvasSize: { width: 721, height: 961 } })).toEqual({
			width: 722,
			height: 962,
		});
		expect(
			getExportSize({
				canvasSize: { width: 1920, height: 1080 },
				resolution: 480,
			}),
		).toEqual({ width: 854, height: 480 });
	});

	test("never asks for more than encoders take", () => {
		const { width, height } = getExportSize({
			canvasSize: { width: 4000, height: 400 },
			resolution: 2160,
		});
		expect(width).toBe(7680);
		expect(height).toBe(768);
	});
});

test("the bitrate grows with size, speed and quality", () => {
	const base = {
		size: { width: 1920, height: 1080 },
		fps: 30,
		codec: "avc",
		quality: "high",
	} as const;
	expect(getVideoBitrate(base)).toBe(6_000_000);
	expect(getVideoBitrate({ ...base, fps: 60 })).toBeGreaterThan(8_000_000);
	expect(getVideoBitrate({ ...base, codec: "av1" })).toBe(2_400_000);
	expect(getVideoBitrate({ ...base, quality: "low" })).toBe(1_800_000);
});

test("a range stays inside the project and keeps a frame", () => {
	const limits = { duration: 1000, ticksPerFrame: 40 };
	expect(clampRange({ range: undefined, ...limits })).toEqual({
		start: 0,
		end: 1000,
	});
	expect(clampRange({ range: { start: 200, end: 5000 }, ...limits })).toEqual({
		start: 200,
		end: 1000,
	});
	expect(clampRange({ range: { start: 3000, end: 5000 }, ...limits })).toEqual({
		start: 960,
		end: 1000,
	});
	expect(clampRange({ range: { start: 400, end: 400 }, ...limits })).toEqual({
		start: 400,
		end: 440,
	});
});

test("files are put together from pieces, gaps and corrections", async () => {
	const file = new BlobCollector();
	const write = (position: number, ...bytes: number[]) =>
		file.write({ data: new Uint8Array(bytes), position });
	write(0, 1, 2, 3, 4);
	write(6, 7, 8);
	write(1, 20, 30);
	write(7, 80, 90);
	write(9, 10);
	const bytes = await file.toBlob({ type: "video/mp4" }).arrayBuffer();
	expect([...new Uint8Array(bytes)]).toEqual([
		1, 20, 30, 4, 0, 0, 7, 80, 90, 10,
	]);
});

test("names, sizes and times read well", () => {
	expect(getExportFilename({ name: "a/b: c?", format: "mp4" })).toBe(
		"a-b- c-.mp4",
	);
	expect(getExportFilename({ name: "  ", format: "gif" })).toBe("video.gif");
	expect(
		[4_200, 2_340_000, 23_400_000, 2_340_000_000].map(formatBytes),
	).toEqual(["4 KB", "2.3 MB", "23 MB", "2.3 GB"]);
	expect([0.2, 59, 61, 3700].map(formatTimeLeft)).toEqual([
		"1 s left",
		"59 s left",
		"2 min left",
		"1 h 2 min left",
	]);
});
