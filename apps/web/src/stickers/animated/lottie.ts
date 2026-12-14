import type { AnimationItem } from "lottie-web";
import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import type { AnimatedSticker } from "./types";

/** The least and most detail a Lottie picture is drawn with. */
const SIDES = [128, 512, 1024] as const;

interface LottieFile {
	/** Frames per second, first frame and last one. */
	fr: number;
	ip: number;
	op: number;
	w: number;
	h: number;
}

const isLottieFile = (data: unknown): data is LottieFile =>
	typeof data === "object" && data !== null && "fr" in data && "op" in data;

async function readLottieFile(url: string): Promise<LottieFile> {
	const response = await fetch(url);
	if (!response.ok || !response.body) {
		throw new Error(`Could not load ${url} (${response.status})`);
	}
	const data: unknown = await new Response(
		response.body.pipeThrough(new DecompressionStream("gzip")),
	).json();
	if (!isLottieFile(data)) throw new Error(`${url} is not an animation`);
	return data;
}

interface Stage {
	canvas: OffscreenCanvas;
	animation: AnimationItem;
}

/** Opens a gzipped Lottie file as a sticker. */
export async function loadLottieSticker(url: string): Promise<AnimatedSticker> {
	const [{ default: lottie }, data] = await Promise.all([
		import("lottie-web/build/player/lottie_canvas"),
		readLottieFile(url),
	]);
	const stages = new Map<number, Stage>();

	const openStage = (side: number): Stage => {
		const known = stages.get(side);
		if (known) return known;
		const { canvas, context } = createCanvasSurface({
			width: side,
			height: side,
		});
		const animation = lottie.loadAnimation({
			// The player only asks for an element when it has no context.
			container: undefined as unknown as Element,
			renderer: "canvas",
			loop: false,
			autoplay: false,
			// The player changes what it's given.
			animationData: structuredClone(data),
			rendererSettings: {
				context: context as unknown as CanvasRenderingContext2D,
				clearCanvas: true,
				dpr: 1,
			} as object,
		});
		const stage = { canvas, animation };
		stages.set(side, stage);
		return stage;
	};

	return {
		ratio: 1,
		seconds: (data.op - data.ip) / data.fr,
		fps: Math.min(60, data.fr),
		draw: ({ ctx, width, height, time }) => {
			const side = SIDES.find((size) => size >= height) ?? SIDES[2];
			const { canvas, animation } = openStage(side);
			animation.goToAndStop(time * data.fr, true);
			ctx.drawImage(canvas, 0, 0, width, height);
		},
	};
}
