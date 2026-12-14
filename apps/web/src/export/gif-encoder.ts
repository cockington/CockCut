/** Index 0 of every palette means "leave what is there". */
const CLEAR = 0;
const COLORS = 255;
const BINS = 1 << 15;
/** Smaller changes than this are noise: the old pixel stays. */
const SAME = 5;
/** 8 × 8 ordered dithering: unlike error diffusion it holds still over time. */
const BAYER = [
	0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36,
	14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41,
	51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23,
	61, 29, 53, 21,
].map((value) => (value / 63 - 0.5) * 14);

const toBin = (r: number, g: number, b: number) =>
	((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);

/**
 * Writes an endless GIF. Each frame has its own 255 colours and only stores the
 * pixels that changed.
 */
export class GifEncoder {
	private readonly parts: Uint8Array<ArrayBuffer>[] = [];
	private readonly shown: Uint8ClampedArray;
	private readonly lzw = new LzwEncoder();
	private lastControl: Uint8Array | null = null;
	private lastDelay = 0;

	constructor(
		private readonly size: {
			width: number;
			height: number;
			isTransparent: boolean;
		},
	) {
		const { width, height } = size;
		this.shown = new Uint8ClampedArray(width * height * 4);
		this.parts.push(
			Uint8Array.from([
				...ascii("GIF89a"),
				...short(width),
				...short(height),
				0,
				0,
				0,
				0x21,
				0xff,
				11,
				...ascii("NETSCAPE2.0"),
				3,
				1,
				0,
				0,
				0,
			]),
		);
	}

	/** `delay` is in hundredths of a second. */
	addFrame({
		pixels,
		delay,
	}: {
		pixels: Uint8ClampedArray;
		delay: number;
	}): void {
		const { width, height, isTransparent } = this.size;
		const isFresh = this.wipeIfNeeded(pixels) || this.lastControl === null;
		const keep = this.findKept(pixels);
		const changed = this.getBox(keep);
		if (!changed && !isFresh) {
			this.extendLastFrame(delay);
			return;
		}
		// Wiping a frame only clears its own box, so that has to be everything.
		const box =
			changed && !isTransparent ? changed : { x: 0, y: 0, width, height };

		const { palette, find, isExact } = buildPalette({ pixels, keep });
		const indexes = new Uint8Array(box.width * box.height);
		let at = 0;
		for (let y = box.y; y < box.y + box.height; y++) {
			for (let x = box.x; x < box.x + box.width; x++, at++) {
				const pixel = y * width + x;
				if (keep[pixel]) continue;
				const i = pixel * 4;
				const shift = isExact ? 0 : BAYER[(y & 7) * 8 + (x & 7)];
				indexes[at] = find(
					clampByte(pixels[i] + shift),
					clampByte(pixels[i + 1] + shift),
					clampByte(pixels[i + 2] + shift),
				);
			}
		}

		const control = Uint8Array.from([
			0x21,
			0xf9,
			4,
			// 1: the next frame goes on top; 2: this one is wiped first.
			(1 << 2) | 1,
			...short(delay),
			CLEAR,
			0,
		]);
		this.lastControl = control;
		this.lastDelay = delay;
		this.parts.push(
			control,
			Uint8Array.from([
				0x2c,
				...short(box.x),
				...short(box.y),
				...short(box.width),
				...short(box.height),
				0x87,
			]),
			palette,
			this.lzw.encode(indexes),
		);
	}

	finish(): Blob {
		return new Blob([...this.parts, Uint8Array.of(0x3b)], {
			type: "image/gif",
		});
	}

	/** Pixels can't be taken away one by one, only all at once. */
	private wipeIfNeeded(pixels: Uint8ClampedArray): boolean {
		const { shown, lastControl } = this;
		if (!this.size.isTransparent || !lastControl) return false;
		for (let i = 3; i < pixels.length; i += 4) {
			if (pixels[i] < 128 && shown[i] >= 128) {
				lastControl[3] = (2 << 2) | 1;
				shown.fill(0);
				return true;
			}
		}
		return false;
	}

	/** 1 for pixels that aren't written: unchanged ones and see-through ones. */
	private findKept(pixels: Uint8ClampedArray): Uint8Array {
		const { width, height, isTransparent } = this.size;
		const { shown } = this;
		const keep = new Uint8Array(width * height);
		for (let pixel = 0, i = 0; pixel < keep.length; pixel++, i += 4) {
			const isClear = isTransparent && pixels[i + 3] < 128;
			const isSame =
				shown[i + 3] >= 128 &&
				Math.abs(pixels[i] - shown[i]) < SAME &&
				Math.abs(pixels[i + 1] - shown[i + 1]) < SAME &&
				Math.abs(pixels[i + 2] - shown[i + 2]) < SAME;
			if (isClear || isSame) {
				keep[pixel] = 1;
				continue;
			}
			shown[i] = pixels[i];
			shown[i + 1] = pixels[i + 1];
			shown[i + 2] = pixels[i + 2];
			shown[i + 3] = 255;
		}
		return keep;
	}

	private getBox(keep: Uint8Array) {
		const { width, height } = this.size;
		let [left, right, top, bottom] = [width, -1, height, -1];
		for (let y = 0, pixel = 0; y < height; y++) {
			for (let x = 0; x < width; x++, pixel++) {
				if (keep[pixel]) continue;
				if (x < left) left = x;
				if (x > right) right = x;
				if (y < top) top = y;
				bottom = y;
			}
		}
		if (right < 0) return null;
		return {
			x: left,
			y: top,
			width: right - left + 1,
			height: bottom - top + 1,
		};
	}

	private extendLastFrame(delay: number): void {
		if (!this.lastControl) return;
		this.lastDelay = Math.min(0xffff, this.lastDelay + delay);
		this.lastControl.set(short(this.lastDelay), 4);
	}
}

/** Splits the colours that are used where they differ the most (median cut). */
function buildPalette({
	pixels,
	keep,
}: {
	pixels: Uint8ClampedArray;
	keep: Uint8Array;
}): {
	palette: Uint8Array<ArrayBuffer>;
	find: (r: number, g: number, b: number) => number;
	isExact: boolean;
} {
	const counts = new Uint32Array(BINS);
	const sums = new Float64Array(BINS * 3);
	for (let pixel = 0, i = 0; pixel < keep.length; pixel++, i += 4) {
		if (keep[pixel]) continue;
		const bin = toBin(pixels[i], pixels[i + 1], pixels[i + 2]);
		counts[bin]++;
		sums[bin * 3] += pixels[i];
		sums[bin * 3 + 1] += pixels[i + 1];
		sums[bin * 3 + 2] += pixels[i + 2];
	}
	const used: number[] = [];
	for (let bin = 0; bin < BINS; bin++) if (counts[bin]) used.push(bin);

	const channel = (bin: number, index: number) =>
		(bin >> (10 - index * 5)) & 31;
	const measure = (bins: number[]) => {
		let total = 0;
		let axis = 0;
		let spread = 0;
		for (const bin of bins) total += counts[bin];
		for (let index = 0; index < 3; index++) {
			let low = 31;
			let high = 0;
			for (const bin of bins) {
				const value = channel(bin, index);
				if (value < low) low = value;
				if (value > high) high = value;
			}
			if (high - low > spread) {
				spread = high - low;
				axis = index;
			}
		}
		// The square root keeps small but different details from being dropped.
		return { bins, axis, total, score: spread * Math.sqrt(total) };
	};

	const boxes = used.length > 0 ? [measure(used)] : [];
	while (boxes.length < COLORS) {
		let widest = 0;
		for (let index = 1; index < boxes.length; index++) {
			if (boxes[index].score > boxes[widest].score) widest = index;
		}
		const box = boxes[widest];
		if (!box || box.score === 0) break;
		const sorted = box.bins.sort(
			(a, b) => channel(a, box.axis) - channel(b, box.axis),
		);
		let seen = 0;
		let cut = 0;
		while (cut < sorted.length - 1 && seen < box.total / 2) {
			seen += counts[sorted[cut++]];
		}
		boxes.splice(
			widest,
			1,
			measure(sorted.slice(0, cut)),
			measure(sorted.slice(cut)),
		);
	}

	const palette = new Uint8Array(256 * 3);
	for (const [index, { bins, total }] of boxes.entries()) {
		for (let rgb = 0; rgb < 3; rgb++) {
			let sum = 0;
			for (const bin of bins) sum += sums[bin * 3 + rgb];
			palette[(index + 1) * 3 + rgb] = Math.round(sum / total);
		}
	}

	const nearest = new Int16Array(BINS).fill(-1);
	const find = (r: number, g: number, b: number) => {
		const bin = toBin(r, g, b);
		if (nearest[bin] >= 0) return nearest[bin];
		let best = 1;
		let bestDistance = Number.POSITIVE_INFINITY;
		for (let index = 1; index <= boxes.length; index++) {
			const dr = palette[index * 3] - r;
			const dg = palette[index * 3 + 1] - g;
			const db = palette[index * 3 + 2] - b;
			const distance = dr * dr * 2 + dg * dg * 4 + db * db * 3;
			if (distance < bestDistance) {
				bestDistance = distance;
				best = index;
			}
		}
		nearest[bin] = best;
		return best;
	};
	return { palette, find, isExact: used.length <= COLORS };
}

class LzwEncoder {
	/** (turn << 12 | code) for each code and the byte after it. */
	private readonly table = new Uint32Array(1 << 20);
	private turn = 0;

	/** With the code size in front and cut into the blocks GIF asks for. */
	encode(indexes: Uint8Array): Uint8Array<ArrayBuffer> {
		const bytes = new Uint8Array(Math.ceil(indexes.length * 1.6) + 16);
		let length = 0;
		let bits = 0;
		let bitCount = 0;
		let codeSize = 9;
		let nextCode = 258;
		const emit = (code: number) => {
			bits |= code << bitCount;
			bitCount += codeSize;
			while (bitCount >= 8) {
				bytes[length++] = bits & 255;
				bits >>>= 8;
				bitCount -= 8;
			}
		};

		this.startTurn();
		emit(256);
		let prefix = indexes[0] ?? CLEAR;
		for (let i = 1; i < indexes.length; i++) {
			const key = (prefix << 8) | indexes[i];
			const entry = this.table[key];
			if (entry >>> 12 === this.turn) {
				prefix = entry & 0xfff;
				continue;
			}
			emit(prefix);
			prefix = indexes[i];
			if (nextCode === 4096) {
				emit(256);
				this.startTurn();
				codeSize = 9;
				nextCode = 258;
				continue;
			}
			this.table[key] = ((this.turn << 12) | nextCode) >>> 0;
			if (nextCode === 1 << codeSize) codeSize++;
			nextCode++;
		}
		emit(prefix);
		// The reader has made a code of that too, and may need a longer size now.
		if (nextCode === 1 << codeSize && codeSize < 12) codeSize++;
		emit(257);
		if (bitCount > 0) bytes[length++] = bits & 255;

		const blocks = new Uint8Array(length + Math.ceil(length / 255) + 2);
		blocks[0] = 8;
		let at = 1;
		for (let start = 0; start < length; start += 255) {
			const block = bytes.subarray(start, Math.min(length, start + 255));
			blocks[at++] = block.length;
			blocks.set(block, at);
			at += block.length;
		}
		return blocks;
	}

	private startTurn(): void {
		this.turn++;
		if (this.turn === 1 << 20) {
			this.table.fill(0);
			this.turn = 1;
		}
	}
}

const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));
const short = (value: number) => [value & 255, (value >> 8) & 255];
const clampByte = (value: number) =>
	value < 0 ? 0 : value > 255 ? 255 : value;
