import {
	AutomaticSpeechRecognitionPipeline,
	type AutomaticSpeechRecognitionOutput,
	pipeline,
	Tensor,
	type WhisperForConditionalGeneration,
} from "@huggingface/transformers";
import type { AudioPiece } from "@/transcription/audio-pieces";
import type { TranscriptionSegment } from "@/transcription/types";

export type WorkerMessage =
	| { type: "init"; modelId: string }
	| {
			type: "transcribe";
			audio: Float32Array;
			/** Where somebody speaks, each short enough for the model. */
			pieces: AudioPiece[];
			sampleRate: number;
			/** Null to find out from the audio. */
			language: string | null;
	  };

export type WorkerResponse =
	| { type: "init-progress"; progress: number }
	| { type: "init-complete" }
	| { type: "init-error"; error: string }
	| { type: "transcribe-progress"; progress: number }
	| {
			type: "transcribe-complete";
			segments: TranscriptionSegment[];
			language: string | null;
	  }
	| { type: "transcribe-error"; error: string };

/** Less than this is only the settings of a model. */
const MIN_MODEL_BYTES = 10_000_000;

/** The language is judged from the longest pieces, up to this many. */
const LANGUAGE_SAMPLES = 3;

let transcriber: AutomaticSpeechRecognitionPipeline | null = null;
let lastReportedProgress = -1;
const fileBytes = new Map<string, { loaded: number; total: number }>();

const send = (response: WorkerResponse) => self.postMessage(response);

self.onmessage = async (event: MessageEvent<WorkerMessage>) => {
	const message = event.data;
	if (message.type === "init") await handleInit(message);
	else await handleTranscribe(message);
};

async function handleInit({ modelId }: { modelId: string }) {
	lastReportedProgress = -1;
	fileBytes.clear();

	try {
		transcriber = (await pipeline("automatic-speech-recognition", modelId, {
			dtype: "q4",
			device: "auto",
			progress_callback: (progressInfo: {
				status?: string;
				file?: string;
				loaded?: number;
				total?: number;
			}) => {
				const file = progressInfo.file;
				if (!file) return;

				const loaded = progressInfo.loaded ?? 0;
				const total = progressInfo.total ?? 0;

				if (progressInfo.status === "progress" && total > 0) {
					fileBytes.set(file, { loaded, total });
				} else if (progressInfo.status === "done") {
					const existing = fileBytes.get(file);
					if (existing) {
						fileBytes.set(file, {
							loaded: existing.total,
							total: existing.total,
						});
					}
				}

				// sum all bytes
				let totalLoaded = 0;
				let totalSize = 0;
				for (const { loaded, total } of fileBytes.values()) {
					totalLoaded += loaded;
					totalSize += total;
				}

				// The small files come first, and would show as all of it.
				if (totalSize < MIN_MODEL_BYTES) return;

				const overallProgress = (totalLoaded / totalSize) * 100;
				const roundedProgress = Math.floor(overallProgress);

				if (roundedProgress !== lastReportedProgress) {
					lastReportedProgress = roundedProgress;
					send({ type: "init-progress", progress: roundedProgress });
				}
			},
		})) as unknown as AutomaticSpeechRecognitionPipeline;

		send({ type: "init-complete" });
	} catch (error) {
		send({
			type: "init-error",
			error: error instanceof Error ? error.message : "Failed to load model",
		});
	}
}

/** The library would take everything for English, so ask the model itself. */
async function detectLanguage({
	speech,
	samples,
}: {
	speech: AutomaticSpeechRecognitionPipeline;
	samples: Float32Array[];
}): Promise<string | null> {
	const model = speech.model as WhisperForConditionalGeneration;
	const config = model.generation_config as unknown as {
		is_multilingual?: boolean;
		decoder_start_token_id: number;
		lang_to_id: Record<string, number>;
	} | null;
	if (!config?.is_multilingual) return null;
	const scores = new Map<string, number>();
	for (const audio of samples) {
		const { input_features } = await speech.processor(audio);
		const { logits } = await model({
			input_features,
			decoder_input_ids: new Tensor(
				"int64",
				BigInt64Array.from([BigInt(config.decoder_start_token_id)]),
				[1, 1],
			),
		});
		const languages = Object.entries(config.lang_to_id);
		const values = languages.map(([, id]) => Number(logits.data[id]));
		const highest = Math.max(...values);
		const total = values.reduce(
			(sum, value) => sum + Math.exp(value - highest),
			0,
		);
		languages.forEach(([token], index) => {
			const share = Math.exp(values[index] - highest) / total;
			scores.set(token, (scores.get(token) ?? 0) + share * audio.length);
		});
	}
	const [best] = [...scores].sort(([, a], [, b]) => b - a);
	return best ? best[0].replace(/[<|>]/g, "") : null;
}

function readWords({
	output,
	offset,
	duration,
}: {
	output: AutomaticSpeechRecognitionOutput;
	offset: number;
	duration: number;
}): TranscriptionSegment[] {
	const words = (output.chunks ?? []).flatMap(({ text, timestamp }) => {
		if (!text.trim()) return [];
		const start = Math.min(duration, timestamp[0] ?? 0);
		const end = Math.min(duration, Math.max(start, timestamp[1] ?? duration));
		return [{ text: text.trim(), start: start + offset, end: end + offset }];
	});
	if (words.length === 0) return [];
	return [
		{
			text: output.text.trim(),
			start: words[0].start,
			end: words[words.length - 1].end,
			words,
		},
	];
}

async function handleTranscribe({
	audio,
	pieces,
	sampleRate,
	language: wanted,
}: Extract<WorkerMessage, { type: "transcribe" }>) {
	const speech = transcriber;
	if (!speech) {
		send({ type: "transcribe-error", error: "Model not initialized" });
		return;
	}

	try {
		const listen = ({ start, end }: AudioPiece) => audio.slice(start, end);
		const longest = [...pieces]
			.sort((a, b) => b.end - b.start - (a.end - a.start))
			.slice(0, LANGUAGE_SAMPLES);
		const language =
			wanted ??
			(await detectLanguage({ speech, samples: longest.map(listen) }));

		const segments: TranscriptionSegment[] = [];
		for (const [index, piece] of pieces.entries()) {
			send({
				type: "transcribe-progress",
				progress: Math.round((index / pieces.length) * 100),
			});
			const output = await speech(listen(piece), {
				return_timestamps: "word",
				...(language && { language, task: "transcribe" }),
			});
			segments.push(
				...readWords({
					output: Array.isArray(output) ? output[0] : output,
					offset: piece.start / sampleRate,
					duration: (piece.end - piece.start) / sampleRate,
				}),
			);
		}
		send({ type: "transcribe-complete", segments, language });
	} catch (error) {
		send({
			type: "transcribe-error",
			error: error instanceof Error ? error.message : "Transcription failed",
		});
	}
}
