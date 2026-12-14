import {
	AutoModel,
	type PreTrainedModel,
	Tensor,
} from "@huggingface/transformers";
import type { CutoutModelId } from "@/cutout/types";

interface ModelSetup {
	repository: string;
	/** Always this one, whatever gets uploaded later. */
	revision: string;
	input: string;
	output: string;
	mean: [number, number, number];
	deviation: [number, number, number];
	/** Whether the answer still has to be squeezed between 0 and 1. */
	isRaw: boolean;
}

const MODELS: Record<CutoutModelId, ModelSetup> = {
	people: {
		repository: "Xenova/modnet",
		revision: "fa2fa546052fba4c08921230a26cc69a333fca12",
		input: "input",
		output: "output",
		mean: [0.5, 0.5, 0.5],
		deviation: [0.5, 0.5, 0.5],
		isRaw: false,
	},
	anything: {
		repository: "studioludens/birefnet-lite-512",
		revision: "962e67969ec6acec9c19fab76acee4f5e22e990c",
		input: "input_image",
		output: "output_image",
		mean: [0.485, 0.456, 0.406],
		deviation: [0.229, 0.224, 0.225],
		isRaw: true,
	},
};

export type CutoutMessage =
	| { type: "load"; model: CutoutModelId }
	/** The picture already has the size that the model wants. */
	| { type: "cut"; id: number; picture: ImageBitmap };

export type CutoutResponse =
	| { type: "loading"; progress: number }
	| { type: "loaded" }
	| { type: "cut"; id: number; matte: Uint8ClampedArray<ArrayBuffer> }
	| { type: "error"; error: string };

/**
 * onnxruntime-web 1.22 writes a shader for GatherND that doesn't compile when
 * the input has more than four dimensions. Everything sent to the GPU along
 * with it comes back as zeros, and nothing is cut out.
 */
function fixGatherShader() {
	const { GPUDevice: Device } = self as unknown as {
		GPUDevice?: {
			prototype: { createShaderModule: (module: { code: string }) => unknown };
		};
	};
	if (!Device) return;
	const create = Device.prototype.createShaderModule;
	Device.prototype.createShaderModule = function (module) {
		const isBroken = module.code.includes("input_dims:array<vec4<u32>");
		return create.call(
			this,
			isBroken
				? {
						...module,
						code: module.code.replace(
							"uniforms.input_dims[input_dim_idx]",
							"uniforms.input_dims[input_dim_idx / 4u][input_dim_idx % 4u]",
						),
					}
				: module,
		);
	};
}
fixGatherShader();

const send = (response: CutoutResponse, transfer: Transferable[] = []) =>
	self.postMessage(response, { transfer });

let loaded: { model: PreTrainedModel; setup: ModelSetup } | null = null;

async function load({ model }: { model: CutoutModelId }): Promise<void> {
	const setup = MODELS[model];
	let shown = -1;
	const open = ({
		device,
		dtype,
	}: {
		device: "webgpu" | "wasm";
		dtype: "fp32" | "fp16";
	}) =>
		AutoModel.from_pretrained(setup.repository, {
			revision: setup.revision,
			device,
			dtype,
			progress_callback: (info: {
				status?: string;
				file?: string;
				loaded?: number;
				total?: number;
			}) => {
				if (info.status !== "progress" || !info.file?.endsWith(".onnx")) return;
				const progress = Math.floor(
					((info.loaded ?? 0) / Math.max(1, info.total ?? 1)) * 100,
				);
				if (progress === shown) return;
				shown = progress;
				send({ type: "loading", progress });
			},
		});
	const dtype = model === "anything" ? "fp16" : "fp32";
	// TypeScript's DOM types don't have it.
	const { gpu } = navigator as {
		gpu?: {
			requestAdapter: () => Promise<{ features: Set<string> } | null>;
		};
	};
	const adapter = await gpu?.requestAdapter();
	const canUseGpu =
		adapter && (dtype === "fp32" || adapter.features.has("shader-f16"));
	loaded = {
		setup,
		model: canUseGpu
			? await open({ device: "webgpu", dtype }).catch(() =>
					open({ device: "wasm", dtype }),
				)
			: await open({ device: "wasm", dtype }),
	};
}

async function cut({
	picture,
}: {
	picture: ImageBitmap;
}): Promise<Uint8ClampedArray<ArrayBuffer>> {
	if (!loaded) throw new Error("The model isn't loaded");
	const { model, setup } = loaded;
	const { width, height } = picture;
	const canvas = new OffscreenCanvas(width, height);
	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (!context) throw new Error("Could not create a canvas");
	// See-through parts count as background.
	context.fillStyle = "#808080";
	context.fillRect(0, 0, width, height);
	context.drawImage(picture, 0, 0);
	picture.close();
	const { data } = context.getImageData(0, 0, width, height);
	const size = width * height;
	const values = new Float32Array(size * 3);
	for (let channel = 0; channel < 3; channel++) {
		const mean = setup.mean[channel];
		const deviation = setup.deviation[channel];
		for (let i = 0; i < size; i++) {
			values[channel * size + i] =
				(data[i * 4 + channel] / 255 - mean) / deviation;
		}
	}
	const answer = await model({
		[setup.input]: new Tensor("float32", values, [1, 3, height, width]),
	});
	const output: Tensor = answer[setup.output] ?? Object.values(answer)[0];
	const matte = new Uint8ClampedArray(size);
	const found = output.data;
	for (let i = 0; i < size; i++) {
		const value = Number(found[i]);
		matte[i] = (setup.isRaw ? 1 / (1 + Math.exp(-value)) : value) * 255;
	}
	output.dispose();
	return matte;
}

self.onmessage = async ({ data }: MessageEvent<CutoutMessage>) => {
	try {
		if (data.type === "load") {
			await load(data);
			send({ type: "loaded" });
		} else {
			const matte = await cut(data);
			send({ type: "cut", id: data.id, matte }, [matte.buffer]);
		}
	} catch (error) {
		send({
			type: "error",
			error: error instanceof Error ? error.message : String(error),
		});
	}
};
