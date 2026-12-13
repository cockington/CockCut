import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import { TransitionRenderer } from "./renderer";

const PREVIEW_IMAGE_PATH = "/effects/preview.jpg";
export const TRANSITION_PREVIEW_WIDTH = 160;
export const TRANSITION_PREVIEW_HEIGHT = 90;

/** Draws the thumbnails in the transitions panel, on its own WebGL context. */
class TransitionPreviewService {
	private readonly renderer = new TransitionRenderer();
	private ready: Promise<void> | null = null;
	private stills: Promise<void> = Promise.resolve();

	/**
	 * Compiling a shader blocks the page, so stills are drawn one per frame.
	 * `isWanted` is asked again when its turn comes, as it may have scrolled away.
	 */
	renderStill({
		isWanted,
		...options
	}: {
		type: string;
		progress: number;
		target: HTMLCanvasElement;
		isWanted: () => boolean;
	}): Promise<void> {
		const drawn = this.stills.then(async () => {
			if (!isWanted()) return;
			await new Promise((resolve) => setTimeout(resolve, 0));
			await this.render(options);
		});
		this.stills = drawn.catch(() => {});
		return drawn;
	}

	async render({
		type,
		progress,
		target,
	}: {
		type: string;
		progress: number;
		target: HTMLCanvasElement;
	}): Promise<void> {
		this.ready ??= this.loadSources();
		await this.ready;
		const output = this.renderer.render({
			type,
			progress,
			width: TRANSITION_PREVIEW_WIDTH,
			height: TRANSITION_PREVIEW_HEIGHT,
		});
		target.getContext("2d")?.drawImage(output, 0, 0);
	}

	private async loadSources(): Promise<void> {
		const image = new Image();
		image.src = PREVIEW_IMAGE_PATH;
		await image.decode();
		this.renderer.setSource({ side: "from", source: buildScene({ image }) });
		this.renderer.setSource({
			side: "to",
			source: buildScene({ image, isIncoming: true }),
		});
	}
}

/** The incoming scene is the same photo, mirrored and tinted differently. */
function buildScene({
	image,
	isIncoming = false,
}: {
	image: HTMLImageElement;
	isIncoming?: boolean;
}): OffscreenCanvas {
	const width = TRANSITION_PREVIEW_WIDTH;
	const height = TRANSITION_PREVIEW_HEIGHT;
	const { canvas, context } = createCanvasSurface({ width, height });
	const scale = Math.max(
		width / image.naturalWidth,
		height / image.naturalHeight,
	);
	const drawnWidth = image.naturalWidth * scale;
	const drawnHeight = image.naturalHeight * scale;
	if (isIncoming) {
		context.translate(width, 0);
		context.scale(-1, 1);
	}
	context.drawImage(
		image,
		(width - drawnWidth) / 2,
		(height - drawnHeight) / 2,
		drawnWidth,
		drawnHeight,
	);

	// The photo is nearly grey, so the tint is what tells the two sides apart.
	const tint = context.createLinearGradient(0, 0, width, height);
	const [start, end] = isIncoming
		? ["#22d3ee", "#4f46e5"]
		: ["#fde047", "#f97316"];
	tint.addColorStop(0, start);
	tint.addColorStop(1, end);
	context.globalCompositeOperation = "multiply";
	context.fillStyle = tint;
	context.fillRect(0, 0, width, height);
	return canvas;
}

export const transitionPreviewService = new TransitionPreviewService();
