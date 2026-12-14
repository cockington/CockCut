import {
	MAX_PIECE_PAUSE_SECONDS,
	MAX_PIECE_SECONDS,
} from "@/transcription/audio";
import { packPhrases, splitIntoPhrases } from "@/transcription/audio-pieces";
import { TRANSCRIPTION_MODELS } from "@/transcription/models";
import type {
	TranscriptionLanguage,
	TranscriptionModelId,
	TranscriptionProgress,
	TranscriptionResult,
} from "@/transcription/types";
import type { WorkerMessage, WorkerResponse } from "./worker";

type ProgressCallback = (progress: TranscriptionProgress) => void;

/** Runs a speech model on this device, one job at a time. */
class TranscriptionService {
	private worker: Worker | null = null;
	private loadedModel: TranscriptionModelId | null = null;

	async transcribe({
		samples,
		sampleRate,
		language,
		modelId,
		onProgress,
		signal,
	}: {
		samples: Float32Array;
		sampleRate: number;
		language: TranscriptionLanguage;
		modelId: TranscriptionModelId;
		onProgress?: ProgressCallback;
		signal?: AbortSignal;
	}): Promise<TranscriptionResult> {
		const pieces = packPhrases({
			phrases: splitIntoPhrases({ samples, sampleRate }),
			sampleRate,
			maxSeconds: MAX_PIECE_SECONDS,
			maxPauseSeconds: MAX_PIECE_PAUSE_SECONDS,
		});
		if (pieces.length === 0) return { segments: [], language: null };

		if (!this.worker || this.loadedModel !== modelId) {
			const model = TRANSCRIPTION_MODELS.find(({ id }) => id === modelId);
			if (!model) throw new Error(`Unknown model: ${modelId}`);
			this.terminate();
			this.worker = new Worker(new URL("./worker.ts", import.meta.url), {
				type: "module",
			});
			await this.run({
				message: { type: "init", modelId: model.huggingFaceId },
				signal,
				read: (response) => {
					if (response.type === "init-progress")
						onProgress?.({
							status: "loading-model",
							progress: response.progress,
						});
					return response.type === "init-complete" ? true : null;
				},
			});
			this.loadedModel = modelId;
		}

		return this.run({
			message: {
				type: "transcribe",
				audio: samples,
				pieces,
				sampleRate,
				language: language === "auto" ? null : language,
			},
			signal,
			read: (response) => {
				if (response.type === "transcribe-progress")
					onProgress?.({ status: "transcribing", progress: response.progress });
				return response.type === "transcribe-complete"
					? { segments: response.segments, language: response.language }
					: null;
			},
		});
	}

	/** Sends a job and waits until `read` makes something of an answer. */
	private run<Result>({
		message,
		read,
		signal,
	}: {
		message: WorkerMessage;
		read: (response: WorkerResponse) => Result | null;
		signal?: AbortSignal;
	}): Promise<Result> {
		return new Promise((resolve, reject) => {
			const { worker } = this;
			if (!worker) {
				reject(new Error("The speech model isn't running"));
				return;
			}
			const stop = () => {
				worker.removeEventListener("message", handleMessage);
				worker.removeEventListener("error", handleError);
				signal?.removeEventListener("abort", handleAbort);
			};
			// Once the model is busy, only ending its thread stops it.
			const fail = (error: Error) => {
				stop();
				this.terminate();
				reject(error);
			};
			const handleAbort = () =>
				fail(new DOMException("Cancelled", "AbortError"));
			const handleError = () =>
				fail(new Error("The speech model stopped. Try a smaller one."));
			const handleMessage = ({ data }: MessageEvent<WorkerResponse>) => {
				if (data.type === "init-error" || data.type === "transcribe-error") {
					fail(new Error(data.error));
					return;
				}
				const result = read(data);
				if (result === null) return;
				stop();
				resolve(result);
			};
			if (signal?.aborted) {
				handleAbort();
				return;
			}
			worker.addEventListener("message", handleMessage);
			worker.addEventListener("error", handleError);
			signal?.addEventListener("abort", handleAbort);
			worker.postMessage(message);
		});
	}

	private terminate() {
		this.worker?.terminate();
		this.worker = null;
		this.loadedModel = null;
	}
}

export const transcriptionService = new TranscriptionService();
