const WINDOW_SECONDS = 0.05;
const SEARCH_SECONDS = 0.012;
/** The search runs on a copy with this many times fewer samples. */
const SHRINK = 4;
/** In milliseconds, so the app keeps responding meanwhile. */
const MAX_WORK = 8;

/**
 * Plays a sound faster and slower without changing its pitch, for a speed that
 * may change all the time. Short pieces are taken from where the sound should
 * be at that moment, each moved a little so that it continues the one before.
 */
export async function stretchAlong({
	channels,
	sampleRate,
	length,
	targetRate,
	getSourceTime,
}: {
	channels: Float32Array[];
	sampleRate: number;
	/** In samples of `targetRate`. */
	length: number;
	targetRate: number;
	/** Both in seconds. */
	getSourceTime: (time: number) => number;
}): Promise<Float32Array<ArrayBuffer>[]> {
	const half = Math.round((WINDOW_SECONDS * targetRate) / 2);
	const size = half * 2;
	const ratio = sampleRate / targetRate;
	const output = channels.map(() => new Float32Array(length));
	const window = Float32Array.from(
		{ length: size },
		(_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / size),
	);
	const mono = mix({ channels });
	const small = shrink({ data: mono });
	const search = Math.round((SEARCH_SECONDS * sampleRate) / SHRINK);
	const compared = Math.round(half * ratio);

	/** Where the piece before would have gone on, in samples of the source. */
	let follow: number | null = null;
	let workStart = performance.now();
	for (let start = -half; start < length; start += half) {
		if (performance.now() - workStart > MAX_WORK) {
			await takeBreak();
			workStart = performance.now();
		}
		// The middle of the piece is what has to be on time.
		const ideal =
			getSourceTime((start + half) / targetRate) * sampleRate - half * ratio;
		let position = ideal;
		if (follow !== null) {
			if (Math.abs(follow - ideal) < 1) {
				position = follow;
			} else {
				const rough = findMatch({
					data: small,
					wanted: Math.round(follow / SHRINK),
					around: Math.round(ideal / SHRINK),
					reach: search,
					count: Math.floor(compared / SHRINK),
					step: 1,
				});
				if (rough !== null) {
					position =
						findMatch({
							data: mono,
							wanted: Math.round(follow),
							around: rough * SHRINK,
							reach: SHRINK,
							count: compared,
							step: 3,
						}) ?? rough * SHRINK;
				}
			}
		}
		for (let channel = 0; channel < channels.length; channel++) {
			addPiece({
				from: channels[channel],
				position,
				ratio,
				to: output[channel],
				start,
				window,
			});
		}
		follow = position + half * ratio;
	}
	return output;
}

/** Unlike a timer, this isn't slowed down while the page is in the background. */
function takeBreak(): Promise<void> {
	return new Promise((resolve) => {
		const { port1, port2 } = new MessageChannel();
		port1.onmessage = () => {
			port1.close();
			resolve();
		};
		port2.postMessage(null);
	});
}

function mix({ channels }: { channels: Float32Array[] }): Float32Array {
	if (channels.length === 1) return channels[0];
	const [left, right] = channels;
	const mono = new Float32Array(left.length);
	for (let i = 0; i < mono.length; i++) mono[i] = (left[i] + right[i]) / 2;
	return mono;
}

function shrink({ data }: { data: Float32Array }): Float32Array {
	const small = new Float32Array(Math.floor(data.length / SHRINK));
	for (let i = 0; i < small.length; i++) {
		let sum = 0;
		for (let j = 0; j < SHRINK; j++) sum += data[i * SHRINK + j];
		small[i] = sum / SHRINK;
	}
	return small;
}

/** The place near `around` that sounds most like the one at `wanted`. */
function findMatch({
	data,
	wanted,
	around,
	reach,
	count,
	step,
}: {
	data: Float32Array;
	wanted: number;
	around: number;
	reach: number;
	count: number;
	step: number;
}): number | null {
	// Within the sound, so nothing has to be checked while comparing.
	const first = Math.max(0, around - reach);
	const last = Math.min(data.length - count, around + reach);
	if (wanted < 0 || wanted + count > data.length) return null;
	let bestPlace: number | null = null;
	let best = 0;
	for (let place = first; place <= last; place++) {
		let match = 0;
		let power = 1e-9;
		for (let i = 0; i < count; i += step) {
			const sample = data[place + i];
			match += sample * data[wanted + i];
			power += sample * sample;
		}
		const score = match / Math.sqrt(power);
		if (score > best) {
			best = score;
			bestPlace = place;
		}
	}
	return bestPlace;
}

/** Fades a piece of `from` into `to`, reading between samples. */
function addPiece({
	from,
	position,
	ratio,
	to,
	start,
	window,
}: {
	from: Float32Array;
	position: number;
	ratio: number;
	to: Float32Array;
	start: number;
	window: Float32Array;
}): void {
	const end = Math.min(window.length, to.length - start);
	for (let i = Math.max(0, -start); i < end; i++) {
		const at = position + i * ratio;
		const lower = Math.floor(at);
		if (lower < 0 || lower + 1 >= from.length) continue;
		const sample = from[lower] + (from[lower + 1] - from[lower]) * (at - lower);
		to[start + i] += window[i] * sample;
	}
}
