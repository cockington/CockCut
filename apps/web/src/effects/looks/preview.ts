import { getPreviewScene } from "@/color/preview";
import { effectsRegistry } from "@/effects/registry";
import { buildDefaultParamValues } from "@/params/registry";
import type { LookRenderer } from "@/transitions/preview";
import { PREVIEW_SECONDS } from "./define";
import { LookEffectRenderer } from "./renderer";

/** The default can hardly be seen this small. */
const BLUR_PREVIEW_PARAMS = { intensity: 250 };

const renderer = new LookEffectRenderer();
let stills: Promise<void> = Promise.resolve();

/** Where in the loop the thumbnail of an effect rests. */
export function getStillProgress({
	stillSeconds = 0,
}: {
	stillSeconds?: number;
}): number {
	return stillSeconds / PREVIEW_SECONDS;
}

/** Draws the thumbnails of the effects; their progress is the time. */
export const effectLookPreviewService: LookRenderer = {
	/** Compiling a shader blocks the page, so stills are drawn one by one. */
	renderStill({ isWanted, ...options }) {
		const drawn = stills.then(async () => {
			if (!isWanted()) return;
			await new Promise((resolve) => setTimeout(resolve, 0));
			await this.render(options);
		});
		stills = drawn.catch(() => {});
		return drawn;
	},
	async render({ key, progress, target }) {
		const source = await getPreviewScene();
		const time = progress * PREVIEW_SECONDS;
		const { width, height } = target;
		const output = renderer.render({
			source,
			look: {
				type: key,
				params:
					key === "blur"
						? BLUR_PREVIEW_PARAMS
						: buildDefaultParamValues(effectsRegistry.get(key).params),
				time,
				left: PREVIEW_SECONDS - time,
			},
			hasAlpha: false,
			width,
			height,
		});
		target.getContext("2d")?.drawImage(output, 0, 0);
	},
};
