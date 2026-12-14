import { pipeline, type TextToAudioPipeline } from "@huggingface/transformers";

const MODEL = "onnx-community/Supertonic-TTS-2-ONNX";
/** Always this one, whatever gets uploaded later. */
const REVISION = "68d4d9420d0e0e51d14656e1ec5c9b091490b49e";
/** More sounds a little better and takes longer. */
const STEPS = 10;
const MIN_MODEL_BYTES = 10_000_000;

export interface NarrationMessage {
	/** Short enough for the model, in order. */
	pieces: string[];
	language: string;
	voice: string;
	speed: number;
}

export type NarrationResponse =
	| { type: "loading"; progress: number }
	| { type: "speaking"; progress: number }
	| { type: "done"; pieces: Float32Array[]; sampleRate: number }
	| { type: "error"; error: string };

const send = (response: NarrationResponse) => self.postMessage(response);

let speaker: Promise<TextToAudioPipeline> | null = null;
const voices = new Map<string, Promise<Float32Array>>();

function load(): Promise<TextToAudioPipeline> {
	const files = new Map<string, { loaded: number; total: number }>();
	let shown = -1;
	const open = async (device: "webgpu" | "wasm") =>
		// The library's own types for this are too big to work out.
		(await (pipeline as (...args: unknown[]) => Promise<unknown>)(
			"text-to-speech",
			MODEL,
			{
				revision: REVISION,
				dtype: "fp32",
				device,
				progress_callback: (info: {
					status?: string;
					file?: string;
					loaded?: number;
					total?: number;
				}) => {
					if (info.status !== "progress" || !info.file || !info.total) return;
					files.set(info.file, {
						loaded: info.loaded ?? 0,
						total: info.total,
					});
					let loaded = 0;
					let total = 0;
					for (const file of files.values()) {
						loaded += file.loaded;
						total += file.total;
					}
					const progress = Math.floor((loaded / total) * 100);
					// The small files come first, and would show as all of it.
					if (total < MIN_MODEL_BYTES || progress === shown) return;
					shown = progress;
					send({ type: "loading", progress });
				},
			},
		)) as TextToAudioPipeline;
	return "gpu" in navigator && navigator.gpu
		? open("webgpu").catch(() => open("wasm"))
		: open("wasm");
}

async function loadVoice(voice: string): Promise<Float32Array> {
	const response = await fetch(
		`https://huggingface.co/${MODEL}/resolve/${REVISION}/voices/${voice}.bin`,
	);
	if (!response.ok) throw new Error("The voice couldn't be downloaded");
	return new Float32Array(await response.arrayBuffer());
}

self.onmessage = async ({ data }: MessageEvent<NarrationMessage>) => {
	try {
		speaker ??= load();
		const speak = await speaker;
		const known = voices.get(data.voice) ?? loadVoice(data.voice);
		voices.set(data.voice, known);
		const style = await known;
		const pieces: Float32Array[] = [];
		let sampleRate = 44100;
		for (const [index, piece] of data.pieces.entries()) {
			send({ type: "speaking", progress: (index / data.pieces.length) * 100 });
			const text = `<${data.language}>${piece}</${data.language}>`;
			const { audio, sampling_rate } = await (
				speak as unknown as (
					text: string,
					options: Record<string, unknown>,
				) => Promise<{ audio: Float32Array; sampling_rate: number }>
			)(text, {
				speaker_embeddings: style,
				num_inference_steps: STEPS,
				speed: data.speed,
			});
			pieces.push(audio);
			sampleRate = sampling_rate;
		}
		send({ type: "done", pieces, sampleRate });
	} catch (error) {
		speaker = null;
		voices.delete(data.voice);
		send({
			type: "error",
			error: error instanceof Error ? error.message : "The voice failed",
		});
	}
};
