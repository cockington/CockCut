import type { CutoutModelId } from "@/cutout/types";
import type { CutoutMessage, CutoutResponse } from "./worker";

/** Finds what is in front, on this device. One job at a time. */
class CutoutService {
	private worker: Worker | null = null;
	private loadedModel: CutoutModelId | null = null;
	private nextId = 0;

	async load({
		model,
		onProgress,
		signal,
	}: {
		model: CutoutModelId;
		/** In percent. */
		onProgress?: (progress: number) => void;
		signal: AbortSignal;
	}): Promise<void> {
		if (this.worker && this.loadedModel === model) return;
		this.terminate();
		this.worker = new Worker(new URL("./worker.ts", import.meta.url), {
			type: "module",
		});
		await this.run({
			message: { type: "load", model },
			signal,
			read: (response) => {
				if (response.type === "loading") onProgress?.(response.progress);
				return response.type === "loaded" ? true : null;
			},
		});
		this.loadedModel = model;
	}

	/** How much of every pixel is in front, from 0 to 255. */
	cut({
		picture,
		signal,
	}: {
		picture: ImageBitmap;
		signal: AbortSignal;
	}): Promise<Uint8ClampedArray<ArrayBuffer>> {
		this.nextId += 1;
		const id = this.nextId;
		return this.run({
			message: { type: "cut", id, picture },
			transfer: [picture],
			signal,
			read: (response) =>
				response.type === "cut" && response.id === id ? response.matte : null,
		});
	}

	/** Sends a job and waits until `read` makes something of an answer. */
	private run<Result>({
		message,
		transfer = [],
		read,
		signal,
	}: {
		message: CutoutMessage;
		transfer?: Transferable[];
		read: (response: CutoutResponse) => Result | null;
		signal: AbortSignal;
	}): Promise<Result> {
		return new Promise((resolve, reject) => {
			const { worker } = this;
			if (!worker) {
				reject(new Error("The cutout model isn't running"));
				return;
			}
			const stop = () => {
				worker.removeEventListener("message", handleMessage);
				worker.removeEventListener("error", handleError);
				signal.removeEventListener("abort", handleAbort);
			};
			// Once the model is busy, only ending its thread stops it.
			const fail = (error: Error) => {
				stop();
				this.terminate();
				reject(error);
			};
			const handleAbort = () =>
				fail(new DOMException("Cancelled", "AbortError"));
			const handleError = () => fail(new Error("The cutout model stopped"));
			const handleMessage = ({ data }: MessageEvent<CutoutResponse>) => {
				if (data.type === "error") {
					fail(new Error(data.error));
					return;
				}
				const result = read(data);
				if (result === null) return;
				stop();
				resolve(result);
			};
			if (signal.aborted) {
				handleAbort();
				return;
			}
			worker.addEventListener("message", handleMessage);
			worker.addEventListener("error", handleError);
			signal.addEventListener("abort", handleAbort);
			worker.postMessage(message, transfer);
		});
	}

	private terminate() {
		this.worker?.terminate();
		this.worker = null;
		this.loadedModel = null;
	}
}

export const cutoutService = new CutoutService();
