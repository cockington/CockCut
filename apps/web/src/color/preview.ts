import { createCanvasSurface } from "@/services/renderer/canvas-utils";
import {
	LOOK_PREVIEW_HEIGHT,
	LOOK_PREVIEW_WIDTH,
	type LookRenderer,
} from "@/transitions/preview";
import { GradeRenderer } from "./renderer";
import type { Grade } from "./types";

const PREVIEW_IMAGE_PATH = "/effects/preview.jpg";
/** Twice the size it is shown at, so that grain and sharpness can be seen. */
export const FILTER_PREVIEW_SCALE = 2;
const WIDTH = LOOK_PREVIEW_WIDTH * FILTER_PREVIEW_SCALE;
const HEIGHT = LOOK_PREVIEW_HEIGHT * FILTER_PREVIEW_SCALE;
/** Coarse, but quick to fill: there are hundreds of filters. */
const PREVIEW_LUT_SIZE = 13;

const renderer = new GradeRenderer({ lutSize: PREVIEW_LUT_SIZE });
const grades = new Map<string, Grade>();
let scene: Promise<OffscreenCanvas> | null = null;

/** Sky, hills and flowers: something of every colour to try a filter on. */
function paintLandscape(context: OffscreenCanvasRenderingContext2D): void {
	const sky = context.createLinearGradient(0, 0, 0, HEIGHT * 0.65);
	sky.addColorStop(0, "#6f9cc4");
	sky.addColorStop(0.6, "#b9cfdc");
	sky.addColorStop(1, "#eed7b8");
	context.fillStyle = sky;
	context.fillRect(0, 0, WIDTH, HEIGHT);

	context.fillStyle = "#ffffffd0";
	for (const [x, y, size] of [
		[0.12, 0.2, 0.06],
		[0.18, 0.18, 0.08],
		[0.25, 0.21, 0.05],
		[0.84, 0.3, 0.06],
		[0.91, 0.28, 0.08],
	]) {
		context.beginPath();
		context.ellipse(
			x * WIDTH,
			y * HEIGHT,
			size * WIDTH,
			size * WIDTH * 0.42,
			0,
			0,
			Math.PI * 2,
		);
		context.fill();
	}

	for (const [top, swell, color] of [
		[0.6, 0.07, "#8ba2ab"],
		[0.68, 0.06, "#7f9a68"],
		[0.8, 0.04, "#58774a"],
	] as const) {
		context.fillStyle = color;
		context.beginPath();
		context.moveTo(0, HEIGHT);
		for (let x = 0; x <= WIDTH; x += 4) {
			const wave = Math.sin((x / WIDTH) * 7 + top * 20) * swell;
			context.lineTo(x, (top + wave) * HEIGHT);
		}
		context.lineTo(WIDTH, HEIGHT);
		context.fill();
	}

	const flowers = ["#c94a55", "#e9c552", "#a06bb5", "#e08e55"];
	for (let index = 0; index < 60; index++) {
		context.fillStyle = flowers[index % flowers.length];
		context.beginPath();
		context.arc(
			((index * 0.618) % 1) * WIDTH,
			(0.84 + ((index * 0.387) % 1) * 0.15) * HEIGHT,
			2.6,
			0,
			Math.PI * 2,
		);
		context.fill();
	}
}

async function buildScene(): Promise<OffscreenCanvas> {
	const image = new Image();
	image.src = PREVIEW_IMAGE_PATH;
	await image.decode();

	const { canvas: portrait, context } = createCanvasSurface({
		width: WIDTH,
		height: HEIGHT,
	});
	const size = HEIGHT * 1.22;
	context.drawImage(image, (WIDTH - size) / 2, -HEIGHT * 0.02, size, size);
	// The photo has a white background, which makes room for the landscape.
	const pixels = context.getImageData(0, 0, WIDTH, HEIGHT);
	const { data } = pixels;
	for (let offset = 0; offset < data.length; offset += 4) {
		const darkest = Math.min(data[offset], data[offset + 1], data[offset + 2]);
		const white = Math.max(0, Math.min(1, (darkest - 205) / 25));
		data[offset + 3] *= 1 - white;
	}
	context.putImageData(pixels, 0, 0);

	const { canvas, context: output } = createCanvasSurface({
		width: WIDTH,
		height: HEIGHT,
	});
	paintLandscape(output);
	output.drawImage(portrait, 0, 0);
	return canvas;
}

/** The picture every filter and effect is shown on. */
export function getPreviewScene(): Promise<OffscreenCanvas> {
	scene ??= buildScene();
	return scene;
}

/** Draws the thumbnails of the filters; their progress is the strength. */
export const filterPreviewService: LookRenderer = {
	async renderStill({ isWanted, ...options }) {
		// Let the page breathe: a whole screen of these comes in at once.
		await new Promise((resolve) => setTimeout(resolve, 0));
		if (isWanted()) await this.render(options);
	},
	async render({ key, progress, target }) {
		const source = await getPreviewScene();
		let grade = grades.get(key);
		if (!grade) {
			grade = { filter: { type: key, amount: 1 } };
			grades.set(key, grade);
		}
		const output = renderer.render({
			source,
			grade,
			width: WIDTH,
			height: HEIGHT,
		});
		const context = target.getContext("2d");
		if (!context) return;
		const { width, height } = target;
		context.drawImage(source, 0, 0, width, height);
		// A curtain that opens from the left: before on the right, after behind.
		const shown = Math.round(WIDTH * progress);
		if (shown > 0) {
			context.drawImage(
				output,
				0,
				0,
				shown,
				HEIGHT,
				0,
				0,
				width * progress,
				height,
			);
		}
	},
};
