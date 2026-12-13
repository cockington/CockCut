import type {
	TranscriptionLanguage,
	TranscriptionSegment,
} from "@/transcription/types";
import {
	type AiConnection,
	AiError,
	isRecord,
	requestAi,
	runInParallel,
} from "./client";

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
const PARALLEL_REQUESTS = 4;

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

export function encodeWav({
	samples,
	sampleRate,
}: {
	samples: Float32Array;
	sampleRate: number;
}): Blob {
	const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
	const writeText = ({ at, text }: { at: number; text: string }) => {
		for (let index = 0; index < text.length; index++)
			view.setUint8(at + index, text.charCodeAt(index));
	};
	writeText({ at: 0, text: "RIFF" });
	view.setUint32(4, 36 + samples.length * 2, true);
	writeText({ at: 8, text: "WAVEfmt " });
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, 1, true);
	view.setUint32(24, sampleRate, true);
	view.setUint32(28, sampleRate * 2, true);
	view.setUint16(32, 2, true);
	view.setUint16(34, 16, true);
	writeText({ at: 36, text: "data" });
	view.setUint32(40, samples.length * 2, true);
	for (let index = 0; index < samples.length; index++) {
		const sample = Math.max(-1, Math.min(1, samples[index]));
		view.setInt16(44 + index * 2, sample * 0x7fff, true);
	}
	return new Blob([view.buffer], { type: "audio/wav" });
}

/** Reads Whisper-style timed segments, or null when the answer has none. */
export function readSegments({
	answer,
	offset,
}: {
	answer: unknown;
	offset: number;
}): TranscriptionSegment[] | null {
	if (!isRecord(answer) || !Array.isArray(answer.segments)) return null;
	return answer.segments.flatMap((segment: unknown) => {
		if (!isRecord(segment)) return [];
		const { text, start, end } = segment;
		if (
			typeof text !== "string" ||
			typeof start !== "number" ||
			typeof end !== "number" ||
			!text.trim() ||
			end <= start
		)
			return [];
		// Whisper makes words up in silence, and says so in these two numbers.
		const isMadeUp =
			Number(segment.no_speech_prob) > 0.6 && Number(segment.avg_logprob) < -1;
		return isMadeUp
			? []
			: [{ text: text.trim(), start: start + offset, end: end + offset }];
	});
}

export async function transcribeWithAi({
	connection,
	samples,
	sampleRate,
	language,
	onProgress,
	signal,
}: {
	connection: AiConnection;
	samples: Float32Array;
	sampleRate: number;
	language: TranscriptionLanguage;
	onProgress?: (args: { done: number; total: number }) => void;
	signal?: AbortSignal;
}): Promise<TranscriptionSegment[]> {
	const send = ({ piece, timed }: { piece: AudioPiece; timed: boolean }) => {
		const body = new FormData();
		body.append(
			"file",
			encodeWav({
				samples: samples.subarray(piece.start, piece.end),
				sampleRate,
			}),
			"audio.wav",
		);
		body.append("model", connection.model);
		body.append("response_format", timed ? "verbose_json" : "json");
		if (language !== "auto") {
			// This model renamed the field and rejects the old one.
			const field = connection.model.startsWith("gpt-transcribe")
				? "languages[]"
				: "language";
			body.append(field, language);
		}
		return requestAi({
			server: connection,
			path: "/audio/transcriptions",
			body,
			signal,
		});
	};

	const sendAll = async <Result>({
		pieces,
		timed,
		read,
	}: {
		pieces: AudioPiece[];
		timed: boolean;
		read: (args: { answer: unknown; piece: AudioPiece }) => Result;
	}): Promise<Result[]> => {
		let done = 0;
		onProgress?.({ done, total: pieces.length });
		return runInParallel({
			items: pieces,
			limit: PARALLEL_REQUESTS,
			run: async ({ item: piece }) => {
				const result = read({ answer: await send({ piece, timed }), piece });
				done += 1;
				onProgress?.({ done, total: pieces.length });
				return result;
			},
		});
	};

	// OpenAI's own newer models give plain text, so don't waste a request asking.
	if (!/^gpt-.*transcribe/.test(connection.model)) {
		try {
			const timed = await sendAll({
				pieces: splitLongAudio({ samples, sampleRate }),
				timed: true,
				read: ({ answer, piece }) =>
					readSegments({ answer, offset: piece.start / sampleRate }),
			});
			if (timed.every((segments) => segments !== null)) return timed.flat();
		} catch (error) {
			// Some servers reject the timed format instead of ignoring it.
			const isFormatError =
				error instanceof AiError &&
				(error.status === 400 || error.status === 422);
			if (!isFormatError) throw error;
		}
	}

	const phrases = await sendAll({
		pieces: splitIntoPhrases({ samples, sampleRate }),
		timed: false,
		read: ({ answer, piece }) => ({
			text:
				isRecord(answer) && typeof answer.text === "string"
					? answer.text.trim()
					: "",
			start: piece.start / sampleRate,
			end: piece.end / sampleRate,
		}),
	});
	return phrases.filter(({ text }) => text !== "");
}
