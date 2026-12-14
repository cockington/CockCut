import type { Grade } from "@/color/types";
import type { Crop } from "@/crop/types";
import type { EffectPass } from "@/effects/types";
import type { RetimeConfig } from "@/timeline";
import { BaseNode } from "./base-node";
import type { ClipPlacement } from "./visual-node";

export type BlurBackgroundNodeParams = {
	placement?: ClipPlacement;
	mediaId: string;
	url: string;
	file: File;
	mediaType: "video" | "image";
	duration: number;
	timeOffset: number;
	trimStart: number;
	trimEnd: number;
	retime?: RetimeConfig;
	blurIntensity: number;
	crop?: Crop;
	grade?: Grade;
};

export type BackdropSource = {
	source: CanvasImageSource;
	width: number;
	height: number;
	/** Timestamp of a decoded video frame. The decoder reuses its canvases, so `source` alone doesn't identify the picture. */
	sourceTimestamp?: number;
};

export interface ResolvedBlurBackgroundNodeState {
	backdropSource: BackdropSource;
	passes: EffectPass[];
}

export class BlurBackgroundNode extends BaseNode<
	BlurBackgroundNodeParams,
	ResolvedBlurBackgroundNodeState
> {}
