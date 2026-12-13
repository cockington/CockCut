import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import { createTransitionRenderer, type FrameBlender } from "./renderer";

const PREVIEW_IMAGE_PATH = "/effects/preview.jpg";
export const LOOK_PREVIEW_WIDTH = 160;
export const LOOK_PREVIEW_HEIGHT = 90;

interface PreviewSources {
	from: OffscreenCanvas;
	to: OffscreenCanvas;
}

interface LookFrame {
	key: string;
	progress: number;
	target: HTMLCanvasElement;
}

export interface LookRenderer {
	render: (frame: LookFrame) => Promise<void>;
	/** For the thumbnails at rest, which only get drawn if still `isWanted`. */
	renderStill: (frame: LookFrame & { isWanted: () => boolean }) => Promise<void>;
}

/** Draws the thumbnails of a panel, on its own WebGL context. */
export class LookPreviewService implements LookRenderer {
	private readonly blender: FrameBlender;
	private readonly buildSources: (args: {
		image: HTMLImageElement;
	}) => PreviewSources;
	private readonly getProgress: (args: {
		key: string;
		progress: number;
	}) => number;
	private ready: Promise<void> | null = null;
	private stills: Promise<void> = Promise.resolve();

	constructor({
		blender,
		buildSources,
		getProgress = ({ progress }) => progress,
	}: {
		blender: FrameBlender;
		buildSources: (args: { image: HTMLImageElement }) => PreviewSources;
		/** Turns the share of time that has passed into the shader's progress. */
		getProgress?: (args: { key: string; progress: number }) => number;
	}) {
		this.blender = blender;
		this.buildSources = buildSources;
		this.getProgress = getProgress;
	}

	/**
	 * Compiling a shader blocks the page, so stills are drawn one per frame.
	 * `isWanted` is asked again when its turn comes, as it may have scrolled away.
	 */
	renderStill({
		isWanted,
		...options
	}: LookFrame & { isWanted: () => boolean }): Promise<void> {
		const drawn = this.stills.then(async () => {
			if (!isWanted()) return;
			await new Promise((resolve) => setTimeout(resolve, 0));
			await this.render(options);
		});
		this.stills = drawn.catch(() => {});
		return drawn;
	}

	async render({ key, progress, target }: LookFrame): Promise<void> {
		this.ready ??= this.loadSources();
		await this.ready;
		const output = this.blender.render({
			key,
			progress: this.getProgress({ key, progress }),
			width: LOOK_PREVIEW_WIDTH,
			height: LOOK_PREVIEW_HEIGHT,
		});
		const context = target.getContext("2d");
		context?.clearRect(0, 0, target.width, target.height);
		context?.drawImage(output, 0, 0);
	}

	private async loadSources(): Promise<void> {
		const image = new Image();
		image.src = PREVIEW_IMAGE_PATH;
		await image.decode();
		const { from, to } = this.buildSources({ image });
		this.blender.setSource({ side: "from", source: from });
		this.blender.setSource({ side: "to", source: to });
	}
}

/** The incoming scene is the same photo, mirrored and tinted differently. */
export function buildPreviewScene({
	image,
	isIncoming = false,
}: {
	image: HTMLImageElement;
	isIncoming?: boolean;
}): OffscreenCanvas {
	const width = LOOK_PREVIEW_WIDTH;
	const height = LOOK_PREVIEW_HEIGHT;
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

export const transitionPreviewService = new LookPreviewService({
	blender: createTransitionRenderer(),
	buildSources: ({ image }) => ({
		from: buildPreviewScene({ image }),
		to: buildPreviewScene({ image, isIncoming: true }),
	}),
});
