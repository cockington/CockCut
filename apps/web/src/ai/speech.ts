import type {
	TranscriptionLanguage,
	TranscriptionSegment,
} from "@/transcription/types";
import {
	type AudioPiece,
	splitIntoPhrases,
	splitLongAudio,
} from "@/transcription/audio-pieces";
import { alignWords, splitWords, type TimedWord } from "@/subtitles/words";
import {
	type AiConnection,
	AiError,
	isRecord,
	requestAi,
	runInParallel,
} from "./client";

const PARALLEL_REQUESTS = 4;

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

function readWords({
	answer,
	offset,
}: {
	answer: Record<string, unknown>;
	offset: number;
}): TimedWord[] {
	if (!Array.isArray(answer.words)) return [];
	return answer.words.flatMap((entry: unknown) =>
		isRecord(entry) &&
		typeof entry.word === "string" &&
		typeof entry.start === "number" &&
		typeof entry.end === "number"
			? [
					{
						text: entry.word.trim(),
						start: entry.start + offset,
						end: entry.end + offset,
					},
				]
			: [],
	);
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
	const spoken = readWords({ answer, offset });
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
		if (isMadeUp) return [];
		const from = start + offset;
		const to = end + offset;
		const own = spoken.filter((word) => {
			const middle = (word.start + word.end) / 2;
			return middle >= from && middle < to;
		});
		return [
			{
				text: text.trim(),
				start: from,
				end: to,
				// The separate words come without punctuation, so use the text's.
				...(own.length > 0 && {
					words: alignWords({
						from: own,
						to: splitWords({ text }),
						start: from,
						end: to,
					}),
				}),
			},
		];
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
		if (timed) {
			body.append("timestamp_granularities[]", "word");
			body.append("timestamp_granularities[]", "segment");
		}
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
