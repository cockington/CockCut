import { buildPreviewScene, LookPreviewService } from "@/transitions/preview";
import { createClipAnimationRenderer, getShaderProgress } from "./renderer";

export const clipAnimationPreviewService = new LookPreviewService({
	blender: createClipAnimationRenderer(),
	// The photo is opaque, so it looks the same over black and over white.
	buildSources: ({ image }) => {
		const clip = buildPreviewScene({ image });
		return { from: clip, to: clip };
	},
	getProgress: getShaderProgress,
});
