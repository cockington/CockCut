/** A stretch of the audio, in samples. */
export interface AudioPiece {
	start: number;
	end: number;
}

/** Keeps 16 kHz 16-bit audio well under the usual 25 MB upload limit. */
const LONG_PIECE_SECONDS = 600;
const PHRASE_SECONDS = 8;
const FRAME_SECONDS = 0.02;
const PAUSE_SECONDS = 0.35;
const PADDING_SECONDS = 0.15;
const MIN_VOICE_SECONDS = 0.1;
const QUIETEST_VOICE = 0.004;

function getLoudness({
	samples,
	frame,
}: {
	samples: Float32Array;
	frame: number;
}): Float32Array {
	const loudness = new Float32Array(Math.ceil(samples.length / frame));
	for (let index = 0; index < loudness.length; index++) {
		const end = Math.min(samples.length, (index + 1) * frame);
		let sum = 0;
		for (let at = index * frame; at < end; at++) sum += samples[at] ** 2;
		loudness[index] = Math.sqrt(sum / (end - index * frame));
	}
	return loudness;
}

/** Cuts frames into runs no longer than `max`, at the quietest spot near the end. */
function cutAtQuietSpots({
	loudness,
	from,
	to,
	max,
}: {
	loudness: Float32Array;
	from: number;
	to: number;
	max: number;
}): AudioPiece[] {
	const pieces: AudioPiece[] = [];
	let start = from;
	while (to - start > max) {
		let cut = start + max;
		for (let at = start + Math.floor(max / 2); at < start + max; at++)
			if (loudness[at] < loudness[cut]) cut = at;
		pieces.push({ start, end: cut });
		start = cut;
	}
	pieces.push({ start, end: to });
	return pieces;
}

export function splitLongAudio({
	samples,
	sampleRate,
}: {
	samples: Float32Array;
	sampleRate: number;
}): AudioPiece[] {
	const frame = Math.round(sampleRate * FRAME_SECONDS);
	const loudness = getLoudness({ samples, frame });
	return cutAtQuietSpots({
		loudness,
		from: 0,
		to: loudness.length,
		max: LONG_PIECE_SECONDS / FRAME_SECONDS,
	}).map(({ start, end }) => ({
		start: start * frame,
		end: Math.min(samples.length, end * frame),
	}));
}

/** Finds the phrases, so a service that gives no times still yields captions in time. */
export function splitIntoPhrases({
	samples,
	sampleRate,
}: {
	samples: Float32Array;
	sampleRate: number;
}): AudioPiece[] {
	const frame = Math.round(sampleRate * FRAME_SECONDS);
	const loudness = getLoudness({ samples, frame });
	const sorted = Float32Array.from(loudness).sort();
	const loud = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
	const threshold = Math.max(QUIETEST_VOICE, loud * 0.1);

	const runs: AudioPiece[] = [];
	for (let at = 0; at < loudness.length; at++) {
		if (loudness[at] < threshold) continue;
		const last = runs.at(-1);
		if (last && at - last.end < PAUSE_SECONDS / FRAME_SECONDS)
			last.end = at + 1;
		else runs.push({ start: at, end: at + 1 });
	}

	const padding = Math.round(PADDING_SECONDS * sampleRate);
	return runs
		.filter(
			({ start, end }) => end - start >= MIN_VOICE_SECONDS / FRAME_SECONDS,
		)
		.flatMap(({ start, end }) =>
			cutAtQuietSpots({
				loudness,
				from: start,
				to: end,
				max: PHRASE_SECONDS / FRAME_SECONDS,
			}).map((piece, index, pieces) => ({
				// Only pad into the pauses, not into the words of the next piece.
				start: Math.max(0, piece.start * frame - (index === 0 ? padding : 0)),
				end: Math.min(
					samples.length,
					piece.end * frame + (index === pieces.length - 1 ? padding : 0),
				),
			})),
		);
}

/** Puts phrases together into pieces a speech model can take in one go. */
export function packPhrases({
	phrases,
	sampleRate,
	maxSeconds,
	maxPauseSeconds,
}: {
	phrases: AudioPiece[];
	sampleRate: number;
	maxSeconds: number;
	maxPauseSeconds: number;
}): AudioPiece[] {
	const packed: AudioPiece[] = [];
	for (const { start, end } of phrases) {
		const last = packed.at(-1);
		if (
			last &&
			end - last.start <= maxSeconds * sampleRate &&
			start - last.end <= maxPauseSeconds * sampleRate
		)
			last.end = end;
		else packed.push({ start, end });
	}
	return packed;
}
