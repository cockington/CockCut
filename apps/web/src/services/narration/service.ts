import type { NarrationMessage, NarrationResponse } from "./worker";

export interface NarrationProgress {
	status: "loading" | "speaking";
	/** In percent. */
	progress: number;
}

/** Reads text aloud on this device, one job at a time. */
class NarrationService {
	private worker: Worker | null = null;

	speak({
		onProgress,
		signal,
		...message
	}: NarrationMessage & {
		onProgress?: (progress: NarrationProgress) => void;
		signal?: AbortSignal;
	}): Promise<{ pieces: Float32Array[]; sampleRate: number }> {
		this.worker ??= new Worker(new URL("./worker.ts", import.meta.url), {
			type: "module",
		});
		const { worker } = this;
		return new Promise((resolve, reject) => {
			const stop = () => {
				worker.removeEventListener("message", handleMessage);
				worker.removeEventListener("error", handleError);
				signal?.removeEventListener("abort", handleAbort);
			};
			// Once the model is busy, only ending its thread stops it.
			const fail = (error: Error) => {
				stop();
				worker.terminate();
				this.worker = null;
				reject(error);
			};
			const handleAbort = () =>
				fail(new DOMException("Cancelled", "AbortError"));
			const handleError = () => fail(new Error("The voice model stopped"));
			const handleMessage = ({ data }: MessageEvent<NarrationResponse>) => {
				if (data.type === "error") {
					fail(new Error(data.error));
				} else if (data.type === "done") {
					stop();
					resolve(data);
				} else {
					onProgress?.({ status: data.type, progress: data.progress });
				}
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
}

export const narrationService = new NarrationService();
