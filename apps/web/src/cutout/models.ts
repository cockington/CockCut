import type { CutoutModelId } from "./types";

export interface CutoutModel {
	id: CutoutModelId;
	name: string;
	description: string;
	/** What has to be downloaded the first time. */
	megabytes: number;
}

export const CUTOUT_MODELS: CutoutModel[] = [
	{
		id: "people",
		name: "People",
		description: "Fast, best up close",
		megabytes: 26,
	},
	{
		id: "anything",
		name: "Anything",
		description: "People, animals, things. Slower",
		megabytes: 98,
	},
];

const SIDE = 512;
const STEP = 32;
const MAX_LONG_SIDE = 1024;

/** The size a model wants to see a picture of this shape in. */
export function getModelSize({
	model,
	width,
	height,
}: {
	model: CutoutModelId;
	width: number;
	height: number;
}): { width: number; height: number } {
	if (model === "anything") return { width: SIDE, height: SIDE };
	const scale = SIDE / Math.min(width, height);
	const fit = (side: number) =>
		Math.max(
			STEP,
			Math.min(MAX_LONG_SIDE, Math.round((side * scale) / STEP) * STEP),
		);
	return { width: fit(width), height: fit(height) };
}
