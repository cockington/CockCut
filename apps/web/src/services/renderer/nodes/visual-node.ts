import { BaseNode } from "./base-node";
import type { ActiveClipAnimation, ClipAnimation } from "@/clip-animations";
import type { Grade } from "@/color/types";
import type { ActiveLook, Effect, EffectPass } from "@/effects/types";
import type { Crop } from "@/crop/types";
import type { Cutout } from "@/cutout/types";
import type { Mask } from "@/masks/types";
import type { BlendMode, Transform } from "@/rendering";
import type { RetimeConfig, VisualElement } from "@/timeline";

/**
 * Set on main-track clips. `before`/`after` are how far a transition makes the
 * clip keep rendering past its own edges, in ticks.
 */
export interface ClipPlacement {
	clipId: string;
	decoderLane: number;
	before: number;
	after: number;
}

/** How to cut a clip out, with the file of its matte if it has one. */
export interface CutoutParams {
	settings: Cutout;
	matte: {
		id: string;
		file: File;
		url: string;
		/** The part of the source it covers, in seconds. */
		start: number;
		end: number;
	} | null;
}

export interface VisualNodeParams {
	placement?: ClipPlacement;
	duration: number;
	timeOffset: number;
	trimStart: number;
	trimEnd: number;
	retime?: RetimeConfig;
	transform: Transform;
	animations?: VisualElement["animations"];
	opacity: number;
	blendMode?: BlendMode;
	effects?: Effect[];
	masks?: Mask[];
	grade?: Grade;
	crop?: Crop;
	/** Already on what is left of the picture, except for the matte. */
	cutout?: CutoutParams;
	animationIn?: ClipAnimation;
	animationOut?: ClipAnimation;
}

export interface ResolvedVisualNodeState {
	localTime: number;
	transform: Transform;
	opacity: number;
	/** Effects with a shader of their own; they come before `effectPasses`. */
	looks: ActiveLook[];
	effectPasses: EffectPass[][];
	/** The in or out animation playing right now. */
	clipAnimation?: ActiveClipAnimation | null;
}

export interface ResolvedVisualSourceNodeState extends ResolvedVisualNodeState {
	source: CanvasImageSource;
	sourceWidth: number;
	sourceHeight: number;
	/** Timestamp of a decoded video frame. The decoder reuses its canvases, so `source` alone doesn't identify the picture. */
	sourceTimestamp?: number;
	/** What the cutout keeps of this picture; its `time` works the same way. */
	matte?: { source: CanvasImageSource; timestamp?: number } | null;
}

export abstract class VisualNode<
	Params extends VisualNodeParams = VisualNodeParams,
	Resolved extends ResolvedVisualNodeState = ResolvedVisualNodeState,
> extends BaseNode<Params, Resolved> {}
